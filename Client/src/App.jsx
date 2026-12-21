import { useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import Navbar from "./components/common/Navbar";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { useSite } from "./hooks/SiteContext";

import Home from "./pages/public/Home";
import Hotels from "./pages/public/Hotels";
import HotelDetails from "./pages/public/HotelDetails";
import RoomDetails from "./pages/public/RoomDetails";
import Destinations from "./pages/public/Destinations";
import Services from "./pages/public/Services";
import Gallery from "./pages/public/Gallery";
import Reviews from "./pages/public/Reviews";
import Offers from "./pages/public/Offers";
import About from "./pages/public/About";
import Contact from "./pages/public/Contact";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ForgotPassword from "./pages/public/ForgotPassword";
import VerifyEmail from "./pages/public/VerifyEmail";
import Info from "./pages/public/Info";

import CustomerLayout from "./pages/customer/CustomerLayout";
import MyBookings from "./pages/customer/MyBookings";
import CustomerPayments from "./pages/customer/CustomerPayments";
import CustomerServices from "./pages/customer/CustomerServices";
import CustomerReviews from "./pages/customer/CustomerReviews";
import CustomerNotifications from "./pages/customer/CustomerNotifications";
import CustomerProfile from "./pages/customer/CustomerProfile";
import Wishlist from "./pages/customer/Wishlist";
import Notifications from "./pages/customer/Notifications";
import BookingDetail from "./pages/customer/BookingDetail";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminHotels from "./pages/admin/AdminHotels";
import AdminRooms from "./pages/admin/AdminRooms";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminReception from "./pages/admin/AdminReception";
import AdminStaff from "./pages/admin/AdminStaff";
import AdminHousekeeping from "./pages/admin/AdminHousekeeping";
import AdminFinance from "./pages/admin/AdminFinance";
import AdminServices from "./pages/admin/AdminServices";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminReports from "./pages/admin/AdminReports";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminLogs from "./pages/admin/AdminLogs";
import AdminSettings from "./pages/admin/AdminSettings";

import StaffLayout from "./pages/staff/StaffLayout";
import StaffDashboard from "./pages/staff/StaffDashboard";
import StaffTasks from "./pages/staff/StaffTasks";
import StaffGuestRequests from "./pages/staff/StaffGuestRequests";
import StaffRoomService from "./pages/staff/StaffRoomService";
import StaffMaintenance from "./pages/staff/StaffMaintenance";
import StaffAttendance from "./pages/staff/StaffAttendance";
import StaffNotifications from "./pages/staff/StaffNotifications";
import StaffProfile from "./pages/staff/StaffProfile";
import HousekeepingLayout from "./pages/housekeeping/HousekeepingLayout";
import HKDashboard from "./pages/housekeeping/HKDashboard";
import HKRooms from "./pages/housekeeping/HKRooms";
import HKTasks from "./pages/housekeeping/HKTasks";
import HKInspection from "./pages/housekeeping/HKInspection";
import HKMaintenance from "./pages/housekeeping/HKMaintenance";
import HKInventory from "./pages/housekeeping/HKInventory";
import HKGuestRequests from "./pages/housekeeping/HKGuestRequests";
import HKNotifications from "./pages/housekeeping/HKNotifications";
import HKProfile from "./pages/housekeeping/HKProfile";
import ReceptionLayout from "./pages/receptionist/ReceptionLayout";
import ReceptionDashboard from "./pages/receptionist/ReceptionDashboard";
import ReceptionGuests from "./pages/receptionist/ReceptionGuests";
import ReceptionReservations from "./pages/receptionist/ReceptionReservations";
import ReceptionCheckInOut from "./pages/receptionist/ReceptionCheckInOut";
import ReceptionRooms from "./pages/receptionist/ReceptionRooms";
import ReceptionPayments from "./pages/receptionist/ReceptionPayments";
import ReceptionServices from "./pages/receptionist/ReceptionServices";
import ReceptionNotifications from "./pages/receptionist/ReceptionNotifications";
import ReceptionProfile from "./pages/receptionist/ReceptionProfile";

const guard = (roles, page) => <ProtectedRoute roles={roles}>{page}</ProtectedRoute>;

export default function App() {
  const { pathname } = useLocation();
  const { site } = useSite();
  const siteName = site.siteName || "The Grand Aurelia Hotel";
  const waNum = String(site.whatsappNumber || "923008554444").replace(/[^\d]/g, "");
  const isConsole = pathname.startsWith("/admin") || pathname.startsWith("/receptionist") || pathname.startsWith("/housekeeping") || pathname.startsWith("/staff") || pathname.startsWith("/my-bookings");
  const isAuth = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname.startsWith("/verify-email");
  const hideChrome = isConsole || isAuth;

  // SEO-friendly dynamic page title
  useEffect(() => {
    const titles = {
      "/": `${siteName} — Luxury Stays & Suites`,
      "/rooms": `Rooms & Suites — ${siteName}`,
      "/hotels": `Rooms & Hotels — ${siteName}`,
      "/services": `Hotel Services & Facilities — ${siteName}`,
      "/gallery": `Photo Gallery — ${siteName}`,
      "/offers": `Offers & Packages — ${siteName}`,
      "/reviews": `Reviews & Testimonials — ${siteName}`,
      "/about": `About Us — ${siteName}`,
      "/contact": `Contact Us — ${siteName}`,
    };
    document.title = titles[pathname] || siteName;
    window.scrollTo(0, 0);
  }, [pathname, siteName]);

  return (
    <>
      {!hideChrome && <Navbar />}
      <main key={isConsole ? "console" : pathname} className={hideChrome ? "" : (pathname === "/" ? "container wide" : "container") + " page"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<Hotels />} />
          <Route path="/rooms/:id" element={<RoomDetails />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/hotels/:id" element={<HotelDetails />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/services" element={<Services />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />
          <Route path="/faq" element={<Info />} />
          <Route path="/info/:page" element={<Info />} />

          <Route path="/my-bookings" element={guard(["customer"], <CustomerLayout />)}>
            <Route index element={<MyBookings />} />
            <Route path="payments" element={<CustomerPayments />} />
            <Route path="services" element={<CustomerServices />} />
            <Route path="reviews" element={<CustomerReviews />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="notifications" element={<CustomerNotifications />} />
            <Route path="profile" element={<CustomerProfile />} />
          </Route>
          <Route path="/wishlist" element={guard(["customer"], <Wishlist />)} />
          <Route path="/notifications" element={guard(null, <Notifications />)} />
          <Route path="/bookings/:id" element={guard(null, <BookingDetail />)} />

          <Route path="/admin" element={guard(["admin"], <AdminLayout />)}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="hotels" element={<AdminHotels />} />
            <Route path="rooms" element={<AdminRooms />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="reception" element={<AdminReception />} />
            <Route path="staff" element={<AdminStaff />} />
            <Route path="housekeeping" element={<AdminHousekeeping />} />
            <Route path="finance" element={<AdminFinance />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="logs" element={<AdminLogs />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="/staff" element={guard(["staff", "admin"], <StaffLayout />)}>
            <Route index element={<StaffDashboard />} />
            <Route path="tasks" element={<StaffTasks />} />
            <Route path="guest-requests" element={<StaffGuestRequests />} />
            <Route path="room-service" element={<StaffRoomService />} />
            <Route path="maintenance" element={<StaffMaintenance />} />
            <Route path="attendance" element={<StaffAttendance />} />
            <Route path="notifications" element={<StaffNotifications />} />
            <Route path="profile" element={<StaffProfile />} />
          </Route>
          <Route path="/housekeeping" element={guard(["housekeeping", "admin"], <HousekeepingLayout />)}>
            <Route index element={<HKDashboard />} />
            <Route path="rooms" element={<HKRooms />} />
            <Route path="tasks" element={<HKTasks />} />
            <Route path="inspection" element={<HKInspection />} />
            <Route path="maintenance" element={<HKMaintenance />} />
            <Route path="inventory" element={<HKInventory />} />
            <Route path="guest-requests" element={<HKGuestRequests />} />
            <Route path="notifications" element={<HKNotifications />} />
            <Route path="profile" element={<HKProfile />} />
          </Route>
          <Route path="/receptionist" element={guard(["receptionist", "admin"], <ReceptionLayout />)}>
            <Route index element={<ReceptionDashboard />} />
            <Route path="customers" element={<ReceptionGuests />} />
            <Route path="bookings" element={<ReceptionReservations />} />
            <Route path="checkin-checkout" element={<ReceptionCheckInOut />} />
            <Route path="rooms" element={<ReceptionRooms />} />
            <Route path="payments" element={<ReceptionPayments />} />
            <Route path="services" element={<ReceptionServices />} />
            <Route path="notifications" element={<ReceptionNotifications />} />
            <Route path="profile" element={<ReceptionProfile />} />
          </Route>
        </Routes>
      </main>
      {!hideChrome && (
        <footer className="footer">
          <div className="footer-grid">
            <div>
              <span className="logo" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                {site.logoUrl && <img src={site.logoUrl} alt={siteName} style={{ height: 38, width: 38, objectFit: "contain", borderRadius: 4 }} />}
                <div>{siteName}<span>{site.tagline || "Luxury Hotel"}</span></div>
              </span>
              <p>{site.aboutIntro || "Timeless five-star hospitality, royal suites, fine dining and seamless guest care."}</p>
            </div>
            <div>
              <h4>Explore</h4>
              <Link to="/rooms">Rooms &amp; Suites</Link>
              <Link to="/services">Services &amp; Facilities</Link>
              <Link to="/gallery">Gallery</Link>
              <Link to="/offers">Offers &amp; Packages</Link>
              <Link to="/reviews">Reviews</Link>
            </div>
            <div>
              <h4>Company</h4>
              <Link to="/about">About Us</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/destinations">Destinations</Link>
              <Link to="/info/faq">FAQ</Link>
              <Link to="/info/terms">Policies &amp; Terms</Link>
            </div>
            <div>
              <h4>Contact &amp; Support</h4>
              <p>Reservation: {site.contactPhone}<br />{site.contactEmail}<br />{site.address}</p>
              <a href={`https://wa.me/${waNum}`} target="_blank" rel="noreferrer" style={{ color: "var(--gold)" }}>WhatsApp Support →</a>
            </div>
          </div>
          <div className="copy">&copy; 2026 {siteName}. All rights reserved.</div>
        </footer>
      )}
      {!hideChrome && pathname !== "/" && (
        <a
          className="wa-float"
          href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hello ${siteName}, I would like assistance with a room booking.`)}`}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp Support"
        >
          <MessageCircle size={18} strokeWidth={2} /> WhatsApp Support
        </a>
      )}
    </>
  );
}
