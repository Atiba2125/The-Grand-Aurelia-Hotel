import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { Heart } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { useAuth } from "../../hooks/AuthContext";
import { useSite, formatTime12 } from "../../hooks/SiteContext";
import { today } from "../../components/hotel/SearchBar";
import Stars from "../../components/common/Stars";

const FALLBACK = "https://placehold.co/800x500?text=Grand+Aurelia";

export default function HotelDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { site } = useSite();
  const navigate = useNavigate();
  const currency = site.currency || "PKR";
  const taxPct = site.taxRate ?? 10;

  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [availability, setAvailability] = useState({});
  const [trip, setTrip] = useState({
    checkIn: params.get("checkIn") || today(1),
    checkOut: params.get("checkOut") || today(2),
    guests: Number(params.get("guests")) || 2,
    rooms: Number(params.get("rooms")) || 1,
  });
  const [selected, setSelected] = useState(null);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", cnicOrPassport: "" });
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [confirmed, setConfirmed] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    api.get(`/hotels/${id}`).then((r) => setHotel(r.data.hotel)).catch((e) => setMsg({ type: "error", text: errMsg(e) }));
    api.get(`/hotels/${id}/rooms`).then((r) => setRooms(r.data.rooms));
    api.get(`/hotels/${id}/reviews`).then((r) => setReviews(r.data.reviews));
  }, [id]);

  useEffect(() => {
    if (trip.checkOut <= trip.checkIn) return;
    rooms.forEach((room) => {
      api
        .get(`/rooms/${room._id}/availability`, { params: { checkIn: trip.checkIn, checkOut: trip.checkOut } })
        .then((r) => setAvailability((a) => ({ ...a, [room._id]: r.data.available })));
    });
  }, [rooms, trip.checkIn, trip.checkOut]);

  const change = (e) => setTrip({ ...trip, [e.target.name]: e.target.value });
  const nights = Math.max(0, Math.round((new Date(trip.checkOut) - new Date(trip.checkIn)) / 86400000));

  const startBooking = (room) => {
    if (!user) return navigate("/login");
    if (user.role !== "customer") return setMsg({ type: "error", text: "Please sign in as a customer to book rooms" });
    setGuest({ name: user.name, email: user.email, phone: user.phone || "", cnicOrPassport: user.cnicOrPassport || "" });
    setSelected(room);
    setConfirmed(null);
    setMsg({ type: "", text: "" });
  };

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await api.get(`/coupons/${couponInput.trim()}`);
      setCoupon(res.data);
      setMsg({ type: "success", text: `Coupon applied: ${res.data.label}` });
    } catch (err) {
      setCoupon(null);
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const book = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/bookings", {
        roomId: selected._id, checkIn: trip.checkIn, checkOut: trip.checkOut,
        guests: Number(trip.guests), roomsBooked: Number(trip.rooms),
        guestDetails: guest, couponCode: coupon?.code || "", paymentMethod,
      });
      setConfirmed(res.data.booking);
      setSelected(null);
      setMsg({ type: "success", text: `Booking confirmed! Reference: ${res.data.booking.bookingReference}` });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const addWishlist = async () => {
    if (!user) return navigate("/login");
    try {
      await api.post(`/wishlist/${id}`);
      setMsg({ type: "success", text: "Saved to wishlist" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  if (!hotel) return msg.text ? <div className="error">{msg.text}</div> : <p>Loading...</p>;

  const subtotal = selected ? selected.pricePerNight * nights * trip.rooms : 0;
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const tax = Math.round((subtotal - discount) * (taxPct / 100));
  const grandTotal = subtotal - discount + tax;

  return (
    <>
      <div className="gallery">
        {(hotel.images?.length ? hotel.images : [FALLBACK]).map((img, i) => <img key={i} src={img} alt={hotel.name} />)}
      </div>
      <div className="row">
        <div>
          <div className="section-subtitle">{hotel.city}, {hotel.country}</div>
          <h1>{hotel.name}</h1>
          <p className="muted">{hotel.address}</p>
          <p className="icon-inline"><Stars count={hotel.starRating || 0} size={14} /> &nbsp; Rating: {hotel.averageRating || "New"} ({hotel.reviewCount} reviews)</p>
        </div>
        {user?.role === "customer" && <button className="btn small gray icon-btn" onClick={addWishlist}><Heart size={14} /> Save to Wishlist</button>}
      </div>
      <p>{hotel.description}</p>
      <p><b>Facilities:</b> {hotel.amenities?.join(", ") || "-"}</p>
      <p className="muted">
        <b>Check-in:</b> {formatTime12(site.checkInTime)} &nbsp;|&nbsp; <b>Check-out:</b> {formatTime12(site.checkOutTime)}<br />
        <b>Booking Info:</b> {site.bookingInfo}<br />
        <b>Policies:</b> {hotel.policies || site.bookingPolicies}<br />
        <b>Cancellation:</b> {site.cancellationPolicy}
      </p>

      {msg.text && <div className={msg.type} style={{ marginTop: 14 }}>{msg.text}</div>}

      {confirmed && (
        <div className="box" style={{ borderLeft: "4px solid #3d7a4f", background: "var(--cream)" }}>
          <div className="section-subtitle">Booking Confirmation</div>
          <h3>Reservation Confirmed — {confirmed.bookingReference}</h3>
          <p>
            <b>Total Paid / Payable:</b> PKR {confirmed.totalAmount?.toLocaleString()} &nbsp;|&nbsp;
            <b>Payment:</b> <span className={"tag " + confirmed.paymentStatus}>{confirmed.paymentStatus}</span>
            {confirmed.couponCode && ` (Coupon ${confirmed.couponCode} saved PKR ${confirmed.discountAmount?.toLocaleString()})`}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <Link to={`/bookings/${confirmed._id}`} className="btn small">View / Download Invoice</Link>
            <Link to="/my-bookings" className="btn small primary">Go to My Bookings</Link>
          </div>
        </div>
      )}

      <h2 style={{ marginTop: 26 }}>Available Rooms</h2>
      <div className="box search" style={{ marginBottom: 20 }}>
        <label>Check-in<input type="date" name="checkIn" min={today()} value={trip.checkIn} onChange={change} /></label>
        <label>Check-out<input type="date" name="checkOut" min={trip.checkIn} value={trip.checkOut} onChange={change} /></label>
        <label>Guests<input type="number" min="1" name="guests" value={trip.guests} onChange={change} /></label>
        <label>Rooms<input type="number" min="1" name="rooms" value={trip.rooms} onChange={change} /></label>
      </div>

      {rooms.map((room) => {
        const avail = availability[room._id];
        const canBook = avail >= trip.rooms && room.maxGuests * trip.rooms >= trip.guests && nights > 0;
        return (
          <div className="box row" key={room._id}>
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
              {room.images?.[0] && <img src={room.images[0]} alt={room.roomName} style={{ width: 130, height: 95, objectFit: "cover" }} />}
              <div>
                <h3>{room.roomName} <span className="tag">{room.roomType}</span></h3>
                <p>{room.description}</p>
                <p className="muted">Max guests: {room.maxGuests} | Beds: {room.beds} | {room.amenities?.join(", ")}</p>
                <p>{avail === undefined ? "Checking availability..." : avail > 0 ? `${avail} room(s) available` : "Not available for these dates"}</p>
              </div>
            </div>
            <div className="center">
              <p className="price">PKR {room.pricePerNight.toLocaleString()} / night</p>
              {nights > 0 && <p className="muted">{nights} night(s) ≈ PKR {(room.pricePerNight * nights * trip.rooms).toLocaleString()} + tax</p>}
              <button className="btn small" disabled={!canBook} onClick={() => startBooking(room)}>Select &amp; Book</button>
            </div>
          </div>
        );
      })}

      {selected && (
        <form className="box" onSubmit={book} style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="section-subtitle">Complete Your Reservation</div>
          <h3>Book {selected.roomName} ({nights} night{nights > 1 ? "s" : ""})</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Full Name<input required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Email<input required type="email" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Phone<input required value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} /></label>
            <label style={{ flex: 1 }}>CNIC / Passport<input value={guest.cnicOrPassport} onChange={(e) => setGuest({ ...guest, cnicOrPassport: e.target.value })} placeholder="optional" /></label>
          </div>

          <div className="adm-split" style={{ marginTop: 12 }}>
            <div>
              <label>Discount Coupon Code (Try: AURELIA20, FAMILY15, WELCOME10)
                <div className="row" style={{ marginTop: 6 }}>
                  <input style={{ flex: 1 }} placeholder="Enter coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
                  <button type="button" className="btn small primary" onClick={applyCoupon}>Apply Coupon</button>
                </div>
              </label>
              <label>Payment Option
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="online">Pay Online Now (Instant Confirmation)</option>
                  <option value="cash_on_arrival">Pay Cash at Hotel Reception</option>
                </select>
              </label>
            </div>

            <table>
              <tbody>
                <tr><td>Room Charges ({nights} nights × {trip.rooms} room)</td><td>{currency} {subtotal.toLocaleString()}</td></tr>
                {discount > 0 && <tr><td style={{ color: "#2e6b40" }}>Coupon Discount ({coupon.code} — {coupon.percent}%)</td><td style={{ color: "#2e6b40" }}>-{currency} {discount.toLocaleString()}</td></tr>}
                <tr><td>Taxes ({taxPct}%)</td><td>{currency} {tax.toLocaleString()}</td></tr>
                <tr><td><b>Total Payable</b></td><td><b style={{ color: "var(--gold)", fontSize: 18 }}>{currency} {grandTotal.toLocaleString()}</b></td></tr>
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 16 }}>
            <button className="btn">Confirm Booking</button>{" "}
            <button type="button" className="btn gray" onClick={() => setSelected(null)}>Cancel</button>
          </div>
        </form>
      )}

      <h2 style={{ marginTop: 34 }}>Guest Reviews</h2>
      {reviews.map((r) => (
        <div className="box" key={r._id}>
          <b>{r.userId?.name}</b> — <Stars count={r.rating} size={13} />
          <p>{r.comment}</p>
          {r.adminReply && <div style={{ background: "var(--cream)", padding: "8px 12px", borderLeft: "3px solid var(--gold)", fontSize: 14 }}><b>The Grand Aurelia Reply:</b> {r.adminReply}</div>}
        </div>
      ))}
      {!reviews.length && <p className="muted">No reviews yet.</p>}
    </>
  );
}
