const express = require("express");

const {
  getDashboardStats,
  getUpcomingEvents,
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getParticipantStats,
  listParticipants,
  removeParticipant,
  sendNotification,
  getRecentNotifications,
} = require("../controllers/organizerController");

const router = express.Router();

router.get("/dashboard/stats", getDashboardStats);
router.get("/dashboard/upcoming-events", getUpcomingEvents);
router.get("/events", listEvents);
router.get("/events/:eventId", getEventById);
router.post("/events", createEvent);
router.put("/events/:eventId", updateEvent);
router.delete("/events/:eventId", deleteEvent);
router.get("/participants/stats", getParticipantStats);
router.get("/participants", listParticipants);
router.delete("/participants/:registrationId", removeParticipant);
router.post("/notifications/send", sendNotification);
router.get("/notifications/recent", getRecentNotifications);

module.exports = router;
