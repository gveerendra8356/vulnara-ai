import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { LoadingRow, EmptyState } from "../components/Primitives";

const ROLE_BADGE = {
  admin: "bg-red-500/15 text-red-400 border border-red-500/30",
  analyst: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
};

const EMPTY_FORM = {
  full_name: "",
  email: "",
  role: "analyst",
  department_id: "",
  designation: "",
  phone: "",
  joining_date: "",
  temp_password: "",
};

function UserDetailPanel({ userId, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-user-scans", userId],
    queryFn: () => api.getUserScans(userId),
    enabled: !!userId,
  });

  const STATUS_COLORS = {
    COMPLETED: "text-green-400",
    IN_PROGRESS: "text-blue-400",
    FAILED: "text-red-400",
    PENDING: "text-yellow-400",
    CANCELLED: "text-on-surface-variant",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-2xl w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden border border-outline-variant" style={{ boxShadow: "0 0 60px rgba(0,0,0,0.6)" }}>
        <div className="p-6 border-b border-outline-variant/30 flex items-start justify-between bg-surface-container-low/50">
          <div>
            {isLoading ? (
              <div className="h-5 w-48 bg-surface-variant rounded animate-pulse" />
            ) : (
              <>
                <h3 className="text-on-surface font-semibold text-lg">{data?.user?.full_name}</h3>
                <p className="text-on-surface-variant text-sm mt-0.5">{data?.user?.email}</p>
                <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-full mt-2 inline-block ${ROLE_BADGE[data?.user?.role] || ROLE_BADGE.analyst}`}>
                  {data?.user?.role}
                </span>
              </>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-variant/60 text-on-surface-variant transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="overflow-y-auto flex-1">
          {isLoading ? (
            <LoadingRow label="Loading scans…" />
          ) : !data?.scans?.length ? (
            <EmptyState glyph="biotech" title="No scans yet" description="This employee hasn't run any scans." />
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">Target</th>
                  <th className="px-4 py-3 text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">Status</th>
                  <th className="px-4 py-3 text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {data.scans.map((s) => (
                  <tr key={s.scan_id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-3 font-mono text-primary text-xs">{s.target}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold uppercase ${STATUS_COLORS[s.status] || "text-on-surface-variant"}`}>{s.status}</span>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant text-xs">{new Date(s.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function EmployeeModal({ mode, initial, departments, onClose, onSubmit, busy, error }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isEdit = mode === "edit";
  const field =
    "w-full bg-[#0d1117] border border-outline-variant rounded-lg py-2 px-3 text-sm text-on-surface focus:outline-none focus:border-primary/50";
  const label = "text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1 block";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden border border-outline-variant">
        <div className="p-5 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low/50">
          <h3 className="text-on-surface font-semibold text-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">{isEdit ? "edit" : "person_add"}</span>
            {isEdit ? "Edit employee" : "Add employee"}
          </h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-variant/60 text-on-surface-variant transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <form
          className="p-5 flex flex-col gap-4 overflow-y-auto"
          onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}
        >
          <div>
            <label className={label}>Full name</label>
            <input className={field} required value={form.full_name} onChange={set("full_name")} placeholder="Jane Doe" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Email</label>
              <input className={field} type="email" required disabled={isEdit} value={form.email} onChange={set("email")} placeholder="jane@acme.com" />
              {isEdit && <p className="text-[10px] text-on-surface-variant mt-1">Email can't be changed here.</p>}
            </div>
            <div>
              <label className={label}>Role</label>
              <select className={field} value={form.role} onChange={set("role")}>
                <option value="analyst">Analyst</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Department</label>
              <select className={field} value={form.department_id || ""} onChange={set("department_id")}>
                <option value="">— Unassigned —</option>
                {departments.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Designation</label>
              <input className={field} value={form.designation || ""} onChange={set("designation")} placeholder="SOC Analyst" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Phone</label>
              <input className={field} value={form.phone || ""} onChange={set("phone")} placeholder="+1 555 0100" />
            </div>
            <div>
              <label className={label}>Joining date</label>
              <input className={field} type="date" value={form.joining_date || ""} onChange={set("joining_date")} />
            </div>
          </div>
          {!isEdit && (
            <div>
              <label className={label}>Temporary password</label>
              <input className={field} type="text" required minLength={8} value={form.temp_password} onChange={set("temp_password")} placeholder="At least 8 characters" />
              <p className="text-[10px] text-on-surface-variant mt-1">Share this with the employee; they can change it after first login.</p>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-error text-sm">
              <span className="material-symbols-outlined text-[16px]">error</span>{error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-on-surface-variant hover:bg-surface-variant/60 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="bg-primary text-primary-container px-4 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">{isEdit ? "save" : "add"}</span>
              {busy ? "Saving…" : isEdit ? "Save" : "Add employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const qc = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // { mode, initial, userId }
  const [modalError, setModalError] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.listUsers(),
  });
  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: () => api.listDepartments(),
  });
  const deptName = (id) => departments.find((d) => d.department_id === id)?.name || "—";

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-users"] });

  const toggleMutation = useMutation({
    mutationFn: ({ userId, isActive }) => api.toggleUserActive(userId, isActive),
    onSuccess: invalidate,
  });
  const createMutation = useMutation({
    mutationFn: (payload) => api.createUser(payload),
    onSuccess: () => { invalidate(); setModal(null); setModalError(""); },
    onError: (e) => setModalError(e?.response?.data?.detail || e.message),
  });
  const updateMutation = useMutation({
    mutationFn: ({ userId, payload }) => api.updateUser(userId, payload),
    onSuccess: () => { invalidate(); setModal(null); setModalError(""); },
    onError: (e) => setModalError(e?.response?.data?.detail || e.message),
  });

  const handleSubmit = (form) => {
    setModalError("");
    const common = {
      full_name: form.full_name.trim(),
      role: form.role,
      department_id: form.department_id || null,
      designation: form.designation?.trim() || null,
      phone: form.phone?.trim() || null,
      joining_date: form.joining_date || null,
    };
    if (modal.mode === "create") {
      createMutation.mutate({ ...common, email: form.email.trim(), temp_password: form.temp_password });
    } else {
      updateMutation.mutate({ userId: modal.userId, payload: common });
    }
  };

  const openEdit = (u) => {
    setModalError("");
    setModal({
      mode: "edit",
      userId: u.user_id,
      initial: {
        full_name: u.full_name || "",
        email: u.email || "",
        role: u.role || "analyst",
        department_id: u.department_id || "",
        designation: u.designation || "",
        phone: u.phone || "",
        joining_date: u.joining_date ? u.joining_date.slice(0, 10) : "",
        temp_password: "",
      },
    });
  };

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchSearch =
      !search ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.is_active).length;
  const adminCount = users.filter((u) => u.role === "admin").length;
  const analystCount = users.filter((u) => u.role === "analyst").length;

  return (
    <div className="p-container-padding max-w-7xl mx-auto flex flex-col gap-6">
      {selectedUserId && <UserDetailPanel userId={selectedUserId} onClose={() => setSelectedUserId(null)} />}
      {modal && (
        <EmployeeModal
          mode={modal.mode}
          initial={modal.initial}
          departments={departments}
          onClose={() => { setModal(null); setModalError(""); }}
          onSubmit={handleSubmit}
          busy={createMutation.isPending || updateMutation.isPending}
          error={modalError}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[32px]">badge</span>
            Employees
          </h2>
          <p className="text-on-surface-variant mt-2 font-body-md max-w-2xl">
            Manage the people in your organization — their role, department, and contact details. Every employee is a login account.
          </p>
        </div>
        <button
          onClick={() => { setModalError(""); setModal({ mode: "create", initial: { ...EMPTY_FORM } }); }}
          className="bg-primary text-primary-container px-4 py-2.5 rounded-lg font-bold hover:bg-primary/90 transition-colors flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          Add employee
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Employees", value: totalUsers, icon: "group", color: "text-primary" },
          { label: "Active", value: activeUsers, icon: "check_circle", color: "text-green-400" },
          { label: "Admins", value: adminCount, icon: "shield_person", color: "text-red-400" },
          { label: "Analysts", value: analystCount, icon: "analytics", color: "text-blue-400" },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className="glass-panel rounded-xl p-4 flex items-center gap-3">
            <span className={`material-symbols-outlined text-[24px] ${color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
            <div>
              <div className="text-xl font-bold text-on-surface">{value}</div>
              <div className="text-[11px] text-on-surface-variant">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters + table */}
      <div className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex flex-wrap items-center gap-3 bg-surface-container-high/40">
          <div className="flex gap-2">
            {["ALL", "admin", "analyst"].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors border ${
                  roleFilter === r ? "bg-primary/20 border-primary/50 text-primary" : "bg-surface-variant border-outline-variant text-on-surface-variant hover:bg-surface-variant/80"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="relative ml-auto">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">search</span>
            <input
              className="bg-[#0d1117] border border-outline-variant rounded-lg py-1.5 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-primary/50 w-52"
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <LoadingRow label="Loading employees…" />
        ) : filtered.length === 0 ? (
          <EmptyState glyph="person_search" title="No employees found" description="Add one or try a different filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead className="bg-surface-container-low/60 border-b border-outline-variant">
                <tr>
                  {["Employee", "Role", "Department", "Designation", "Joined", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {filtered.map((u) => (
                  <tr key={u.user_id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {u.full_name?.slice(0, 1)?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <div className="text-on-surface text-sm font-medium">{u.full_name}</div>
                          <div className="text-on-surface-variant text-xs">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full ${ROLE_BADGE[u.role] || ROLE_BADGE.analyst}`}>{u.role}</span>
                    </td>
                    <td className="px-5 py-3.5 text-on-surface-variant text-sm">{deptName(u.department_id)}</td>
                    <td className="px-5 py-3.5 text-on-surface-variant text-sm">{u.designation || "—"}</td>
                    <td className="px-5 py-3.5 text-on-surface-variant text-xs">
                      {u.joining_date ? new Date(u.joining_date).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${u.is_active ? "text-green-400" : "text-on-surface-variant"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? "bg-green-400" : "bg-on-surface-variant"}`} />
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(u)} className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors border border-primary/20">
                          <span className="material-symbols-outlined text-[14px]">edit</span>Edit
                        </button>
                        <button onClick={() => setSelectedUserId(u.user_id)} className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-on-surface-variant bg-surface-variant hover:bg-surface-variant/80 rounded-lg transition-colors border border-outline-variant">
                          <span className="material-symbols-outlined text-[14px]">biotech</span>Scans
                        </button>
                        <button
                          onClick={() => toggleMutation.mutate({ userId: u.user_id, isActive: !u.is_active })}
                          disabled={toggleMutation.isPending}
                          className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg transition-colors border ${
                            u.is_active ? "text-error bg-error/10 hover:bg-error/20 border-error/20" : "text-green-400 bg-green-400/10 hover:bg-green-400/20 border-green-400/20"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">{u.is_active ? "block" : "check_circle"}</span>
                          {u.is_active ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
