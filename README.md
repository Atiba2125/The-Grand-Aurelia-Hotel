# The Grand Aurelia Hotel — Hotel Booking & Management System (MERN)

**The Grand Aurelia Hotel** is a luxury 5-star hotel booking and management system built with the MERN stack, featuring online room reservations, PDF invoices, automated emails, and role-based panels for **Admin, Receptionist, Housekeeping, Staff, and Customers**.

## Structure
- `Client/` — React + Vite frontend (Luxury Light & Dark Mode, Lucide icons, PDF invoice download)
- `Server/` — Node.js + Express + MongoDB backend (JWT auth, Multer file uploads, Nodemailer Gmail SMTP, Reminder job)

## Local Setup
1. Ensure MongoDB is running locally (or set `MONGODB_URI` in `Server/.env`).
2. Copy `Server/.env.example` to `Server/.env` and fill in your JWT secret and SMTP credentials.
3. Start the Backend:
   ```bash
   cd Server
   npm install
   npm run seed
   npm run dev
   ```
4. Start the Frontend:
   ```bash
   cd Client
   npm install
   npm run dev
   ```
5. Open `http://localhost:5173`.
