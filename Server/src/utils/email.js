const nodemailer = require("nodemailer");
const { User } = require("../models");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 465,
  secure: (Number(process.env.SMTP_PORT) || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const wrapHtml = ({ heading, body, ctaText, ctaUrl }) => `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #ececec;background:#ffffff;">
    <div style="background:#151515;padding:24px;text-align:center;border-bottom:3px solid #aa8453;">
      <div style="font-family:Georgia,serif;font-size:24px;letter-spacing:2px;color:#ffffff;text-transform:uppercase;">The Grand Aurelia</div>
      <div style="font-size:11px;letter-spacing:5px;color:#aa8453;text-transform:uppercase;margin-top:4px;">Luxury Hotel &amp; Resort</div>
    </div>
    <div style="padding:28px 26px;color:#333;line-height:1.6;font-size:15px;">
      <h2 style="font-family:Georgia,serif;color:#222;margin:0 0 14px;">${heading}</h2>
      ${body}
      ${ctaText && ctaUrl ? `<p style="margin-top:24px;"><a href="${ctaUrl}" style="background:#aa8453;color:#fff;padding:12px 24px;text-decoration:none;letter-spacing:1.5px;text-transform:uppercase;font-size:13px;display:inline-block;">${ctaText}</a></p>` : ""}
    </div>
    <div style="background:#f8f5f0;padding:16px 24px;text-align:center;font-size:12px;color:#777;border-top:1px solid #ececec;">
      The Grand Aurelia Hotel • Main Boulevard, Gulberg III, Lahore • +92 300 855 4444
    </div>
  </div>
`;

// Safe fire-and-forget mail sender (never crashes API requests)
async function sendMail({ to, subject, heading, body, ctaText, ctaUrl }) {
  if (!to || !process.env.SMTP_USER || !process.env.SMTP_PASS) return false;
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: `${subject} — The Grand Aurelia Hotel`,
      html: wrapHtml({ heading: heading || subject, body, ctaText, ctaUrl }),
    });
    return true;
  } catch (err) {
    console.error("Email send failed:", err.message);
    return false;
  }
}

// Send an email to all active users of a specific role (admin | receptionist | staff | housekeeping)
async function emailRole(role, payload) {
  try {
    const users = await User.find({ role, accountStatus: "active" }).select("email");
    const emails = users.map((u) => u.email).filter(Boolean);
    if (!emails.length) return false;
    return await sendMail({ ...payload, to: emails.join(",") });
  } catch (err) {
    console.error("emailRole error:", err.message);
    return false;
  }
}

const invoiceBody = (b, hotelName = "The Grand Aurelia Hotel", roomName = "Luxury Room") => `
  <p>Thank you for your payment! Here is your official invoice:</p>
  <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:14px;">
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Booking Reference</b></td><td style="padding:8px;border-bottom:1px solid #eee;">${b.bookingReference}</td></tr>
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Guest Name</b></td><td style="padding:8px;border-bottom:1px solid #eee;">${b.guestDetails?.name || "-"}</td></tr>
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Hotel &amp; Room</b></td><td style="padding:8px;border-bottom:1px solid #eee;">${hotelName} — ${roomName}</td></tr>
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Stay Dates</b></td><td style="padding:8px;border-bottom:1px solid #eee;">${new Date(b.checkIn).toLocaleDateString()} to ${new Date(b.checkOut).toLocaleDateString()} (${b.totalNights} night(s))</td></tr>
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Subtotal</b></td><td style="padding:8px;border-bottom:1px solid #eee;">PKR ${(b.subtotal || 0).toLocaleString()}</td></tr>
    ${b.discountAmount > 0 ? `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:#2e6b40;"><b>Discount (${b.couponCode})</b></td><td style="padding:8px;border-bottom:1px solid #eee;color:#2e6b40;">-PKR ${b.discountAmount.toLocaleString()}</td></tr>` : ""}
    <tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Taxes</b></td><td style="padding:8px;border-bottom:1px solid #eee;">PKR ${(b.taxes || 0).toLocaleString()}</td></tr>
    ${b.extraChargesTotal > 0 ? `<tr><td style="padding:8px;border-bottom:1px solid #eee;"><b>Extra Charges</b></td><td style="padding:8px;border-bottom:1px solid #eee;">PKR ${b.extraChargesTotal.toLocaleString()}</td></tr>` : ""}
    <tr style="background:#f8f5f0;"><td style="padding:10px;"><b>Total Paid</b></td><td style="padding:10px;color:#aa8453;"><b>PKR ${(b.finalBill || b.totalAmount || 0).toLocaleString()}</b></td></tr>
  </table>
`;

module.exports = { transporter, sendMail, emailRole, invoiceBody };
