import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

/**
 * One-time organization onboarding. Shown only on a fresh deployment (when
 * GET /organization reports is_setup === false). Captures the organization
 * profile and the first admin account, then hands off to the login page.
 */
export function SetupPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: status, isLoading } = useQuery({
    queryKey: ["org-status"],
    queryFn: () => api.getOrganization(),
  });

  const [form, setForm] = useState({
    org_name: "",
    domain: "",
    industry: "",
    admin_full_name: "",
    admin_email: "",
    admin_password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Already set up → nothing to onboard; send to login.
  if (!isLoading && status?.is_setup) {
    return (
      <SetupShell>
        <div className="text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-primary text-[40px]">verified</span>
          <h1 className="font-headline-md text-headline-md text-on-surface">Already configured</h1>
          <p className="text-on-surface-variant text-sm max-w-xs">
            This Vulnara deployment has already been set up for{" "}
            <span className="text-primary font-semibold">{status.organization?.name}</span>.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="mt-2 bg-primary text-primary-container px-5 py-2.5 rounded-lg font-bold hover:bg-primary/90 transition-colors"
          >
            Go to login
          </button>
        </div>
      </SetupShell>
    );
  }

  if (done) {
    return (
      <SetupShell>
        <div className="text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-green-400 text-[40px]">check_circle</span>
          <h1 className="font-headline-md text-headline-md text-on-surface">Organization created</h1>
          <p className="text-on-surface-variant text-sm max-w-xs">
            <span className="text-primary font-semibold">{form.org_name}</span> is ready. Sign in with the
            admin account you just created.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="mt-2 bg-primary text-primary-container px-5 py-2.5 rounded-lg font-bold hover:bg-primary/90 transition-colors"
          >
            Continue to login
          </button>
        </div>
      </SetupShell>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.setupOrganization({
        org_name: form.org_name.trim(),
        domain: form.domain.trim() || undefined,
        industry: form.industry.trim() || undefined,
        admin_full_name: form.admin_full_name.trim(),
        admin_email: form.admin_email.trim(),
        admin_password: form.admin_password,
      });
      qc.invalidateQueries({ queryKey: ["org-status"] });
      setDone(true);
    } catch (err) {
      if (err?.response?.status === 409) {
        await qc.invalidateQueries({ queryKey: ["org-status"] });
      }
      setError(err?.response?.data?.detail || err.message || "Setup failed");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full bg-primary-container/50 border border-outline-variant rounded py-2.5 px-4 text-on-surface font-code-sm text-code-sm placeholder-on-surface-variant/50 focus:outline-none input-glow transition-all duration-300";
  const labelCls =
    "font-label-caps text-label-caps text-on-surface-variant flex items-center gap-2";

  return (
    <SetupShell wide>
      <div className="mb-6 flex flex-col items-center w-full text-center">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Vulnara" className="h-16 object-contain mb-3" />
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-wider uppercase">
          Set up your organization
        </h1>
        <p className="font-code-sm text-code-sm text-on-surface-variant mt-2 tracking-widest uppercase">
          One-time setup · Creates your first admin
        </p>
      </div>

      <form className="w-full flex flex-col gap-5" onSubmit={handleSubmit}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-3">Organization</div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}><span className="material-symbols-outlined text-[14px]">corporate_fare</span>Organization name</label>
              <input className={field} required value={form.org_name} onChange={set("org_name")} placeholder="Acme Security Corp" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelCls}><span className="material-symbols-outlined text-[14px]">language</span>Domain</label>
                <input className={field} value={form.domain} onChange={set("domain")} placeholder="acme.com" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelCls}><span className="material-symbols-outlined text-[14px]">category</span>Industry</label>
                <input className={field} value={form.industry} onChange={set("industry")} placeholder="Fintech" />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-outline-variant/30 pt-4">
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-3">First admin account</div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className={labelCls}><span className="material-symbols-outlined text-[14px]">badge</span>Full name</label>
              <input className={field} required value={form.admin_full_name} onChange={set("admin_full_name")} placeholder="Alice Admin" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelCls}><span className="material-symbols-outlined text-[14px]">mail</span>Email</label>
                <input className={field} type="email" required value={form.admin_email} onChange={set("admin_email")} placeholder="alice@acme.com" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelCls}><span className="material-symbols-outlined text-[14px]">vpn_key</span>Password</label>
                <input className={field} type="password" required minLength={8} value={form.admin_password} onChange={set("admin_password")} placeholder="At least 8 characters" />
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-error text-sm">
            <span className="material-symbols-outlined text-[16px]">error</span>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-1 w-full bg-surface-bright hover:bg-surface-variant text-on-surface font-headline-sm text-headline-sm py-3 rounded border border-outline-variant hover:border-primary transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">rocket_launch</span>
          {busy ? "CREATING..." : "CREATE ORGANIZATION"}
        </button>
      </form>
    </SetupShell>
  );
}

function SetupShell({ children, wide }) {
  return (
    <div className="bg-background text-on-background min-h-screen flex items-center justify-center font-body-md relative overflow-hidden py-10">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-surface" />
        <div className="absolute inset-0 cyber-grid" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-container rounded-full blur-[120px] opacity-30 mix-blend-screen" />
      </div>
      <div className={`z-10 w-full ${wide ? "max-w-[560px]" : "max-w-[420px]"} px-6`}>
        <div className="glass-panel rounded-xl p-8 w-full flex flex-col items-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
          {children}
        </div>
      </div>
    </div>
  );
}
