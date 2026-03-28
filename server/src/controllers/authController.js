const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret_change_me";

function normalizeDashboardRole(role) {
  return role === "student" ? "student" : "organizer";
}

async function login(req, res) {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        message: "Email and password are required",
      });
    }

    if (role && !["student", "organizer"].includes(role)) {
      return res.status(400).json({
        ok: false,
        message: "Role must be either student or organizer",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: "Invalid email or password",
      });
    }

    const dashboardRole = normalizeDashboardRole(user.role);

    if (role && role !== dashboardRole) {
      return res.status(403).json({
        ok: false,
        message: `This account is not registered as ${role}`,
      });
    }

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        role: user.role,
        email: user.email,
      },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    return res.status(200).json({
      ok: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: dashboardRole,
        accountRole: user.role,
      },
      redirectTo: `/${dashboardRole}/dashboard`,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to login",
      error: error.message,
    });
  }
}

module.exports = {
  login,
};
