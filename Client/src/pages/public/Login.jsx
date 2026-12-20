import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

const roleHome = {
  admin: "/admin",
  staff: "/staff",
  housekeeping: "/housekeeping",
  receptionist: "/receptionist",
  customer: "/my-bookings",
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const successMsg = location.state?.registered || "";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const user = await login(form);
      navigate(roleHome[user.role] || "/");
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <div className="auth">
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back</Link>
      <div className="auth-side">
        <div className="section-subtitle">The Grand Aurelia Hotel</div>
        <h2>Welcome Back</h2>
        <p>Sign in with your account credentials to manage reservations, stays, or hotel operations.</p>
      </div>
      <div className="auth-form">
        <form onSubmit={submit}>
          <div className="section-subtitle">Account Access</div>
          <h2>Sign In</h2>
          <p className="muted" style={{ marginBottom: 22 }}>Enter your credentials to continue</p>
          {successMsg && <div className="success">{successMsg}</div>}
          {error && <div className="error">{error}</div>}
          <label>Email Address
            <input type="email" required placeholder="name@grandaurelia.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label>Password
            <PasswordInput required placeholder="Enter password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          <div style={{ textAlign: "right", marginTop: -8, marginBottom: 14 }}>
            <Link to="/forgot-password" style={{ color: "var(--gold)", fontSize: 13 }}>Forgot Password?</Link>
          </div>
          <button className="btn" style={{ width: "100%", marginTop: 6 }}>Sign In</button>

          <p className="muted center" style={{ marginTop: 20 }}>
            New to The Grand Aurelia? <Link to="/register" style={{ color: "var(--gold)", fontWeight: 600 }}>Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
