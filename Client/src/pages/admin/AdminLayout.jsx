import { useState } from "react";
import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, BedDouble, CalendarCheck, ConciergeBell,
  UserCog, Sparkles, CreditCard, Utensils, Star, BarChart3,
  Bell, ScrollText, Settings, Menu, X, ArrowLeft, LogOut,
} from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import ThemeToggle from "../../components/common/ThemeToggle";

const menu = [
  ["/admin", LayoutDashboard, "Dashboard", true],
  ["/admin/users", Users, "User Management"],
  ["/admin/rooms", BedDouble, "Room Management"],
  ["/admin/bookings", CalendarCheck, "Bookings"],
  ["/admin/reception", ConciergeBell, "Reception"],
  ["/admin/staff", UserCog, "Staff Management"],
  ["/admin/housekeeping", Sparkles, "Housekeeping"],
  ["/admin/finance", CreditCard, "Payments & Finance"],
  ["/admin/services", Utensils, "Services"],
  ["/admin/reviews", Star, "Reviews & Ratings"],
  ["/admin/reports", BarChart3, "Reports & Analytics"],
  ["/admin/notifications", Bell, "Notifications"],
  ["/admin/logs", ScrollText, "Activity Logs"],
  ["/admin/settings", Settings, "Website & Settings"],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="adm-shell">
      <aside className={"adm-side " + (open ? "open" : "")}>
        <div className="adm-brand">
          <Link to="/admin" className="logo">Grand Aurelia<span>Admin Panel</span></Link>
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
          <Link to="/" className="adm-foot-link"><ArrowLeft size={14} /> View Website</Link>
          <button className="btn small red icon-btn" style={{ width: "100%", marginTop: 10 }} onClick={() => { logout(); navigate("/login"); }}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-burger" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={22} /></button>
          <div className="adm-top-title">The Grand Aurelia Hotel — Management Console</div>
          <div className="icon-inline" style={{ gap: 14 }}>
            <ThemeToggle />
            <div className="adm-user">
              <i>{user?.name?.[0] || "A"}</i>
              <div>
                <b>{user?.name}</b>
                <small>Administrator</small>
              </div>
            </div>
          </div>
        </header>

        <div className="adm-body page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
