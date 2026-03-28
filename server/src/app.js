const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const authRoutes = require("./routes/authRoutes");
const organizerRoutes = require("./routes/organizerRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/api/auth", authRoutes);
app.use("/api/organizer", organizerRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    ok: true,
    message: "Campus Event Registration API is running",
  });
});

module.exports = app;
