const { Hotel, Room, Booking, Review, Service, GuestRequest, RoomServiceOrder, Task, Notification, ActivityLog, Setting } = require("../models");
const { httpError, notify, parseDate, availableRooms } = require("../utils");
const { sendMail, emailRole, invoiceBody } = require("../utils/email");

// Default fallback promo coupons
const COUPONS = {
  AURELIA20: { percent: 20, label: "Weekend Luxury Escape — 20% Off" },
  FAMILY15: { percent: 15, label: "Seaside Family Package — 15% Off" },
  WELCOME10: { percent: 10, label: "Welcome Guest Discount — 10% Off" },
};
exports.COUPONS = COUPONS;

// Ensure a Settings document exists with populated defaults for all website sections
async function ensureSiteSettings() {
  let s = await Setting.findOne();
  if (!s) s = await Setting.create({});
  const defaults = new Setting();
  let dirty = false;
  for (const key of ["banners", "gallery", "offers", "faqs", "roomCategories", "aboutImages"]) {
    if (!Array.isArray(s[key]) || s[key].length === 0) {
      s[key] = defaults[key];
      dirty = true;
    }
  }
  for (const key of ["mapQuery", "whatsappNumber", "bookingInfo", "cancellationPolicy", "aboutTitle", "aboutIntro", "aboutStory", "aboutMission", "aboutVision"]) {
    if (!s[key]) {
      s[key] = defaults[key];
      dirty = true;
    }
  }
  if (dirty) await s.save();
  return s;
}
exports.ensureSiteSettings = ensureSiteSettings;

// Look up an active discount coupon from Admin Offers first, then fallback defaults
async function findCoupon(rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return null;
  const s = await Setting.findOne().select("offers");
  const offer = (s?.offers || []).find((o) => o.isActive !== false && String(o.code || "").trim().toUpperCase() === code && Number(o.percent) > 0);
  if (offer) return { code, percent: Number(offer.percent), label: `${offer.title} — ${offer.percent}% Off` };
  if (COUPONS[code]) return { code, ...COUPONS[code] };
  return null;
}
exports.findCoupon = findCoupon;

// Public Website Content (controlled by Admin Panel)
exports.getSiteSettings = async (req, res) => {
  const s = (await ensureSiteSettings()).toObject();
  delete s.smtpHost;
  delete s.smtpPort;
  delete s.smtpUser;
  delete s.stripePublicKey;
  delete s.rolePermissions;
  res.json({ settings: s });
};

exports.validateCoupon = async (req, res) => {
  const coupon = await findCoupon(req.params.code);
  if (!coupon) throw httpError(404, "Invalid or inactive coupon code");
  res.json(coupon);
};

// 2. Customer Room Explorer (search, filter, sort, availability)
exports.publicRooms = async (req, res) => {
  const { q, category, checkIn, checkOut, guests, minPrice, maxPrice, sort } = req.query;
  let from, to;
  if (checkIn && checkOut) {
    from = parseDate(checkIn);
    to = parseDate(checkOut);
    if (!from || !to || to <= from) throw httpError(400, "Check-out must be after check-in");
  }

  const approvedHotels = await Hotel.find({ status: "approved" }).select("_id");
  const filter = { isActive: true, hotelId: { $in: approvedHotels.map((h) => h._id) } };
  if (category && category !== "All") filter.roomType = category;

  let rooms = await Room.find(filter).populate("hotelId", "name city country starRating averageRating").lean();
  const out = [];
  for (const r of rooms) {
    if (q) {
      const s = q.toLowerCase();
      const hit = (r.roomName || "").toLowerCase().includes(s) || (r.roomType || "").toLowerCase().includes(s) || (r.hotelId?.city || "").toLowerCase().includes(s) || (r.hotelId?.name || "").toLowerCase().includes(s);
      if (!hit) continue;
    }
    if (guests && r.maxGuests < Number(guests)) continue;
    if (minPrice && r.pricePerNight < Number(minPrice)) continue;
    if (maxPrice && r.pricePerNight > Number(maxPrice)) continue;
    const avail = from ? await availableRooms(r, from, to) : r.totalRooms;
    if (from && avail < 1) continue;
    out.push({ ...r, available: avail });
  }

  if (sort === "price_asc") out.sort((a, b) => a.pricePerNight - b.pricePerNight);
  else if (sort === "price_desc") out.sort((a, b) => b.pricePerNight - a.pricePerNight);
  else if (sort === "guests") out.sort((a, b) => b.maxGuests - a.maxGuests);

  res.json({ rooms: out });
};

// 6. Online Payment for Customer Booking
exports.payOnline = async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("hotelId", "name");
  if (!booking) throw httpError(404, "Booking not found");
  if (String(booking.userId) !== String(req.user._id)) throw httpError(403, "This is not your booking");
  if (booking.bookingStatus === "cancelled") throw httpError(400, "Cannot pay for a cancelled booking");
  if (booking.paymentStatus === "paid") throw httpError(400, "Booking is already paid");

  booking.paymentMethod = "online";
  booking.paymentStatus = "paid";
  await booking.save();

  const amt = booking.finalBill || booking.totalAmount;
  const rm = await Room.findById(booking.roomId).select("roomName");
  await notify(req.user._id, "Payment Confirmed", `Online payment of PKR ${amt.toLocaleString()} received for ${booking.bookingReference}.`, "payment");
  await ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: "customer", module: "Payments", action: "Paid online", details: `${booking.bookingReference} — PKR ${amt.toLocaleString()}` });

  await Promise.allSettled([
    sendMail({
      to: booking.guestDetails?.email || req.user.email,
      subject: `Payment Confirmation & Invoice (${booking.bookingReference})`,
      heading: "Payment Successful — Invoice",
      body: invoiceBody(booking, booking.hotelId?.name, rm?.roomName),
    }),
    emailRole("admin", {
      subject: `Payment Received (${booking.bookingReference})`,
      heading: "Customer Payment Received",
      body: `<p><b>${req.user.name}</b> paid <b>PKR ${amt.toLocaleString()}</b> online for ${booking.bookingReference}.</p>`,
    }),
  ]);
  res.json({ booking });
};

// 7. Hotel Services & Customer Service Requests
exports.publicServices = async (req, res) => {
  const services = await Service.find({ isAvailable: true }).sort("category name");
  res.json({ services });
};

exports.myServiceRequests = async (req, res) => {
  const requests = await GuestRequest.find({ userId: req.user._id }).populate("roomId", "roomName").sort("-createdAt");
  res.json({ requests });
};

exports.submitServiceRequest = async (req, res) => {
  const { category, subject, message, roomNumber, bookingId } = req.body;
  if (!subject) throw httpError(400, "Request subject is required");

  const typeMap = { "Room Service": "room_service", Restaurant: "room_service", Laundry: "laundry", Maintenance: "maintenance" };
  const type = typeMap[category] || "customer_request";

  const item = await GuestRequest.create({
    guestName: req.user.name, userId: req.user._id, bookingId: bookingId || undefined,
    roomNumber: roomNumber || "", type, category: category || "General", subject, message: message || "", createdBy: req.user._id,
  });

  if (type === "room_service") {
    await RoomServiceOrder.create({ guestName: req.user.name, roomNumber: roomNumber || "-", items: `${subject}${message ? ` (${message})` : ""}`, status: "received" });
  } else {
    const role = type === "laundry" ? "housekeeping" : "staff";
    await Task.create({ title: `[Guest ${category || "Service"}] ${subject}`, description: `${roomNumber ? `Room #${roomNumber}: ` : ""}${message || ""}`, assignedRole: role, priority: "medium", createdBy: req.user._id });
  }

  await notify(req.user._id, "Service Request Submitted", `Your ${category || "service"} request "${subject}" has been sent to our team.`, "booking");
  await ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: "customer", module: "Services", action: `Requested ${category || "service"}`, details: subject });

  // Receptionist: Customer special request; Staff/HK: task email; Admin if complaint
  const reqBody = `<p><b>Guest:</b> ${req.user.name} (${roomNumber ? `Room #${roomNumber}` : "-"})<br/><b>Category:</b> ${category || "General"}<br/><b>Subject:</b> ${subject}<br/><b>Details:</b> ${message || "-"}</p>`;
  const jobs = [
    emailRole("receptionist", { subject: `Customer Request: ${subject}`, heading: "Customer Special Request", body: reqBody }),
    type === "laundry"
      ? emailRole("housekeeping", { subject: `Cleaning / Laundry Request: ${subject}`, heading: "New Guest Housekeeping Request", body: reqBody })
      : emailRole("staff", { subject: `New Guest Service Task: ${subject}`, heading: "New Assigned Service Request", body: reqBody }),
  ];
  if ((category || "").toLowerCase().includes("complaint") || type === "maintenance") {
    jobs.push(emailRole("admin", { subject: `Customer Complaint / Maintenance: ${subject}`, heading: "Customer Complaint Alert", body: reqBody }));
  }
  await Promise.allSettled(jobs);
  res.status(201).json({ request: item });
};

// 8. Public All Reviews + My Reviews & Eligible Completed Bookings
exports.publicReviews = async (req, res) => {
  const reviews = await Review.find().populate("userId", "name").populate("hotelId", "name city").sort("-createdAt").limit(50);
  const avg = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 5.0;
  res.json({ reviews, averageRating: avg, total: reviews.length });
};

exports.myReviews = async (req, res) => {
  const [reviews, completedBookings] = await Promise.all([
    Review.find({ userId: req.user._id }).populate("hotelId", "name city").sort("-createdAt"),
    Booking.find({ userId: req.user._id, bookingStatus: "completed" }).populate("hotelId", "name").populate("roomId", "roomName").sort("-createdAt"),
  ]);
  const reviewedIds = new Set(reviews.map((r) => String(r.bookingId)));
  const eligibleBookings = completedBookings.filter((b) => !reviewedIds.has(String(b._id)));
  res.json({ reviews, eligibleBookings });
};

// 9. Customer Notifications (confirmations, payments, cancellations, reminders, offers)
exports.customerNotifications = async (req, res) => {
  const type = req.query.type || "all";
  const [notifs, upcoming] = await Promise.all([
    Notification.find({ userId: req.user._id }).sort("-createdAt").limit(50),
    Booking.find({ userId: req.user._id, bookingStatus: "confirmed", checkIn: { $gte: new Date() } }).populate("hotelId", "name").populate("roomId", "roomName"),
  ]);

  const reminders = upcoming.map((b) => ({
    _id: "rem-" + b._id, type: "reminder", isRead: false,
    title: `Upcoming Check-In Reminder (${b.bookingReference})`,
    message: `Your stay at ${b.hotelId?.name} (${b.roomId?.roomName}) starts on ${new Date(b.checkIn).toLocaleDateString()}.`,
    createdAt: b.checkIn,
  }));

  const offers = [
    { _id: "off-1", type: "offer", isRead: false, title: "Special Offer: 20% Off Weekend Luxury", message: "Use promo code AURELIA20 at booking checkout for 20% instant discount.", createdAt: new Date() },
    { _id: "off-2", type: "offer", isRead: false, title: "Welcome Gift: 10% Off Your Next Stay", message: "Apply coupon code WELCOME10 on any suite or deluxe room.", createdAt: new Date() },
  ];

  const all = [...reminders, ...notifs, ...offers];
  res.json({ notifications: type === "all" ? all : all.filter((n) => n.type === type) });
};

// 10. Public Contact Us Form (saves inquiry & emails Admin)
exports.contactInquiry = async (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  if (!name || !email || !subject || !message) throw httpError(400, "Name, email, subject and message are required");
  await GuestRequest.create({
    guestName: name,
    type: "customer_request",
    category: "Contact Inquiry",
    subject,
    message: `${message}\n[Email: ${email}${phone ? `, Phone: ${phone}` : ""}]`,
  });
  await emailRole("admin", {
    subject: `Contact Inquiry: ${subject}`,
    heading: "New Website Contact Inquiry",
    body: `<p><b>From:</b> ${name} (${email}${phone ? ` • ${phone}` : ""})<br/><b>Subject:</b> ${subject}</p><p>${message}</p>`,
  });
  res.status(201).json({ message: "Thank you! Your message has been sent to our concierge team." });
};
