import { useEffect, useState } from "react";
import api from "../../services/api";

const FILTERS = [
  ["all", "All Notifications"],
  ["booking", "New Bookings"],
  ["cancellation", "Cancellations"],
  ["reminder", "Check-In / Out Reminders"],
  ["payment", "Payments"],
  ["maintenance", "Maintenance"],
  ["housekeeping", "Housekeeping"],
];

export default function ReceptionNotifications() {
  const [list, setList] = useState([]);
  const [type, setType] = useState("all");

  useEffect(() => {
    api.get("/reception/notifications", { params: { type } }).then((r) => setList(r.data.notifications));
  }, [type]);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Front Desk Alerts &amp; Reminders</div>
          <h2>Notifications</h2>
        </div>
        <span className="tag active">{list.length} Alerts</span>
      </div>

      <div className="tabs">
        {FILTERS.map(([k, label]) => (
          <button key={k} className={"tab " + (type === k ? "active" : "")} onClick={() => setType(k)}>{label}</button>
        ))}
      </div>

      {list.map((n) => (
        <div className="box" key={n._id} style={{ borderLeft: "4px solid var(--gold)" }}>
          <span className={"tag " + (n.type === "cancellation" || n.type === "maintenance" ? "dirty" : n.type === "payment" ? "paid" : "pending")}>{n.type}</span>{" "}
          <b>{n.title}</b>
          <p style={{ margin: "6px 0 2px" }}>{n.message}</p>
          <span className="muted">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</span>
        </div>
      ))}
      {!list.length && <p className="muted">No notifications in this category.</p>}
    </>
  );
}
