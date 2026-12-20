import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const TYPES = [
  ["all", "All Requests"],
  ["customer_request", "Customer Requests"],
  ["room_service", "Room Service"],
  ["laundry", "Laundry"],
  ["maintenance", "Maintenance Complaints"],
];

export default function ReceptionServices() {
  const [requests, setRequests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [form, setForm] = useState({ type: "room_service", guestName: "", roomId: "", roomNumber: "", subject: "", message: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/requests", { params: { type: tab } }).then((r) => setRequests(r.data.requests));
    api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, [tab]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reception/requests", form);
      setMsg({ type: "success", text: "Service request created & forwarded to department" });
      setForm({ type: "room_service", guestName: "", roomId: "", roomNumber: "", subject: "", message: "" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const setStatus = async (id, status) => {
    await api.patch(`/reception/requests/${id}`, { status });
    load();
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Room Service, Laundry &amp; Maintenance</div>
          <h2>Guest Services</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <form className="box" onSubmit={submit}>
        <h3>Create / Forward Guest Service Request</h3>
        <div className="row">
          <label style={{ flex: 1 }}>Service Type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="room_service">Room Service Request</option>
              <option value="laundry">Forward Laundry Request</option>
              <option value="maintenance">Forward Maintenance Complaint</option>
              <option value="customer_request">General Customer Request</option>
            </select>
          </label>
          <label style={{ flex: 1 }}>Guest Name<input placeholder="e.g. Ali Khan" value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} /></label>
          <label style={{ flex: 1 }}>Room Category
            <select value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
              <option value="">Select room...</option>
              {rooms.map((r) => <option key={r._id} value={r._id}>{r.roomName} ({r.hotelId?.name})</option>)}
            </select>
          </label>
          <label style={{ flex: 1 }}>Room #<input placeholder="e.g. 204" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} /></label>
        </div>
        <label>Request Subject<input required placeholder="e.g. Dinner tray / Suit dry clean / Leaking tap" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
        <label>Details / Notes<textarea rows="2" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
        <button className="btn small">Submit &amp; Forward Request</button>
      </form>

      <div className="tabs">
        {TYPES.map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Type</th><th>Guest &amp; Room</th><th>Request Details</th><th>Status</th><th>Track Status</th></tr></thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r._id}>
                <td><span className="tag">{r.type.replace("_", " ")}</span></td>
                <td><b>{r.guestName || "Guest"}</b><br /><span className="muted">{r.roomNumber ? `Room #${r.roomNumber}` : r.roomId?.roomName || "-"}</span></td>
                <td><b>{r.subject}</b><br /><span className="muted">{r.message}</span></td>
                <td><span className={"tag " + (r.status === "resolved" ? "done" : r.status === "in_progress" ? "in_progress" : "pending")}>{r.status.replace("_", " ")}</span></td>
                <td>
                  {r.status === "open" && <button className="btn small" onClick={() => setStatus(r._id, "in_progress")}>In Progress</button>}{" "}
                  {r.status !== "resolved" && <button className="btn small green" onClick={() => setStatus(r._id, "resolved")}>Resolve</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
