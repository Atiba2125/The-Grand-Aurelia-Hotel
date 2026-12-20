import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";

const CATEGORIES = ["All", "Restaurant", "Laundry", "Room Service", "Spa & Gym", "Airport Pickup"];
const empty = { name: "", category: "Restaurant", price: 3000, description: "", isAvailable: true };

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [cat, setCat] = useState("All");
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/services").then((r) => setServices(r.data.services));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/services/${editId}`, form);
      else await api.post("/admin/services", form);
      setMsg({ type: "success", text: editId ? "Service updated" : "Service added" });
      setForm(null);
      setEditId(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const remove = async (s) => {
    if (!confirm(`Delete "${s.name}"?`)) return;
    await api.delete(`/admin/services/${s._id}`);
    setMsg({ type: "success", text: "Service deleted" });
    load();
  };

  const shown = cat === "All" ? services : services.filter((s) => s.category === cat);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Restaurant, Laundry, Room Service, Spa &amp; Transfer</div>
          <h2>Services Management</h2>
        </div>
        <button className="btn small" onClick={() => { setForm(empty); setEditId(null); }}>+ Add Service</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={save}>
          <h3>{editId ? "Edit Service" : "Add Hotel Service"}</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Service Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Royal Buffet Dinner" /></label>
            <label style={{ flex: 1 }}>Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Price (PKR)<input type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></label>
          </div>
          <label>Description<textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label className="chk"><input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available to Guests</label>
          <button className="btn small">Save Service</button>{" "}
          <button type="button" className="btn small gray" onClick={() => { setForm(null); setEditId(null); }}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {CATEGORIES.map((c) => (
          <button key={c} className={"tab " + (cat === c ? "active" : "")} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Category</th><th>Price (PKR)</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s._id}>
                <td><b>{s.name}</b><br /><span className="muted">{s.description}</span></td>
                <td><span className="tag">{s.category}</span></td>
                <td><b>PKR {s.price.toLocaleString()}</b></td>
                <td><span className={"tag " + (s.isAvailable ? "active" : "suspended")}>{s.isAvailable ? "Available" : "Unavailable"}</span></td>
                <td>
                  <button className="btn small gray" onClick={() => { setEditId(s._id); setForm({ name: s.name, category: s.category, price: s.price, description: s.description, isAvailable: s.isAvailable }); }}>Edit</button>{" "}
                  <button className="btn small red" onClick={() => remove(s)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
