const { Room, Booking, Task, ActivityLog } = require("../models");
const { httpError, notify } = require("../utils");
const { emailRole } = require("../utils/email");

// ---------- Housekeeping ----------
exports.housekeepingRooms = async (req, res) => {
  const filter = req.query.status ? { cleaningStatus: req.query.status } : {};
  const rooms = await Room.find(filter).populate("hotelId", "name city").sort("cleaningStatus");
  res.json({ rooms });
};

exports.updateRoomCleaning = async (req, res) => {
  const { cleaningStatus, housekeepingNote } = req.body;
  const valid = ["clean", "dirty", "cleaning", "maintenance"];
  if (cleaningStatus && !valid.includes(cleaningStatus)) throw httpError(400, "Invalid cleaning status");

  const room = await Room.findById(req.params.id);
  if (!room) throw httpError(404, "Room not found");
  if (cleaningStatus) room.cleaningStatus = cleaningStatus;
  if (housekeepingNote !== undefined) room.housekeepingNote = housekeepingNote;
  await room.save();
  res.json({ room });
};

// ---------- Receptionist (Front Desk) ----------
exports.receptionDashboard = async (req, res) => {
  const bookings = await Booking.find()
    .populate("hotelId", "name city")
    .populate("roomId", "roomName roomType cleaningStatus")
    .populate("userId", "name email")
    .sort("-createdAt")
    .limit(100);
  const rooms = await Room.find({ isActive: true }).populate("hotelId", "name city");

  res.json({
    stats: {
      confirmed: bookings.filter((b) => b.bookingStatus === "confirmed").length,
      checkedIn: bookings.filter((b) => b.bookingStatus === "checked_in").length,
      completed: bookings.filter((b) => b.bookingStatus === "completed").length,
      cleanRooms: rooms.filter((r) => r.cleaningStatus === "clean").length,
    },
    bookings,
    rooms,
  });
};

exports.receptionBookingStatus = async (req, res) => {
  const { bookingStatus, paymentStatus } = req.body;
  const booking = await Booking.findById(req.params.id).populate("hotelId", "name");
  if (!booking) throw httpError(404, "Booking not found");

  if (bookingStatus) {
    const valid = ["confirmed", "checked_in", "completed", "cancelled"];
    if (!valid.includes(bookingStatus)) throw httpError(400, "Invalid booking status");
    booking.bookingStatus = bookingStatus;
    if (bookingStatus === "completed") {
      booking.paymentStatus = "paid";
      // After check-out, mark room dirty so housekeeping cleans it
      await Room.findByIdAndUpdate(booking.roomId, { cleaningStatus: "dirty", housekeepingNote: "Guest checked out" });
    }
  }
  if (paymentStatus) {
    const validPay = ["pending", "paid", "refunded"];
    if (!validPay.includes(paymentStatus)) throw httpError(400, "Invalid payment status");
    booking.paymentStatus = paymentStatus;
  }

  await booking.save();
  await notify(
    booking.userId,
    `Booking ${booking.bookingStatus.replace("_", " ")}`,
    `Front desk updated booking ${booking.bookingReference} at ${booking.hotelId?.name}.`,
    "booking"
  );
  res.json({ booking });
};

// ---------- Staff & Operations Tasks ----------
exports.listTasks = async (req, res) => {
  const filter = req.query.role ? { assignedRole: req.query.role } : {};
  const tasks = await Task.find(filter)
    .populate("roomId", "roomName")
    .populate("hotelId", "name")
    .populate("createdBy", "name role")
    .sort("-createdAt");
  res.json({ tasks });
};

exports.createTask = async (req, res) => {
  const { title, description, roomId, assignedRole, assignedTo, priority, deadline, isUrgent } = req.body;
  if (!title) throw httpError(400, "Task title is required");
  let hotelId;
  if (roomId) {
    const room = await Room.findById(roomId);
    if (room) hotelId = room.hotelId;
  }
  const task = await Task.create({
    title,
    description,
    roomId: roomId || undefined,
    hotelId,
    assignedRole: assignedRole || "staff",
    assignedTo: assignedTo || undefined,
    priority: priority || "medium",
    deadline: deadline ? new Date(deadline) : undefined,
    isUrgent: Boolean(isUrgent || priority === "high"),
    createdBy: req.user._id,
  });
  await ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module: "Tasks", action: "Assigned task", details: `${title} (${task.assignedRole})` });
  const role = task.assignedRole;
  const urgent = task.isUrgent || task.priority === "high";
  await emailRole(role, {
    subject: role === "housekeeping" ? `${urgent ? "Urgent " : ""}Cleaning Assignment: ${title}` : `New Task Assigned: ${title}`,
    heading: role === "housekeeping" ? (urgent ? "Urgent Cleaning Request" : "New Room Cleaning Assignment") : "New Task Assignment",
    body: `<p><b>Task:</b> ${title}<br/><b>Priority:</b> ${task.priority}<br/><b>Details:</b> ${description || "-"}</p>`,
  });
  res.status(201).json({ task });
};

exports.updateTask = async (req, res) => {
  const { status } = req.body;
  if (!["pending", "in_progress", "done"].includes(status)) throw httpError(400, "Invalid task status");
  const task = await Task.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!task) throw httpError(404, "Task not found");
  await emailRole(task.assignedRole || "staff", {
    subject: `Task Updated: ${task.title}`,
    heading: "Task Update Notification",
    body: `<p>Task <b>${task.title}</b> status changed to <b>${status.replace("_", " ")}</b>.</p>`,
  });
  res.json({ task });
};

exports.deleteTask = async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  res.json({ message: "Task deleted" });
};
