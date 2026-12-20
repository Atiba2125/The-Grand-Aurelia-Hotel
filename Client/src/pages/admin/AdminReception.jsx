import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

export default function AdminReception() {
  const [data, setData] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", shift: "Morning", department: "Front Office", role: "receptionist" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/reception-overview").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const addRec = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/users", form);
      setShowAdd(false);
      setForm({ name: "", email: "", phone: "", password: "", shift: "Morning", department: "Front Office", role: "receptionist" });
      setMsg({ type: "success", text: "Receptionist added" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const toggleStatus = async (u) => {
    const status = u.accountStatus === "active" ? "suspended" : "active";
    await api.patch(`/admin/users/${u._id}/status`, { status });
    load();
  };

  if (!data) return <p>Loading reception management...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Front Desk Monitoring</div>
          <h2>Reception Management</h2>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn small" onClick={() => setShowAdd(!showAdd)}>+ Add Receptionist</button>
          <Link to="/receptionist" className="btn small primary">Open Front Desk Console</Link>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {showAdd && (
        <form className="box" onSubmit={addRec}>
          <h3>Add New Receptionist</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Password<PasswordInput required minLength="6" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Shift
              <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                <option>Morning</option><option>Evening</option><option>Night</option>
              </select>
            </label>
          </div>
          <button className="btn small">Save Receptionist</button>
        </form>
      )}

      <div className="box">
        <h3>Receptionists ({data.receptionists.length})</h3>
        <table>
          <thead><tr><th>Name</th><th>Email / Phone</th><th>Shift</th><th>Attendance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {data.receptionists.map((u) => (
              <tr key={u._id}>
                <td><b>{u.name}</b></td>
                <td>{u.email}<br /><span className="muted">{u.phone}</span></td>
                <td>{u.shift || "Morning"}</td>
                <td><span className="tag active">{u.attendanceStatus || "present"}</span></td>
                <td><span className={"tag " + u.accountStatus}>{u.accountStatus}</span></td>
                <td><button className={"btn small " + (u.accountStatus === "active" ? "red" : "green")} onClick={() => toggleStatus(u)}>{u.accountStatus === "active" ? "Block" : "Activate"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="adm-split">
        <div className="box">
          <h3>Check-ins &amp; Check-outs</h3>
          <table>
            <thead><tr><th>Ref</th><th>Guest</th><th>Room</th><th>Status</th></tr></thead>
            <tbody>
              {data.bookings.map((b) => (
                <tr key={b._id}>
                  <td><b>{b.bookingReference}</b></td>
                  <td>{b.guestDetails?.name}</td>
                  <td>{b.roomId?.roomName} {b.assignedRoomNumber && `(#${b.assignedRoomNumber})`}</td>
                  <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="box">
          <h3>Front Desk Activities</h3>
          {data.logs.map((l) => (
            <div className="act-item" key={l._id}>
              <div><b>{l.actorName}</b> — {l.action}</div>
              <div className="muted">{l.details} • {new Date(l.createdAt).toLocaleString()}</div>
            </div>
          ))}
          {!data.logs.length && <p className="muted">No front desk activity yet.</p>}
        </div>
      </div>
    </>
  );
}
