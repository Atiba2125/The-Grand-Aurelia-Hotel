import { useEffect, useState } from "react";
import api from "../../services/api";

const FILTERS = [
  ["all", "All"],
  ["booking", "Booking Confirmations"],
  ["payment", "Payments"],
  ["cancellation", "Cancellations"],
  ["reminder", "Check-In Reminders"],
  ["offer", "Special Offers"],
];

export default function CustomerNotifications() {
  const [list, setList] = useState([]);
  const [type, setType] = useState("all");

  const load = () => api.get("/customer/notifications", { params: { type } }).then((r) => setList(r.data.notifications));
  useEffect(() => { load(); }, [type]);

  const readAll = async () => {
    await api.patch("/notifications/read-all");
    load();
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Stay Updates &amp; Exclusive Offers</div>
          <h2>Notifications</h2>
        </div>
        <button className="btn small gray" onClick={readAll}>Mark All Read</button>
      </div>

      <div className="tabs">
        {FILTERS.map(([k, label]) => (
          <button key={k} className={"tab " + (type === k ? "active" : "")} onClick={() => setType(k)}>{label}</button>
        ))}
      </div>

      {list.map((n) => (
        <div className="box" key={n._id} style={{ borderLeft: n.isRead ? "4px solid #ddd" : "4px solid var(--gold)" }}>
          <span className={"tag " + (n.type === "cancellation" ? "dirty" : n.type === "payment" ? "paid" : n.type === "offer" ? "active" : "pending")}>{n.type}</span>{" "}
          <b>{n.title}</b>
          <p style={{ margin: "6px 0 2px" }}>{n.message}</p>
          <span className="muted">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</span>
        </div>
      ))}
      {!list.length && <p className="muted">No notifications in this category.</p>}
    </>
  );
}
