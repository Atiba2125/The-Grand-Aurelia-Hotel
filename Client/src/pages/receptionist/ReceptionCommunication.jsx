import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function ReceptionCommunication() {
  const [requests, setRequests] = useState([]);
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [reqForm, setReqForm] = useState({ type: "housekeeping_msg", guestName: "", roomId: "", roomNumber: "", subject: "", message: "" });
  const [notif, setNotif] = useState({ userId: "", title: "", message: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/requests").then((r) => setRequests(r.data.requests));
    api.get("/reception/guests").then((r) => setGuests(r.data.guests));
    api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const sendReq = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reception/requests", reqForm);
      setMsg({ type: "success", text: reqForm.type === "customer_request" ? "Customer request logged" : "Dispatched to department task board" });
      setReqForm({ type: "housekeeping_msg", guestName: "", roomId: "", roomNumber: "", subject: "", message: "" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const sendNotif = async (e) => {
    e.preventDefault();
    try {
      await api.post("/reception/notify-guest", notif);
      setMsg({ type: "success", text: "Notification sent to guest inbox" });
      setNotif({ userId: "", title: "", message: "" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const setStatus = async (id, status) => {
    await api.patch(`/reception/requests/${id}`, { status });
    load();
  };

  const shown = tab === "all" ? requests : requests.filter((r) => r.type === tab);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Guests, Housekeeping &amp; Staff Coordination</div>
          <h2>Communication Hub</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="adm-split" style={{ marginBottom: 26 }}>
        <form className="box" onSubmit={sendReq}>
          <h3>Contact Housekeeping / Staff or Log Guest Request</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Category
              <select value={reqForm.type} onChange={(e) => setReqForm({ ...reqForm, type: e.target.value })}>
                <option value="housekeeping_msg">Contact Housekeeping</option>
                <option value="staff_msg">Contact Staff</option>
                <option value="customer_request">Receive Customer Request</option>
              </select>
            </label>
            <label style={{ flex: 1 }}>Room (optional)
              <select value={reqForm.roomId} onChange={(e) => setReqForm({ ...reqForm, roomId: e.target.value })}>
                <option value="">General</option>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Room #<input placeholder="e.g. 204" value={reqForm.roomNumber} onChange={(e) => setReqForm({ ...reqForm, roomNumber: e.target.value })} /></label>
          </div>
          <label>Subject<input required placeholder="e.g. Clean Room 204 urgently / Fix TV remote" value={reqForm.subject} onChange={(e) => setReqForm({ ...reqForm, subject: e.target.value })} /></label>
          <label>Message / Details<textarea rows="2" value={reqForm.message} onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })} /></label>
          <button className="btn small">Send Message / Log Request</button>
        </form>

        <form className="box" onSubmit={sendNotif}>
          <h3>Send Guest Notification</h3>
          <label>Select Guest
            <select required value={notif.userId} onChange={(e) => setNotif({ ...notif, userId: e.target.value })}>
              <option value="">Choose guest...</option>
              {guests.map((g) => <option key={g._id} value={g._id}>{g.name} ({g.email})</option>)}
            </select>
          </label>
          <label>Notification Title<input required placeholder="e.g. Room Ready / Airport Shuttle" value={notif.title} onChange={(e) => setNotif({ ...notif, title: e.target.value })} /></label>
          <label>Message<textarea rows="3" required placeholder="Write message for the guest..." value={notif.message} onChange={(e) => setNotif({ ...notif, message: e.target.value })} /></label>
          <button className="btn small primary">Send Notification</button>
        </form>
      </div>

      <div className="tabs">
        {[["all", "All Messages"], ["customer_request", "Customer Requests"], ["housekeeping_msg", "Housekeeping"], ["staff_msg", "Staff"], ["room_change", "Room Changes"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Type</th><th>Subject &amp; Message</th><th>Room</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r._id}>
                <td><span className="tag">{r.type.replace("_", " ")}</span></td>
                <td><b>{r.subject}</b><br /><span className="muted">{r.message}</span></td>
                <td>{r.roomNumber ? `Room ${r.roomNumber}` : r.roomId?.roomName || "-"}</td>
                <td><span className={"tag " + (r.status === "resolved" ? "done" : r.status === "in_progress" ? "in_progress" : "pending")}>{r.status}</span></td>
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
