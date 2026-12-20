import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const CATEGORIES = ["Furniture / Equipment", "Plumbing Issue", "Electrical / AC", "Door / Lock", "Other"];

export default function HKMaintenance() {
  const [requests, setRequests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [form, setForm] = useState({ roomId: "", roomNumber: "", category: "Furniture / Equipment", subject: "", message: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/hk/maintenance").then((r) => setRequests(r.data.requests));
    api.get("/hk/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/hk/maintenance", form);
      setForm({ roomId: "", roomNumber: "", category: "Furniture / Equipment", subject: "", message: "" });
      setMsg({ type: "success", text: "Maintenance request submitted & sent to Maintenance Staff" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = tab === "all" ? requests : tab === "completed" ? requests.filter((r) => r.status === "resolved") : requests.filter((r) => r.status !== "resolved");

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Damaged Equipment, Plumbing &amp; Electrical</div>
          <h2>Maintenance Requests</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <form className="box" onSubmit={submit}>
        <h3>Report Maintenance Issue</h3>
        <div className="row">
          <label style={{ flex: 1 }}>Room
            <select value={form.roomId} onChange={(e) => {
              const rm = rooms.find((x) => x._id === e.target.value);
              setForm({ ...form, roomId: e.target.value, roomNumber: rm?.roomNumber || "" });
            }}>
              <option value="">Select room...</option>
              {rooms.map((r) => <option key={r._id} value={r._id}>Room #{r.roomNumber || "-"} — {r.roomName}</option>)}
            </select>
          </label>
          <label style={{ flex: 1 }}>Issue Category
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label style={{ flex: 2 }}>Issue Summary<input required placeholder="e.g. Leaking bathroom faucet / Broken bedside lamp" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
        </div>
        <label>Details<textarea rows="2" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Describe the damage or technical issue..." /></label>
        <button className="btn small">Submit Maintenance Request</button>
      </form>

      <div className="tabs">
        <button className={"tab " + (tab === "all" ? "active" : "")} onClick={() => setTab("all")}>All ({requests.length})</button>
        <button className={"tab " + (tab === "active" ? "active" : "")} onClick={() => setTab("active")}>Open / In Progress</button>
        <button className={"tab " + (tab === "completed" ? "active" : "")} onClick={() => setTab("completed")}>Completed Work</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Category</th><th>Issue Details</th><th>Status</th><th>Reported</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td><b>{r.roomNumber ? `Room #${r.roomNumber}` : r.roomId?.roomName || "-"}</b></td>
                <td><span className="tag">{r.category || "Maintenance"}</span></td>
                <td><b>{r.subject}</b><br /><span className="muted">{r.message}</span></td>
                <td><span className={"tag " + (r.status === "resolved" ? "done" : r.status === "in_progress" ? "in_progress" : "dirty")}>{r.status === "resolved" ? "Completed" : r.status.replace("_", " ")}</span></td>
                <td className="muted">{new Date(r.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
