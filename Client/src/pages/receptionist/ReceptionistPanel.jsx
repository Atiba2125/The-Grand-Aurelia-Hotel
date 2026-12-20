import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function ReceptionistPanel() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("all");
  const [msg, setMsg] = useState("");

  const load = () => api.get("/reception/dashboard").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const update = async (id, body, label) => {
    try {
      await api.patch(`/reception/bookings/${id}/status`, body);
      setMsg(label);
      load();
    } catch (err) { setMsg(errMsg(err)); }
  };

  if (!data) return <p>Loading front desk...</p>;

  const shown = tab === "all" ? data.bookings : data.bookings.filter((b) => b.bookingStatus === tab);

  return (
    <>
      <div className="panel-head">
        <div>
          <div className="section-subtitle">Front Desk Operations</div>
          <h2>Receptionist Panel</h2>
        </div>
        <Link to="/hotels" className="btn small">Browse Rooms</Link>
      </div>

      <div className="stats">
        <div className="stat"><b>{data.stats.confirmed}</b>Arrivals (Confirmed)</div>
        <div className="stat"><b>{data.stats.checkedIn}</b>Checked-In Guests</div>
        <div className="stat"><b>{data.stats.completed}</b>Checked-Out</div>
        <div className="stat"><b>{data.stats.cleanRooms}</b>Clean Rooms Ready</div>
      </div>

      {msg && <div className="success">{msg}</div>}

      <div className="tabs">
        {[["all", "All Reservations"], ["confirmed", "Arrivals"], ["checked_in", "Checked In"], ["completed", "Completed"], ["cancelled", "Cancelled"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap" style={{ marginBottom: 40 }}>
        <table>
          <thead>
            <tr><th>Ref</th><th>Guest</th><th>Hotel &amp; Room</th><th>Dates</th><th>Total</th><th>Status</th><th>Payment</th><th>Front Desk Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b._id}>
                <td><Link to={`/bookings/${b._id}`} style={{ color: "var(--gold)", fontWeight: 600 }}>{b.bookingReference}</Link></td>
                <td><b>{b.guestDetails?.name}</b><br /><span className="muted">{b.guestDetails?.phone || b.guestDetails?.email}</span></td>
                <td>{b.hotelId?.name}<br /><span className="muted">{b.roomId?.roomName} × {b.roomsBooked}</span></td>
                <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                <td>${b.totalAmount}</td>
                <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                <td><span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {b.bookingStatus === "confirmed" && (
                      <button className="btn small" onClick={() => update(b._id, { bookingStatus: "checked_in" }, `Checked in ${b.bookingReference}`)}>Check-In</button>
                    )}
                    {b.bookingStatus === "checked_in" && (
                      <button className="btn small green" onClick={() => update(b._id, { bookingStatus: "completed" }, `Checked out ${b.bookingReference} (Room marked dirty)`)}>Check-Out</button>
                    )}
                    {b.paymentStatus === "pending" && b.bookingStatus !== "cancelled" && (
                      <button className="btn small primary" onClick={() => update(b._id, { paymentStatus: "paid" }, `Payment received for ${b.bookingReference}`)}>Mark Paid</button>
                    )}
                    {["pending", "confirmed"].includes(b.bookingStatus) && (
                      <button className="btn small red" onClick={() => confirm("Cancel reservation?") && update(b._id, { bookingStatus: "cancelled" }, `Cancelled ${b.bookingReference}`)}>Cancel</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="muted" style={{ marginTop: 12 }}>No reservations in this view.</p>}
      </div>

      <h3>Room Readiness Overview</h3>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {data.rooms.map((r) => (
          <div className="box" key={r._id} style={{ marginBottom: 0 }}>
            <b>{r.roomName}</b>
            <p className="muted">{r.hotelId?.name}</p>
            <span className={"tag " + r.cleaningStatus}>{r.cleaningStatus}</span>
            {r.housekeepingNote && <p className="muted" style={{ marginTop: 6 }}>{r.housekeepingNote}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
