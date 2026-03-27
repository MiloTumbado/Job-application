import { FormEvent, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
  notes: "",
  link: ""
};

export function DashboardPage() {
  const { user, logout } = useAuth();
  const [apps, setApps] = useState<Application[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statusFilter, setStatusFilter] = useState<Status | "ALL">("ALL");
  const [showForm, setShowForm] = useState(false);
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
    await api.post("/applications", form);
    setForm(initialForm);
    setShowForm(false);
    await loadData();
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
          <button onClick={() => setShowForm((v) => !v)}>{showForm ? "Cerrar" : "+ Add application"}</button>
        </div>
      </header>

      {showForm ? (
        <section className="panel form-panel">
          <h2>Nueva aplicación</h2>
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
            <input placeholder="Link" value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} />
            <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            <button type="submit">Guardar</button>
          </form>
        </section>
      ) : null}

      <section className="stats-grid">
        <article className="stat-card"><span>Total</span><strong>{stats?.total ?? 0}</strong></article>
        <article className="stat-card"><span>In progress</span><strong className="blue">{stats?.inProgress ?? 0}</strong></article>
        <article className="stat-card"><span>Interviews</span><strong className="green">{stats?.interviews ?? 0}</strong></article>
        <article className="stat-card"><span>Offers</span><strong className="amber">{stats?.offers ?? 0}</strong></article>
      </section>

      <section className="panel chart-panel">
        <h2>Applications over time</h2>
        <div className="chart-wrap">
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
          <span>Notes</span>
        </div>
        {sortedApps.map((app) => (
          <article key={app.id} className="row table-row">
            <div>
              <strong>{app.company}</strong>
              <p>{app.role}</p>
            </div>
            <div><span className={statusPillClass[app.status]}>{app.status.toLowerCase()}</span></div>
            <div>{app.platform || "-"}</div>
            <div>{format(new Date(app.appliedAt), "MMM dd")}</div>
            <div>{app.notes || "-"}</div>
          </article>
        ))}
      </section>
    </main>
  );
}
