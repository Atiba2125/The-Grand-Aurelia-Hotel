const mongoose = require("mongoose");

module.exports = async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI, {
    family: 4,
    serverSelectionTimeoutMS: 10000,
    retryReads: true,
    retryWrites: true,
  });
  console.log("MongoDB connected");
};
