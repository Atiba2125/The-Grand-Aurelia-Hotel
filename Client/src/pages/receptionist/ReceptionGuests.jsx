import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const empty = { name: "", email: "", phone: "", cnicOrPassport: "" };

export default function ReceptionGuests() {
  const [guests, setGuests] = useState([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [history, setHistory] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/reception/guests", { params: { q } }).then((r) => setGuests(r.data.guests));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/reception/guests/${editId}`, form);
      else await api.post("/reception/guests", form);
      setMsg({ type: "success", text: editId ? "Customer updated" : "Walk-in customer registered" });
      setForm(null);
      setEditId(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const verifyId = async (g) => {
    const idNum = g.cnicOrPassport || prompt("Enter CNIC or Passport number to verify:");
    if (!idNum) return;
    try {
      await api.patch(`/reception/guests/${g._id}/verify`, { cnicOrPassport: idNum });
      setMsg({ type: "success", text: `Identity verified for ${g.name}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const viewHistory = async (id) => {
    const res = await api.get(`/reception/guests/${id}/history`);
    setHistory(res.data);
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Walk-ins, Identity Verification &amp; History</div>
          <h2>Customer Management</h2>
        </div>
        <button className="btn small" onClick={() => { setForm(empty); setEditId(null); }}>+ Register Walk-in Customer</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={save}>
          <h3>{editId ? "Edit Customer Information" : "Register Walk-in Customer"}</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Full Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            {!editId && <label style={{ flex: 1 }}>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>}
            <label style={{ flex: 1 }}>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>CNIC / Passport<input placeholder="e.g. 35202-1234567-1" value={form.cnicOrPassport} onChange={(e) => setForm({ ...form, cnicOrPassport: e.target.value })} /></label>
          </div>
          <button className="btn small">Save Customer</button>{" "}
          <button type="button" className="btn small gray" onClick={() => { setForm(null); setEditId(null); }}>Cancel</button>
        </form>
      )}

      {history && (
        <div className="box" style={{ borderLeft: "4px solid var(--gold)" }}>
          <div className="row">
            <div>
              <h3>Booking History — {history.guest.name}</h3>
              <p className="muted">{history.guest.email} • {history.guest.phone} • ID: {history.guest.cnicOrPassport || "Unverified"}</p>
            </div>
            <button className="btn small gray" onClick={() => setHistory(null)}>Close</button>
          </div>
          {history.bookings.length ? (
            <table>
              <thead><tr><th>Ref</th><th>Room</th><th>Dates</th><th>Total (PKR)</th><th>Status</th></tr></thead>
              <tbody>
                {history.bookings.map((b) => (
                  <tr key={b._id}>
                    <td><b>{b.bookingReference}</b></td>
                    <td>{b.roomId?.roomName} ({b.hotelId?.name})</td>
                    <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
                    <td>PKR {(b.finalBill || b.totalAmount).toLocaleString()}</td>
                    <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No booking history yet.</p>}
        </div>
      )}

      <div className="box row" style={{ padding: 14 }}>
        <input style={{ maxWidth: 360 }} placeholder="Search customers by name, email, phone, or CNIC..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small primary" onClick={load}>Search</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Customer</th><th>Email / Phone</th><th>CNIC / Identity</th><th>Bookings</th><th>Balance Due</th><th>Actions</th></tr></thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g._id}>
                <td><b>{g.name}</b></td>
                <td>{g.email}<br /><span className="muted">{g.phone || "-"}</span></td>
                <td>
                  {g.cnicOrPassport || <span className="muted">Not provided</span>}
                  <div>
                    <span className={"tag " + (g.identityVerified ? "approved" : "pending")}>
                      {g.identityVerified ? "ID Verified" : "Unverified"}
                    </span>
                  </div>
                </td>
                <td>{g.bookingsCount} stays<br /><span className="muted">PKR {g.totalSpent.toLocaleString()}</span></td>
                <td>{g.outstanding > 0 ? <b style={{ color: "#9b3322" }}>PKR {g.outstanding.toLocaleString()}</b> : <span className="tag paid">Clear</span>}</td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {!g.identityVerified && <button className="btn small green" onClick={() => verifyId(g)}>Verify ID</button>}
                    <button className="btn small gray" onClick={() => { setEditId(g._id); setForm({ name: g.name, email: g.email, phone: g.phone || "", cnicOrPassport: g.cnicOrPassport || "" }); }}>Edit</button>
                    <button className="btn small primary" onClick={() => viewHistory(g._id)}>History</button>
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
