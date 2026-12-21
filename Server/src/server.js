require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/database");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware");
const { startReminderJob } = require("./jobs/reminders");

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL && process.env.CLIENT_URL.replace(/\/$/, ""),
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) =>
      cb(null, !origin || allowedOrigins.includes(origin)),
  })
);

app.use(express.json());

app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok" });
});

// Connect MongoDB before handling API requests
let dbConnection;

app.use(async (req, res, next) => {
  try {
    if (!dbConnection) {
      dbConnection = connectDB();
    }
    await dbConnection;
    next();
  } catch (error) {
    dbConnection = null;
    next(error);
  }
});

app.use("/api/v1", routes);
app.use(notFound);
app.use(errorHandler);

// Start local server when run directly (does not run on Vercel serverless)
if (!process.env.VERCEL && require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      startReminderJob();
      app.listen(PORT, () => console.log("Server running on port " + PORT));
    })
    .catch((err) => {
      console.error("Database connection failed:", err.message);
      process.exit(1);
    });
}

// Export Express app for Vercel
module.exports = app;
