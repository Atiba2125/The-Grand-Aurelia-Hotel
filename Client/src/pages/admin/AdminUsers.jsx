import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

const empty = { name: "", email: "", phone: "", password: "", role: "customer" };
const ROLES = ["all", "customer", "receptionist", "staff", "housekeeping"];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [roleTab, setRoleTab] = useState("all");
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/users").then((r) => setUsers(r.data.users.filter((u) => u.role !== "admin")));
  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) await api.put(`/admin/users/${editId}`, form);
      else await api.post("/admin/users", form);
      setMsg({ type: "success", text: editId ? "User updated" : "New user created" });
      setForm(null);
      setEditId(null);
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const toggleStatus = async (u) => {
    try {
      const status = u.accountStatus === "active" ? "suspended" : "active";
      await api.patch(`/admin/users/${u._id}/status`, { status });
      setMsg({ type: "success", text: `${u.name} is now ${status}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const assignRole = async (u, role) => {
    try {
      await api.put(`/admin/users/${u._id}`, { role });
      setMsg({ type: "success", text: `Role updated to ${role}` });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const remove = async (u) => {
    if (!confirm(`Delete user ${u.name}?`)) return;
    try {
      await api.delete(`/admin/users/${u._id}`);
      setMsg({ type: "success", text: "User deleted" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const shown = roleTab === "all" ? users : users.filter((u) => u.role === roleTab);

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Accounts &amp; Roles</div>
          <h2>User Management</h2>
        </div>
        <button className="btn small" onClick={() => { setForm(empty); setEditId(null); }}>+ Add New User</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {form && (
        <form className="box" onSubmit={save}>
          <h3>{editId ? "Edit User Details" : "Add New User"}</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Full Name<input name="name" required value={form.name} onChange={change} /></label>
            <label style={{ flex: 1 }}>Email<input name="email" type="email" required value={form.email} onChange={change} /></label>
            <label style={{ flex: 1 }}>Phone<input name="phone" value={form.phone || ""} onChange={change} /></label>
          </div>
          <div className="row">
            {!editId && <label style={{ flex: 1 }}>Password<PasswordInput name="password" required minLength="6" value={form.password} onChange={change} /></label>}
            <label style={{ flex: 1 }}>Assign Role
              <select name="role" value={form.role} onChange={change}>
                <option value="customer">Customer</option>
                <option value="receptionist">Receptionist</option>
                <option value="staff">Staff</option>
                <option value="housekeeping">Housekeeping</option>
              </select>
            </label>
          </div>
          <button className="btn small">Save User</button>{" "}
          <button type="button" className="btn small gray" onClick={() => { setForm(null); setEditId(null); }}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {ROLES.map((r) => (
          <button key={r} className={"tab " + (roleTab === r ? "active" : "")} onClick={() => setRoleTab(r)}>
            {r === "all" ? `All (${users.length})` : r}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Email / Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u._id}>
                <td><b>{u.name}</b></td>
                <td>{u.email}<br /><span className="muted">{u.phone || "-"}</span></td>
                <td>
                  {u.role === "admin" ? (
                    <span className="tag active">Admin</span>
                  ) : (
                    <select style={{ width: "auto", padding: "6px 10px" }} value={u.role} onChange={(e) => assignRole(u, e.target.value)}>
                      <option value="customer">Customer</option>
                      <option value="receptionist">Receptionist</option>
                      <option value="staff">Staff</option>
                      <option value="housekeeping">Housekeeping</option>
                    </select>
                  )}
                </td>
                <td><span className={"tag " + u.accountStatus}>{u.accountStatus}</span></td>
                <td>
                  {u.role !== "admin" && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button className="btn small gray" onClick={() => { setEditId(u._id); setForm({ name: u.name, email: u.email, phone: u.phone, role: u.role }); }}>Edit</button>
                      <button className={"btn small " + (u.accountStatus === "active" ? "primary" : "green")} onClick={() => toggleStatus(u)}>
                        {u.accountStatus === "active" ? "Block" : "Unblock"}
                      </button>
                      <button className="btn small red" onClick={() => remove(u)}>Delete</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
