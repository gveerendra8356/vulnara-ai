import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { LoadingRow, ErrorBanner } from "../components/Primitives";

export function OrganizationPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", domain: "", industry: "", logo_url: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["org-status"],
    queryFn: () => api.getOrganization(),
  });
  const org = data?.organization;

  useEffect(() => {
    if (org) {
      setForm({
        name: org.name || "",
        domain: org.domain || "",
        industry: org.industry || "",
        logo_url: org.logo_url || "",
      });
    }
  }, [org]);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setSaved(false); };

  const saveMut = useMutation({
    mutationFn: () => api.updateOrganization({
      name: form.name.trim(),
      domain: form.domain.trim() || null,
      industry: form.industry.trim() || null,
      logo_url: form.logo_url.trim() || null,
    }),
    onSuccess: () => { setError(""); setSaved(true); qc.invalidateQueries({ queryKey: ["org-status"] }); },
    onError: (e) => setError(e?.response?.data?.detail || e.message),
  });

  const field =
    "w-full bg-[#0d1117] border border-outline-variant rounded-lg py-2.5 px-3 text-sm text-on-surface focus:outline-none focus:border-primary/50";

  return (
    <div className="p-container-padding max-w-3xl mx-auto flex flex-col gap-6">
      <div>
        <h2 className="font-display-lg text-display-lg text-on-surface flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-[32px]">corporate_fare</span>
          Organization
        </h2>
        <p className="text-on-surface-variant mt-2 font-body-md max-w-2xl">
          Your organization's profile. Shown across the web and mobile apps. Only admins can edit it.
        </p>
      </div>

      <ErrorBanner message={error} />

      {isLoading ? (
        <LoadingRow label="Loading organization…" />
      ) : !org ? (
        <div className="glass-panel rounded-xl p-6 text-on-surface-variant text-sm">
          No organization is configured yet.
        </div>
      ) : (
        <div className="glass-panel rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0">
              {form.logo_url ? (
                <img src={form.logo_url} alt="logo" className="w-full h-full object-contain" />
              ) : (
                <span className="material-symbols-outlined text-primary text-[30px]">corporate_fare</span>
              )}
            </div>
            <div>
              <div className="text-lg font-bold text-on-surface">{org.name}</div>
              <div className="text-xs text-on-surface-variant">
                Created {new Date(org.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>

          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => { e.preventDefault(); if (form.name.trim()) saveMut.mutate(); }}
          >
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Name</label>
              <input className={field} required value={form.name} onChange={set("name")} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Domain</label>
                <input className={field} value={form.domain} onChange={set("domain")} placeholder="acme.com" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Industry</label>
                <input className={field} value={form.industry} onChange={set("industry")} placeholder="Fintech" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Logo URL</label>
              <input className={field} value={form.logo_url} onChange={set("logo_url")} placeholder="https://…/logo.png" />
            </div>

            <div className="flex items-center gap-3 mt-1">
              <button
                type="submit"
                disabled={saveMut.isPending || !form.name.trim()}
                className="bg-primary text-primary-container px-4 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                {saveMut.isPending ? "Saving…" : "Save changes"}
              </button>
              {saved && (
                <span className="text-green-400 text-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span> Saved
                </span>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
