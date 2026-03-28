const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Venue = require("../models/Venue");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Notification = require("../models/Notification");

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

async function seedDatabase() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is not set in environment variables");
  }

  await mongoose.connect(MONGO_URI);

  await Promise.all([
    Notification.deleteMany({}),
    Registration.deleteMany({}),
    Event.deleteMany({}),
    Venue.deleteMany({}),
    User.deleteMany({}),
  ]);

  const demoPasswordHash = await bcrypt.hash("Password@123", 10);

  const users = await User.insertMany([
    {
      name: "Shourya Madan",
      email: "shourya@example.com",
      password: demoPasswordHash,
      role: "student",
      phone: "9876543210",
      college: "VIT",
      course: "B.Tech CSE",
      year: 3,
    },
    {
      name: "Priya Nair",
      email: "priya@example.com",
      password: demoPasswordHash,
      role: "student",
      phone: "9876500001",
      college: "VIT",
      course: "B.Tech IT",
      year: 2,
    },
    {
      name: "Rohit Kapoor",
      email: "organizer@example.com",
      password: demoPasswordHash,
      role: "organizer",
      phone: "9876500002",
      college: "VIT",
      course: "Administration",
      year: 1,
    },
  ]);

  const [shourya, priya, organizer] = users;

  const venues = await Venue.insertMany([
    {
      name: "Main Auditorium",
      location: "Block A",
      capacity: 500,
      facilities: ["Projector", "AC", "WiFi"],
    },
    {
      name: "Innovation Lab",
      location: "Block C",
      capacity: 120,
      facilities: ["High-Speed WiFi", "Whiteboard", "Power Backup"],
    },
  ]);

  const [mainAuditorium, innovationLab] = venues;

  const events = await Event.insertMany([
    {
      title: "Hackathon 2026",
      description: "24-hour coding event",
      category: "Technical",
      date: new Date("2026-04-10T00:00:00Z"),
      time: "10:00 AM",
      venue: mainAuditorium._id,
      maxParticipants: 100,
      registeredCount: 2,
      registrationDeadline: new Date("2026-04-08T23:59:59Z"),
      createdBy: organizer._id,
      participants: [shourya._id, priya._id],
      status: "upcoming",
      image: "https://images.example.com/events/hackathon-2026.png",
    },
    {
      title: "Startup Pitch Day",
      description: "Pitch your startup ideas to mentors and investors",
      category: "Entrepreneurship",
      date: new Date("2026-05-01T00:00:00Z"),
      time: "2:00 PM",
      venue: innovationLab._id,
      maxParticipants: 60,
      registeredCount: 1,
      registrationDeadline: new Date("2026-04-28T23:59:59Z"),
      createdBy: organizer._id,
      participants: [shourya._id],
      status: "upcoming",
      image: "https://images.example.com/events/startup-pitch-day.png",
    },
  ]);

  const [hackathon, startupPitchDay] = events;

  shourya.registeredEvents = [hackathon._id, startupPitchDay._id];
  priya.registeredEvents = [hackathon._id];
  await Promise.all([shourya.save(), priya.save()]);

  await Registration.insertMany([
    {
      userId: shourya._id,
      eventId: hackathon._id,
      status: "registered",
      paymentStatus: "pending",
      teamName: "CodeWarriors",
      teamMembers: ["Shourya Madan", "Priya Nair"],
      checkedIn: false,
      registeredAt: new Date("2026-03-27T10:00:00Z"),
    },
    {
      userId: priya._id,
      eventId: hackathon._id,
      status: "registered",
      paymentStatus: "paid",
      teamName: "ByteBuilders",
      teamMembers: ["Priya Nair"],
      checkedIn: false,
      registeredAt: new Date("2026-03-27T10:05:00Z"),
    },
    {
      userId: shourya._id,
      eventId: startupPitchDay._id,
      status: "registered",
      paymentStatus: "pending",
      teamName: "VisionStack",
      teamMembers: ["Shourya Madan"],
      checkedIn: false,
      registeredAt: new Date("2026-03-28T08:30:00Z"),
    },
  ]);

  await Notification.insertMany([
    {
      userId: shourya._id,
      title: "Event Reminder",
      message: "Hackathon starts tomorrow!",
      type: "event",
      read: false,
      createdAt: new Date("2026-03-27T10:00:00Z"),
      updatedAt: new Date("2026-03-27T10:00:00Z"),
    },
    {
      userId: priya._id,
      title: "Payment Confirmed",
      message: "Your registration payment for Hackathon 2026 is successful.",
      type: "payment",
      read: false,
      createdAt: new Date("2026-03-27T10:06:00Z"),
      updatedAt: new Date("2026-03-27T10:06:00Z"),
    },
    {
      userId: shourya._id,
      title: "Pitch Day Registration",
      message: "You are successfully registered for Startup Pitch Day.",
      type: "event",
      read: true,
      createdAt: new Date("2026-03-28T08:31:00Z"),
      updatedAt: new Date("2026-03-28T08:31:00Z"),
    },
  ]);

  const stats = {
    users: await User.countDocuments(),
    venues: await Venue.countDocuments(),
    events: await Event.countDocuments(),
    registrations: await Registration.countDocuments(),
    notifications: await Notification.countDocuments(),
  };

  console.log("Seeding complete:", stats);
  console.log("Demo credentials:");
  console.log("- Student: shourya@example.com / Password@123");
  console.log("- Organizer: organizer@example.com / Password@123");
}

seedDatabase()
  .catch((error) => {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
