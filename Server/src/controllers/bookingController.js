const { Booking, Room, Hotel, ActivityLog, Setting } = require("../models");
const { httpError, notify, parseDate, nightsBetween, availableRooms } = require("../utils");
const { sendMail, emailRole, invoiceBody } = require("../utils/email");
const { findCoupon } = require("./customerController");

const TAX_RATE = 0.1; // 10% tax, change as needed
const populate = [
  { path: "hotelId", select: "name city country images ownerId" },
  { path: "roomId", select: "roomName roomType" },
  { path: "userId", select: "name email" },
];

exports.create = async (req, res) => {
  const { roomId, guests, guestDetails, couponCode, paymentMethod } = req.body;
  const roomsBooked = Number(req.body.roomsBooked) || 1;
  const checkIn = parseDate(req.body.checkIn);
  const checkOut = parseDate(req.body.checkOut);

  if (!checkIn || !checkOut) throw httpError(400, "Please select valid dates");
  if (checkIn < new Date(new Date().toDateString())) throw httpError(400, "Check-in cannot be in the past");
  if (checkOut <= checkIn) throw httpError(400, "Check-out must be after check-in");
  if (!(Number(guests) >= 1)) throw httpError(400, "At least 1 guest is required");

  const room = await Room.findById(roomId);
  if (!room || !room.isActive) throw httpError(400, "Room is not available for booking");
  const hotel = await Hotel.findById(room.hotelId);
  if (!hotel || hotel.status !== "approved") throw httpError(400, "Hotel is not available for booking");
  if (guests > room.maxGuests * roomsBooked) throw httpError(400, "Too many guests for the selected rooms");

  const available = await availableRooms(room, checkIn, checkOut);
  if (roomsBooked > available) throw httpError(400, `Only ${available} room(s) available for these dates`);

  // Price, coupon discount & tax always calculated on the server using live Admin settings
  const siteSettings = await Setting.findOne().select("taxRate currency");
  const taxRate = ((siteSettings?.taxRate ?? 10) / 100);
  const currency = siteSettings?.currency || "PKR";
  const totalNights = nightsBetween(checkIn, checkOut);
  const subtotal = totalNights * room.pricePerNight * roomsBooked;
  const code = String(couponCode || "").trim().toUpperCase();
  const coupon = code ? await findCoupon(code) : null;
  if (code && !coupon) throw httpError(400, "Invalid coupon code");
  const discountAmount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const taxable = Math.max(subtotal - discountAmount, 0);
  const taxes = Math.round(taxable * taxRate * 100) / 100;
  const totalAmount = taxable + taxes;
  const isOnline = paymentMethod === "online";

  const booking = await Booking.create({
    bookingReference: "GA" + Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 90 + 10),
    userId: req.user._id,
    hotelId: hotel._id,
    roomId: room._id,
    checkIn,
    checkOut,
    guests,
    roomsBooked,
    guestDetails: {
      name: guestDetails?.name || req.user.name,
      email: guestDetails?.email || req.user.email,
      phone: guestDetails?.phone || req.user.phone,
      cnicOrPassport: guestDetails?.cnicOrPassport || req.user.cnicOrPassport || "",
    },
    totalNights,
    pricePerNight: room.pricePerNight,
    subtotal,
    couponCode: coupon ? code : "",
    discountAmount,
    taxes,
    totalAmount,
    finalBill: totalAmount,
    currency,
    paymentMethod: isOnline ? "online" : "cash_on_arrival",
    bookingStatus: "confirmed",
    paymentStatus: isOnline ? "paid" : "pending",
  });

  await notify(req.user._id, "Booking Confirmed", `Your booking ${booking.bookingReference} at ${hotel.name} is confirmed (PKR ${totalAmount.toLocaleString()}).`, "booking");
  if (isOnline) await notify(req.user._id, "Payment Confirmed", `Online payment of PKR ${totalAmount.toLocaleString()} received for ${booking.bookingReference}.`, "payment");
  await notify(hotel.ownerId, "New booking", `New booking ${booking.bookingReference} for ${hotel.name}.`, "booking");
  await ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module: "Bookings", action: "Created booking", details: `${booking.bookingReference} (${hotel.name})` });

  // Customer, Admin & Receptionist emails (awaited in parallel for serverless reliability)
  const guestEmail = booking.guestDetails?.email || req.user.email;
  const newBookingMsg = {
    subject: `New Booking (${booking.bookingReference})`,
    heading: "New Room Booking Alert",
    body: `<p><b>Guest:</b> ${booking.guestDetails?.name} (${booking.guestDetails?.phone || "-"})<br/><b>Room:</b> ${room.roomName} × ${roomsBooked} at ${hotel.name}<br/><b>Dates:</b> ${checkIn.toLocaleDateString()} → ${checkOut.toLocaleDateString()}<br/><b>Total:</b> PKR ${totalAmount.toLocaleString()}</p>`,
  };
  const mailJobs = [
    sendMail({
      to: guestEmail,
      subject: `Booking Confirmed (${booking.bookingReference})`,
      heading: "Your Reservation is Confirmed!",
      body: `<p>Dear ${booking.guestDetails?.name}, your stay at <b>${hotel.name}</b> (${room.roomName}) from <b>${checkIn.toLocaleDateString()}</b> to <b>${checkOut.toLocaleDateString()}</b> is confirmed.</p><p><b>Reference:</b> ${booking.bookingReference}<br/><b>Total Amount:</b> PKR ${totalAmount.toLocaleString()}</p>`,
      ctaText: "View Booking",
      ctaUrl: `${process.env.CLIENT_URL}/bookings/${booking._id}`,
    }),
    emailRole("admin", newBookingMsg),
    emailRole("receptionist", newBookingMsg),
  ];
  if (isOnline) {
    mailJobs.push(
      sendMail({
        to: guestEmail,
        subject: `Payment Confirmation & Invoice (${booking.bookingReference})`,
        heading: "Payment Received — Official Invoice",
        body: invoiceBody(booking, hotel.name, room.roomName),
      }),
      emailRole("admin", {
        subject: `Payment Received (${booking.bookingReference})`,
        heading: "Online Payment Received",
        body: `<p><b>${booking.guestDetails?.name}</b> paid <b>PKR ${totalAmount.toLocaleString()}</b> online for ${hotel.name} (${room.roomName}).</p>`,
      })
    );
  }
  if (available - roomsBooked <= 1) {
    mailJobs.push(
      emailRole("admin", {
        subject: `Low Room Availability — ${room.roomName}`,
        heading: "Low Room Availability Alert",
        body: `<p>Only <b>${Math.max(available - roomsBooked, 0)}</b> unit(s) of <b>${room.roomName}</b> (${hotel.name}) remain available for ${checkIn.toLocaleDateString()} – ${checkOut.toLocaleDateString()}.</p>`,
      })
    );
  }
  await Promise.allSettled(mailJobs);

  res.status(201).json({ booking });
};

exports.myBookings = async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id }).populate(populate).sort("-createdAt");
  res.json({ bookings });
};

// Customer: own booking, Admin/Receptionist: any
const loadBooking = async (req) => {
  const booking = await Booking.findById(req.params.id).populate(populate);
  if (!booking) throw httpError(404, "Booking not found");
  const u = req.user;
  const isCustomer = String(booking.userId?._id) === String(u._id);
  if (!isCustomer && !["admin", "receptionist"].includes(u.role)) throw httpError(403, "Not allowed");
  return { booking, isCustomer };
};

exports.getOne = async (req, res) => {
  res.json({ booking: (await loadBooking(req)).booking });
};

exports.cancel = async (req, res) => {
  const { booking, isCustomer } = await loadBooking(req);
  if (!["pending", "confirmed"].includes(booking.bookingStatus)) throw httpError(400, "This booking cannot be cancelled");
  const hoursLeft = (booking.checkIn - new Date()) / 3600000;
  if (isCustomer && req.user.role === "customer" && hoursLeft < 0) throw httpError(400, "Stay already started, cannot cancel");

  booking.bookingStatus = "cancelled";
  // Cancellation policy: full refund request if cancelled 48+ hours before check-in
  if (booking.paymentStatus === "paid") {
    if (hoursLeft >= 48) {
      booking.paymentStatus = "refunded";
      booking.refundStatus = "approved";
    } else {
      booking.refundStatus = "requested";
    }
  }
  await booking.save();

  await notify(booking.userId?._id, "Booking Cancelled", `Booking ${booking.bookingReference} was cancelled.`, "cancellation");
  await notify(booking.hotelId?.ownerId, "Booking Cancelled", `Booking ${booking.bookingReference} was cancelled.`, "cancellation");
  await ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module: "Bookings", action: "Cancelled booking", details: booking.bookingReference });

  // Customer, Admin & Receptionist: Booking Cancellation Email
  const cancelBody = `<p>Booking <b>${booking.bookingReference}</b> for <b>${booking.guestDetails?.name}</b> at ${booking.hotelId?.name} (${booking.roomId?.roomName}) has been cancelled.</p>`;
  await Promise.allSettled([
    sendMail({ to: booking.guestDetails?.email || booking.userId?.email, subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancellation Confirmation", body: cancelBody }),
    emailRole("admin", { subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancellation Alert", body: cancelBody }),
    emailRole("receptionist", { subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancellation Alert", body: cancelBody }),
  ]);

  res.json({ booking });
};

exports.invoice = exports.getOne; // client shows a printable invoice from booking data

// Owner
exports.ownerBookings = async (req, res) => {
  const hotels = await Hotel.find({ ownerId: req.user._id }).select("_id");
  const bookings = await Booking.find({ hotelId: { $in: hotels.map((h) => h._id) } }).populate(populate).sort("-createdAt");
  res.json({ bookings });
};

exports.ownerStatus = async (req, res) => {
  const { status } = req.body;
  if (!["confirmed", "completed"].includes(status)) throw httpError(400, "Allowed statuses: confirmed, completed");
  const { booking } = await loadBooking(req);
  if (booking.bookingStatus === "cancelled") throw httpError(400, "Booking is cancelled");
  booking.bookingStatus = status;
  if (status === "completed") booking.paymentStatus = "paid"; // cash collected at hotel
  await booking.save();
  await notify(booking.userId._id, `Booking ${status}`, `Booking ${booking.bookingReference} is now ${status}.`, "booking");
  res.json({ booking });
};

// Admin
exports.adminBookings = async (req, res) => {
  res.json({ bookings: await Booking.find().populate(populate).sort("-createdAt").limit(200) });
};
