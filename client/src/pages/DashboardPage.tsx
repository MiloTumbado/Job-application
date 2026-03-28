import { FormEvent, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, Legend } from "recharts";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Application, DashboardStats, Status } from "../types";

const statusTabs: Array<{ label: string; value: Status | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Applied", value: "APPLIED" },
  { label: "Interview", value: "INTERVIEW" },
  { label: "Offer", value: "OFFER" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Withdrawn", value: "WITHDRAWN" }
];

const statusPillClass: Record<Status, string> = {
  APPLIED: "pill applied",
  INTERVIEW: "pill interview",
  OFFER: "pill offer",
  REJECTED: "pill rejected",
  WITHDRAWN: "pill withdrawn"
};

const initialForm = {
  company: "",
  role: "",
  platform: "",
  status: "APPLIED" as Status,
  appliedAt: new Date().toISOString().slice(0, 10),
  followUpAt: "",
  firstContactAt: "",
  notes: "",
  link: ""
};

const pieColors = ["#0b7285", "#2f6b2f", "#1f67ad", "#916018", "#9c36b5", "#f08c00", "#495057"];

function toInputDate(value?: string | null) {
  if (!value) {
    return "";
  }
  return new Date(value).toISOString().slice(0, 10);
}

function isFollowUpOverdue(app: Application) {
  if (!app.followUpAt) {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const followUpDate = new Date(app.followUpAt);
  followUpDate.setHours(0, 0, 0, 0);
  return followUpDate < today && (app.status === "APPLIED" || app.status === "INTERVIEW");
}

function csvEscape(value: unknown) {
  const stringValue = String(value ?? "");
  const escaped = stringValue.replace(/"/g, '""');
  return `"${escaped}"`;
}

function toSafeHttpUrl(value?: string | null) {
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const [apps, setApps] = useState<Application[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statusFilter, setStatusFilter] = useState<Status | "ALL">("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);

  async function loadData() {
    const [appsRes, statsRes] = await Promise.all([
      api.get<Application[]>("/applications", { params: { status: statusFilter } }),
      api.get<DashboardStats>("/dashboard/stats")
    ]);
    setApps(appsRes.data);
    setStats(statsRes.data);
  }

  useEffect(() => {
    void loadData();
  }, [statusFilter]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const payload = {
      ...form,
      followUpAt: form.followUpAt || null,
      firstContactAt: form.firstContactAt || null,
      link: form.link || null,
      notes: form.notes || null,
      platform: form.platform || null
    };

    if (editingId) {
      await api.patch(`/applications/${editingId}`, payload);
    } else {
      await api.post("/applications", payload);
    }

    setForm(initialForm);
    setShowForm(false);
    setEditingId(null);
    await loadData();
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm("Are you sure you want to delete this application?");
    if (!confirmed) {
      return;
    }
    await api.delete(`/applications/${id}`);
    await loadData();
  }

  function handleEdit(app: Application) {
    setEditingId(app.id);
    setForm({
      company: app.company,
      role: app.role,
      platform: app.platform ?? "",
      status: app.status,
      appliedAt: toInputDate(app.appliedAt),
      followUpAt: toInputDate(app.followUpAt),
      firstContactAt: toInputDate(app.firstContactAt),
      notes: app.notes ?? "",
      link: app.link ?? ""
    });
    setShowForm(true);
  }

  async function exportCsv() {
    const response = await api.get<Application[]>("/applications", { params: { status: "ALL" } });
    const rows = response.data;
    const headers = ["Company", "Role", "Status", "Platform", "AppliedAt", "FollowUpAt", "FirstContactAt", "Notes", "Link"];
    const body = rows.map((app) =>
      [
        app.company,
        app.role,
        app.status,
        app.platform ?? "",
        app.appliedAt,
        app.followUpAt ?? "",
        app.firstContactAt ?? "",
        app.notes ?? "",
        app.link ?? ""
      ]
        .map(csvEscape)
        .join(",")
    );

    const csvContent = [headers.join(","), ...body].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const sortedApps = useMemo(() => {
    return [...apps].sort((a, b) => +new Date(b.appliedAt) - +new Date(a.appliedAt));
  }, [apps]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <h1>Job tracker</h1>
          <p>{user?.name}, aquí tienes tu pipeline actualizado.</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={logout}>Cerrar sesión</button>
          <button className="secondary" onClick={exportCsv}>Export CSV</button>
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cerrar" : "+ Add application"}</button>
        </div>
      </header>

      {showForm ? (
        <section className="panel form-panel">
          <h2>{editingId ? "Editar aplicación" : "Nueva aplicación"}</h2>
          <form onSubmit={handleCreate} className="grid-form">
            <input placeholder="Company" value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} required />
            <input placeholder="Role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} required />
            <input placeholder="Platform" value={form.platform} onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))} />
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Status }))}>
              <option value="APPLIED">Applied</option>
              <option value="INTERVIEW">Interview</option>
              <option value="OFFER">Offer</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>
            <input type="date" value={form.appliedAt} onChange={(e) => setForm((f) => ({ ...f, appliedAt: e.target.value }))} required />
            <input type="date" value={form.followUpAt} onChange={(e) => setForm((f) => ({ ...f, followUpAt: e.target.value }))} />
            <input type="date" value={form.firstContactAt} onChange={(e) => setForm((f) => ({ ...f, firstContactAt: e.target.value }))} />
            <input placeholder="Link" value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} />
            <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            <button type="submit">{editingId ? "Guardar cambios" : "Guardar"}</button>
          </form>
        </section>
      ) : null}

      <section className="stats-grid">
        <article className="stat-card"><span>Total</span><strong>{stats?.total ?? 0}</strong></article>
        <article className="stat-card"><span>In progress</span><strong className="blue">{stats?.inProgress ?? 0}</strong></article>
        <article className="stat-card"><span>Interviews</span><strong className="green">{stats?.interviews ?? 0}</strong></article>
        <article className="stat-card"><span>Offers</span><strong className="amber">{stats?.offers ?? 0}</strong></article>
        <article className="stat-card"><span>Response rate</span><strong>{stats?.responseRate ?? 0}%</strong></article>
        <article className="stat-card"><span>Avg response time</span><strong>{stats?.avgResponseDays != null ? `${stats.avgResponseDays}d` : "-"}</strong></article>
      </section>

      <section className="panel chart-panel">
        <h2>Dashboard charts</h2>
        <div className="charts-grid">
          <div className="chart-wrap">
            <h3>Applications over time</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stats?.monthly ?? []}>
                <CartesianGrid strokeDasharray="2 6" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0b7285" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-wrap">
            <h3>Responses by platform</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={stats?.platformResponses ?? []} dataKey="count" nameKey="platform" outerRadius={95} label>
                  {(stats?.platformResponses ?? []).map((entry, index) => (
                    <Cell key={entry.platform} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="tabs">
        {statusTabs.map((tab) => (
          <button key={tab.value} className={statusFilter === tab.value ? "tab active" : "tab"} onClick={() => setStatusFilter(tab.value)}>
            {tab.label}
          </button>
        ))}
      </section>

      <section className="panel table-panel">
        <div className="table-head row">
          <span>Company / Role</span>
          <span>Status</span>
          <span>Platform</span>
          <span>Applied</span>
          <span>Follow-up</span>
          <span>Vacancy</span>
          <span>Notes</span>
          <span>Actions</span>
        </div>
        {sortedApps.map((app) => {
          const safeUrl = toSafeHttpUrl(app.link);

          return (
            <article key={app.id} className="row table-row">
              <div>
                <strong>{app.company}</strong>
                <p>{app.role}</p>
              </div>
              <div><span className={statusPillClass[app.status]}>{app.status.toLowerCase()}</span></div>
              <div>{app.platform || "-"}</div>
              <div>{format(new Date(app.appliedAt), "MMM dd")}</div>
              <div>
                {app.followUpAt ? (
                  <>
                    <span>{format(new Date(app.followUpAt), "MMM dd")}</span>
                    {isFollowUpOverdue(app) ? <span className="overdue">Overdue</span> : null}
                  </>
                ) : (
                  "-"
                )}
              </div>
              <div>
                {safeUrl ? (
                  <a href={safeUrl} target="_blank" rel="noreferrer" className="job-link">
                    Open
                  </a>
                ) : (
                  "-"
                )}
              </div>
              <div>{app.notes || "-"}</div>
              <div className="actions-cell">
                <button className="small secondary" onClick={() => handleEdit(app)}>Edit</button>
                <button className="small danger" onClick={() => handleDelete(app.id)}>Delete</button>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
