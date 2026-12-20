import { jsPDF } from "jspdf";

// Generates and directly downloads a branded PDF booking confirmation & invoice
export function downloadBookingPdf(b) {
  const doc = new jsPDF();
  const gold = [170, 132, 83];
  const dark = [21, 21, 21];

  // Header Banner
  doc.setFillColor(...dark);
  doc.rect(0, 0, 210, 36, "F");
  doc.setFillColor(...gold);
  doc.rect(0, 36, 210, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.text("THE GRAND AURELIA HOTEL", 16, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...gold);
  doc.text("OFFICIAL BOOKING CONFIRMATION & INVOICE", 16, 27);

  // Reference & Status
  doc.setTextColor(34, 34, 34);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`Booking Reference: ${b.bookingReference}`, 16, 50);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Issued: ${new Date().toLocaleDateString()}`, 155, 50);
  doc.text(`Booking Status: ${(b.bookingStatus || "").toUpperCase()}`, 16, 58);
  doc.text(`Payment: ${(b.paymentStatus || "").toUpperCase()} (${b.paymentMethod === "online" ? "Online" : "Cash"})`, 105, 58);

  // Guest & Stay Box
  doc.setDrawColor(230, 230, 230);
  doc.setFillColor(248, 245, 240);
  doc.rect(16, 66, 178, 42, "FD");
  let y = 74;
  doc.setFont("helvetica", "bold");
  doc.text("Guest & Reservation Details", 22, y);
  doc.setFont("helvetica", "normal");
  y += 7;
  doc.text(`Guest: ${b.guestDetails?.name || "-"}   |   Phone: ${b.guestDetails?.phone || "-"}`, 22, y);
  y += 6;
  doc.text(`Email: ${b.guestDetails?.email || "-"}${b.guestDetails?.cnicOrPassport ? `   |   ID: ${b.guestDetails.cnicOrPassport}` : ""}`, 22, y);
  y += 6;
  doc.text(`Hotel: ${b.hotelId?.name || "The Grand Aurelia Hotel"} (${b.hotelId?.city || ""})`, 22, y);
  y += 6;
  doc.text(`Room: ${b.roomId?.roomName || "-"} x ${b.roomsBooked}${b.assignedRoomNumber ? ` (Room #${b.assignedRoomNumber})` : ""}   |   Guests: ${b.guests}`, 22, y);
  y += 6;
  doc.text(`Dates: ${new Date(b.checkIn).toLocaleDateString()} to ${new Date(b.checkOut).toLocaleDateString()} (${b.totalNights} night(s))`, 22, y);

  // Charges Table
  y = 122;
  doc.setFillColor(...dark);
  doc.rect(16, y, 178, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("Description", 20, y + 6);
  doc.text("Amount (PKR)", 160, y + 6);

  doc.setTextColor(34, 34, 34);
  doc.setFont("helvetica", "normal");
  const rows = [
    [`Room Charges (PKR ${(b.pricePerNight || 0).toLocaleString()} x ${b.totalNights} nights x ${b.roomsBooked})`, `PKR ${(b.subtotal || 0).toLocaleString()}`],
  ];
  if (b.discountAmount > 0) rows.push([`Coupon Discount (${b.couponCode})`, `-PKR ${b.discountAmount.toLocaleString()}`]);
  rows.push(["Taxes (10%)", `PKR ${(b.taxes || 0).toLocaleString()}`]);
  (b.extraCharges || []).forEach((c) => rows.push([`Extra Charge: ${c.label}`, `PKR ${(c.amount || 0).toLocaleString()}`]));
  if (b.securityDeposit > 0) rows.push(["Security Deposit Collected (Refundable)", `PKR ${b.securityDeposit.toLocaleString()}`]);

  y += 16;
  rows.forEach(([desc, val]) => {
    doc.text(desc, 20, y);
    doc.text(val, 160, y);
    doc.setDrawColor(235, 235, 235);
    doc.line(16, y + 3, 194, y + 3);
    y += 10;
  });

  // Total
  y += 4;
  doc.setFillColor(248, 245, 240);
  doc.rect(16, y - 6, 178, 12, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("FINAL TOTAL", 20, y + 2);
  doc.setTextColor(...gold);
  doc.text(`PKR ${(b.finalBill || b.totalAmount || 0).toLocaleString()}`, 155, y + 2);

  // Footer
  doc.setTextColor(120, 120, 120);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("The Grand Aurelia Hotel • Main Boulevard, Gulberg III, Lahore • +92 300 855 4444 • info@grandaurelia.com", 16, 282);

  doc.save(`Grand-Aurelia-Invoice-${b.bookingReference}.pdf`);
}
