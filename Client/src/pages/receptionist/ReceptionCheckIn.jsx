import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function ReceptionCheckIn() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ guestName: "", guestPhone: "", cnicOrPassport: "", roomId: "", assignedRoomNumber: "", securityDeposit: 100 });
  const [receipt, setReceipt] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/bookings", { params: { q } }).then((r) =>
      setBookings(r.data.bookings.filter((b) => ["pending", "confirmed"].includes(b.bookingStatus)))
    );
    api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const pick = (b) => {
    setSelected(b);
    setReceipt(null);
    setForm({
      guestName: b.guestDetails?.name || b.userId?.name || "",
      guestPhone: b.guestDetails?.phone || b.userId?.phone || "",
      cnicOrPassport: b.guestDetails?.cnicOrPassport || b.userId?.cnicOrPassport || "",
      roomId: b.roomId?._id || "",
      assignedRoomNumber: b.assignedRoomNumber || "",
      securityDeposit: 100,
    });
  };

  const completeCheckIn = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/checkin`, form);
      setReceipt(res.data.booking);
      setSelected(null);
      setMsg({ type: "success", text: `Checked in ${res.data.booking.bookingReference} to Room ${res.data.booking.assignedRoomNumber}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Verify ID, Assign Room &amp; Deposit</div>
          <h2>Check-In Management</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {receipt && (
        <div className="box" style={{ borderLeft: "4px solid var(--gold)" }}>
          <div className="row">
            <div>
              <div className="section-subtitle">Check-In Receipt</div>
              <h3>{receipt.bookingReference} — Room {receipt.assignedRoomNumber}</h3>
            </div>
            <button className="btn small no-print" onClick={() => window.print()}>Print Check-In Receipt</button>
          </div>
          <p><b>Guest:</b> {receipt.guestDetails?.name} | <b>CNIC / Passport:</b> {receipt.guestDetails?.cnicOrPassport} (Verified)</p>
          <p><b>Hotel &amp; Room:</b> {receipt.hotelId?.name} — {receipt.roomId?.roomName} (Room #{receipt.assignedRoomNumber})</p>
          <p><b>Stay:</b> {new Date(receipt.checkIn).toLocaleDateString()} → {new Date(receipt.checkOut).toLocaleDateString()} | <b>Security Deposit Collected:</b> ${receipt.securityDeposit}</p>
        </div>
      )}

      {selected && (
        <form className="box" onSubmit={completeCheckIn}>
          <h3>Check-In Guest — {selected.bookingReference}</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Verify Guest Name<input required value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Verify Phone<input required value={form.guestPhone} onChange={(e) => setForm({ ...form, guestPhone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Verify CNIC / Passport #<input required placeholder="e.g. 35202-1234567-1" value={form.cnicOrPassport} onChange={(e) => setForm({ ...form, cnicOrPassport: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 2 }}>Assign Available Room Category
              <select value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} ({r.cleaningStatus}, {r.available} free)</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Assign Room Number<input required placeholder="e.g. 205" value={form.assignedRoomNumber} onChange={(e) => setForm({ ...form, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Security Deposit ($)<input type="number" min="0" value={form.securityDeposit} onChange={(e) => setForm({ ...form, securityDeposit: e.target.value })} /></label>
          </div>
          <button className="btn small green">Complete Check-In &amp; Generate Receipt</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setSelected(null)}>Cancel</button>
        </form>
      )}

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 340 }} placeholder="Search booking ref, guest name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small primary" onClick={load}>Search Arrivals</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Guest</th><th>Hotel &amp; Room</th><th>Check-In → Check-Out</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td><b>{b.bookingReference}</b></td>
                <td>{b.guestDetails?.name}<br /><span className="muted">{b.guestDetails?.phone}</span></td>
                <td>{b.hotelId?.name}<br /><span className="muted">{b.roomId?.roomName}</span></td>
                <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus}</span></td>
                <td><button className="btn small" onClick={() => pick(b)}>Start Check-In</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!bookings.length && <p className="muted" style={{ marginTop: 12 }}>No pending arrivals found.</p>}
      </div>
    </>
  );
}
