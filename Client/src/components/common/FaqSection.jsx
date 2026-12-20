import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  ["What are the standard check-in and check-out times?", "Standard check-in begins at 2:00 PM and check-out is by 12:00 PM. Early check-in or late check-out can be arranged through Reception based on room availability."],
  ["How can I apply a discount coupon code?", "On the Room Details or Hotel Booking page, enter a valid promo code such as AURELIA20 (20% off), FAMILY15 (15% off), or WELCOME10 (10% off) and click Apply Coupon before confirming."],
  ["What is your cancellation and refund policy?", "Bookings cancelled 48 hours or more before check-in qualify for a full refund. Paid bookings cancelled within 48 hours are reviewed by our Admin team for refund processing."],
  ["Can I pay online or at the hotel reception?", "Both options are available! You can pay securely online during booking or from your Guest Portal (Payments & Invoices), or choose Cash at Reception on arrival."],
  ["Is CNIC or Passport required at check-in?", "Yes, a valid original CNIC (for local guests) or Passport (for international guests) is required at Front Desk verification during check-in."],
  ["Do you offer airport pickup, spa, and 24/7 room service?", "Yes! The Grand Aurelia Hotel provides private chauffeur airport transfers, 24/7 in-room gourmet dining, express laundry, rooftop pool, fitness center, and Aurelia Luxury Spa."],
];

export default function FaqSection() {
  const [open, setOpen] = useState(0);

  return (
    <div className="faq-list">
      {FAQS.map(([q, a], i) => {
        const active = open === i;
        return (
          <div className={"faq-item " + (active ? "open" : "")} key={q}>
            <button type="button" className="faq-q" onClick={() => setOpen(active ? -1 : i)}>
              <span>{q}</span>
              <ChevronDown size={18} className="faq-arrow" />
            </button>
            {active && <div className="faq-a">{a}</div>}
          </div>
        );
      })}
    </div>
  );
}
