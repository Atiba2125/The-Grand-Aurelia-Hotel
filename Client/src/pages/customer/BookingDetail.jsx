import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { downloadBookingPdf } from "../../utils/downloadPdf";

export default function BookingDetail() {
  const { id } = useParams();
  const [b, setB] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/bookings/${id}/invoice`).then((r) => setB(r.data.booking)).catch((e) => setError(errMsg(e)));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!b) return <p>Loading...</p>;

  return (
    <div className="box">
      <div className="row">
        <div>
          <div className="section-subtitle">Official Invoice &amp; Receipt</div>
          <h2>Booking {b.bookingReference}</h2>
        </div>
        <div className="no-print" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn small icon-btn" onClick={() => downloadBookingPdf(b)}><Download size={14} /> Download PDF</button>
          <button className="btn small gray icon-btn" onClick={() => window.print()}><Printer size={14} /> Print</button>
        </div>
      </div>
      <p>
        Status: <span className={"tag " + b.bookingStatus}>{b.bookingStatus.replace("_", " ")}</span> &nbsp;
        Payment: <span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span> ({b.paymentMethod === "online" ? "Online" : "Cash"})
      </p>
      <p><b>Hotel:</b> {b.hotelId?.name}, {b.hotelId?.city}</p>
      <p><b>Room:</b> {b.roomId?.roomName} × {b.roomsBooked} {b.assignedRoomNumber && `(Assigned Room #${b.assignedRoomNumber})`}</p>
      <p><b>Guest:</b> {b.guestDetails?.name} | {b.guestDetails?.email} | {b.guestDetails?.phone} {b.guestDetails?.cnicOrPassport && `| ID: ${b.guestDetails.cnicOrPassport}`}</p>
      <p><b>Dates:</b> {new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()} ({b.totalNights} nights), {b.guests} guest(s)</p>
      <table>
        <tbody>
          <tr><td>Room Charges (PKR {b.pricePerNight?.toLocaleString()} × {b.totalNights} nights × {b.roomsBooked} room(s))</td><td>PKR {b.subtotal?.toLocaleString()}</td></tr>
          {b.discountAmount > 0 && <tr><td style={{ color: "#2e6b40" }}>Coupon Discount ({b.couponCode})</td><td style={{ color: "#2e6b40" }}>-PKR {b.discountAmount?.toLocaleString()}</td></tr>}
          <tr><td>Taxes</td><td>PKR {b.taxes?.toLocaleString()}</td></tr>
          {(b.extraCharges || []).map((c, i) => (
            <tr key={i}><td>Extra Charge: {c.label}</td><td>PKR {c.amount?.toLocaleString()}</td></tr>
          ))}
          {b.securityDeposit > 0 && <tr><td>Security Deposit Collected</td><td>PKR {b.securityDeposit?.toLocaleString()}</td></tr>}
          <tr><td><b>Final Bill Total</b></td><td><b>PKR {(b.finalBill || b.totalAmount)?.toLocaleString()}</b></td></tr>
        </tbody>
      </table>
    </div>
  );
}
