const {
  User, Room, Task, GuestRequest, RoomServiceOrder, Attendance, LeaveRequest, Notification, ActivityLog,
} = require("../models");
const { httpError } = require("../utils");
const { emailRole } = require("../utils/email");

const todayStr = () => new Date().toISOString().slice(0, 10);
const log = (req, module, action, details = "") =>
  ActivityLog.create({ actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role, module, action, details });

// ---------- 1. Dashboard ----------
exports.overview = async (req, res) => {
  const [tasks, requests, todayAtt, orders] = await Promise.all([
    Task.find({ $or: [{ assignedRole: "staff" }, { assignedTo: req.user._id }] }).populate("roomId", "roomName roomNumber").sort("-createdAt"),
    GuestRequest.find({ type: { $in: ["customer_request", "staff_msg", "room_service"] } }).sort("-createdAt"),
    Attendance.findOne({ staffId: req.user._id, date: todayStr() }),
    RoomServiceOrder.find({ status: { $ne: "delivered" } }),
  ]);

  const urgentTasks = tasks.filter((t) => (t.isUrgent || t.priority === "high") && t.status !== "done");
  const newRequests = requests.filter((r) => r.status === "open");

  res.json({
    stats: {
      totalTasks: tasks.length,
      pendingTasks: tasks.filter((t) => ["pending", "accepted"].includes(t.status)).length,
      inProgressTasks: tasks.filter((t) => t.status === "in_progress").length,
      completedTasks: tasks.filter((t) => t.status === "done").length,
      newGuestRequests: newRequests.length,
      urgentTasks: urgentTasks.length,
      activeOrders: orders.length,
    },
    shift: {
      department: req.user.department || "Operations",
      shift: req.user.shift || "Morning",
      attendance: todayAtt,
    },
    urgentTasks: urgentTasks.slice(0, 5),
    newRequests: newRequests.slice(0, 5),
  });
};

// ---------- 2. Task Management ----------
exports.listTasks = async (req, res) => {
  const tasks = await Task.find({ $or: [{ assignedRole: "staff" }, { assignedTo: req.user._id }] })
    .populate("roomId", "roomName roomNumber")
    .populate("hotelId", "name")
    .sort("-createdAt");
  res.json({ tasks });
};

exports.updateTask = async (req, res) => {
  const { status, notes, problemReport } = req.body;
  const valid = ["pending", "accepted", "in_progress", "done", "incomplete"];
  if (status && !valid.includes(status)) throw httpError(400, "Invalid task status");

  const task = await Task.findById(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  if (status) task.status = status;
  if (notes !== undefined) task.notes = notes;
  if (problemReport !== undefined) task.problemReport = problemReport;
  await task.save();

  if (problemReport) {
    await Notification.create({ userId: req.user._id, title: `Task Problem Reported: ${task.title}`, message: problemReport, type: "staff" });
  }
  await log(req, "Staff Tasks", `Updated task to ${task.status}`, task.title);
  await emailRole("staff", {
    subject: `Task Update: ${task.title}`,
    heading: "Task Status Updated",
    body: `<p><b>${req.user.name}</b> updated task <b>${task.title}</b> to <b>${task.status.replace("_", " ")}</b>.<br/>Notes: ${task.notes || task.problemReport || "-"}</p>`,
  });
  res.json({ task });
};

// ---------- 3. Guest Request Management ----------
exports.listGuestRequests = async (req, res) => {
  const requests = await GuestRequest.find({
    type: { $in: ["customer_request", "staff_msg", "room_service", "laundry"] },
  }).populate("roomId", "roomName roomNumber").sort("-createdAt");
  res.json({ requests });
};

exports.updateGuestRequest = async (req, res) => {
  const { status, responseNotes, forwardTo } = req.body;
  const item = await GuestRequest.findById(req.params.id);
  if (!item) throw httpError(404, "Guest request not found");
  if (status) item.status = status;
  if (responseNotes !== undefined) item.responseNotes = responseNotes;
  if (forwardTo) {
    item.forwardedTo = forwardTo;
    item.status = "in_progress";
    await Task.create({
      title: `[Forwarded by Staff] ${item.subject}`,
      description: `${item.roomNumber ? `Room #${item.roomNumber}: ` : ""}${item.message || ""}`,
      roomId: item.roomId,
      assignedRole: forwardTo === "housekeeping" ? "housekeeping" : "receptionist",
      priority: "medium",
      createdBy: req.user._id,
    });
    await log(req, "Guest Requests", `Forwarded request to ${forwardTo}`, item.subject);
  }
  await item.save();
  res.json({ request: item });
};

// ---------- 4. Room Service Management ----------
exports.listOrders = async (req, res) => {
  const orders = await RoomServiceOrder.find().populate("roomId", "roomName roomNumber").sort("-createdAt");
  res.json({ orders });
};

exports.createOrder = async (req, res) => {
  const { guestName, roomNumber, roomId, items, totalAmount } = req.body;
  if (!items) throw httpError(400, "Order items are required");
  const order = await RoomServiceOrder.create({
    guestName: guestName || "Guest", roomNumber: roomNumber || "", roomId: roomId || undefined,
    items, totalAmount: Number(totalAmount) || 0, status: "received", handledBy: req.user._id,
  });
  await log(req, "Room Service", "Received room service order", `Room #${order.roomNumber}: ${order.items}`);
  res.status(201).json({ order });
};

exports.updateOrder = async (req, res) => {
  const { status, issueNote } = req.body;
  const valid = ["received", "preparing", "on_the_way", "delivered", "issue"];
  if (status && !valid.includes(status)) throw httpError(400, "Invalid order status");
  const order = await RoomServiceOrder.findById(req.params.id);
  if (!order) throw httpError(404, "Order not found");
  if (status) order.status = status;
  if (issueNote !== undefined) order.issueNote = issueNote;
  order.handledBy = req.user._id;
  await order.save();
  if (status === "issue") {
    await Notification.create({ userId: req.user._id, title: `Room Service Issue (Room #${order.roomNumber})`, message: issueNote || order.items, type: "staff" });
  }
  await log(req, "Room Service", `Order marked ${order.status}`, `Room #${order.roomNumber}`);
  res.json({ order });
};

// ---------- 5. Maintenance Management ----------
exports.listMaintenance = async (req, res) => {
  const [requests, rooms] = await Promise.all([
    GuestRequest.find({ type: "maintenance" }).populate("roomId", "roomName roomNumber").sort("-createdAt"),
    Room.find().populate("hotelId", "name").sort("roomNumber"),
  ]);
  res.json({ requests, rooms });
};

exports.createMaintenance = async (req, res) => {
  const { roomId, roomNumber, category, subject, message } = req.body;
  if (!subject) throw httpError(400, "Equipment / issue subject is required");
  if (roomId) await Room.findByIdAndUpdate(roomId, { cleaningStatus: "maintenance", housekeepingNote: subject });
  const request = await GuestRequest.create({
    roomId: roomId || undefined, roomNumber: roomNumber || "", type: "maintenance",
    category: category || "Damaged Equipment", subject, message: message || "", createdBy: req.user._id,
  });
  await Notification.create({ userId: req.user._id, title: `Maintenance Reported: ${subject}`, message: message || category, type: "maintenance" });
  await log(req, "Maintenance", "Reported maintenance issue", subject);
  res.status(201).json({ request });
};

exports.updateMaintenance = async (req, res) => {
  const { status, responseNotes } = req.body;
  const item = await GuestRequest.findById(req.params.id);
  if (!item) throw httpError(404, "Maintenance request not found");
  if (status) item.status = status;
  if (responseNotes !== undefined) item.responseNotes = responseNotes;
  await item.save();
  if (status === "resolved" && item.roomId) {
    await Room.findByIdAndUpdate(item.roomId, { cleaningStatus: "clean", housekeepingNote: responseNotes || "Repair completed" });
  }
  await log(req, "Maintenance", `Repair marked ${item.status}`, item.subject);
  await emailRole("housekeeping", {
    subject: `Maintenance Update: ${item.subject}`,
    heading: "Maintenance Request Update",
    body: `<p>Maintenance issue <b>${item.subject}</b> (Room #${item.roomNumber || "-"}) is now <b>${item.status.replace("_", " ")}</b>.<br/>Notes: ${item.responseNotes || "-"}</p>`,
  });
  res.json({ request: item });
};

// ---------- 6. Shift & Attendance ----------
exports.attendanceOverview = async (req, res) => {
  const [history, leaves] = await Promise.all([
    Attendance.find({ staffId: req.user._id }).sort("-date").limit(30),
    LeaveRequest.find({ staffId: req.user._id }).sort("-createdAt"),
  ]);
  const todayRecord = history.find((a) => a.date === todayStr()) || null;
  const totalHours = Math.round(history.reduce((s, a) => s + (a.workingHours || 0), 0) * 10) / 10;

  res.json({
    shift: req.user.shift || "Morning",
    department: req.user.department || "Operations",
    todayRecord,
    totalHours,
    history,
    leaves,
  });
};

exports.dutyCheckIn = async (req, res) => {
  const date = todayStr();
  let rec = await Attendance.findOne({ staffId: req.user._id, date });
  if (rec && rec.checkInTime) throw httpError(400, "Already checked in for today's shift");
  rec = await Attendance.create({
    staffId: req.user._id, date, shift: req.user.shift || "Morning",
    checkInTime: new Date(), status: "checked_in",
  });
  await User.findByIdAndUpdate(req.user._id, { attendanceStatus: "present" });
  await log(req, "Attendance", "Duty check-in", `${req.user.shift || "Morning"} shift`);
  res.status(201).json({ record: rec });
};

exports.dutyCheckOut = async (req, res) => {
  const rec = await Attendance.findOne({ staffId: req.user._id, date: todayStr() });
  if (!rec || !rec.checkInTime) throw httpError(400, "Please check in first");
  if (rec.checkOutTime) throw httpError(400, "Already checked out for today");
  rec.checkOutTime = new Date();
  const hrs = (rec.checkOutTime - rec.checkInTime) / 3600000;
  rec.workingHours = Math.max(0.1, Math.round(hrs * 100) / 100);
  rec.status = "checked_out";
  await rec.save();
  await log(req, "Attendance", "Duty check-out", `${rec.workingHours} hrs logged`);
  res.json({ record: rec });
};

exports.submitLeave = async (req, res) => {
  const { fromDate, toDate, reason } = req.body;
  if (!fromDate || !toDate || !reason) throw httpError(400, "Dates and reason are required");
  const leave = await LeaveRequest.create({
    staffId: req.user._id, staffName: req.user.name, department: req.user.department || req.user.role,
    fromDate, toDate, reason, status: "pending",
  });
  await Notification.create({ userId: req.user._id, title: `Leave Request: ${req.user.name}`, message: `${reason} (${fromDate} to ${toDate})`, type: "staff" });
  await log(req, "Attendance", "Submitted leave request", reason);
  res.status(201).json({ leave });
};

// ---------- 7. Notifications ----------
exports.notifications = async (req, res) => {
  const type = req.query.type || "all";
  const [notifs, tasks, openReqs] = await Promise.all([
    Notification.find(type === "all" ? { type: { $in: ["staff", "maintenance"] } } : { type }).sort("-createdAt").limit(40),
    Task.find({ $or: [{ assignedRole: "staff" }, { assignedTo: req.user._id }], status: { $ne: "done" } }),
    GuestRequest.find({ type: { $in: ["customer_request", "staff_msg", "room_service"] }, status: "open" }),
  ]);

  const shiftAlert = [{
    _id: "shift-today", type: "shift",
    title: `Shift Reminder — ${req.user.shift || "Morning"} Shift`,
    message: `Department: ${req.user.department || "Operations"}. Remember to check in and check out on Shift & Attendance.`,
    createdAt: new Date(),
  }];
  const deadlineAlerts = tasks.filter((t) => t.deadline).map((t) => ({
    _id: "dl-" + t._id, type: "deadline",
    title: `Task Deadline: ${t.title}`,
    message: `Due by ${new Date(t.deadline).toLocaleString()} (${t.priority} priority).`,
    createdAt: t.deadline,
  }));
  const guestAlerts = openReqs.map((r) => ({
    _id: "gr-" + r._id, type: "guest_request",
    title: `Guest Request: ${r.subject}`,
    message: `${r.roomNumber ? `Room #${r.roomNumber} — ` : ""}${r.message || ""}`,
    createdAt: r.createdAt,
  }));

  const combined =
    type === "shift" ? shiftAlert
      : type === "deadline" ? deadlineAlerts
      : type === "guest_request" ? guestAlerts
      : type === "all" ? [...shiftAlert, ...deadlineAlerts, ...guestAlerts, ...notifs]
      : notifs;
  res.json({ notifications: combined });
};
