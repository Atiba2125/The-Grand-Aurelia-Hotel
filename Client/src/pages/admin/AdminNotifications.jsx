import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const TYPES = [
  ["all", "All Alerts"],
  ["booking", "New Booking Alerts"],
  ["payment", "Payment Notifications"],
  ["staff", "Staff Notifications"],
  ["maintenance", "Maintenance Alerts"],
  ["complaint", "Customer Complaints"],
];

export default function AdminNotifications() {
  const [list, setList] = useState([]);
  const [type, setType] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ type: "staff", title: "", message: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/notifications", { params: { type } }).then((r) => setList(r.data.notifications));
  useEffect(() => { load(); }, [type]);

  const send = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/notifications", form);
      setForm({ type: "staff", title: "", message: "" });
      setShowAdd(false);
      setMsg({ type: "success", text: "Notification created" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const markRead = async (id) => {
    await api.patch(`/admin/notifications/${id}/read`);
    load();
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Alerts, Maintenance &amp; Complaints</div>
          <h2>Notifications Center</h2>
        </div>
        <button className="btn small" onClick={() => setShowAdd(!showAdd)}>+ Create Alert</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {showAdd && (
        <form className="box" onSubmit={send}>
          <h3>Send / Log Notification</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Category
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="booking">Booking Alert</option>
                <option value="payment">Payment Notification</option>
                <option value="staff">Staff Notification</option>
                <option value="maintenance">Maintenance Alert</option>
                <option value="complaint">Customer Complaint</option>
              </select>
            </label>
            <label style={{ flex: 2 }}>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          </div>
          <label>Message<textarea rows="2" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <button className="btn small">Send Alert</button>
        </form>
      )}

      <div className="tabs">
        {TYPES.map(([k, label]) => (
          <button key={k} className={"tab " + (type === k ? "active" : "")} onClick={() => setType(k)}>{label}</button>
        ))}
      </div>

      {list.map((n) => (
        <div className="box row" key={n._id} style={{ borderLeft: n.isRead ? "4px solid #ddd" : "4px solid var(--gold)" }}>
          <div>
            <span className={"tag " + (n.type === "complaint" || n.type === "maintenance" ? "dirty" : n.type === "payment" ? "paid" : "pending")}>{n.type}</span>{" "}
            <b>{n.title}</b>
            <p style={{ margin: "6px 0 2px" }}>{n.message}</p>
            <span className="muted">{new Date(n.createdAt).toLocaleString()}</span>
          </div>
          {!n.isRead && <button className="btn small gray" onClick={() => markRead(n._id)}>Mark Read</button>}
        </div>
      ))}
      {!list.length && <p className="muted">No notifications in this category.</p>}
    </>
  );
}
