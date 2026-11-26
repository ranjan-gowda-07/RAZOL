const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const jobRoutes = require("./routes/jobs");
const studentRoutes = require("./routes/students");
const recruiterRoutes = require("./routes/recruiters");
const adminRoutes = require("./routes/admin");
const companyRoutes = require("./routes/companies");
const pool = require("./config/db");

const app = express();
const configuredOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const deployedOrigins = ["https://razol-frontend.onrender.com"];
const developmentOrigins = process.env.NODE_ENV === "production"
  ? []
  : ["http://localhost:5173", "http://127.0.0.1:5173"];
const allowedOrigins = new Set([...deployedOrigins, ...developmentOrigins, ...configuredOrigins]);

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/companies", companyRoutes);

app.get("/api/stats", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM placement_statistics");
    res.json({ statistics: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

app.get("/", (req, res) => {
  res.send("Online Placement System Backend is Running!");
});

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.use((error, req, res, next) => {
  console.error("API error:", error.message);
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : "An unexpected server error occurred.",
  });
});

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set JWT_SECRET to a secret of at least 32 characters.");
  }
  await pool.query("SELECT 1");
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Backend startup failed:", error.message);
  process.exitCode = 1;
});