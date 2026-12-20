import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api, { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qEmail = params.get("email") || "";
  const qCode = params.get("code") || "";
  const [step, setStep] = useState(qEmail && qCode ? 2 : 1);
  const [email, setEmail] = useState(qEmail);
  const [code, setCode] = useState(qCode);
  const [newPassword, setNewPassword] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const requestCode = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setDemoCode(res.data.resetCode || "");
      setMsg({ type: "success", text: res.data.message });
      setStep(2);
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const reset = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      const res = await api.post("/auth/reset-password", { email, code, newPassword });
      setMsg({ type: "success", text: res.data.message });
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  return (
    <div className="auth">
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back</Link>
      <div className="auth-side">
        <div className="section-subtitle">The Grand Aurelia Hotel</div>
        <h2>Account Recovery</h2>
        <p>Reset your password securely in two simple steps and return to managing your reservations.</p>
      </div>
      <div className="auth-form">
        {step === 1 ? (
          <form onSubmit={requestCode}>
            <div className="section-subtitle">Forgot Password</div>
            <h2>Reset Your Password</h2>
            <p className="muted" style={{ marginBottom: 20 }}>Enter your registered email to receive a 6-digit reset code</p>
            {msg.text && <div className={msg.type}>{msg.text}</div>}
            <label>Email Address<input type="email" required placeholder="customer@grandaurelia.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <button className="btn" style={{ width: "100%" }}>Send Reset Code</button>
            <p className="muted center" style={{ marginTop: 18 }}><Link to="/login" style={{ color: "var(--gold)", fontWeight: 600 }}>← Back to Sign In</Link></p>
          </form>
        ) : (
          <form onSubmit={reset}>
            <div className="section-subtitle">Step 2 of 2</div>
            <h2>Set New Password</h2>
            {msg.text && <div className={msg.type}>{msg.text}</div>}
            {demoCode && (
              <div className="box" style={{ background: "var(--cream)", padding: 12, marginBottom: 14 }}>
                <span className="muted">Dev Demo Reset Code:</span> <b style={{ color: "var(--gold)", fontSize: 18 }}>{demoCode}</b>
              </div>
            )}
            <label>6-Digit Reset Code<input required placeholder="Enter code" value={code} onChange={(e) => setCode(e.target.value)} /></label>
            <label>New Password (min 6 characters)<PasswordInput required minLength="6" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
            <button className="btn" style={{ width: "100%" }}>Reset Password</button>
            <p className="muted center" style={{ marginTop: 18 }}><Link to="/login" style={{ color: "var(--gold)", fontWeight: 600 }}>← Back to Sign In</Link></p>
          </form>
        )}
      </div>
    </div>
  );
}
