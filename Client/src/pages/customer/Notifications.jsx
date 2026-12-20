import { useEffect, useState } from "react";
import api from "../../services/api";

export default function Notifications() {
  const [list, setList] = useState([]);
  const load = () => api.get("/notifications").then((r) => setList(r.data.notifications));
  useEffect(() => { load(); }, []);

  const readAll = async () => {
    await api.patch("/notifications/read-all");
    load();
  };

  return (
    <>
      <div className="row">
        <h2>Notifications</h2>
        <button className="btn small gray" onClick={readAll}>Mark all as read</button>
      </div>
      {list.map((n) => (
        <div className="box" key={n._id} style={{ borderLeft: n.isRead ? "4px solid #ddd" : "4px solid #f2c14e" }}>
          <b>{n.title}</b>
          <p>{n.message}</p>
          <span className="muted">{new Date(n.createdAt).toLocaleString()}</span>
        </div>
      ))}
      {!list.length && <p className="muted">No notifications.</p>}
    </>
  );
}
