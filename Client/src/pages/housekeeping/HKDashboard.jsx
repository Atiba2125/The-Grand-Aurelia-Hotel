import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function HKDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/hk/overview").then((r) => setData(r.data));
  }, []);

  if (!data) return <p>Loading housekeeping dashboard...</p>;
  const s = data.stats;

  const kpis = [
    ["Total Assigned Rooms", s.totalAssignedRooms],
    ["Pending Cleaning Tasks", s.pendingTasks],
    ["In-Progress Tasks", s.inProgressTasks],
    ["Completed Tasks", s.completedTasks],
    ["Waiting for Inspection", s.waitingInspection],
    ["Urgent Cleaning Requests", s.urgentRequests],
  ];

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Housekeeping</div>
          <h2>Housekeeping Dashboard</h2>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/housekeeping/tasks" className="btn small">View Cleaning Tasks</Link>
          <Link to="/housekeeping/inspection" className="btn small primary">Room Inspection</Link>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map(([label, val]) => (
          <div className="kpi" key={label}>
            <span>{label}</span>
            <b>{val}</b>
          </div>
        ))}
      </div>

      <div className="adm-split">
        <div className="box">
          <div className="row" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Urgent Cleaning Requests</h3>
            <Link to="/housekeeping/tasks" style={{ color: "var(--gold)", fontSize: 14 }}>All Tasks →</Link>
          </div>
          {data.urgentTasks.length ? (
            <table>
              <thead><tr><th>Task</th><th>Room</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {data.urgentTasks.map((t) => (
                  <tr key={t._id}>
                    <td><b>{t.title}</b><br /><span className="muted">{t.description}</span></td>
                    <td>#{t.roomId?.roomNumber || "-"} {t.roomId?.roomName}</td>
                    <td><span className="tag high">Urgent</span></td>
                    <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No urgent cleaning tasks right now.</p>}
        </div>

        <div className="box">
          <div className="row" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0 }}>Rooms Requiring Cleaning</h3>
            <Link to="/housekeeping/rooms" style={{ color: "var(--gold)", fontSize: 14 }}>All Rooms →</Link>
          </div>
          {data.needsCleaning.length ? (
            <table>
              <thead><tr><th>Room #</th><th>Category</th><th>Status</th></tr></thead>
              <tbody>
                {data.needsCleaning.map((r) => (
                  <tr key={r._id}>
                    <td><b>#{r.roomNumber || "-"}</b> {r.roomName}</td>
                    <td>{r.roomType}</td>
                    <td><span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">All rooms are clean!</p>}
        </div>
      </div>
    </>
  );
}
