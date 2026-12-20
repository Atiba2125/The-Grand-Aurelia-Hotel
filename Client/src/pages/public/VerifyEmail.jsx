import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import api, { errMsg } from "../../services/api";

export default function VerifyEmail() {
  const { token } = useParams();
  const [status, setStatus] = useState("loading");
  const [text, setText] = useState("Verifying your email address...");

  useEffect(() => {
    api
      .get(`/auth/verify-email/${token}`)
      .then((res) => { setStatus("ok"); setText(res.data.message); })
      .catch((err) => { setStatus("err"); setText(errMsg(err)); });
  }, [token]);

  return (
    <div className="auth">
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back</Link>
      <div className="auth-side">
        <div className="section-subtitle">The Grand Aurelia Hotel</div>
        <h2>Email Verification</h2>
        <p>Securing your guest account for online bookings, invoices, and stay reminders.</p>
      </div>
      <div className="auth-form">
        <div style={{ maxWidth: 400, textAlign: "center" }}>
          {status === "ok" && <CheckCircle2 size={54} color="#2e6b40" style={{ margin: "0 auto 14px" }} />}
          {status === "err" && <XCircle size={54} color="#9b3322" style={{ margin: "0 auto 14px" }} />}
          <h2>{status === "ok" ? "Email Verified" : status === "err" ? "Verification Failed" : "Please Wait"}</h2>
          <p className="muted" style={{ marginBottom: 24 }}>{text}</p>
          <Link to="/login" className="btn">Continue to Sign In</Link>
        </div>
      </div>
    </div>
  );
}
