import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../../services/api";

export default function ReceptionCheckOut() {
  const [bookings, setBookings] = useState([]);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [charge, setCharge] = useState({ label: "", amount: "" });
  const [paymentMethod, setPaymentMethod] = useState("cash_on_arrival");
  const [doneBooking, setDoneBooking] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/reception/bookings", { params: { q, status: "checked_in" } }).then((r) => setBookings(r.data.bookings));
  };
  useEffect(() => { load(); }, []);

  const addCharge = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/extra-charge`, charge);
      setSelected(res.data.booking);
      setCharge({ label: "", amount: "" });
      setMsg({ type: "success", text: "Extra charge added to bill" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const finishCheckOut = async () => {
    if (!confirm("Process final payment, check out guest, and send room for cleaning?")) return;
    try {
      const res = await api.post(`/reception/bookings/${selected._id}/checkout`, { paymentMethod });
      setDoneBooking(res.data.booking);
      setSelected(null);
      setMsg({ type: "success", text: `Checked out ${res.data.booking.bookingReference}. Room sent to Housekeeping for cleaning.` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Final Billing, Payment &amp; Room Cleaning</div>
          <h2>Check-Out Management</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {doneBooking && (
        <div className="box row" style={{ borderLeft: "4px solid #3d7a4f" }}>
          <div>
            <h3>Check-Out Completed — {doneBooking.bookingReference}</h3>
            <p className="muted">Final Bill ${doneBooking.finalBill} paid. Room marked dirty &amp; Housekeeping notified.</p>
          </div>
          <Link to={`/bookings/${doneBooking._id}`} className="btn small">View / Print Invoice</Link>
        </div>
      )}

      {selected && (
        <div className="box">
          <div className="row">
            <div>
              <h3>Final Bill — {selected.guestDetails?.name} (Room {selected.assignedRoomNumber || "-"})</h3>
              <p className="muted">{selected.hotelId?.name} • {selected.roomId?.roomName} • Ref: {selected.bookingReference}</p>
            </div>
            <button className="btn small gray" onClick={() => setSelected(null)}>Close</button>
          </div>

          <div className="adm-split" style={{ marginTop: 16 }}>
            <div>
              <table>
                <tbody>
                  <tr><td>Room Charges ({selected.totalNights} nights × ${selected.pricePerNight} × {selected.roomsBooked})</td><td>${selected.subtotal}</td></tr>
                  <tr><td>Taxes (10%)</td><td>${selected.taxes}</td></tr>
                  {(selected.extraCharges || []).map((c, i) => (
                    <tr key={i}><td>Extra: {c.label}</td><td>${c.amount}</td></tr>
                  ))}
                  <tr><td>Security Deposit Held</td><td>-${selected.securityDeposit || 0} (refundable)</td></tr>
                  <tr><td><b>Final Bill Total</b></td><td><b style={{ color: "var(--gold)", fontSize: 20 }}>${selected.finalBill || selected.totalAmount}</b></td></tr>
                </tbody>
              </table>
            </div>

            <div>
              <form onSubmit={addCharge} style={{ marginBottom: 18 }}>
                <label>Add Extra Charge (Room Service, Minibar, Laundry)
                  <div className="row" style={{ marginTop: 6 }}>
                    <input style={{ flex: 2 }} required placeholder="e.g. Minibar / Laundry" value={charge.label} onChange={(e) => setCharge({ ...charge, label: e.target.value })} />
                    <input style={{ flex: 1 }} required type="number" min="1" placeholder="$" value={charge.amount} onChange={(e) => setCharge({ ...charge, amount: e.target.value })} />
                    <button className="btn small primary">Add</button>
                  </div>
                </label>
              </form>

              <label>Payment Method
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="cash_on_arrival">Cash Payment</option>
                  <option value="online">Online / Card Payment</option>
                </select>
              </label>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
                <button className="btn small green" onClick={finishCheckOut}>Process Payment &amp; Check-Out (Send for Cleaning)</button>
                <Link to={`/bookings/${selected._id}`} className="btn small gray">Preview Invoice</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 340 }} placeholder="Search checked-in guest by name, phone or ref..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small primary" onClick={load}>Search</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Room #</th><th>Ref</th><th>Guest</th><th>Room Charges</th><th>Extra Charges</th><th>Final Bill</th><th>Action</th></tr></thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id}>
                <td><span className="tag checked_in">Room {b.assignedRoomNumber || "-"}</span></td>
                <td><b>{b.bookingReference}</b></td>
                <td>{b.guestDetails?.name}<br /><span className="muted">{b.guestDetails?.phone}</span></td>
                <td>${b.totalAmount}</td>
                <td>${b.extraChargesTotal || 0}</td>
                <td><b>${b.finalBill || b.totalAmount}</b></td>
                <td><button className="btn small green" onClick={() => { setSelected(b); setDoneBooking(null); }}>Settle &amp; Check-Out</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!bookings.length && <p className="muted" style={{ marginTop: 12 }}>No checked-in guests to check out.</p>}
      </div>
    </>
  );
}
