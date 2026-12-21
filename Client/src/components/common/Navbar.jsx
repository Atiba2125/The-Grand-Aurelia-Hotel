import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../../hooks/AuthContext";
import { useSite } from "../../hooks/SiteContext";
import ThemeToggle from "./ThemeToggle";

const panelRoute = {
  admin: ["/admin", "Admin Panel"],
  staff: ["/staff", "Staff Panel"],
  housekeeping: ["/housekeeping", "Housekeeping"],
  receptionist: ["/receptionist", "Receptionist"],
  customer: ["/my-bookings", "My Account"],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const { site } = useSite();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const solid = scrolled || pathname !== "/" || open;
  const panel = user && panelRoute[user.role];

  return (
    <nav className={"navbar " + (solid ? "solid" : "")}>
      <Link to="/" className="logo" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
        {site.logoUrl && <img src={site.logoUrl} alt={site.siteName} style={{ height: 38, width: 38, objectFit: "contain", borderRadius: 4 }} />}
        <div>{site.siteName || "The Grand Aurelia"}<span>{site.tagline || "Luxury Hotel"}</span></div>
      </Link>
      <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={24} /> : <Menu size={24} />}</button>

      <div className={"nav-links " + (open ? "open" : "")}>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/about">About Us</NavLink>
        <NavLink to="/rooms">Rooms</NavLink>
        <NavLink to="/services">Services</NavLink>
        <NavLink to="/gallery">Gallery</NavLink>
        <NavLink to="/offers">Offers</NavLink>
        <NavLink to="/reviews">Reviews</NavLink>
        <NavLink to="/contact">Contact Us</NavLink>
      </div>

      <div className={"nav-actions " + (open ? "open" : "")}>
        <ThemeToggle />
        {user ? (
          <>
            {panel && <NavLink to={panel[0]}>{panel[1]}</NavLink>}
            <button className="btn small" onClick={() => { logout(); navigate("/"); }}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Sign In</NavLink>
            <Link to="/register" className="btn small">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
