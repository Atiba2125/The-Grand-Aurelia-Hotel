import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function AdminHousekeeping() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("rooms");
  const [task, setTask] = useState({ title: "", roomId: "", description: "", priority: "high", assignedRole: "housekeeping" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/housekeeping-overview").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const inspect = async (id, body, text) => {
    await api.patch(`/admin/rooms/${id}/inspect`, body);
    setMsg({ type: "success", text });
    load();
  };

  const assignCleaning = async (e) => {
    e.preventDefault();
    try {
      await api.post("/tasks", task);
      setTask({ title: "", roomId: "", description: "", priority: "high", assignedRole: "housekeeping" });
      setMsg({ type: "success", text: "Cleaning task assigned to housekeeping" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const resolveMaintenance = async (id, status) => {
    await api.patch(`/reception/requests/${id}`, { status });
    setMsg({ type: "success", text: `Maintenance request marked ${status}` });
    load();
  };

  if (!data) return <p>Loading housekeeping management...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Cleaning, Inspections &amp; Maintenance</div>
          <h2>Housekeeping Management</h2>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Housekeeping Staff</span><b>{data.staff.length}</b></div>
        <div className="kpi"><span>Rooms Clean</span><b>{data.rooms.filter((r) => r.cleaningStatus === "clean").length}</b></div>
        <div className="kpi"><span>Pending Inspections</span><b>{data.rooms.filter((r) => r.inspectionStatus === "pending").length}</b></div>
        <div className="kpi"><span>Maintenance Alerts</span><b>{data.maintenance.filter((m) => m.status !== "resolved").length}</b></div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["rooms", "Cleaning & Room Inspections"], ["tasks", "Assign Cleaning Tasks"], ["staff", "Housekeeping Staff"], ["maintenance", "Maintenance Requests"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {tab === "rooms" && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Room</th><th>Cleaning Status</th><th>Inspection</th><th>Note</th><th>Approve Inspection</th></tr></thead>
            <tbody>
              {data.rooms.map((r) => (
                <tr key={r._id}>
                  <td><b>{r.roomName}</b><br /><span className="muted">{r.hotelId?.name}</span></td>
                  <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span></td>
                  <td><span className={"tag " + (r.inspectionStatus === "approved" ? "approved" : r.inspectionStatus === "needs_reclean" ? "dirty" : "pending")}>{r.inspectionStatus || "pending"}</span></td>
                  <td className="muted">{r.housekeepingNote || "-"}</td>
                  <td>
                    <button className="btn small green" onClick={() => inspect(r._id, { inspectionStatus: "approved", cleaningStatus: "clean" }, `Approved ${r.roomName}`)}>Approve</button>{" "}
                    <button className="btn small red" onClick={() => inspect(r._id, { inspectionStatus: "needs_reclean" }, `Sent ${r.roomName} for re-cleaning`)}>Re-Clean</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "tasks" && (
        <>
          <form className="box" onSubmit={assignCleaning}>
            <h3>Assign Cleaning Task</h3>
            <div className="row">
              <label style={{ flex: 2 }}>Task Title<input required value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} placeholder="e.g. Deep Sanitize Suite 301" /></label>
              <label style={{ flex: 1 }}>Room
                <select value={task.roomId} onChange={(e) => setTask({ ...task, roomId: e.target.value })}>
                  <option value="">Select room...</option>
                  {data.rooms.map((r) => <option key={r._id} value={r._id}>{r.roomName} ({r.hotelId?.name})</option>)}
                </select>
              </label>
              <label style={{ flex: 1 }}>Priority
                <select value={task.priority} onChange={(e) => setTask({ ...task, priority: e.target.value })}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </label>
            </div>
            <label>Instructions<input value={task.description} onChange={(e) => setTask({ ...task, description: e.target.value })} /></label>
            <button className="btn small">Assign Cleaning Task</button>
          </form>

          <table>
            <thead><tr><th>Cleaning Task</th><th>Room</th><th>Priority</th><th>Status</th></tr></thead>
            <tbody>
              {data.tasks.map((t) => (
                <tr key={t._id}>
                  <td><b>{t.title}</b><br /><span className="muted">{t.description}</span></td>
                  <td>{t.roomId?.roomName || "-"}</td>
                  <td><span className={"tag " + t.priority}>{t.priority}</span></td>
                  <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === "staff" && (
        <table>
          <thead><tr><th>Name</th><th>Email / Phone</th><th>Shift</th><th>Attendance</th><th>Status</th></tr></thead>
          <tbody>
            {data.staff.map((u) => (
              <tr key={u._id}>
                <td><b>{u.name}</b></td>
                <td>{u.email}<br /><span className="muted">{u.phone}</span></td>
                <td>{u.shift || "Morning"}</td>
                <td><span className="tag active">{u.attendanceStatus || "present"}</span></td>
                <td><span className={"tag " + u.accountStatus}>{u.accountStatus}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "maintenance" && (
        <table>
          <thead><tr><th>Request</th><th>Room</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {data.maintenance.map((m) => (
              <tr key={m._id}>
                <td><b>{m.subject}</b><br /><span className="muted">{m.message}</span></td>
                <td>{m.roomNumber ? `Room ${m.roomNumber}` : m.roomId?.roomName || "-"}</td>
                <td><span className={"tag " + (m.status === "resolved" ? "done" : "pending")}>{m.status}</span></td>
                <td>
                  {m.status !== "resolved" && <button className="btn small green" onClick={() => resolveMaintenance(m._id, "resolved")}>Mark Resolved</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
