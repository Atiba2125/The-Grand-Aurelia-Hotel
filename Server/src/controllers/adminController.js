const bcrypt = require("bcryptjs");
const {
  User, Hotel, Room, Booking, Review, Notification,
  Task, Service, LeaveRequest, Setting, ActivityLog, GuestRequest,
} = require("../models");
const { httpError, nightsBetween, parseDate, notify } = require("../utils");
const { sendMail, emailRole, invoiceBody } = require("../utils/email");
const { ensureSiteSettings } = require("./customerController");

const splitList = (v) => (Array.isArray(v) ? v : String(v || "").split(",").map((s) => s.trim()).filter(Boolean));
const log = (req, module, action, details = "") =>
  ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module, action, details });

// ---------- 1. Dashboard ----------
exports.overview = async (req, res) => {
  const todayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  const [customers, employees, hotels, rooms, bookings, recentActivities] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: { $in: ["receptionist", "staff", "housekeeping"] } }),
    Hotel.countDocuments(),
    Room.find(),
    Booking.find().populate("hotelId", "name").populate("roomId", "roomName").populate("userId", "name email").sort("-createdAt"),
    ActivityLog.find().sort("-createdAt").limit(8),
  ]);

  const totalRoomUnits = rooms.reduce((s, r) => s + (r.totalRooms || 0), 0);
  const occupiedRooms = bookings.filter((b) => b.bookingStatus === "checked_in").reduce((s, b) => s + (b.roomsBooked || 1), 0);
  const todayCheckIns = bookings.filter((b) => b.checkIn >= todayStart && b.checkIn < todayEnd && b.bookingStatus !== "cancelled").length;
  const todayCheckOuts = bookings.filter((b) => b.checkOut >= todayStart && b.checkOut < todayEnd && b.bookingStatus !== "cancelled").length;
  const valid = bookings.filter((b) => ["confirmed", "checked_in", "completed"].includes(b.bookingStatus));
  const totalRevenue = valid.reduce((s, b) => s + (b.finalBill || b.totalAmount || 0), 0);
  const pendingPayments = bookings.filter((b) => b.paymentStatus === "pending" && b.bookingStatus !== "cancelled").reduce((s, b) => s + (b.finalBill || b.totalAmount || 0), 0);

  // Last 7 days revenue analytics for dashboard chart
  const dailyMap = {};
  for (let i = 6; i >= 0; i--) dailyMap[new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)] = 0;
  valid.forEach((b) => {
    const d = new Date(b.createdAt).toISOString().slice(0, 10);
    if (dailyMap[d] !== undefined) dailyMap[d] += b.finalBill || b.totalAmount || 0;
  });
  const revenueAnalytics = Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue }));

  res.json({
    stats: {
      customers, employees, hotels, totalRooms: totalRoomUnits, totalBookings: bookings.length,
      todayCheckIns, todayCheckOuts, occupiedRooms,
      availableRooms: Math.max(totalRoomUnits - occupiedRooms, 0),
      totalRevenue, pendingPayments,
    },
    recentBookings: bookings.slice(0, 8),
    recentActivities,
    revenueAnalytics,
  });
};

const stripSecret = (u) => {
  const obj = u.toObject ? u.toObject() : { ...u };
  delete obj.passwordHash;
  return obj;
};

// ---------- 2. User Management ----------
exports.createUser = async (req, res) => {
  const { name, email, password, phone, role, department, shift } = req.body;
  if (!name || !email || !password) throw httpError(400, "Name, email and password are required");
  if (password.length < 6) throw httpError(400, "Password must be at least 6 characters");
  if (await User.findOne({ email: email.toLowerCase() })) throw httpError(400, "Email already exists");
  const validRoles = ["customer", "receptionist", "staff", "housekeeping", "admin"];
  const safeRole = validRoles.includes(role) ? role : "customer";
  const user = await User.create({
    name, email, phone, role: safeRole, department: department || "", shift: shift || "",
    isVerified: true, passwordHash: await bcrypt.hash(password, 10),
  });
  await log(req, "Users", "Created user", `${user.name} (${user.role})`);
  if (["staff", "receptionist", "housekeeping"].includes(user.role)) {
    await sendMail({
      to: user.email,
      subject: "Shift Schedule & Staff Account Ready",
      heading: `Welcome to The Grand Aurelia Team, ${user.name}!`,
      body: `<p>Your <b>${user.role}</b> account is active.<br/><b>Department:</b> ${user.department || user.role}<br/><b>Assigned Shift:</b> ${user.shift || "Morning"} Shift</p>`,
    });
  }
  res.status(201).json({ user: stripSecret(user) });
};

exports.updateUser = async (req, res) => {
  const { name, email, phone, role, accountStatus, department, shift, attendanceStatus } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, "User not found");
  const shiftChanged = shift !== undefined && shift !== user.shift;
  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;
  if (shift !== undefined) user.shift = shift;
  if (attendanceStatus !== undefined) user.attendanceStatus = attendanceStatus;
  if (role && user.role !== "admin" && ["customer", "receptionist", "staff", "housekeeping"].includes(role)) user.role = role;
  if (accountStatus && user.role !== "admin") user.accountStatus = accountStatus;
  await user.save();
  await log(req, "Users", "Updated user", `${user.name} (${user.role})`);
  if (shiftChanged) {
    await sendMail({
      to: user.email,
      subject: "Shift Schedule Updated",
      heading: "Your Shift Schedule Has Been Updated",
      body: `<p>Hello ${user.name}, your assigned shift has been updated to <b>${user.shift} Shift</b> (${user.department || user.role}).</p>`,
    });
  }
  res.json({ user: stripSecret(user) });
};

exports.deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, "User not found");
  if (user.role === "admin") throw httpError(400, "Cannot delete an admin");
  await user.deleteOne();
  await log(req, "Users", "Deleted user", user.email);
  res.json({ message: "User deleted" });
};

// ---------- Hotels ----------
exports.createHotel = async (req, res) => {
  const b = req.body;
  if (!b.name || !b.city || !b.country) throw httpError(400, "Name, city and country are required");
  const hotel = await Hotel.create({
    ownerId: b.ownerId || req.user._id, name: b.name, description: b.description || "",
    address: b.address || "", city: b.city, country: b.country, starRating: Number(b.starRating) || 5,
    images: splitList(b.images), amenities: splitList(b.amenities), policies: b.policies || "", status: b.status || "approved",
  });
  await log(req, "Hotels", "Created hotel", hotel.name);
  res.status(201).json({ hotel });
};

exports.updateHotel = async (req, res) => {
  const b = req.body;
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) throw httpError(404, "Hotel not found");
  Object.assign(hotel, {
    name: b.name ?? hotel.name, description: b.description ?? hotel.description, address: b.address ?? hotel.address,
    city: b.city ?? hotel.city, country: b.country ?? hotel.country,
    starRating: b.starRating !== undefined ? Number(b.starRating) : hotel.starRating,
    images: b.images !== undefined ? splitList(b.images) : hotel.images,
    amenities: b.amenities !== undefined ? splitList(b.amenities) : hotel.amenities,
    policies: b.policies ?? hotel.policies, status: b.status ?? hotel.status,
  });
  await hotel.save();
  await log(req, "Hotels", "Updated hotel", hotel.name);
  res.json({ hotel });
};

// ---------- 3. Room Management ----------
exports.listRooms = async (req, res) => {
  const filter = req.query.hotelId ? { hotelId: req.query.hotelId } : {};
  const rooms = await Room.find(filter).populate("hotelId", "name city").sort("-createdAt");
  res.json({ rooms });
};

exports.createRoom = async (req, res) => {
  const b = req.body;
  if (!b.hotelId || !b.roomName) throw httpError(400, "Hotel and room name are required");
  const room = await Room.create({
    hotelId: b.hotelId, roomName: b.roomName, roomType: b.roomType || "Deluxe", description: b.description || "",
    pricePerNight: Number(b.pricePerNight) || 0, totalRooms: Number(b.totalRooms) || 1,
    maxGuests: Number(b.maxGuests) || 2, beds: Number(b.beds) || 1,
    amenities: splitList(b.amenities), images: splitList(b.images),
    isActive: b.isActive !== false, cleaningStatus: b.cleaningStatus || "clean",
  });
  await log(req, "Rooms", "Added room", room.roomName);
  res.status(201).json({ room });
};

exports.updateRoom = async (req, res) => {
  const b = req.body;
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  Object.assign(room, {
    hotelId: b.hotelId ?? room.hotelId, roomName: b.roomName ?? room.roomName,
    roomType: b.roomType ?? room.roomType, description: b.description ?? room.description,
    pricePerNight: b.pricePerNight !== undefined ? Number(b.pricePerNight) : room.pricePerNight,
    totalRooms: b.totalRooms !== undefined ? Number(b.totalRooms) : room.totalRooms,
    maxGuests: b.maxGuests !== undefined ? Number(b.maxGuests) : room.maxGuests,
    beds: b.beds !== undefined ? Number(b.beds) : room.beds,
    amenities: b.amenities !== undefined ? splitList(b.amenities) : room.amenities,
    images: b.images !== undefined ? splitList(b.images) : room.images,
    isActive: b.isActive !== undefined ? b.isActive : room.isActive,
    cleaningStatus: b.cleaningStatus ?? room.cleaningStatus,
    inspectionStatus: b.inspectionStatus ?? room.inspectionStatus,
  });
  await room.save();
  await log(req, "Rooms", "Updated room", room.roomName);
  res.json({ room });
};

exports.deleteRoom = async (req, res) => {
  const room = await Room.findByIdAndDelete(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  await log(req, "Rooms", "Deleted room", room.roomName);
  res.json({ message: "Room deleted" });
};

// ---------- 4. Booking Management ----------
exports.createBooking = async (req, res) => {
  const { roomId, checkIn, checkOut, guests, roomsBooked, guestName, guestEmail, guestPhone, assignedRoomNumber, paymentMethod } = req.body;
  const from = parseDate(checkIn);
  const to = parseDate(checkOut);
  if (!from || !to || to <= from) throw httpError(400, "Valid check-in and check-out dates are required");
  const room = await Room.findById(roomId);
  if (!room) throw httpError(404, "Room not found");

  const email = (guestEmail || `guest_${Date.now()}@grandaurelia.local`).toLowerCase();
  let customer = await User.findOne({ email });
  if (!customer) {
    customer = await User.create({
      name: guestName || "Guest", email, phone: guestPhone || "", role: "customer",
      passwordHash: await bcrypt.hash("123456", 10),
    });
  }
  const qty = Number(roomsBooked) || 1;
  const nights = Math.max(1, nightsBetween(from, to));
  const subtotal = nights * room.pricePerNight * qty;
  const taxes = Math.round(subtotal * 10) / 100;
  const totalAmount = subtotal + taxes;

  const booking = await Booking.create({
    bookingReference: "GA" + Date.now().toString(36).toUpperCase().slice(-6),
    userId: customer._id, hotelId: room.hotelId, roomId: room._id,
    checkIn: from, checkOut: to, guests: Number(guests) || 2, roomsBooked: qty,
    assignedRoomNumber: assignedRoomNumber || "",
    guestDetails: { name: guestName || customer.name, email, phone: guestPhone || customer.phone },
    totalNights: nights, pricePerNight: room.pricePerNight, subtotal, taxes, totalAmount, finalBill: totalAmount,
    currency: "PKR", paymentMethod: paymentMethod === "online" ? "online" : "cash_on_arrival",
    bookingStatus: "confirmed", paymentStatus: "pending",
  });
  await log(req, "Bookings", "Created booking", booking.bookingReference);
  res.status(201).json({ booking });
};

exports.updateBooking = async (req, res) => {
  const b = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, "Booking not found");

  if (b.bookingStatus) booking.bookingStatus = b.bookingStatus;
  if (b.paymentStatus) booking.paymentStatus = b.paymentStatus;
  if (b.paymentMethod) booking.paymentMethod = b.paymentMethod;
  if (b.assignedRoomNumber !== undefined) booking.assignedRoomNumber = b.assignedRoomNumber;
  if (b.refundStatus) {
    booking.refundStatus = b.refundStatus;
    if (b.refundStatus === "approved") booking.paymentStatus = "refunded";
  }
  if (b.roomId) {
    const room = await Room.findById(b.roomId);
    if (!room) throw httpError(404, "Assigned room not found");
    booking.roomId = room._id;
    booking.hotelId = room.hotelId;
    booking.pricePerNight = room.pricePerNight;
  }
  if (b.checkIn) booking.checkIn = new Date(b.checkIn);
  if (b.checkOut) booking.checkOut = new Date(b.checkOut);
  if (booking.checkOut <= booking.checkIn) throw httpError(400, "Check-out must be after check-in");
  if (b.guests) booking.guests = Number(b.guests);
  if (b.roomsBooked) booking.roomsBooked = Number(b.roomsBooked);

  const nights = Math.max(1, nightsBetween(booking.checkIn, booking.checkOut));
  booking.totalNights = nights;
  booking.subtotal = nights * booking.pricePerNight * booking.roomsBooked;
  const taxable = Math.max(booking.subtotal - (booking.discountAmount || 0), 0);
  booking.taxes = Math.round(taxable * 10) / 100;
  booking.totalAmount = taxable + booking.taxes;
  booking.finalBill = booking.totalAmount + (booking.extraChargesTotal || 0);

  await booking.save();
  await log(req, "Bookings", "Updated booking", `${booking.bookingReference} (${booking.bookingStatus})`);
  if (booking.guestDetails?.email) {
    if (b.bookingStatus === "cancelled") {
      await Promise.allSettled([
        sendMail({ to: booking.guestDetails.email, subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancelled", body: `<p>Your booking <b>${booking.bookingReference}</b> has been cancelled.</p>` }),
        emailRole("receptionist", { subject: `Booking Cancelled (${booking.bookingReference})`, heading: "Booking Cancellation Alert", body: `<p>Admin cancelled booking ${booking.bookingReference}.</p>` }),
      ]);
    } else if (b.paymentStatus === "paid") {
      await sendMail({ to: booking.guestDetails.email, subject: `Payment Confirmation & Invoice (${booking.bookingReference})`, heading: "Payment Confirmed — Invoice", body: invoiceBody(booking) });
    } else {
      await sendMail({ to: booking.guestDetails.email, subject: `Booking Updated (${booking.bookingReference})`, heading: "Booking Update Notification", body: `<p>Your booking <b>${booking.bookingReference}</b> was updated. Dates: ${new Date(booking.checkIn).toLocaleDateString()} → ${new Date(booking.checkOut).toLocaleDateString()} | Status: <b>${booking.bookingStatus}</b> | Total: <b>PKR ${booking.finalBill.toLocaleString()}</b>.</p>` });
    }
  }
  res.json({ booking });
};

// ---------- 5. Reception Management ----------
exports.receptionManagement = async (req, res) => {
  const [receptionists, bookings, logs] = await Promise.all([
    User.find({ role: "receptionist" }).select("-passwordHash").sort("-createdAt"),
    Booking.find({ bookingStatus: { $in: ["confirmed", "checked_in", "completed"] } })
      .populate("hotelId", "name").populate("roomId", "roomName").sort("-updatedAt").limit(30),
    ActivityLog.find({ $or: [{ actorRole: "receptionist" }, { module: { $in: ["Reception", "Check-In", "Check-Out"] } }] })
      .sort("-createdAt").limit(25),
  ]);
  res.json({ receptionists, bookings, logs });
};

// ---------- 6. Staff Management ----------
exports.staffOverview = async (req, res) => {
  const [staff, tasks, leaves] = await Promise.all([
    User.find({ role: { $in: ["staff", "receptionist", "housekeeping"] } }).select("-passwordHash").sort("-createdAt"),
    Task.find().populate("roomId", "roomName").populate("assignedTo", "name").sort("-createdAt"),
    LeaveRequest.find().populate("staffId", "name role department").sort("-createdAt"),
  ]);
  res.json({ staff, tasks, leaves });
};

exports.createLeave = async (req, res) => {
  const { staffId, fromDate, toDate, reason } = req.body;
  const member = await User.findById(staffId);
  if (!member) throw httpError(404, "Staff member not found");
  const leave = await LeaveRequest.create({
    staffId: member._id, staffName: member.name, department: member.department || member.role,
    fromDate, toDate, reason, status: "pending",
  });
  await log(req, "Staff", "Created leave request", member.name);
  res.status(201).json({ leave });
};

exports.updateLeave = async (req, res) => {
  const { status } = req.body;
  if (!["approved", "rejected"].includes(status)) throw httpError(400, "Invalid leave status");
  const leave = await LeaveRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!leave) throw httpError(404, "Leave request not found");
  if (status === "approved" && leave.staffId) {
    await User.findByIdAndUpdate(leave.staffId, { attendanceStatus: "on_leave" });
  }
  await log(req, "Staff", `Leave ${status}`, leave.staffName);
  res.json({ leave });
};

// ---------- 7. Housekeeping Management ----------
exports.housekeepingOverview = async (req, res) => {
  const [staff, rooms, tasks, maintenance] = await Promise.all([
    User.find({ role: "housekeeping" }).select("-passwordHash"),
    Room.find().populate("hotelId", "name city").sort("cleaningStatus"),
    Task.find({ assignedRole: "housekeeping" }).populate("roomId", "roomName").populate("assignedTo", "name").sort("-createdAt"),
    GuestRequest.find({ type: { $in: ["maintenance", "housekeeping_msg"] } }).populate("roomId", "roomName").sort("-createdAt"),
  ]);
  res.json({ staff, rooms, tasks, maintenance });
};

exports.inspectRoom = async (req, res) => {
  const { inspectionStatus, cleaningStatus, housekeepingNote } = req.body;
  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  if (inspectionStatus) room.inspectionStatus = inspectionStatus;
  if (cleaningStatus) room.cleaningStatus = cleaningStatus;
  if (inspectionStatus === "needs_reclean") room.cleaningStatus = "dirty";
  if (housekeepingNote !== undefined) room.housekeepingNote = housekeepingNote;
  await room.save();
  await log(req, "Housekeeping", `Room inspection ${room.inspectionStatus}`, room.roomName);
  if (room.inspectionStatus === "needs_reclean") {
    await emailRole("housekeeping", {
      subject: `Room Inspection Failed — ${room.roomName}`,
      heading: "Room Inspection Failed — Re-Cleaning Required",
      body: `<p><b>${room.roomName}</b> (#${room.roomNumber || "-"}) failed inspection and must be re-cleaned.<br/>Note: ${room.housekeepingNote || "Check checklist"}</p>`,
    });
  }
  res.json({ room });
};

// ---------- 8. Finance & Payments ----------
exports.finance = async (req, res) => {
  const bookings = await Booking.find()
    .populate("hotelId", "name").populate("roomId", "roomName").populate("userId", "name email").sort("-createdAt");

  const active = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const amt = (b) => b.finalBill || b.totalAmount || 0;
  const totalRevenue = active.reduce((s, b) => s + amt(b), 0);
  const onlinePayments = active.filter((b) => b.paymentMethod === "online" && b.paymentStatus === "paid").reduce((s, b) => s + amt(b), 0);
  const cashPayments = active.filter((b) => b.paymentMethod !== "online" && b.paymentStatus === "paid").reduce((s, b) => s + amt(b), 0);
  const pendingPayments = active.filter((b) => b.paymentStatus === "pending").reduce((s, b) => s + amt(b), 0);
  const refundedAmount = bookings.filter((b) => b.paymentStatus === "refunded").reduce((s, b) => s + amt(b), 0);

  const dailyMap = {};
  for (let i = 6; i >= 0; i--) dailyMap[new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)] = 0;
  const monthlyMap = {};
  active.forEach((b) => {
    const d = new Date(b.createdAt).toISOString().slice(0, 10);
    const m = d.slice(0, 7);
    if (dailyMap[d] !== undefined) dailyMap[d] += amt(b);
    monthlyMap[m] = (monthlyMap[m] || 0) + amt(b);
  });

  res.json({
    summary: { totalRevenue, onlinePayments, cashPayments, pendingPayments, refundedAmount },
    dailyRevenue: Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue })),
    monthlyRevenue: Object.entries(monthlyMap).sort().map(([month, revenue]) => ({ month, revenue })),
    transactions: bookings,
  });
};

// ---------- 9. Services Management ----------
exports.listServices = async (req, res) => {
  const filter = req.query.category ? { category: req.query.category } : {};
  res.json({ services: await Service.find(filter).sort("category name") });
};

exports.createService = async (req, res) => {
  const { name, category, price, description, isAvailable } = req.body;
  if (!name || !category) throw httpError(400, "Service name and category are required");
  const service = await Service.create({ name, category, price: Number(price) || 0, description: description || "", isAvailable: isAvailable !== false });
  await log(req, "Services", "Added service", `${service.name} (${service.category})`);
  res.status(201).json({ service });
};

exports.updateService = async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!service) throw httpError(404, "Service not found");
  await log(req, "Services", "Updated service", service.name);
  res.json({ service });
};

exports.deleteService = async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw httpError(404, "Service not found");
  await log(req, "Services", "Deleted service", service.name);
  res.json({ message: "Service deleted" });
};

// ---------- 10. Reviews Reply ----------
exports.replyReview = async (req, res) => {
  const { adminReply } = req.body;
  if (!adminReply || !String(adminReply).trim()) throw httpError(400, "Reply message is required");
  const cleanReply = String(adminReply).trim();
  const review = await Review.findByIdAndUpdate(req.params.id, { adminReply: cleanReply, repliedAt: new Date() }, { new: true });
  if (!review) throw httpError(404, "Review not found");
  await log(req, "Reviews", "Replied to review", cleanReply.slice(0, 40));
  res.json({ review });
};

// ---------- 11. Reports & Analytics ----------
exports.reports = async (req, res) => {
  const [bookings, hotels, rooms, tasks] = await Promise.all([
    Booking.find().populate("hotelId", "name").populate("userId", "name email"),
    Hotel.find(), Room.find(), Task.find(),
  ]);
  const valid = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const amt = (b) => b.finalBill || b.totalAmount || 0;

  const dailyMap = {};
  for (let i = 6; i >= 0; i--) dailyMap[new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)] = 0;
  const monthlyMap = {};
  valid.forEach((b) => {
    const d = new Date(b.createdAt).toISOString().slice(0, 10);
    if (dailyMap[d] !== undefined) dailyMap[d] += amt(b);
    monthlyMap[d.slice(0, 7)] = (monthlyMap[d.slice(0, 7)] || 0) + amt(b);
  });

  const bookingStats = {};
  bookings.forEach((b) => { bookingStats[b.bookingStatus] = (bookingStats[b.bookingStatus] || 0) + 1; });

  const occupancy = hotels.map((h) => {
    const hRooms = rooms.filter((r) => String(r.hotelId) === String(h._id));
    const total = hRooms.reduce((s, r) => s + r.totalRooms, 0);
    const booked = valid.filter((b) => String(b.hotelId?._id) === String(h._id)).reduce((s, b) => s + b.roomsBooked, 0);
    return { hotel: h.name, totalRooms: total, bookingsCount: booked, rate: total ? Math.min(100, Math.round((booked / total) * 100)) : 0 };
  });

  const custMap = {};
  valid.forEach((b) => {
    const id = String(b.userId?._id || "guest");
    if (!custMap[id]) custMap[id] = { name: b.userId?.name || b.guestDetails?.name, email: b.userId?.email || "", bookings: 0, spent: 0 };
    custMap[id].bookings += 1;
    custMap[id].spent += amt(b);
  });

  const staffReport = ["staff", "housekeeping", "receptionist"].map((role) => {
    const list = tasks.filter((t) => t.assignedRole === role);
    return { role, total: list.length, done: list.filter((t) => t.status === "done").length, inProgress: list.filter((t) => t.status === "in_progress").length, pending: list.filter((t) => t.status === "pending").length };
  });

  res.json({
    dailyRevenue: Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue })),
    monthlyRevenue: Object.entries(monthlyMap).sort().map(([month, revenue]) => ({ month, revenue })),
    bookingStats, occupancy,
    customerReport: Object.values(custMap).sort((a, b) => b.spent - a.spent),
    staffReport,
  });
};

// ---------- 12. Admin Notifications ----------
exports.listNotifications = async (req, res) => {
  const filter = req.query.type && req.query.type !== "all" ? { type: req.query.type } : {};
  const notifications = await Notification.find(filter).populate("userId", "name role").sort("-createdAt").limit(80);
  res.json({ notifications });
};

exports.createNotification = async (req, res) => {
  const { title, message, type, userId } = req.body;
  if (!title || !message) throw httpError(400, "Title and message are required");
  const item = await Notification.create({ userId: userId || req.user._id, title, message, type: type || "staff" });
  await log(req, "Notifications", `Sent ${item.type} alert`, title);
  if (item.type === "complaint") {
    await emailRole("admin", { subject: `Customer Complaint: ${title}`, heading: "Customer Complaint Notification", body: `<p>${message}</p>` });
  }
  res.status(201).json({ notification: item });
};

exports.markNotificationRead = async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
  res.json({ message: "Marked read" });
};

// ---------- 13. Activity Logs ----------
exports.logs = async (req, res) => {
  const filter = req.query.role && req.query.role !== "all" ? { actorRole: req.query.role } : {};
  const logs = await ActivityLog.find(filter).sort("-createdAt").limit(120);
  res.json({ logs });
};

// ---------- 14. Settings, Website Content, Backup & Restore ----------
exports.getSettings = async (req, res) => {
  const settings = await ensureSiteSettings();
  res.json({ settings });
};

exports.updateSettings = async (req, res) => {
  const settings = await ensureSiteSettings();
  const body = { ...req.body };
  if (typeof body.roomCategories === "string") {
    body.roomCategories = splitList(body.roomCategories);
  }
  Object.assign(settings, body);
  await settings.save();
  await log(req, "Settings", "Updated website & hotel settings", settings.siteName);
  res.json({ settings });
};

exports.backup = async (req, res) => {
  const [users, hotels, rooms, bookings, reviews, tasks, services, settings] = await Promise.all([
    User.find().select("-passwordHash"), Hotel.find(), Room.find(), Booking.find(),
    Review.find(), Task.find(), Service.find(), Setting.find(),
  ]);
  await log(req, "Settings", "Downloaded backup", `${rooms.length} rooms, ${bookings.length} bookings`);
  res.json({ exportedAt: new Date().toISOString(), users, hotels, rooms, bookings, reviews, tasks, services, settings });
};

exports.restore = async (req, res) => {
  const data = req.body;
  if (!data || !Array.isArray(data.hotels)) throw httpError(400, "Invalid backup JSON file");
  await log(req, "Settings", "Validated backup restore", `Backup from ${data.exportedAt || "file"}`);
  res.json({ message: `Backup verified (${data.hotels.length} hotels, ${(data.bookings || []).length} bookings).` });
};
