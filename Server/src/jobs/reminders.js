const { Booking, Task } = require("../models");
const { sendMail, emailRole } = require("../utils/email");

// Sends upcoming check-in reminders (Customer + Receptionist) and task deadline reminders (Staff)
async function runReminders() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 3600000);
  let sent = { checkInReminders: 0, deadlineReminders: 0 };

  // 1. Upcoming Check-in Reminders (next 24 hours)
  const upcoming = await Booking.find({
    bookingStatus: "confirmed",
    reminderSent: { $ne: true },
    checkIn: { $gte: new Date(now.getTime() - 3600000), $lte: in24h },
  }).populate("hotelId", "name").populate("roomId", "roomName").populate("userId", "email");

  for (const b of upcoming) {
    const email = b.guestDetails?.email || b.userId?.email;
    const when = new Date(b.checkIn).toLocaleDateString();
    if (email) {
      await sendMail({
        to: email,
        subject: `Check-In Reminder (${b.bookingReference})`,
        heading: "Your Stay Starts Soon!",
        body: `<p>Dear ${b.guestDetails?.name}, this is a friendly reminder for your upcoming check-in at <b>${b.hotelId?.name}</b> (${b.roomId?.roomName}) on <b>${when}</b>.</p><p>Standard check-in time is 2:00 PM. Please carry your valid CNIC or Passport.</p>`,
      });
    }
    await emailRole("receptionist", {
      subject: `Upcoming Guest Check-In (${b.bookingReference})`,
      heading: "Upcoming Guest Arrival Reminder",
      body: `<p><b>${b.guestDetails?.name}</b> is scheduled to check in on <b>${when}</b> for <b>${b.roomId?.roomName}</b> (${b.hotelId?.name}).</p>`,
    });
    b.reminderSent = true;
    await b.save();
    sent.checkInReminders += 1;
  }

  // 2. Staff Task Deadline Reminders (due within 24 hours)
  const dueTasks = await Task.find({
    status: { $ne: "done" },
    deadlineReminded: { $ne: true },
    deadline: { $gte: now, $lte: in24h },
  }).populate("assignedTo", "email name");

  for (const t of dueTasks) {
    const payload = {
      subject: `Task Deadline Reminder: ${t.title}`,
      heading: "Upcoming Task Deadline",
      body: `<p>Task <b>${t.title}</b> is due by <b>${new Date(t.deadline).toLocaleString()}</b>.<br/>Details: ${t.description || "-"}</p>`,
    };
    if (t.assignedTo?.email) await sendMail({ ...payload, to: t.assignedTo.email });
    else await emailRole(t.assignedRole || "staff", payload);
    t.deadlineReminded = true;
    await t.save();
    sent.deadlineReminders += 1;
  }

  return sent;
}

function startReminderJob() {
  // Run once 10s after boot, then every hour
  setTimeout(() => runReminders().catch(() => {}), 10000);
  setInterval(() => runReminders().catch(() => {}), 60 * 60 * 1000);
}

module.exports = { runReminders, startReminderJob };
