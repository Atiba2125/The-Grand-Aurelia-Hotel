import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";
import { today } from "../../components/hotel/SearchBar";

const emptyNew = { roomId: "", checkIn: today(0), checkOut: today(2), guests: 2, roomsBooked: 1, guestName: "", guestEmail: "", guestPhone: "", assignedRoomNumber: "", paymentMethod: "cash_on_arrival" };

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState("all");
  const [creating, setCreating] = useState(null);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/admin/bookings").then((r) => setBookings(r.data.bookings));
    api.get("/admin/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/admin/bookings", creating);
      setMsg({ type: "success", text: `Booking created: ${res.data.booking.bookingReference}` });
      setCreating(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const quickUpdate = async (id, body, label) => {
    try {
      await api.patch(`/admin/bookings/${id}`, body);
      setMsg({ type: "success", text: label });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/admin/bookings/${editing._id}`, editing);
      setMsg({ type: "success", text: "Booking updated & room assigned" });
      setEditing(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = tab === "all"
    ? bookings
    : tab === "refunds"
      ? bookings.filter((b) => b.refundStatus && b.refundStatus !== "none")
      : bookings.filter((b) => b.bookingStatus === tab);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Reservations, Room Assignment &amp; History</div>
          <h2>Booking Management</h2>
        </div>
        <button className="btn small" onClick={() => { setCreating({ ...emptyNew, roomId: rooms[0]?._id || "" }); setEditing(null); }}>+ Create New Booking</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {creating && (
        <form className="box" onSubmit={create}>
          <h3>Create New Booking</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Room
              <select required value={creating.roomId} onChange={(e) => setCreating({ ...creating, roomId: e.target.value })}>
                <option value="">Choose room...</option>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} (PKR {r.pricePerNight.toLocaleString()}/night)</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Assign Room #<input placeholder="e.g. 205" value={creating.assignedRoomNumber} onChange={(e) => setCreating({ ...creating, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Payment
              <select value={creating.paymentMethod} onChange={(e) => setCreating({ ...creating, paymentMethod: e.target.value })}>
                <option value="cash_on_arrival">Cash</option>
                <option value="online">Online</option>
              </select>
            </label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Guest Name<input required value={creating.guestName} onChange={(e) => setCreating({ ...creating, guestName: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Guest Email<input type="email" value={creating.guestEmail} onChange={(e) => setCreating({ ...creating, guestEmail: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Guest Phone<input required value={creating.guestPhone} onChange={(e) => setCreating({ ...creating, guestPhone: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Check-in<input type="date" required value={creating.checkIn} onChange={(e) => setCreating({ ...creating, checkIn: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-out<input type="date" required value={creating.checkOut} onChange={(e) => setCreating({ ...creating, checkOut: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Guests<input type="number" min="1" value={creating.guests} onChange={(e) => setCreating({ ...creating, guests: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Rooms<input type="number" min="1" value={creating.roomsBooked} onChange={(e) => setCreating({ ...creating, roomsBooked: e.target.value })} /></label>
          </div>
          <button className="btn small">Confirm Booking</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setCreating(null)}>Cancel</button>
        </form>
      )}

      {editing && (
        <form className="box" onSubmit={saveEdit}>
          <h3>Edit Booking &amp; Assign Room — {editing.ref}</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Room Category
              <select value={editing.roomId} onChange={(e) => setEditing({ ...editing, roomId: e.target.value })}>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} (PKR {r.pricePerNight.toLocaleString()})</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Room #<input value={editing.assignedRoomNumber || ""} onChange={(e) => setEditing({ ...editing, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Status
              <select value={editing.bookingStatus} onChange={(e) => setEditing({ ...editing, bookingStatus: e.target.value })}>
                {["pending", "confirmed", "checked_in", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Check-in<input type="date" value={editing.checkIn} onChange={(e) => setEditing({ ...editing, checkIn: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-out<input type="date" value={editing.checkOut} onChange={(e) => setEditing({ ...editing, checkOut: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Guests<input type="number" min="1" value={editing.guests} onChange={(e) => setEditing({ ...editing, guests: e.target.value })} /></label>
          </div>
          <button className="btn small">Save Changes</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {[["all", "All History"], ["pending", "Pending"], ["confirmed", "Confirmed"], ["checked_in", "Checked In"], ["completed", "Completed"], ["cancelled", "Cancelled"], ["refunds", "Refund Requests"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Ref</th><th>Guest</th><th>Room</th><th>Dates</th><th>Total (PKR)</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b._id}>
                <td><Link to={`/bookings/${b._id}`} style={{ color: "var(--gold)", fontWeight: 600 }}>{b.bookingReference}</Link></td>
                <td><b>{b.guestDetails?.name || b.userId?.name}</b><br /><span className="muted">{b.guestDetails?.phone}</span></td>
                <td>{b.roomId?.roomName} {b.assignedRoomNumber && `(#${b.assignedRoomNumber})`}<br /><span className="muted">{b.hotelId?.name}</span></td>
                <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                <td><b>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</b><br /><span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span></td>
                <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {b.bookingStatus === "pending" && <button className="btn small green" onClick={() => quickUpdate(b._id, { bookingStatus: "confirmed" }, "Booking confirmed")}>Confirm</button>}
                    <button className="btn small gray" onClick={() => { setCreating(null); setEditing({ _id: b._id, ref: b.bookingReference, roomId: b.roomId?._id, assignedRoomNumber: b.assignedRoomNumber, checkIn: new Date(b.checkIn).toISOString().slice(0, 10), checkOut: new Date(b.checkOut).toISOString().slice(0, 10), guests: b.guests, bookingStatus: b.bookingStatus }); }}>Edit / Assign</button>
                    {["pending", "confirmed"].includes(b.bookingStatus) && <button className="btn small red" onClick={() => quickUpdate(b._id, { bookingStatus: "cancelled" }, "Booking cancelled")}>Cancel</button>}
                    {b.refundStatus === "requested" && <button className="btn small green" onClick={() => quickUpdate(b._id, { refundStatus: "approved" }, "Refund approved")}>Approve Refund</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
