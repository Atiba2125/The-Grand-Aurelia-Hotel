import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import api from "../../services/api";

const ROLES = [
  ["all", "All Roles"],
  ["admin", "Admin"],
  ["receptionist", "Receptionist"],
  ["staff", "Staff"],
  ["housekeeping", "Housekeeping"],
  ["customer", "Customer"],
];

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [role, setRole] = useState("all");
  const [q, setQ] = useState("");

  const load = () => api.get("/admin/logs", { params: { role } }).then((r) => setLogs(r.data.logs));
  useEffect(() => { load(); }, [role]);

  const shown = q
    ? logs.filter((l) => `${l.actorName} ${l.actorRole} ${l.module} ${l.action} ${l.details}`.toLowerCase().includes(q.toLowerCase()))
    : logs;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Complete Multi-Role Audit Trail</div>
          <h2>Activity Logs</h2>
        </div>
        <button className="btn small gray icon-btn" onClick={load}><RefreshCw size={14} /> Refresh ({shown.length})</button>
      </div>

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 360 }} placeholder="Search by user name, role, module or action..." value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted">Tracks Admin, Receptionist, Staff, Housekeeping &amp; Customer actions</span>
      </div>

      <div className="tabs">
        {ROLES.map(([k, label]) => (
          <button key={k} className={"tab " + (role === k ? "active" : "")} onClick={() => setRole(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Role</th><th>Module</th><th>Action</th><th>Details</th><th>Date &amp; Time</th></tr></thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l._id}>
                <td><b>{l.actorName || "System"}</b></td>
                <td><span className={"tag " + (l.actorRole === "admin" ? "approved" : l.actorRole === "customer" ? "active" : "pending")}>{l.actorRole || "admin"}</span></td>
                <td><span className="tag">{l.module}</span></td>
                <td><b>{l.action}</b></td>
                <td className="muted">{l.details || "-"}</td>
                <td className="muted">{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="muted" style={{ marginTop: 12 }}>No activity logs recorded yet.</p>}
      </div>
    </>
  );
}
