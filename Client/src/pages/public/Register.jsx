import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import { errMsg } from "../../services/api";
import PasswordInput from "../../components/common/PasswordInput";

const roleHome = {
  staff: "/staff",
  housekeeping: "/housekeeping",
  receptionist: "/receptionist",
  customer: "/my-bookings",
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", role: "customer" });
  const [error, setError] = useState("");
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/login", {
        state: { registered: "Account created successfully! Please check your email and sign in to continue." },
      });
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <div className="auth">
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back</Link>
      <div className="auth-side">
        <div className="section-subtitle">Join The Grand Aurelia Hotel</div>
        <h2>Create Your Account</h2>
        <p>Register as a guest to book luxury stays, or join as Receptionist, Housekeeping, or Staff.</p>
      </div>
      <div className="auth-form">
        <form onSubmit={submit}>
          <div className="section-subtitle">Registration</div>
          <h2>Sign Up</h2>
          <p className="muted" style={{ marginBottom: 20 }}>Fill in your details below</p>
          {error && <div className="error">{error}</div>}
          <label>Full Name<input name="name" required placeholder="e.g. Ali Khan" value={form.name} onChange={change} /></label>
          <label>Email Address<input name="email" type="email" required placeholder="name@example.com" value={form.email} onChange={change} /></label>
          <label>Phone Number<input name="phone" placeholder="+92 300 1234567" value={form.phone} onChange={change} /></label>
          <label>Password (min 6 characters)<PasswordInput name="password" required minLength="6" placeholder="Create password" value={form.password} onChange={change} /></label>
          <label>Account Role
            <select name="role" value={form.role} onChange={change}>
              <option value="customer">Customer (Book &amp; Manage Stays)</option>
              <option value="receptionist">Receptionist (Front Desk)</option>
              <option value="housekeeping">Housekeeping (Room Care)</option>
              <option value="staff">Staff (Operations &amp; Tasks)</option>
            </select>
          </label>
          <button className="btn" style={{ width: "100%", marginTop: 6 }}>Create Account</button>
          <p className="muted center" style={{ marginTop: 18 }}>
            Already have an account? <Link to="/login" style={{ color: "var(--gold)", fontWeight: 600 }}>Sign In</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
