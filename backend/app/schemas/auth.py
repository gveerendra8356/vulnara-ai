"""
auth.py

Pydantic schemas for authentication and user management.
"""

from __future__ import annotations

import uuid
from datetime import datetime, date
from pydantic import BaseModel, EmailStr, Field, field_validator


def validate_password_bytes(value: str) -> str:
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 UTF-8 bytes")
    return value


class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str
    role: str = "analyst"

    _password_bytes = field_validator("password")(validate_password_bytes)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)

    _password_bytes = field_validator("new_password")(validate_password_bytes)


class AdminCreateUserRequest(BaseModel):
    email: EmailStr
    full_name: str
    role: str
    temp_password: str = Field(min_length=8)
    # Employee details (optional).
    department_id: uuid.UUID | None = None
    designation: str | None = None
    phone: str | None = None
    joining_date: date | None = None

    _password_bytes = field_validator("temp_password")(validate_password_bytes)


class AdminUpdateUserRequest(BaseModel):
    """Admin edits an employee. Every field optional; only provided ones change.
    `is_active` kept for backward compatibility with the toggle-active call."""
    full_name: str | None = None
    role: str | None = None
    is_active: bool | None = None
    department_id: uuid.UUID | None = None
    designation: str | None = None
    phone: str | None = None
    joining_date: date | None = None


class UserResponse(BaseModel):
    user_id: uuid.UUID
    email: EmailStr
    full_name: str
    role: str
    department_id: uuid.UUID | None = None
    designation: str | None = None
    phone: str | None = None
    joining_date: date | None = None
    created_at: datetime
    last_login_at: datetime | None = None


# ── Organization (single-org onboarding) ───────────────────────────────────────

class OrganizationSetupRequest(BaseModel):
    """One-shot onboarding: creates the organization AND its first admin."""
    # Organization
    org_name: str = Field(min_length=1, max_length=200)
    domain: str | None = None
    industry: str | None = None
    logo_url: str | None = None
    # First admin account
    admin_full_name: str = Field(min_length=1)
    admin_email: EmailStr
    admin_password: str = Field(min_length=8)

    _password_bytes = field_validator("admin_password")(validate_password_bytes)


class OrganizationUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    domain: str | None = None
    industry: str | None = None
    logo_url: str | None = None


class OrganizationResponse(BaseModel):
    organization_id: uuid.UUID
    name: str
    domain: str | None = None
    industry: str | None = None
    logo_url: str | None = None
    created_at: datetime


class OrganizationStatusResponse(BaseModel):
    is_setup: bool
    organization: OrganizationResponse | None = None


class UpdateProfileRequest(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    current_password: str | None = None
    new_password: str | None = Field(default=None, min_length=8)

    @field_validator("new_password")
    @classmethod
    def new_password_bytes(cls, value: str | None) -> str | None:
        return validate_password_bytes(value) if value is not None else None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse
