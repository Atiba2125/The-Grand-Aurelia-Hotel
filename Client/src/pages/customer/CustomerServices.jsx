import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

export default function CustomerServices() {
  const [services, setServices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ category: "Room Service", roomNumber: "", subject: "", message: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => {
    api.get("/services").then((r) => setServices(r.data.services));
    api.get("/customer/service-requests").then((r) => setRequests(r.data.requests));
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/customer/service-requests", form);
      setForm({ category: "Room Service", roomNumber: "", subject: "", message: "" });
      setMsg({ type: "success", text: "Service request submitted! Our hotel team will assist you shortly." });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Dining, Laundry, Spa &amp; Room Service</div>
          <h2>Hotel Services</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="grid" style={{ marginBottom: 30 }}>
        {services.map((s) => (
          <div className="box" key={s._id} style={{ marginBottom: 0, borderTop: "3px solid var(--gold)" }}>
            <span className="tag">{s.category}</span>
            <h3 style={{ marginTop: 10 }}>{s.name}</h3>
            <p className="muted">{s.description}</p>
            <div className="row" style={{ marginTop: 12 }}>
              <b className="price">PKR {s.price.toLocaleString()}</b>
              <button className="btn small gray" onClick={() => setForm({ ...form, category: s.category, subject: s.name })}>Request</button>
            </div>
          </div>
        ))}
      </div>

      <div className="adm-split">
        <form className="box" onSubmit={submit}>
          <h3>Submit a Service Request</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Service Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Room Service</option>
                <option>Restaurant</option>
                <option>Laundry</option>
                <option>Spa &amp; Gym</option>
                <option>Airport Pickup</option>
                <option>Extra Towels &amp; Amenities</option>
              </select>
            </label>
            <label style={{ flex: 1 }}>Your Room #<input placeholder="e.g. 204" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} /></label>
          </div>
          <label>Request Subject<input required placeholder="e.g. Club Sandwich & Coffee / Express Laundry" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          <label>Special Instructions<textarea rows="2" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <button className="btn small">Submit Request</button>
        </form>

        <div className="box">
          <h3>My Submitted Service Requests</h3>
          {requests.map((r) => (
            <div className="act-item row" key={r._id}>
              <div>
                <span className="tag">{r.category || r.type.replace("_", " ")}</span> <b>{r.subject}</b>
                <div className="muted">{r.roomNumber ? `Room #${r.roomNumber} • ` : ""}{r.message}</div>
              </div>
              <span className={"tag " + (r.status === "resolved" ? "done" : "pending")}>{r.status.replace("_", " ")}</span>
            </div>
          ))}
          {!requests.length && <p className="muted">No service requests yet.</p>}
        </div>
      </div>
    </>
  );
}
