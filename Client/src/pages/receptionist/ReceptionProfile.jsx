import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/AuthContext";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

export default function ReceptionProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/profile", profile);
      setMsg({ type: "success", text: "Profile updated successfully (refresh to sync header)" });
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
          <div className="section-subtitle">Receptionist Account</div>
          <h2>Profile Management</h2>
        </div>
        <button className="btn small red" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="box" style={{ borderLeft: "4px solid var(--gold)" }}>
        <h3>Personal Overview</h3>
        <p><b>Name:</b> {user?.name} &nbsp;|&nbsp; <b>Email:</b> {user?.email}</p>
        <p><b>Role:</b> <span className="tag active">{user?.role}</span> &nbsp;|&nbsp; <b>Department:</b> {user?.department || "Front Office"} &nbsp;|&nbsp; <b>Shift:</b> {user?.shift || "Morning"}</p>
      </div>

      <div className="adm-split">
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
    </>
  );
}
