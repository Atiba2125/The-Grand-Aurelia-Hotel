import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { Heart, Download, Tag } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { useAuth } from "../../hooks/AuthContext";
import { useSite, formatTime12 } from "../../hooks/SiteContext";
import { today } from "../../components/hotel/SearchBar";
import { downloadBookingPdf } from "../../utils/downloadPdf";

const u = (id) => `https://images.unsplash.com/${id}?w=1000`;
const EXTRA_PHOTOS = [
  u("photo-1631049307264-da0ec9d70304"),
  u("photo-1582719508461-905c673771fd"),
  u("photo-1590490360182-c33d57733427"),
  u("photo-1566665797739-1674de7a421a"),
];

export default function RoomDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { site } = useSite();
  const navigate = useNavigate();
  const currency = site.currency || "PKR";
  const taxPct = site.taxRate ?? 10;
  const activeCoupons = (site.offers || []).filter((o) => o.isActive !== false && o.code);

  const [room, setRoom] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [avail, setAvail] = useState(null);
  const [trip, setTrip] = useState({
    roomId: id,
    checkIn: params.get("checkIn") || today(1),
    checkOut: params.get("checkOut") || today(2),
    guests: Number(params.get("guests")) || 2,
    roomsBooked: Number(params.get("rooms")) || 1,
  });
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", cnicOrPassport: "" });
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [savedWish, setSavedWish] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const toggleWish = async () => {
    if (!user) return navigate("/login");
    if (user.role !== "customer") return setMsg({ type: "error", text: "Wishlist is available for customer accounts" });
    try {
      const hid = room.hotelId?._id;
      if (savedWish) await api.delete(`/wishlist/${hid}`);
      else await api.post(`/wishlist/${hid}`);
      setSavedWish(!savedWish);
      setMsg({ type: "success", text: savedWish ? "Removed from Wishlist" : "Saved to your Wishlist!" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  useEffect(() => {
    setTrip((t) => ({ ...t, roomId: id }));
    api.get(`/rooms/${id}`).then((r) => setRoom(r.data.room)).catch((e) => setMsg({ type: "error", text: errMsg(e) }));
    api.get("/rooms").then((r) => setAllRooms(r.data.rooms || []));
  }, [id]);

  useEffect(() => {
    if (user) {
      setGuest({ name: user.name, email: user.email, phone: user.phone || "", cnicOrPassport: user.cnicOrPassport || "" });
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === "customer" && room?.hotelId?._id) {
      api.get("/wishlist").then((r) => {
        const ids = (r.data.hotels || []).map((h) => String(h._id));
        setSavedWish(ids.includes(String(room.hotelId._id)));
      }).catch(() => {});
    }
  }, [user, room]);

  // Real-time room availability check
  useEffect(() => {
    if (!trip.roomId || trip.checkOut <= trip.checkIn) return;
    setAvail(null);
    api
      .get(`/rooms/${trip.roomId}/availability`, { params: { checkIn: trip.checkIn, checkOut: trip.checkOut } })
      .then((r) => setAvail(r.data.available))
      .catch(() => setAvail(0));
  }, [trip.roomId, trip.checkIn, trip.checkOut]);

  if (!room) return msg.text ? <div className="error">{msg.text}</div> : <p>Loading room details...</p>;

  const photos = [...new Set([...(room.images || []), ...EXTRA_PHOTOS])].slice(0, 4);
  const nights = Math.max(0, Math.round((new Date(trip.checkOut) - new Date(trip.checkIn)) / 86400000));
  const activeRoom = allRooms.find((r) => r._id === trip.roomId) || room;
  const subtotal = activeRoom.pricePerNight * nights * trip.roomsBooked;
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const tax = Math.round((subtotal - discount) * (taxPct / 100));
  const total = subtotal - discount + tax;
  const canBook = avail !== null && avail >= trip.roomsBooked && nights > 0 && trip.guests <= activeRoom.maxGuests * trip.roomsBooked;

  const applyCoupon = async (overrideCode) => {
    const code = (typeof overrideCode === "string" ? overrideCode : couponInput).trim();
    if (!code) return;
    setCouponInput(code);
    try {
      const res = await api.get(`/coupons/${code}`);
      setCoupon(res.data);
      setMsg({ type: "success", text: `Coupon applied: ${res.data.label}` });
    } catch (err) {
      setCoupon(null);
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const book = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (user.role !== "customer") return setMsg({ type: "error", text: "Please sign in with a customer account to book online." });
    try {
      const res = await api.post("/bookings", {
        roomId: trip.roomId, checkIn: trip.checkIn, checkOut: trip.checkOut,
        guests: Number(trip.guests), roomsBooked: Number(trip.roomsBooked),
        guestDetails: guest, couponCode: coupon?.code || "", paymentMethod,
      });
      setConfirmed(res.data.booking);
      setMsg({ type: "success", text: `Reservation confirmed! Ref: ${res.data.booking.bookingReference}` });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <Link to="/rooms" style={{ color: "var(--gold)", fontFamily: "Barlow Condensed", letterSpacing: 2, textTransform: "uppercase" }}>← Back to Rooms &amp; Suites</Link>
      </div>

      {/* Multiple Room Images Gallery */}
      <div className="adm-split" style={{ marginBottom: 28 }}>
        <div>
          <img src={photos[photoIdx]} alt={room.roomName} className="room-main-img" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginTop: 10 }}>
            {photos.map((p, i) => (
              <img
                key={i}
                src={p}
                alt={`View ${i + 1}`}
                onClick={() => setPhotoIdx(i)}
                style={{ height: 80, width: "100%", objectFit: "cover", cursor: "pointer", border: i === photoIdx ? "3px solid var(--gold)" : "2px solid transparent", opacity: i === photoIdx ? 1 : 0.75 }}
              />
            ))}
          </div>
        </div>

        <div className="box" style={{ marginBottom: 0 }}>
          <div className="row">
            <span className="tag active">{room.roomType}</span>
            {(!user || user.role === "customer") && (
              <button type="button" className={"btn small icon-btn " + (savedWish ? "" : "gray")} onClick={toggleWish}>
                <Heart size={14} fill={savedWish ? "currentColor" : "none"} /> {savedWish ? "Saved" : "Save to Wishlist"}
              </button>
            )}
          </div>
          <div className="section-subtitle" style={{ marginTop: 10 }}>{room.hotelId?.name} • {room.hotelId?.city}</div>
          <h1 style={{ fontSize: 38, marginBottom: 8 }}>{room.roomName}</h1>
          <div className="price" style={{ fontSize: 28, marginBottom: 14 }}>{currency} {room.pricePerNight.toLocaleString()} <span className="muted">/ Night</span></div>
          <p>{room.description || "Elegantly appointed luxury accommodation with signature Grand Aurelia hospitality."}</p>
          <div className="line" />
          <p><b>Maximum Guest Capacity:</b> {room.maxGuests} Guests</p>
          <p><b>Beds:</b> {room.beds} Luxury Bed(s) &nbsp;|&nbsp; <b>Total Units:</b> {room.totalRooms}</p>
          <p>
            <b>Real-Time Availability:</b>{" "}
            {avail === null ? "Checking..." : avail > 0
              ? <span className="tag approved">{avail} Room(s) Available</span>
              : <span className="tag dirty">Unavailable for Selected Dates</span>}
          </p>
          <div className="line" />
          <b>Room Facilities &amp; Amenities:</b>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {(room.amenities?.length ? room.amenities : ["AC", "Smart TV", "High-Speed WiFi", "24/7 Room Service"]).map((a) => (
              <span key={a} className="tag">{a}</span>
            ))}
          </div>
          <div className="line" />
          <p className="muted" style={{ fontSize: 13 }}>
            <b>Check-in:</b> {formatTime12(site.checkInTime)} &nbsp;|&nbsp; <b>Check-out:</b> {formatTime12(site.checkOutTime)}<br />
            <b>Booking Info:</b> {site.bookingInfo}<br />
            <b>Policies:</b> {room.hotelId?.policies || site.bookingPolicies}<br />
            <b>Cancellation:</b> {site.cancellationPolicy}
          </p>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {confirmed && (
        <div className="box" style={{ borderLeft: "4px solid #3d7a4f", background: "var(--cream)" }}>
          <div className="section-subtitle">Booking Confirmation</div>
          <h3>Reservation Confirmed — {confirmed.bookingReference}</h3>
          <p>
            <b>Amount:</b> PKR {confirmed.totalAmount?.toLocaleString()} &nbsp;|&nbsp;
            <b>Payment:</b> <span className={"tag " + confirmed.paymentStatus}>{confirmed.paymentStatus}</span>
            {confirmed.couponCode && ` (Coupon ${confirmed.couponCode} applied)`}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <button type="button" className="btn small icon-btn" onClick={() => downloadBookingPdf({ ...confirmed, hotelId: room.hotelId, roomId: activeRoom })}><Download size={14} /> Download PDF</button>
            <Link to={`/bookings/${confirmed._id}`} className="btn small gray">View Invoice</Link>
            <Link to="/my-bookings" className="btn small primary">Manage in My Bookings</Link>
          </div>
        </div>
      )}

      {/* Online Booking Section */}
      <form className="box" onSubmit={book} style={{ borderTop: "3px solid var(--gold)" }}>
        <div className="section-subtitle">Instant Online Booking</div>
        <h2>Reserve Your Stay</h2>
        <div className="row">
          <label style={{ flex: 2 }}>Selected Room
            <select value={trip.roomId} onChange={(e) => setTrip({ ...trip, roomId: e.target.value })}>
              {allRooms.map((r) => <option key={r._id} value={r._id}>{r.roomName} — {r.hotelId?.name} (PKR {r.pricePerNight.toLocaleString()}/night)</option>)}
            </select>
          </label>
          <label style={{ flex: 1 }}>Check-in<input type="date" min={today()} required value={trip.checkIn} onChange={(e) => setTrip({ ...trip, checkIn: e.target.value })} /></label>
          <label style={{ flex: 1 }}>Check-out<input type="date" min={trip.checkIn} required value={trip.checkOut} onChange={(e) => setTrip({ ...trip, checkOut: e.target.value })} /></label>
          <label style={{ flex: 0.7 }}>Guests<input type="number" min="1" max={activeRoom.maxGuests * trip.roomsBooked} required value={trip.guests} onChange={(e) => setTrip({ ...trip, guests: Number(e.target.value) })} /></label>
          <label style={{ flex: 0.7 }}>Rooms<input type="number" min="1" max={Math.max(1, avail || 1)} required value={trip.roomsBooked} onChange={(e) => setTrip({ ...trip, roomsBooked: Number(e.target.value) })} /></label>
        </div>

        <div className="row">
          <label style={{ flex: 1 }}>Full Name<input required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} placeholder="Your full name" /></label>
          <label style={{ flex: 1 }}>Email Address<input type="email" required value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} placeholder="you@example.com" /></label>
          <label style={{ flex: 1 }}>Phone Number<input required value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} placeholder="+92 300 1234567" /></label>
          <label style={{ flex: 1 }}>CNIC / Passport<input value={guest.cnicOrPassport} onChange={(e) => setGuest({ ...guest, cnicOrPassport: e.target.value })} placeholder="optional" /></label>
        </div>

        <div className="adm-split" style={{ marginTop: 14 }}>
          <div>
            <label>Discount Coupon
              <div className="row" style={{ marginTop: 6 }}>
                <input style={{ flex: 1 }} placeholder="Enter promo code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
                <button type="button" className="btn small primary" onClick={() => applyCoupon()}>Apply Coupon</button>
              </div>
              <div className="demo-grid" style={{ marginTop: 8 }}>
                {activeCoupons.map((o) => (
                  <button key={o.code} type="button" className="demo-btn icon-inline" onClick={() => applyCoupon(o.code)}>
                    <Tag size={12} /> {o.code} ({o.percent}% Off)
                  </button>
                ))}
              </div>
            </label>
            <label>Payment Method
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="online">Secure Online Payment (Instant Paid)</option>
                <option value="cash_on_arrival">Cash at Hotel Reception</option>
              </select>
            </label>
          </div>

          <table>
            <tbody>
              <tr><td>{currency} {activeRoom.pricePerNight.toLocaleString()} × {nights} night(s) × {trip.roomsBooked} room(s)</td><td>{currency} {subtotal.toLocaleString()}</td></tr>
              {discount > 0 && <tr><td style={{ color: "#2e6b40" }}>Discount ({coupon.code} — {coupon.percent}%)</td><td style={{ color: "#2e6b40" }}>-{currency} {discount.toLocaleString()}</td></tr>}
              <tr><td>Taxes ({taxPct}%)</td><td>{currency} {tax.toLocaleString()}</td></tr>
              <tr><td><b>Total Booking Amount</b></td><td><b style={{ color: "var(--gold)", fontSize: 20 }}>{currency} {total.toLocaleString()}</b></td></tr>
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 18 }}>
          {user ? (
            <button className="btn" disabled={!canBook}>Book Now — Confirm Reservation</button>
          ) : (
            <Link to="/login" className="btn">Sign In to Complete Booking</Link>
          )}
        </div>
      </form>
    </>
  );
}
