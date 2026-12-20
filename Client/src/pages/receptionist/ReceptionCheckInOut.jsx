import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function ReceptionCheckInOut() {
  const [mode, setMode] = useState("checkin");
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [ciForm, setCiForm] = useState({ guestName: "", guestPhone: "", cnicOrPassport: "", roomId: "", assignedRoomNumber: "", securityDeposit: 10000 });
  const [charge, setCharge] = useState({ label: "", amount: "" });
  const [payMethod, setPayMethod] = useState("cash_on_arrival");
  const [done, setDone] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/bookings", { params: { q } }).then((r) => setBookings(r.data.bookings));
    api.get("/reception/rooms").then((r) => setRooms(r.data.rooms));
  };
  useEffect(() => { load(); }, []);

  const openCheckIn = (b) => {
    setSelected(b);
    setDone(null);
    setCiForm({
      guestName: b.guestDetails?.name || b.userId?.name || "",
      guestPhone: b.guestDetails?.phone || b.userId?.phone || "",
      cnicOrPassport: b.guestDetails?.cnicOrPassport || b.userId?.cnicOrPassport || "",
      roomId: b.roomId?._id || "",
      assignedRoomNumber: b.assignedRoomNumber || "",
      securityDeposit: 10000,
    });
  };

  const submitCheckIn = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/checkin`, ciForm);
      setDone({ kind: "checkin", booking: res.data.booking });
      setSelected(null);
      setMsg({ type: "success", text: `Checked in ${res.data.booking.bookingReference}. Room status updated to Occupied.` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const addCharge = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/extra-charge`, charge);
      setSelected(res.data.booking);
      setCharge({ label: "", amount: "" });
      setMsg({ type: "success", text: "Extra charge added" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const submitCheckOut = async () => {
    if (!confirm("Calculate final bill, process payment, check out guest and mark room dirty for cleaning?")) return;
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/checkout`, { paymentMethod: payMethod });
      setDone({ kind: "checkout", booking: res.data.booking });
      setSelected(null);
      setMsg({ type: "success", text: `Checked out ${res.data.booking.bookingReference}. Room marked dirty & sent to Housekeeping.` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const arrivals = bookings.filter((b) => ["pending", "confirmed"].includes(b.bookingStatus));
  const inHouse = bookings.filter((b) => b.bookingStatus === "checked_in");

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Guest Arrival &amp; Departure Desk</div>
          <h2>Check-In / Check-Out</h2>
        </div>
      </div>

      <div className="tabs">
        <button className={"tab " + (mode === "checkin" ? "active" : "")} onClick={() => { setMode("checkin"); setSelected(null); }}>
          Check-In Arrivals ({arrivals.length})
        </button>
        <button className={"tab " + (mode === "checkout" ? "active" : "")} onClick={() => { setMode("checkout"); setSelected(null); }}>
          Check-Out In-House ({inHouse.length})
        </button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {done && (
        <div className="box row" style={{ borderLeft: "4px solid var(--gold)" }}>
          <div>
            <h3>{done.kind === "checkin" ? "Check-In Completed" : "Check-Out Completed"} — {done.booking.bookingReference}</h3>
            <p className="muted">
              {done.booking.guestDetails?.name} • Room #{done.booking.assignedRoomNumber || "-"} • Final Bill: PKR {(done.booking.finalBill || done.booking.totalAmount).toLocaleString()}
            </p>
          </div>
          <Link to={`/bookings/${done.booking._id}`} className="btn small">Print Receipt / Invoice</Link>
        </div>
      )}

      {selected && mode === "checkin" && (
        <form className="box" onSubmit={submitCheckIn}>
          <h3>Process Check-In — {selected.bookingReference}</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Verify Customer Name<input required value={ciForm.guestName} onChange={(e) => setCiForm({ ...ciForm, guestName: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Verify Phone<input required value={ciForm.guestPhone} onChange={(e) => setCiForm({ ...ciForm, guestPhone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Verify CNIC / Passport<input required placeholder="35202-1234567-1" value={ciForm.cnicOrPassport} onChange={(e) => setCiForm({ ...ciForm, cnicOrPassport: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 2 }}>Assign Room Category
              <select value={ciForm.roomId} onChange={(e) => setCiForm({ ...ciForm, roomId: e.target.value })}>
                {rooms.map((r) => <option key={r._id} value={r._id}>{r.hotelId?.name} — {r.roomName} ({r.cleaningStatus}, {r.available} avail)</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Assign Room #<input required placeholder="e.g. 205" value={ciForm.assignedRoomNumber} onChange={(e) => setCiForm({ ...ciForm, assignedRoomNumber: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Security Deposit (PKR)<input type="number" min="0" value={ciForm.securityDeposit} onChange={(e) => setCiForm({ ...ciForm, securityDeposit: e.target.value })} /></label>
          </div>
          <button className="btn small green">Confirm Check-In (Mark Room Occupied)</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setSelected(null)}>Cancel</button>
        </form>
      )}

      {selected && mode === "checkout" && (
        <div className="box">
          <div className="row">
            <div>
              <h3>Process Check-Out &amp; Final Bill — {selected.guestDetails?.name} (Room #{selected.assignedRoomNumber || "-"})</h3>
              <p className="muted">{selected.hotelId?.name} • {selected.roomId?.roomName} • Ref: {selected.bookingReference}</p>
            </div>
            <button className="btn small gray" onClick={() => setSelected(null)}>Close</button>
          </div>
          <div className="adm-split" style={{ marginTop: 14 }}>
            <table>
              <tbody>
                <tr><td>Room Charges ({selected.totalNights} nights × PKR {selected.pricePerNight?.toLocaleString()})</td><td>PKR {selected.subtotal?.toLocaleString()}</td></tr>
                <tr><td>Taxes</td><td>PKR {selected.taxes?.toLocaleString()}</td></tr>
                {(selected.extraCharges || []).map((c, i) => <tr key={i}><td>Extra: {c.label}</td><td>PKR {c.amount.toLocaleString()}</td></tr>)}
                <tr><td><b>Final Bill Total</b></td><td><b style={{ color: "var(--gold)", fontSize: 18 }}>PKR {(selected.finalBill || selected.totalAmount).toLocaleString()}</b></td></tr>
              </tbody>
            </table>
            <div>
              <form onSubmit={addCharge} style={{ marginBottom: 14 }}>
                <label>Add Extra Charge (Room Service / Minibar / Laundry)
                  <div className="row" style={{ marginTop: 6 }}>
                    <input style={{ flex: 2 }} required placeholder="Description" value={charge.label} onChange={(e) => setCharge({ ...charge, label: e.target.value })} />
                    <input style={{ flex: 1 }} required type="number" min="1" placeholder="PKR" value={charge.amount} onChange={(e) => setCharge({ ...charge, amount: e.target.value })} />
                    <button className="btn small primary">Add</button>
                  </div>
                </label>
              </form>
              <label>Payment Method
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                  <option value="cash_on_arrival">Cash Payment</option>
                  <option value="online">Online / Card Payment</option>
                </select>
              </label>
              <button className="btn small green" onClick={submitCheckOut}>Complete Check-Out &amp; Send Room for Cleaning</button>
            </div>
          </div>
        </div>
      )}

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 340 }} placeholder="Search by booking ID, guest name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small primary" onClick={load}>Search</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Ref</th><th>Guest</th><th>Room</th><th>Dates</th><th>Bill (PKR)</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {(mode === "checkin" ? arrivals : inHouse).map((b) => (
              <tr key={b._id}>
                <td><b>{b.bookingReference}</b></td>
                <td>{b.guestDetails?.name}<br /><span className="muted">{b.guestDetails?.phone}</span></td>
                <td>{b.roomId?.roomName} {b.assignedRoomNumber && `(#${b.assignedRoomNumber})`}</td>
                <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                <td><b>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</b></td>
                <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                <td>
                  {mode === "checkin"
                    ? <button className="btn small" onClick={() => openCheckIn(b)}>Check-In</button>
                    : <button className="btn small green" onClick={() => { setSelected(b); setDone(null); }}>Check-Out</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
