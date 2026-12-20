import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/AuthContext";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

export default function HKProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [tasks, setTasks] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    api.get("/hk/tasks").then((r) => setTasks(r.data.tasks));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/profile", profile);
      setMsg({ type: "success", text: "Profile updated successfully" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", pw);
      setPw({ oldPassword: "", newPassword: "" });
      setMsg({ type: "success", text: "Password changed successfully" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Housekeeping Account &amp; Shifts</div>
          <h2>Profile Management</h2>
        </div>
        <button className="btn small red" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="box" style={{ borderLeft: "4px solid var(--gold)" }}>
        <h3>Assigned Shift &amp; Details</h3>
        <p><b>Name:</b> {user?.name} &nbsp;|&nbsp; <b>Email:</b> {user?.email}</p>
        <p>
          <b>Department:</b> {user?.department || "Housekeeping"} &nbsp;|&nbsp;
          <b>Assigned Shift:</b> <span className="tag active">{user?.shift || "Morning"} Shift</span> &nbsp;|&nbsp;
          <b>Completed Tasks:</b> {tasks.filter((t) => t.status === "done").length}
        </p>
      </div>

      <div className="adm-split" style={{ marginBottom: 24 }}>
        <form className="box" onSubmit={saveProfile}>
          <h3>Update Profile Information</h3>
          <label>Full Name<input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></label>
          <label>Phone Number<input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></label>
          <button className="btn small">Save Profile</button>
        </form>

        <form className="box" onSubmit={changePassword}>
          <h3>Change Password</h3>
          <label>Current Password<PasswordInput required value={pw.oldPassword} onChange={(e) => setPw({ ...pw, oldPassword: e.target.value })} /></label>
          <label>New Password (min 6 characters)<PasswordInput required minLength="6" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
          <button className="btn small primary">Update Password</button>
        </form>
      </div>

      <div className="box">
        <h3>Task History</h3>
        <table>
          <thead><tr><th>Task</th><th>Room</th><th>Status</th><th>Notes</th></tr></thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t._id}>
                <td><b>{t.title}</b></td>
                <td>{t.roomId ? `Room #${t.roomId.roomNumber || "-"} (${t.roomId.roomName})` : "-"}</td>
                <td><span className={"tag " + t.status}>{t.status.replace("_", " ")}</span></td>
                <td className="muted">{t.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
