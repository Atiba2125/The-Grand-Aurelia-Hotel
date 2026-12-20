const bcrypt = require("bcryptjs");
const { User, Hotel, Room, Booking, Task, Notification, ActivityLog, GuestRequest } = require("../models");
const { httpError, notify, parseDate, nightsBetween, availableRooms } = require("../utils");
const { sendMail, emailRole, invoiceBody } = require("../utils/email");

const populateBooking = [
  { path: "hotelId", select: "name city" },
  { path: "roomId", select: "roomName roomType pricePerNight cleaningStatus totalRooms" },
  { path: "userId", select: "name email phone cnicOrPassport identityVerified" },
];

const log = (req, module, action, details = "") =>
  ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module, action, details });

// ---------- 1. Dashboard ----------
exports.overview = async (req, res) => {
  const todayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  const [bookings, rooms] = await Promise.all([
    Booking.find().populate(populateBooking).sort("-createdAt"),
    Room.find({ isActive: true }).populate("hotelId", "name city"),
  ]);

  const totalUnits = rooms.reduce((s, r) => s + (r.totalRooms || 0), 0);
  const currentStays = bookings.filter((b) => b.bookingStatus === "checked_in");
  const occupiedRooms = currentStays.reduce((s, b) => s + (b.roomsBooked || 1), 0);
  const todayArrivals = bookings.filter((b) => b.checkIn >= todayStart && b.checkIn < todayEnd && ["pending", "confirmed", "checked_in"].includes(b.bookingStatus));
  const todayDepartures = bookings.filter((b) => b.checkOut >= todayStart && b.checkOut < todayEnd && ["confirmed", "checked_in", "completed"].includes(b.bookingStatus));

  res.json({
    stats: {
      totalBookings: bookings.length,
      todayCheckIns: todayArrivals.length,
      todayCheckOuts: todayDepartures.length,
      availableRooms: Math.max(totalUnits - occupiedRooms, 0),
      occupiedRooms,
      pendingReservations: bookings.filter((b) => b.bookingStatus === "pending").length,
      currentGuests: currentStays.reduce((s, b) => s + (b.guests || 1), 0),
    },
    recentBookings: bookings.slice(0, 6),
    todayArrivals,
    todayDepartures,
    currentStays,
  });
};

// ---------- 2. Customer Management ----------
exports.listGuests = async (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  const [customers, bookings] = await Promise.all([
    User.find({ role: "customer" }).select("-passwordHash").sort("-createdAt"),
    Booking.find().select("userId bookingStatus totalAmount finalBill paymentStatus"),
  ]);
  let list = customers.map((c) => {
    const mine = bookings.filter((b) => String(b.userId) === String(c._id));
    const active = mine.filter((b) => b.bookingStatus !== "cancelled");
    return {
      ...c.toObject(),
      bookingsCount: mine.length,
      totalSpent: active.reduce((s, b) => s + (b.finalBill || b.totalAmount || 0), 0),
      outstanding: active.filter((b) => b.paymentStatus === "pending").reduce((s, b) => s + (b.finalBill || b.totalAmount || 0), 0),
    };
  });
  if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q) || (c.cnicOrPassport || "").toLowerCase().includes(q));
  res.json({ guests: list });
};

const stripSecret = (u) => {
  const obj = u.toObject ? u.toObject() : { ...u };
  delete obj.passwordHash;
  return obj;
};

exports.createGuest = async (req, res) => {
  const { name, email, phone, cnicOrPassport, identityVerified } = req.body;
  if (!name || !email) throw httpError(400, "Customer name and email are required");
  if (await User.findOne({ email: email.toLowerCase() })) throw httpError(400, "Customer email already registered");
  const guest = await User.create({
    name, email, phone: phone || "", cnicOrPassport: cnicOrPassport || "",
    identityVerified: Boolean(identityVerified || cnicOrPassport),
    role: "customer", passwordHash: await bcrypt.hash("123456", 10),
  });
  await log(req, "Customers", "Registered walk-in customer", guest.name);
  res.status(201).json({ guest: stripSecret(guest) });
};

exports.updateGuest = async (req, res) => {
  const { name, phone, cnicOrPassport, identityVerified } = req.body;
  const guest = await User.findById(req.params.id);
  if (!guest || guest.role !== "customer") throw httpError(404, "Customer not found");
  if (name) guest.name = name;
  if (phone !== undefined) guest.phone = phone;
  if (cnicOrPassport !== undefined) guest.cnicOrPassport = cnicOrPassport;
  if (identityVerified !== undefined) guest.identityVerified = Boolean(identityVerified);
  await guest.save();
  await log(req, "Customers", "Updated customer details", guest.name);
  res.json({ guest: stripSecret(guest) });
};

exports.verifyGuest = async (req, res) => {
  const { cnicOrPassport } = req.body;
  const guest = await User.findById(req.params.id);
  if (!guest) throw httpError(404, "Customer not found");
  if (cnicOrPassport) guest.cnicOrPassport = cnicOrPassport;
  if (!guest.cnicOrPassport) throw httpError(400, "Please enter CNIC or Passport number to verify");
  guest.identityVerified = true;
  await guest.save();
  await log(req, "Customers", "Verified guest identity", `${guest.name} (${guest.cnicOrPassport})`);
  res.json({ guest: stripSecret(guest) });
};

exports.guestHistory = async (req, res) => {
  const guest = await User.findById(req.params.id).select("-passwordHash");
  if (!guest) throw httpError(404, "Customer not found");
  const [bookings, requests] = await Promise.all([
    Booking.find({ userId: guest._id }).populate(populateBooking).sort("-createdAt"),
    GuestRequest.find({ userId: guest._id }).sort("-createdAt"),
  ]);
  res.json({ guest, bookings, requests });
};

// ---------- 3. Booking Management ----------
exports.listBookings = async (req, res) => {
  const { q, status } = req.query;
  const filter = status && status !== "all" ? { bookingStatus: status } : {};
  let bookings = await Booking.find(filter).populate(populateBooking).sort("-createdAt").limit(150);
  if (q) {
    const s = q.toLowerCase();
    bookings = bookings.filter(
      (b) =>
        (b.bookingReference || "").toLowerCase().includes(s) ||
        (b.guestDetails?.name || "").toLowerCase().includes(s) ||
        (b.guestDetails?.phone || "").toLowerCase().includes(s) ||
        (b.guestDetails?.cnicOrPassport || "").toLowerCase().includes(s)
    );
  }
  res.json({ bookings });
};

exports.createBooking = async (req, res) => {
  const { roomId, checkIn, checkOut, guests, roomsBooked, guestName, guestEmail, guestPhone, cnicOrPassport, assignedRoomNumber, isWalkIn, paymentMethod } = req.body;
  const from = parseDate(checkIn);
  const to = parseDate(checkOut);
  if (!from || !to || to <= from) throw httpError(400, "Check-out must be after check-in");

  const room = await Room.findById(roomId);
  if (!room || !room.isActive) throw httpError(400, "Selected room is not available");
  const hotel = await Hotel.findById(room.hotelId);
  if (!hotel) throw httpError(404, "Hotel not found");

  const qty = Number(roomsBooked) || 1;
  const avail = await availableRooms(room, from, to);
  if (qty > avail) throw httpError(400, `Only ${avail} room(s) available for these dates`);

  const email = (guestEmail || `walkin_${Date.now()}@grandaurelia.local`).toLowerCase();
  let customer = await User.findOne({ email });
  if (!customer) {
    customer = await User.create({
      name: guestName || "Walk-in Guest", email, phone: guestPhone || "",
      cnicOrPassport: cnicOrPassport || "", identityVerified: Boolean(cnicOrPassport),
      role: "customer", passwordHash: await bcrypt.hash("123456", 10),
    });
  }

  const totalNights = nightsBetween(from, to);
  const subtotal = totalNights * room.pricePerNight * qty;
  const taxes = Math.round(subtotal * 10) / 100;
  const totalAmount = subtotal + taxes;

  const booking = await Booking.create({
    bookingReference: (isWalkIn ? "GAW" : "GAR") + Date.now().toString(36).toUpperCase().slice(-5),
    userId: customer._id, hotelId: hotel._id, roomId: room._id,
    checkIn: from, checkOut: to, guests: Number(guests) || 2, roomsBooked: qty,
    assignedRoomNumber: assignedRoomNumber || "", isWalkIn: Boolean(isWalkIn),
    guestDetails: { name: guestName || customer.name, email, phone: guestPhone || customer.phone, cnicOrPassport: cnicOrPassport || customer.cnicOrPassport },
    totalNights, pricePerNight: room.pricePerNight, subtotal, taxes, totalAmount, finalBill: totalAmount,
    currency: "PKR", paymentMethod: paymentMethod === "online" ? "online" : "cash_on_arrival",
    bookingStatus: "confirmed", paymentStatus: "pending",
  });

  await Notification.create({ userId: req.user._id, title: `New Booking ${booking.bookingReference}`, message: `${booking.guestDetails.name} booked ${room.roomName} (PKR ${totalAmount.toLocaleString()}).`, type: "booking" });
  await notify(customer._id, "Booking Confirmed", `Your reservation ${booking.bookingReference} at ${hotel.name} is confirmed.`, "booking");
  await log(req, "Reception", isWalkIn ? "Created walk-in booking" : "Created booking", booking.bookingReference);

  const mailJobs = [
    sendMail({ to: email, subject: `Booking Confirmed (${booking.bookingReference})`, heading: "Reservation Confirmed", body: `<p>Dear ${booking.guestDetails.name}, your booking <b>${booking.bookingReference}</b> at ${hotel.name} (${room.roomName}) is confirmed. Total: <b>PKR ${totalAmount.toLocaleString()}</b>.</p>` }),
    emailRole("admin", { subject: `New Booking (${booking.bookingReference})`, heading: "New Booking at Front Desk", body: `<p><b>${booking.guestDetails.name}</b> booked ${room.roomName} (${hotel.name}) — PKR ${totalAmount.toLocaleString()}.</p>` }),
  ];
  if (avail - qty <= 1) mailJobs.push(emailRole("admin", { subject: `Low Room Availability — ${room.roomName}`, heading: "Low Room Availability Alert", body: `<p>Only ${Math.max(avail - qty, 0)} unit(s) of ${room.roomName} left for these dates.</p>` }));
  await Promise.allSettled(mailJobs);
  res.status(201).json({ booking });
};

exports.modifyBooking = async (req, res) => {
  const { checkIn, checkOut, guests, roomsBooked, roomId, bookingStatus, assignedRoomNumber } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, "Booking not found");

  if (bookingStatus === "cancelled") {
    if (!["pending", "confirmed"].includes(booking.bookingStatus)) throw httpError(400, "Only pending or confirmed bookings can be cancelled");
    booking.bookingStatus = "cancelled";
    await Notification.create({ userId: req.user._id, title: `Booking Cancelled (${booking.bookingReference})`, message: `Reservation for ${booking.guestDetails?.name} was cancelled.`, type: "cancellation" });
  } else if (bookingStatus && ["pending", "confirmed"].includes(bookingStatus)) {
    booking.bookingStatus = bookingStatus;
  }

  if (roomId && String(roomId) !== String(booking.roomId)) {
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) throw httpError(400, "Room not available");
    booking.roomId = room._id;
    booking.hotelId = room.hotelId;
    booking.pricePerNight = room.pricePerNight;
  }
  if (assignedRoomNumber !== undefined) booking.assignedRoomNumber = assignedRoomNumber;
  if (checkIn) booking.checkIn = parseDate(checkIn) || booking.checkIn;
  if (checkOut) booking.checkOut = parseDate(checkOut) || booking.checkOut;
  if (booking.checkOut <= booking.checkIn) throw httpError(400, "Check-out must be after check-in");
  if (guests) booking.guests = Number(guests);
  if (roomsBooked) booking.roomsBooked = Number(roomsBooked);

  const nights = Math.max(1, nightsBetween(booking.checkIn, booking.checkOut));
  booking.totalNights = nights;
  booking.subtotal = nights * booking.pricePerNight * booking.roomsBooked;
  const taxable = Math.max(booking.subtotal - (booking.discountAmount || 0), 0);
  booking.taxes = Math.round(taxable * 10) / 100;
  booking.totalAmount = taxable + booking.taxes;
  booking.finalBill = booking.totalAmount + (booking.extraChargesTotal || 0);

  await booking.save();
  await log(req, "Reception", "Updated reservation", `${booking.bookingReference} (${booking.bookingStatus})`);
  if (booking.guestDetails?.email) {
    if (booking.bookingStatus === "cancelled") {
      await Promise.allSettled([
        sendMail({ to: booking.guestDetails.email, subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancelled", body: `<p>Your booking <b>${booking.bookingReference}</b> has been cancelled by reception.</p>` }),
        emailRole("admin", { subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancellation Alert", body: `<p>Reception cancelled booking ${booking.bookingReference} (${booking.guestDetails.name}).</p>` }),
      ]);
    } else {
      await sendMail({ to: booking.guestDetails.email, subject: `Booking Updated (${booking.bookingReference})`, heading: "Your Booking Details Were Updated", body: `<p>Your reservation <b>${booking.bookingReference}</b> has been updated. Dates: ${new Date(booking.checkIn).toLocaleDateString()} → ${new Date(booking.checkOut).toLocaleDateString()}. Total: <b>PKR ${(booking.finalBill || booking.totalAmount).toLocaleString()}</b>.</p>` });
    }
  }
  res.json({ booking });
};

// ---------- 4. Check-in / Check-out ----------
exports.checkIn = async (req, res) => {
  const { guestName, guestPhone, cnicOrPassport, assignedRoomNumber, roomId, securityDeposit } = req.body;
  if (!cnicOrPassport) throw httpError(400, "CNIC / Passport number is required for check-in");
  if (!assignedRoomNumber) throw httpError(400, "Please assign a room number");

  const booking = await Booking.findById(req.params.id).populate("hotelId", "name");
  if (!booking) throw httpError(404, "Booking not found");
  if (!["pending", "confirmed"].includes(booking.bookingStatus)) throw httpError(400, "Booking is not ready for check-in");

  if (roomId && String(roomId) !== String(booking.roomId)) {
    const room = await Room.findById(roomId);
    if (!room) throw httpError(404, "Room not found");
    booking.roomId = room._id;
    booking.pricePerNight = room.pricePerNight;
  }

  booking.guestDetails = { ...booking.guestDetails, name: guestName || booking.guestDetails?.name, phone: guestPhone || booking.guestDetails?.phone, cnicOrPassport };
  booking.cnicVerified = true;
  booking.assignedRoomNumber = assignedRoomNumber;
  booking.securityDeposit = Number(securityDeposit) || 0;
  booking.bookingStatus = "checked_in";
  booking.checkedInAt = new Date();
  await booking.save();

  // Update room status to Occupied
  await Room.findByIdAndUpdate(booking.roomId, { cleaningStatus: "occupied", housekeepingNote: `Occupied by ${booking.guestDetails.name} (Room #${assignedRoomNumber})` });
  if (booking.userId) await User.findByIdAndUpdate(booking.userId, { cnicOrPassport, identityVerified: true });

  await notify(booking.userId, "Welcome to The Grand Aurelia", `You are checked in to Room #${assignedRoomNumber}.`, "booking");
  await log(req, "Check-In", "Processed check-in", `${booking.bookingReference} → Room #${assignedRoomNumber} (Occupied)`);

  res.json({ booking: await Booking.findById(booking._id).populate(populateBooking) });
};

exports.addExtraCharge = async (req, res) => {
  const { label, amount } = req.body;
  if (!label || !(Number(amount) > 0)) throw httpError(400, "Charge label and positive amount are required");
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, "Booking not found");

  booking.extraCharges.push({ label, amount: Number(amount) });
  booking.extraChargesTotal = booking.extraCharges.reduce((s, c) => s + c.amount, 0);
  booking.finalBill = booking.totalAmount + booking.extraChargesTotal;
  await booking.save();
  res.json({ booking: await Booking.findById(booking._id).populate(populateBooking) });
};

exports.checkOut = async (req, res) => {
  const { paymentMethod } = req.body;
  const booking = await Booking.findById(req.params.id).populate("hotelId", "name").populate("roomId", "roomName");
  if (!booking) throw httpError(404, "Booking not found");
  if (booking.bookingStatus !== "checked_in") throw httpError(400, "Only checked-in guests can be checked out");

  booking.extraChargesTotal = (booking.extraCharges || []).reduce((s, c) => s + c.amount, 0);
  booking.finalBill = booking.totalAmount + booking.extraChargesTotal;
  if (paymentMethod) booking.paymentMethod = paymentMethod;
  booking.paymentStatus = "paid";
  booking.bookingStatus = "completed";
  booking.checkedOutAt = new Date();
  await booking.save();

  // Update room status to dirty & notify housekeeping
  if (booking.roomId?._id) {
    await Room.findByIdAndUpdate(booking.roomId._id, {
      cleaningStatus: "dirty",
      inspectionStatus: "pending",
      housekeepingNote: `Checked out (Room #${booking.assignedRoomNumber || booking.roomId.roomName}) — Needs cleaning`,
    });
  }
  await Task.create({
    title: `Clean Room after Check-out (#${booking.assignedRoomNumber || booking.roomId?.roomName || "-"})`,
    description: `Guest ${booking.guestDetails?.name} checked out.`,
    roomId: booking.roomId?._id, hotelId: booking.hotelId?._id, assignedRole: "housekeeping", priority: "high", createdBy: req.user._id,
  });
  await Notification.create({ userId: req.user._id, title: `Check-out Paid (${booking.bookingReference})`, message: `PKR ${booking.finalBill.toLocaleString()} settled. Room sent for cleaning.`, type: "payment" });
  await log(req, "Check-Out", "Processed check-out", `${booking.bookingReference} — PKR ${booking.finalBill.toLocaleString()}`);

  const checkoutMails = [
    emailRole("admin", { subject: `Payment Received (${booking.bookingReference})`, heading: "Check-out Payment Settled", body: `<p>PKR ${booking.finalBill.toLocaleString()} collected from ${booking.guestDetails?.name} at check-out.</p>` }),
    emailRole("housekeeping", { subject: `Urgent Room Cleaning — #${booking.assignedRoomNumber || booking.roomId?.roomName || "-"}`, heading: "Urgent Post Check-Out Cleaning", body: `<p>Guest checked out from <b>${booking.roomId?.roomName || "Room"}</b> (Room #${booking.assignedRoomNumber || "-"}). Please clean immediately.</p>` }),
  ];
  if (booking.guestDetails?.email) {
    checkoutMails.push(sendMail({ to: booking.guestDetails.email, subject: `Payment Confirmation & Invoice (${booking.bookingReference})`, heading: "Thank You — Final Invoice", body: invoiceBody(booking, booking.hotelId?.name, booking.roomId?.roomName) }));
  }
  await Promise.allSettled(checkoutMails);

  res.json({ booking: await Booking.findById(booking._id).populate(populateBooking) });
};

// ---------- 5. Room Management ----------
exports.roomStatusList = async (req, res) => {
  const [rooms, bookings] = await Promise.all([
    Room.find({ isActive: true }).populate("hotelId", "name city"),
    Booking.find({ bookingStatus: { $in: ["confirmed", "checked_in"] } }).select("roomId bookingStatus roomsBooked"),
  ]);
  const list = rooms.map((r) => {
    const occupied = bookings.filter((b) => String(b.roomId) === String(r._id) && b.bookingStatus === "checked_in").reduce((s, b) => s + b.roomsBooked, 0);
    const reserved = bookings.filter((b) => String(b.roomId) === String(r._id) && b.bookingStatus === "confirmed").reduce((s, b) => s + b.roomsBooked, 0);
    return { ...r.toObject(), occupied, reserved, available: Math.max(r.totalRooms - occupied - reserved, 0) };
  });
  res.json({ rooms: list });
};

exports.requestMaintenance = async (req, res) => {
  const { issue } = req.body;
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  room.cleaningStatus = "maintenance";
  room.housekeepingNote = issue || "Maintenance requested by front desk";
  await room.save();
  await GuestRequest.create({ roomId: room._id, type: "maintenance", subject: `Maintenance: ${room.roomName}`, message: room.housekeepingNote, createdBy: req.user._id });
  await Task.create({ title: `Maintenance: ${room.roomName}`, description: room.housekeepingNote, roomId: room._id, hotelId: room.hotelId, assignedRole: "staff", priority: "high", createdBy: req.user._id });
  await Notification.create({ userId: req.user._id, title: `Maintenance Requested — ${room.roomName}`, message: room.housekeepingNote, type: "maintenance" });
  await log(req, "Rooms", "Requested room maintenance", `${room.roomName}: ${room.housekeepingNote}`);
  res.json({ room });
};

exports.requestCleaning = async (req, res) => {
  const { note } = req.body;
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  room.cleaningStatus = "dirty";
  room.housekeepingNote = note || "Cleaning requested by reception";
  await room.save();
  await Task.create({ title: `Clean Room: ${room.roomName}`, description: room.housekeepingNote, roomId: room._id, hotelId: room.hotelId, assignedRole: "housekeeping", priority: "high", createdBy: req.user._id });
  await Notification.create({ userId: req.user._id, title: `Housekeeping Dispatched — ${room.roomName}`, message: room.housekeepingNote, type: "housekeeping" });
  await log(req, "Rooms", "Coordinated housekeeping", room.roomName);
  await emailRole("housekeeping", { subject: `Urgent Cleaning Assignment — ${room.roomName}`, heading: "New Cleaning Assignment", body: `<p>Reception requested cleaning for <b>${room.roomName}</b> (#${room.roomNumber || "-"}).<br/>Note: ${room.housekeepingNote}</p>` });
  res.json({ room });
};

// ---------- 6. Payments & Billing ----------
exports.listPayments = async (req, res) => {
  const bookings = await Booking.find().populate(populateBooking).sort("-createdAt");
  const active = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const amt = (b) => b.finalBill || b.totalAmount || 0;
  res.json({
    summary: {
      cashReceived: active.filter((b) => b.paymentMethod !== "online" && b.paymentStatus === "paid").reduce((s, b) => s + amt(b), 0),
      onlineRecorded: active.filter((b) => b.paymentMethod === "online" && b.paymentStatus === "paid").reduce((s, b) => s + amt(b), 0),
      outstandingBalance: active.filter((b) => b.paymentStatus === "pending").reduce((s, b) => s + amt(b), 0),
      refundRequests: bookings.filter((b) => b.refundStatus === "requested").length,
    },
    bookings,
  });
};

exports.processPayment = async (req, res) => {
  const { paymentMethod, paymentStatus } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, "Booking not found");
  if (paymentMethod) booking.paymentMethod = paymentMethod;
  booking.paymentStatus = paymentStatus || "paid";
  await booking.save();
  await Notification.create({ userId: req.user._id, title: `Payment Received (${booking.bookingReference})`, message: `PKR ${(booking.finalBill || booking.totalAmount).toLocaleString()} via ${booking.paymentMethod === "online" ? "Online" : "Cash"}.`, type: "payment" });
  await log(req, "Payments", `Recorded ${booking.paymentMethod} payment`, booking.bookingReference);
  const payMails = [
    emailRole("admin", { subject: `Payment Received (${booking.bookingReference})`, heading: "Payment Collected by Reception", body: `<p>PKR ${(booking.finalBill || booking.totalAmount).toLocaleString()} received via ${booking.paymentMethod}.</p>` }),
  ];
  if (booking.guestDetails?.email && booking.paymentStatus === "paid") {
    payMails.push(sendMail({ to: booking.guestDetails.email, subject: `Payment Confirmation & Invoice (${booking.bookingReference})`, heading: "Payment Received — Official Invoice", body: invoiceBody(booking) }));
  }
  await Promise.allSettled(payMails);
  res.json({ booking });
};

exports.requestRefund = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, "Booking not found");
  if (booking.paymentStatus !== "paid") throw httpError(400, "Only paid bookings can have a refund request");
  booking.refundStatus = "requested"; // Subject to Admin approval
  await booking.save();
  await Notification.create({ userId: req.user._id, title: `Refund Requested (${booking.bookingReference})`, message: "Submitted for Admin approval.", type: "payment" });
  await log(req, "Payments", "Submitted refund request for admin approval", booking.bookingReference);
  res.json({ booking });
};

// ---------- 7. Guest Services ----------
exports.listRequests = async (req, res) => {
  const filter = req.query.type && req.query.type !== "all" ? { type: req.query.type } : {};
  const requests = await GuestRequest.find(filter).populate("roomId", "roomName").populate("createdBy", "name role").sort("-createdAt");
  res.json({ requests });
};

exports.createRequest = async (req, res) => {
  const { guestName, userId, bookingId, roomId, roomNumber, type, subject, message } = req.body;
  if (!subject) throw httpError(400, "Subject is required");

  const item = await GuestRequest.create({
    guestName: guestName || "", userId: userId || undefined, bookingId: bookingId || undefined,
    roomId: roomId || undefined, roomNumber: roomNumber || "",
    type: type || "customer_request", subject, message: message || "", createdBy: req.user._id,
  });

  // Forward to the right department task board
  const roleMap = { room_service: "staff", laundry: "housekeeping", maintenance: "staff", housekeeping_msg: "housekeeping", staff_msg: "staff" };
  if (roleMap[type]) {
    let hotelId;
    if (roomId) {
      const rm = await Room.findById(roomId);
      if (rm) hotelId = rm.hotelId;
    }
    await Task.create({
      title: `[${type.replace("_", " ").toUpperCase()}] ${subject}`,
      description: `${roomNumber ? `Room #${roomNumber}: ` : ""}${message || ""}`,
      roomId: roomId || undefined, hotelId, assignedRole: roleMap[type],
      priority: type === "maintenance" ? "high" : "medium", createdBy: req.user._id,
    });
  }
  if (type === "maintenance") {
    await Notification.create({ userId: req.user._id, title: `Maintenance Complaint: ${subject}`, message: message || `Room #${roomNumber}`, type: "maintenance" });
  }
  await log(req, "Guest Services", `Logged ${type}`, subject);
  res.status(201).json({ request: item });
};

exports.updateRequestStatus = async (req, res) => {
  const { status } = req.body;
  if (!["open", "in_progress", "resolved"].includes(status)) throw httpError(400, "Invalid status");
  const request = await GuestRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!request) throw httpError(404, "Request not found");
  res.json({ request });
};

exports.sendGuestNotification = async (req, res) => {
  const { userId, title, message } = req.body;
  if (!userId || !title || !message) throw httpError(400, "Guest, title and message are required");
  await notify(userId, title, message, "reception");
  res.json({ message: "Notification sent to guest" });
};

// ---------- 8. Notifications ----------
exports.listNotifications = async (req, res) => {
  const type = req.query.type || "all";
  const todayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const twoDaysLater = new Date(todayStart.getTime() + 2 * 86400000);

  const [notifs, upcoming] = await Promise.all([
    Notification.find(type === "all" ? {} : { type }).sort("-createdAt").limit(60),
    Booking.find({
      bookingStatus: { $in: ["confirmed", "checked_in"] },
      $or: [{ checkIn: { $gte: todayStart, $lt: twoDaysLater } }, { checkOut: { $gte: todayStart, $lt: twoDaysLater } }],
    }).populate("roomId", "roomName"),
  ]);

  const reminders = upcoming.map((b) => ({
    _id: "rem-" + b._id,
    type: "reminder",
    title: b.bookingStatus === "confirmed" ? `Upcoming Check-in: ${b.bookingReference}` : `Upcoming Check-out: ${b.bookingReference}`,
    message: `${b.guestDetails?.name} — ${b.roomId?.roomName} (${new Date(b.bookingStatus === "confirmed" ? b.checkIn : b.checkOut).toLocaleDateString()})`,
    createdAt: b.checkIn,
    isRead: false,
  }));

  const combined = type === "reminder" ? reminders : type === "all" ? [...reminders, ...notifs] : notifs;
  res.json({ notifications: combined });
};
