import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/AuthContext";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

export default function CustomerProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    cnicOrPassport: user?.cnicOrPassport || "",
  });
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/profile", profile);
      setMsg({ type: "success", text: "Personal details updated successfully" });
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
          <div className="section-subtitle">Guest Account Settings</div>
          <h2>My Profile</h2>
        </div>
        <button className="btn small red" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="adm-split">
        <form className="box" onSubmit={saveProfile}>
          <h3>Personal Information</h3>
          <label>Full Name<input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></label>
          <label>Email Address<input type="email" required value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></label>
          <label>Phone Number<input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></label>
          <label>CNIC / Passport (for faster Check-In)<input value={profile.cnicOrPassport} onChange={(e) => setProfile({ ...profile, cnicOrPassport: e.target.value })} placeholder="e.g. 35202-1234567-1" /></label>
          <button className="btn small">Save Personal Details</button>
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
