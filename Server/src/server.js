  require("dotenv").config();

  const express = require("express");
  const path = require("path");
  const cors = require("cors");
  const connectDB = require("./config/database");
  const routes = require("./routes");
  const { notFound, errorHandler } = require("./middleware");

  const app = express();

  const allowedOrigins = [
    process.env.CLIENT_URL,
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
  app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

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

  // Export Express app for Vercel
  module.exports = app;
