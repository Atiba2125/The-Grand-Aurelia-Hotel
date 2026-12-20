import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

const DEPTS = ["Front Office", "Maintenance", "Concierge", "Kitchen", "Security", "Housekeeping"];
const SHIFTS = ["Morning", "Evening", "Night"];

export default function AdminStaff() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("directory");
  const [staffForm, setStaffForm] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", assignedRole: "staff", priority: "medium" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/staff-overview").then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const saveStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/users", staffForm);
      setStaffForm(null);
      setMsg({ type: "success", text: "Staff member added" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const updateStaff = async (id, body) => {
    await api.put(`/admin/users/${id}`, body);
    setMsg({ type: "success", text: "Updated staff record" });
    load();
  };

  const assignTask = async (e) => {
    e.preventDefault();
    try {
      await api.post("/tasks", taskForm);
      setTaskForm({ title: "", description: "", assignedRole: "staff", priority: "medium" });
      setMsg({ type: "success", text: "Task assigned" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const handleLeave = async (id, status) => {
    await api.patch(`/admin/leaves/${id}`, { status });
    setMsg({ type: "success", text: `Leave request ${status}` });
    load();
  };

  if (!data) return <p>Loading staff management...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Departments, Shifts, Attendance &amp; Leaves</div>
          <h2>Staff Management</h2>
        </div>
        <button className="btn small" onClick={() => setStaffForm({ name: "", email: "", phone: "", password: "", role: "staff", department: "Maintenance", shift: "Morning" })}>
          + Add Staff Member
        </button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {staffForm && (
        <form className="box" onSubmit={saveStaff}>
          <h3>Add Staff Member</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Name<input required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Email<input type="email" required value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Phone<input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Password<PasswordInput required minLength="6" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Role
              <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
                <option value="staff">Staff</option><option value="receptionist">Receptionist</option><option value="housekeeping">Housekeeping</option>
              </select>
            </label>
            <label style={{ flex: 1 }}>Department
              <select value={staffForm.department} onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}>
                {DEPTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>Shift
              <select value={staffForm.shift} onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}>
                {SHIFTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <button className="btn small">Save Staff</button>{" "}
          <button type="button" className="btn small gray" onClick={() => setStaffForm(null)}>Cancel</button>
        </form>
      )}

      <div className="tabs">
        {[["directory", `Staff, Shifts & Attendance (${data.staff.length})`], ["tasks", `Assigned Tasks (${data.tasks.length})`], ["leaves", `Leave Requests (${data.leaves.length})`]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {tab === "directory" && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Role</th><th>Department</th><th>Shift</th><th>Today's Attendance</th></tr></thead>
            <tbody>
              {data.staff.map((u) => (
                <tr key={u._id}>
                  <td><b>{u.name}</b><br /><span className="muted">{u.email} • {u.phone}</span></td>
                  <td><span className="tag">{u.role}</span></td>
                  <td>
                    <select style={{ width: "auto", padding: "5px 8px" }} value={u.department || "Maintenance"} onChange={(e) => updateStaff(u._id, { department: e.target.value })}>
                      {DEPTS.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </td>
                  <td>
                    <select style={{ width: "auto", padding: "5px 8px" }} value={u.shift || "Morning"} onChange={(e) => updateStaff(u._id, { shift: e.target.value })}>
                      {SHIFTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <select style={{ width: "auto", padding: "5px 8px" }} value={u.attendanceStatus || "present"} onChange={(e) => updateStaff(u._id, { attendanceStatus: e.target.value })}>
                      <option value="present">Present</option>
                      <option value="late">Late</option>
                      <option value="absent">Absent</option>
                      <option value="on_leave">On Leave</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "tasks" && (
        <>
          <form className="box" onSubmit={assignTask}>
            <h3>Assign New Task</h3>
            <div className="row">
              <label style={{ flex: 2 }}>Task Title<input required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="e.g. Inspect Lobby Chandelier" /></label>
              <label style={{ flex: 1 }}>Team
                <select value={taskForm.assignedRole} onChange={(e) => setTaskForm({ ...taskForm, assignedRole: e.target.value })}>
                  <option value="staff">Staff</option><option value="housekeeping">Housekeeping</option><option value="receptionist">Receptionist</option>
                </select>
              </label>
              <label style={{ flex: 1 }}>Priority
                <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </label>
            </div>
            <label>Details<input value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></label>
            <button className="btn small">Assign Task</button>
          </form>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Task</th><th>Team</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {data.tasks.map((t) => (
                  <tr key={t._id}>
                    <td><b>{t.title}</b><br /><span className="muted">{t.description}</span></td>
                    <td><span className="tag">{t.assignedRole}</span></td>
                    <td><span className={"tag " + t.priority}>{t.priority}</span></td>
                    <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "leaves" && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Staff</th><th>Department</th><th>Dates</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {data.leaves.map((l) => (
                <tr key={l._id}>
                  <td><b>{l.staffName}</b></td>
                  <td>{l.department}</td>
                  <td>{new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()}</td>
                  <td>{l.reason}</td>
                  <td><span className={"tag " + l.status}>{l.status}</span></td>
                  <td>
                    {l.status === "pending" && (
                      <>
                        <button className="btn small green" onClick={() => handleLeave(l._id, "approved")}>Approve</button>{" "}
                        <button className="btn small red" onClick={() => handleLeave(l._id, "rejected")}>Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
