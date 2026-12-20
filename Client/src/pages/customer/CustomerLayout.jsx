import { useState } from "react";
import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import {
  CalendarCheck, CreditCard, ConciergeBell, Star, Heart,
  Bell, UserCircle, Menu, X, ArrowLeft, LogOut, BedDouble,
} from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import ThemeToggle from "../../components/common/ThemeToggle";

const menu = [
  ["/my-bookings", CalendarCheck, "My Bookings", true],
  ["/my-bookings/payments", CreditCard, "Payments & Invoices"],
  ["/my-bookings/services", ConciergeBell, "Hotel Services"],
  ["/my-bookings/reviews", Star, "Reviews & Ratings"],
  ["/my-bookings/wishlist", Heart, "Wishlist"],
  ["/my-bookings/notifications", Bell, "Notifications"],
  ["/my-bookings/profile", UserCircle, "My Profile"],
];

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="adm-shell">
      <aside className={"adm-side " + (open ? "open" : "")}>
        <div className="adm-brand">
          <Link to="/my-bookings" className="logo">Grand Aurelia<span>Guest Portal</span></Link>
          <button className="adm-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="adm-nav">
          {menu.map(([to, Icon, label, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}>
              <Icon size={17} strokeWidth={1.75} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="adm-side-foot">
          <Link to="/rooms" className="btn small icon-btn" style={{ width: "100%", marginBottom: 10 }}>
            <BedDouble size={14} /> Book a Room
          </Link>
          <Link to="/" className="adm-foot-link"><ArrowLeft size={14} /> Back to Website</Link>
          <button className="btn small red icon-btn" style={{ width: "100%", marginTop: 10 }} onClick={() => { logout(); navigate("/login"); }}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-burger" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={22} /></button>
          <div className="adm-top-title">The Grand Aurelia Hotel — Guest Portal</div>
          <div className="icon-inline" style={{ gap: 14 }}>
            <ThemeToggle />
            <Link to="/my-bookings/profile" className="adm-user">
              <i>{user?.name?.[0] || "G"}</i>
              <div>
                <b>{user?.name}</b>
                <small>Valued Guest</small>
              </div>
            </Link>
          </div>
        </header>

        <div className="adm-body page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
