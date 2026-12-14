"""
api/routes/organization.py

Single-organization onboarding and profile.

Vulnara is single-org: there is exactly one organization row. On a fresh
deployment no organization exists yet, so the web/mobile clients show a
one-time **setup** screen that calls POST /organization/setup to create the
organization together with its first admin account. Afterwards the endpoint is
locked (409) and the profile is managed by an admin via PUT /organization.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import CurrentUser, get_current_user
from app.core.db import get_session
from app.core.security import get_password_hash
from app.models.organization import Organization
from app.models.user import User
from app.schemas.auth import (
    OrganizationSetupRequest,
    OrganizationUpdateRequest,
    OrganizationResponse,
    OrganizationStatusResponse,
)

router = APIRouter(prefix="/organization", tags=["organization"])


async def _get_org(session: AsyncSession) -> Organization | None:
    result = await session.execute(select(Organization).limit(1))
    return result.scalar_one_or_none()


async def _has_admin(session: AsyncSession) -> bool:
    result = await session.execute(
        select(func.count(User.user_id)).where(User.role == "admin")
    )
    return (result.scalar() or 0) > 0


async def ensure_default_org(session: AsyncSession) -> Organization | None:
    """Return the singleton organization, seeding a default row if admins already exist.

    Prevents an upgraded deployment (pre-existing admin users, empty organizations
    table) from returning is_setup=False while POST /organization/setup locks with 409.
    """
    org = await _get_org(session)
    if org is not None:
        return org
    if not await _has_admin(session):
        return None
    org = Organization(name="Vulnara")
    session.add(org)
    await session.commit()
    await session.refresh(org)
    return org


@router.get("", response_model=OrganizationStatusResponse)
async def get_organization(session: AsyncSession = Depends(get_session)):
    """Public: whether the deployment has been set up, plus the org profile.
    The clients use `is_setup` to decide whether to show the setup screen; the
    profile (name/logo) is shown on the login screen, so this is unauthenticated."""
    org = await ensure_default_org(session)
    if org is None:
        return {"is_setup": False, "organization": None}
    return {"is_setup": True, "organization": org}


@router.post("/setup", response_model=OrganizationResponse, status_code=status.HTTP_201_CREATED)
async def setup_organization(
    payload: OrganizationSetupRequest,
    session: AsyncSession = Depends(get_session),
):
    """Public, one-time: create the organization and its first admin together.
    Rejected with 409 once an organization (or any admin) already exists."""
    if await _get_org(session) is not None or await _has_admin(session):
        raise HTTPException(status_code=409, detail="This deployment is already set up")

    existing_email = await session.execute(
        select(User).where(User.email == payload.admin_email)
    )
    if existing_email.scalar_one_or_none() is not None:
        raise HTTPException(status_code=400, detail="Email already registered")

    org = Organization(
        name=payload.org_name,
        domain=payload.domain,
        industry=payload.industry,
        logo_url=payload.logo_url,
    )
    session.add(org)

    admin = User(
        email=payload.admin_email,
        password_hash=get_password_hash(payload.admin_password),
        full_name=payload.admin_full_name,
        role="admin",
        is_active=True,
        designation="Administrator",
    )
    session.add(admin)

    await session.commit()
    await session.refresh(org)
    return org


@router.put("", response_model=OrganizationResponse)
async def update_organization(
    payload: OrganizationUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Admin-only: edit the organization profile (name, domain, industry, logo)."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    data = payload.model_dump(exclude_unset=True)
    org = await _get_org(session)
    if org is None:
        org = Organization(name=data.pop("name", None) or "Vulnara", **data)
    else:
        for field, value in data.items():
            setattr(org, field, value)

    session.add(org)
    await session.commit()
    await session.refresh(org)
    return org
