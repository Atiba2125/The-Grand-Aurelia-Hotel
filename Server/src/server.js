require("dotenv").config();
const express = require("express");
const path = require("path");
const cors = require("cors");
const connectDB = require("./config/database");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware");
const { startReminderJob } = require("./jobs/reminders");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/api/v1/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/v1", routes);
app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => {
    startReminderJob();
    app.listen(process.env.PORT || 5000, () => console.log("Server running on port " + (process.env.PORT || 5000)));
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
