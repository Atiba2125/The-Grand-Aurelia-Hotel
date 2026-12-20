import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";
import { today } from "../../components/hotel/SearchBar";

const empty = {
  roomId: "", checkIn: today(0), checkOut: today(2), guests: 2, roomsBooked: 1,
  guestName: "", guestEmail: "", guestPhone: "", cnicOrPassport: "", assignedRoomNumber: "", isWalkIn: true, paymentMethod: "cash_on_arrival",
};

export default function ReceptionReservations() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/bookings", { params: { q, status } }).then((r) => setBookings(r.data.bookings));
    api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, [status]);

  const create = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/reception/bookings", form);
      setMsg({ type: "success", text: `Booking confirmed: ${res.data.booking.bookingReference}` });
      setForm(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const saveModify = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/reception/bookings/${editing._id}`, editing);
      setMsg({ type: "success", text: "Booking updated & room assigned" });
      setEditing(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const quick = async (id, body, text) => {
    try {
      await api.patch(`/reception/bookings/${id}`, body);
      setMsg({ type: "success", text });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Reservations, Room Assignment &amp; History</div>
          <h2>Booking Management</h2>
        </div>
        <button className="btn small" onClick={() => setForm({ ...empty, roomId: rooms[0]?._id || "" })}>+ Create New Booking</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={create}>
          <h3>Create New / Walk-in Booking</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Assign Available Room
              <select required value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
                <option value="">Choose room...</option>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} (PKR {r.pricePerNight.toLocaleString()}/night, {r.available} avail)</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Room #<input placeholder="e.g. 205" value={form.assignedRoomNumber} onChange={(e) => setForm({ ...form, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-in<input type="date" required value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-out<input type="date" required value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Customer Name<input required value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Email<input type="email" value={form.guestEmail} onChange={(e) => setForm({ ...form, guestEmail: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Phone<input required value={form.guestPhone} onChange={(e) => setForm({ ...form, guestPhone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>CNIC / Passport<input value={form.cnicOrPassport} onChange={(e) => setForm({ ...form, cnicOrPassport: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Guests<input type="number" min="1" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Rooms<input type="number" min="1" value={form.roomsBooked} onChange={(e) => setForm({ ...form, roomsBooked: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Payment Method
              <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                <option value="cash_on_arrival">Cash</option>
                <option value="online">Online</option>
              </select>
            </label>
          </div>
          <button className="btn small">Confirm Booking</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setForm(null)}>Cancel</button>
        </form>
      )}

      {editing && (
        <form className="box" onSubmit={saveModify}>
          <h3>Edit Booking &amp; Assign Room — {editing.ref}</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Room
              <select value={editing.roomId} onChange={(e) => setEditing({ ...editing, roomId: e.target.value })}>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} (PKR {r.pricePerNight.toLocaleString()})</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Room #<input value={editing.assignedRoomNumber || ""} onChange={(e) => setEditing({ ...editing, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-in<input type="date" value={editing.checkIn} onChange={(e) => setEditing({ ...editing, checkIn: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Check-out<input type="date" value={editing.checkOut} onChange={(e) => setEditing({ ...editing, checkOut: e.target.value })} /></label>
          </div>
          <button className="btn small">Save Changes</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setEditing(null)}>Close</button>
        </form>
      )}

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 360 }} placeholder="Search by Booking ID or Customer Name..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small primary" onClick={load}>Search</button>
      </div>

      <div className="tabs">
        {[["all", "All History"], ["pending", "Pending"], ["confirmed", "Confirmed"], ["checked_in", "Checked In"], ["completed", "Completed"], ["cancelled", "Cancelled"]].map(([s, label]) => (
          <button key={s} className={"tab " + (status === s ? "active" : "")} onClick={() => setStatus(s)}>{label}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Booking ID</th><th>Customer</th><th>Room</th><th>Dates</th><th>Total (PKR)</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td><Link to={`/bookings/${b._id}`} style={{ color: "var(--gold)", fontWeight: 600 }}>{b.bookingReference}</Link></td>
                <td><b>{b.guestDetails?.name}</b><br /><span className="muted">{b.guestDetails?.phone}</span></td>
                <td>{b.roomId?.roomName} {b.assignedRoomNumber && `(#${b.assignedRoomNumber})`}<br /><span className="muted">{b.hotelId?.name}</span></td>
                <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                <td><b>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</b></td>
                <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Link to={`/bookings/${b._id}`} className="btn small gray">Invoice</Link>
                    {b.bookingStatus === "pending" && <button className="btn small green" onClick={() => quick(b._id, { bookingStatus: "confirmed" }, "Booking confirmed")}>Confirm</button>}
                    {["pending", "confirmed"].includes(b.bookingStatus) && (
                      <>
                        <button className="btn small primary" onClick={() => setEditing({ _id: b._id, ref: b.bookingReference, roomId: b.roomId?._id, assignedRoomNumber: b.assignedRoomNumber, checkIn: new Date(b.checkIn).toISOString().slice(0, 10), checkOut: new Date(b.checkOut).toISOString().slice(0, 10), guests: b.guests })}>Edit / Assign</button>
                        <button className="btn small red" onClick={() => confirm("Cancel booking?") && quick(b._id, { bookingStatus: "cancelled" }, "Booking cancelled")}>Cancel</button>
                      </>
                    )}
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
