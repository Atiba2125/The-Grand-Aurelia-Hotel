import { Link } from "react-router-dom";

// Simple table used by owner and admin pages. `actions` is an optional function (booking) => buttons
export default function BookingTable({ bookings, actions }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Ref</th><th>Hotel</th><th>Guest</th><th>Dates</th><th>Total</th><th>Status</th><th>Payment</th>{actions && <th>Actions</th>}</tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b._id}>
              <td><Link to={`/bookings/${b._id}`}>{b.bookingReference}</Link></td>
              <td>{b.hotelId?.name}<br /><span className="muted">{b.roomId?.roomName} × {b.roomsBooked}</span></td>
              <td>{b.guestDetails?.name}</td>
              <td>{new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()}</td>
              <td>${b.totalAmount}</td>
              <td><span className={"tag " + b.bookingStatus}>{b.bookingStatus}</span></td>
              <td><span className={"tag " + b.paymentStatus}>{b.paymentStatus}</span></td>
              {actions && <td>{actions(b)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!bookings.length && <p className="muted">No bookings found.</p>}
    </div>
  );
}
