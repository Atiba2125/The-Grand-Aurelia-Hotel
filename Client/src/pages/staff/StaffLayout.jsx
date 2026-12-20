import { useState } from "react";
import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, CheckSquare, ConciergeBell, Utensils, Wrench,
  Clock, Bell, UserCircle, Menu, X, ArrowLeft, LogOut,
} from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import ThemeToggle from "../../components/common/ThemeToggle";

const menu = [
  ["/staff", LayoutDashboard, "Dashboard", true],
  ["/staff/tasks", CheckSquare, "My Tasks"],
  ["/staff/guest-requests", ConciergeBell, "Guest Requests"],
  ["/staff/room-service", Utensils, "Room Service"],
  ["/staff/maintenance", Wrench, "Maintenance Requests"],
  ["/staff/attendance", Clock, "Shift & Attendance"],
  ["/staff/notifications", Bell, "Notifications"],
  ["/staff/profile", UserCircle, "My Profile"],
];

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="adm-shell">
      <aside className={"adm-side " + (open ? "open" : "")}>
        <div className="adm-brand">
          <Link to="/staff" className="logo">Grand Aurelia<span>Staff Portal</span></Link>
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
          <div className="adm-top-title">The Grand Aurelia Hotel — Staff Operations</div>
          <div className="icon-inline" style={{ gap: 14 }}>
            <ThemeToggle />
            <Link to="/staff/profile" className="adm-user">
              <i>{user?.name?.[0] || "S"}</i>
              <div>
                <b>{user?.name}</b>
                <small>{user?.department || "Staff"} • {user?.shift || "Morning"}</small>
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
