import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const DEFAULT_SITE = {
  siteName: "The Grand Aurelia Hotel",
  tagline: "Luxury Hotel & Resort",
  logoUrl: "",
  address: "Main Boulevard, Gulberg III, Lahore, Pakistan",
  mapQuery: "Gulberg III Lahore Pakistan",
  contactEmail: "info@grandaurelia.com",
  contactPhone: "+92 300 855 4444",
  whatsappNumber: "923008554444",
  checkInTime: "14:00",
  checkOutTime: "12:00",
  currency: "PKR",
  taxRate: 10,
  bookingInfo: "Instant online confirmation with secure online payment or cash at hotel reception. Valid original CNIC or Passport is required at check-in.",
  bookingPolicies: "Check-in from 2:00 PM, Check-out by 12:00 PM. Guests must present a valid CNIC or Passport upon arrival.",
  cancellationPolicy: "Free cancellation and full refund up to 48 hours before check-in. Cancellations within 48 hours are subject to Admin review.",
  aboutTitle: "Enjoy a Luxury Experience",
  aboutIntro: "Welcome to The Grand Aurelia Hotel, where timeless elegance meets five-star hospitality. Search rooms by destination and dates, compare luxury suites and reserve in minutes.",
  aboutStory: "Founded in 2012 in the heart of Lahore, The Grand Aurelia Hotel began with a singular dream: to craft a sanctuary where architectural elegance meets heartfelt Pakistani and international hospitality.",
  aboutMission: "To deliver seamless five-star comfort, authentic culinary experiences, and warm personalized care from reservation to check-out.",
  aboutVision: "To be recognized as the region's most trusted luxury hotel brand — blending heritage warmth, modern digital convenience, and world-class service.",
  aboutImages: [
    "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900",
    "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=900",
  ],
  roomCategories: ["Single", "Standard", "Deluxe", "Suite", "Villa"],
  banners: [
    { image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1800", subtitle: "Luxury Hotels & Best Resorts", title: "Enjoy a Luxury Experience" },
    { image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1800", subtitle: "Unique Places to Relax & Enjoy", title: "The Perfect Base For You" },
    { image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1800", subtitle: "The Ultimate Luxury Experience", title: "Enjoy The Best Moments of Life" },
  ],
  gallery: [
    { category: "Exterior", title: "The Grand Aurelia Facade", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900" },
    { category: "Rooms", title: "Aurelia Deluxe King Room", image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900" },
    { category: "Restaurant", title: "Aurelia Fine Dining Hall", image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900" },
    { category: "Swimming Pool", title: "Infinity Rooftop Pool", image: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=900" },
  ],
  offers: [
    { title: "Weekend Luxury Escape", code: "AURELIA20", percent: 20, tag: "20% OFF", hotel: "The Grand Aurelia — Lahore", price: "PKR 17,600", oldPrice: "PKR 22,000", description: "2-night luxury stay with complimentary buffet breakfast & Aurelia Spa access.", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800", isActive: true },
    { title: "Seaside Family Package", code: "FAMILY15", percent: 15, tag: "15% OFF", hotel: "The Grand Aurelia — Karachi", price: "PKR 46,750", oldPrice: "PKR 55,000", description: "Oceanfront Villa with late check-out, kids dining & private pool.", image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800", isActive: true },
    { title: "First Online Booking", code: "WELCOME10", percent: 10, tag: "10% OFF", hotel: "All Flagship Branches", price: "PKR 19,800", oldPrice: "PKR 22,000", description: "Instant 10% welcome discount on any room category when booking online.", image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800", isActive: true },
  ],
  faqs: [
    { question: "What are the standard check-in and check-out times?", answer: "Standard check-in begins at 2:00 PM and check-out is by 12:00 PM." },
  ],
};

const SiteContext = createContext({ site: DEFAULT_SITE, refreshSite: () => {} });
export const useSite = () => useContext(SiteContext);

export function formatTime12(t) {
  if (!t || !t.includes(":")) return t || "";
  const [hStr, m] = t.split(":");
  const h = Number(hStr);
  const ampm = h >= 12 ? "PM" : "AM";
  const hr = h % 12 || 12;
  return `${hr}:${m} ${ampm}`;
}

export default function SiteProvider({ children }) {
  const [site, setSite] = useState(DEFAULT_SITE);

  const refreshSite = () =>
    api
      .get("/site-settings")
      .then((res) => {
        if (res.data?.settings) setSite((prev) => ({ ...prev, ...res.data.settings }));
      })
      .catch(() => {});

  useEffect(() => {
    refreshSite();
  }, []);

  return <SiteContext.Provider value={{ site, refreshSite }}>{children}</SiteContext.Provider>;
}
