import { useEffect, useState } from "react";
import api, { errMsg } from "../../services/api";
import ImageUpload from "../../components/common/ImageUpload";
import PasswordInput from "../../components/common/PasswordInput";

export default function AdminSettings() {
  const [tab, setTab] = useState("hotel");
  const [s, setS] = useState(null);
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/settings").then((r) => setS(r.data.settings));
  useEffect(() => { load(); }, []);

  const change = (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setS({ ...s, [e.target.name]: val });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/admin/settings", s);
      setMsg({ type: "success", text: "Hotel settings saved successfully" });
      load();
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", pw);
      setPw({ oldPassword: "", newPassword: "" });
      setMsg({ type: "success", text: "Admin password changed successfully" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const downloadBackup = async () => {
    const res = await api.get("/admin/backup");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" }));
    a.download = `grand-aurelia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg({ type: "success", text: "Database backup downloaded" });
  };

  if (!s) return <p>Loading settings...</p>;

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Configuration</div>
          <h2>System Settings</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {[["hotel", "Hotel Name, Logo & Contact"], ["policies", "Check-in/out, Currency (PKR) & Tax"], ["password", "Change Password"], ["backup", "Backup & Permissions"]].map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {(tab === "hotel" || tab === "policies") && (
        <form className="box" onSubmit={save}>
          {tab === "hotel" && (
            <>
              <h3>Hotel Identity &amp; Contact</h3>
              <div className="row">
                <label style={{ flex: 2 }}>Hotel Name<input name="siteName" value={s.siteName || ""} onChange={change} /></label>
                <label style={{ flex: 2 }}>Tagline<input name="tagline" value={s.tagline || ""} onChange={change} /></label>
              </div>
              <ImageUpload label="Hotel Logo" value={s.logoUrl || ""} onChange={(url) => setS({ ...s, logoUrl: url })} multiple={false} />
              <label>Hotel Address<input name="address" value={s.address || ""} onChange={change} /></label>
              <div className="row">
                <label style={{ flex: 1 }}>Contact Email<input name="contactEmail" value={s.contactEmail || ""} onChange={change} /></label>
                <label style={{ flex: 1 }}>Contact Phone<input name="contactPhone" value={s.contactPhone || ""} onChange={change} /></label>
              </div>
            </>
          )}

          {tab === "policies" && (
            <>
              <h3>Check-in / Check-out, Currency &amp; Tax Settings</h3>
              <div className="row">
                <label style={{ flex: 1 }}>Standard Check-in Time<input type="time" name="checkInTime" value={s.checkInTime || "14:00"} onChange={change} /></label>
                <label style={{ flex: 1 }}>Standard Check-out Time<input type="time" name="checkOutTime" value={s.checkOutTime || "12:00"} onChange={change} /></label>
                <label style={{ flex: 1 }}>Currency
                  <select name="currency" value={s.currency || "PKR"} onChange={change}>
                    <option value="PKR">PKR (Pakistani Rupee)</option>
                    <option value="USD">USD ($)</option>
                    <option value="AED">AED (Dirham)</option>
                  </select>
                </label>
                <label style={{ flex: 1 }}>Tax Rate (%)<input type="number" name="taxRate" value={s.taxRate ?? 10} onChange={change} /></label>
              </div>
              <label>Booking Policies<textarea name="bookingPolicies" rows="3" value={s.bookingPolicies || ""} onChange={change} /></label>
            </>
          )}

          <button className="btn small" style={{ marginTop: 10 }}>Save Settings</button>
        </form>
      )}

      {tab === "password" && (
        <form className="box" style={{ maxWidth: 460 }} onSubmit={changePassword}>
          <h3>Change Admin Password</h3>
          <label>Current Password<PasswordInput required value={pw.oldPassword} onChange={(e) => setPw({ ...pw, oldPassword: e.target.value })} /></label>
          <label>New Password (min 6 characters)<PasswordInput required minLength="6" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
          <button className="btn small">Update Password</button>
        </form>
      )}

      {tab === "backup" && (
        <div className="box">
          <h3>Database Backup &amp; Role Permissions</h3>
          <p className="muted">Download a full JSON backup of The Grand Aurelia Hotel database.</p>
          <button className="btn small" style={{ marginBottom: 20 }} onClick={downloadBackup}>Download Full Backup (.JSON)</button>
          <table>
            <thead><tr><th>Role</th><th>Allowed Permissions</th></tr></thead>
            <tbody>
              {Object.entries(s.rolePermissions || {}).map(([role, perms]) => (
                <tr key={role}>
                  <td style={{ textTransform: "capitalize" }}><b>{role}</b></td>
                  <td>{perms.map((p) => <span key={p} className="tag active" style={{ marginRight: 6 }}>{p}</span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
