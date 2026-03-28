const Event = require("../models/Event");
const Registration = require("../models/Registration");
const Venue = require("../models/Venue");
const User = require("../models/User");
const mongoose = require("mongoose");
const Notification = require("../models/Notification");

function toStatusLabel(status) {
  if (status === "ongoing") {
    return "Active";
  }
  if (status === "completed") {
    return "Past";
  }
  if (status === "cancelled") {
    return "Cancelled";
  }
  return "Upcoming";
}

async function withRegisteredCounts(events) {
  return Promise.all(
    events.map(async (event) => {
      const registeredCount = await Registration.countDocuments({
        eventId: event._id,
        status: "registered",
      });

      return {
        ...event,
        registeredCount,
        statusLabel: toStatusLabel(event.status),
      };
    }),
  );
}

async function findOrCreateVenue(locationName, capacity) {
  const cleanedLocation = String(locationName || "Main Auditorium").trim();

  let venue = await Venue.findOne({
    name: cleanedLocation,
    location: cleanedLocation,
  });

  if (!venue) {
    venue = await Venue.create({
      name: cleanedLocation,
      location: cleanedLocation,
      capacity: Number(capacity) || 100,
      facilities: ["WiFi"],
    });
  }

  return venue;
}

async function getDashboardStats(req, res) {
  try {
    const totalEvents = await Event.countDocuments();
    const activeEvents = await Event.countDocuments({ status: "ongoing" });
    const pastEvents = await Event.countDocuments({ status: "completed" });
    const totalParticipants = await Registration.countDocuments({
      status: "registered",
    });

    return res.status(200).json({
      ok: true,
      stats: {
        totalEvents,
        activeEvents,
        pastEvents,
        totalParticipants,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch dashboard stats",
      error: error.message,
    });
  }
}

async function getUpcomingEvents(req, res) {
  try {
    const upcomingEvents = await Event.find({ status: "upcoming" })
      .populate("venue", "name location capacity")
      .sort({ date: 1 })
      .lean();

    const events = await withRegisteredCounts(upcomingEvents);

    return res.status(200).json({
      ok: true,
      events,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch upcoming events",
      error: error.message,
    });
  }
}

async function listEvents(req, res) {
  try {
    const { search = "", status = "all" } = req.query;
    const query = {};

    if (status !== "all") {
      query.status = status;
    }

    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const regex = new RegExp(trimmedSearch, "i");
      query.$or = [{ title: regex }, { category: regex }];
    }

    const eventsRaw = await Event.find(query)
      .populate("venue", "name location capacity")
      .sort({ date: 1, createdAt: -1 })
      .lean();

    const events = await withRegisteredCounts(eventsRaw);

    return res.status(200).json({ ok: true, events });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch events",
      error: error.message,
    });
  }
}

async function getEventById(req, res) {
  try {
    const event = await Event.findById(req.params.eventId)
      .populate("venue", "name location capacity")
      .lean();

    if (!event) {
      return res.status(404).json({ ok: false, message: "Event not found" });
    }

    const [eventWithCount] = await withRegisteredCounts([event]);

    return res.status(200).json({ ok: true, event: eventWithCount });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch event",
      error: error.message,
    });
  }
}

async function createEvent(req, res) {
  try {
    const {
      title,
      description,
      category,
      date,
      time,
      location,
      maxParticipants,
      publishNow,
      createdBy,
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !time ||
      !location ||
      !maxParticipants
    ) {
      return res.status(400).json({
        ok: false,
        message: "All event fields are required",
      });
    }

    const venue = await findOrCreateVenue(location, maxParticipants);

    let organizerId = createdBy;
    if (!organizerId) {
      const organizer = await User.findOne({
        role: { $in: ["organizer", "admin"] },
      }).lean();
      organizerId = organizer?._id;
    }

    if (!organizerId) {
      return res.status(400).json({
        ok: false,
        message: "Organizer account not found",
      });
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      date: new Date(date),
      time: time.trim(),
      venue: venue._id,
      maxParticipants: Number(maxParticipants),
      registeredCount: 0,
      registrationDeadline: new Date(date),
      createdBy: organizerId,
      status: publishNow ? "ongoing" : "upcoming",
    });

    const created = await Event.findById(event._id)
      .populate("venue", "name location capacity")
      .lean();

    const [eventWithCount] = await withRegisteredCounts([created]);

    return res.status(201).json({
      ok: true,
      message: "Event created successfully",
      event: eventWithCount,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to create event",
      error: error.message,
    });
  }
}

async function updateEvent(req, res) {
  try {
    const { eventId } = req.params;
    const {
      title,
      description,
      category,
      date,
      time,
      location,
      maxParticipants,
      status,
    } = req.body;

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ ok: false, message: "Event not found" });
    }

    if (location) {
      const venue = await findOrCreateVenue(
        location,
        maxParticipants || event.maxParticipants,
      );
      event.venue = venue._id;
    }

    if (title) event.title = title.trim();
    if (description) event.description = description.trim();
    if (category) event.category = category.trim();
    if (date) {
      const dateObj = new Date(date);
      event.date = dateObj;
      event.registrationDeadline = dateObj;
    }
    if (time) event.time = time.trim();
    if (maxParticipants) event.maxParticipants = Number(maxParticipants);
    if (status) event.status = status;

    await event.save();

    const updated = await Event.findById(event._id)
      .populate("venue", "name location capacity")
      .lean();
    const [eventWithCount] = await withRegisteredCounts([updated]);

    return res.status(200).json({
      ok: true,
      message: "Event updated successfully",
      event: eventWithCount,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to update event",
      error: error.message,
    });
  }
}

async function deleteEvent(req, res) {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ ok: false, message: "Event not found" });
    }

    await Promise.all([
      User.updateMany(
        { registeredEvents: eventId },
        { $pull: { registeredEvents: eventId } },
      ),
      Event.findByIdAndDelete(eventId),
    ]);

    return res.status(200).json({
      ok: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to delete event",
      error: error.message,
    });
  }
}

async function getParticipantStats(req, res) {
  try {
    const totalParticipants = await Registration.countDocuments({
      status: "registered",
    });

    const distinctEvents = await Registration.distinct("eventId", {
      status: "registered",
    });

    const eventsWithRegistrations = distinctEvents.length;
    const averageParticipantsPerEvent =
      eventsWithRegistrations > 0
        ? Number((totalParticipants / eventsWithRegistrations).toFixed(1))
        : 0;

    return res.status(200).json({
      ok: true,
      stats: {
        totalParticipants,
        eventsWithRegistrations,
        averageParticipantsPerEvent,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch participant stats",
      error: error.message,
    });
  }
}

async function listParticipants(req, res) {
  try {
    const { search = "", eventId = "all" } = req.query;
    const trimmedSearch = String(search).trim();

    const matchStage = {
      status: "registered",
    };

    if (eventId !== "all" && mongoose.Types.ObjectId.isValid(eventId)) {
      matchStage.eventId = new mongoose.Types.ObjectId(eventId);
    }

    const pipeline = [
      {
        $match: matchStage,
      },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
    ];

    if (trimmedSearch) {
      pipeline.push({
        $match: {
          $or: [
            { "user.name": { $regex: trimmedSearch, $options: "i" } },
            { "user.email": { $regex: trimmedSearch, $options: "i" } },
          ],
        },
      });
    }

    pipeline.push(
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: {
          path: "$event",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          registrationId: "$_id",
          participantId: "$user._id",
          participantName: "$user.name",
          participantEmail: "$user.email",
          eventId: "$event._id",
          eventTitle: "$event.title",
          registrationDate: "$registeredAt",
        },
      },
      {
        $sort: { registrationDate: -1 },
      },
    );

    const participants = await Registration.aggregate(pipeline);

    return res.status(200).json({
      ok: true,
      participants,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch participants",
      error: error.message,
    });
  }
}

async function removeParticipant(req, res) {
  try {
    const { registrationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(registrationId)) {
      return res.status(400).json({
        ok: false,
        message: "Invalid registration id",
      });
    }

    const registration = await Registration.findById(registrationId);

    if (!registration) {
      return res.status(404).json({
        ok: false,
        message: "Registration not found",
      });
    }

    const { eventId, userId } = registration;

    await Registration.findByIdAndDelete(registrationId);

    await Promise.all([
      User.updateOne({ _id: userId }, { $pull: { registeredEvents: eventId } }),
      Event.updateOne({ _id: eventId }, { $pull: { participants: userId } }),
    ]);

    const registeredCount = await Registration.countDocuments({
      eventId,
      status: "registered",
    });

    await Event.updateOne(
      { _id: eventId },
      {
        $set: {
          registeredCount,
        },
      },
    );

    return res.status(200).json({
      ok: true,
      message: "Participant removed successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to remove participant",
      error: error.message,
    });
  }
}

async function sendNotification(req, res) {
  try {
    const { title, message, targetType = "all", eventId, createdBy } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        ok: false,
        message: "Title and message are required",
      });
    }

    if (!["all", "event"].includes(targetType)) {
      return res.status(400).json({
        ok: false,
        message: "targetType must be all or event",
      });
    }

    const registrationMatch = { status: "registered" };

    let event = null;
    if (targetType === "event") {
      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          ok: false,
          message: "Valid eventId is required for event notifications",
        });
      }

      event = await Event.findById(eventId).lean();
      if (!event) {
        return res.status(404).json({
          ok: false,
          message: "Event not found",
        });
      }

      registrationMatch.eventId = new mongoose.Types.ObjectId(eventId);
    }

    const recipientUserIds = await Registration.distinct(
      "userId",
      registrationMatch,
    );

    if (!recipientUserIds.length) {
      return res.status(400).json({
        ok: false,
        message: "No registered participants found for this target",
      });
    }

    const batchId = new mongoose.Types.ObjectId().toString();
    const eventTitle =
      targetType === "event" ? event.title : "Broadcast to All";

    const notificationPayload = recipientUserIds.map((userId) => ({
      userId,
      title: title.trim(),
      message: message.trim(),
      type: "event",
      read: false,
      batchId,
      eventId: targetType === "event" ? event._id : undefined,
      eventTitle,
      createdBy:
        createdBy && mongoose.Types.ObjectId.isValid(createdBy)
          ? createdBy
          : undefined,
      targetType,
    }));

    await Notification.insertMany(notificationPayload);

    return res.status(201).json({
      ok: true,
      message: "Notification sent successfully",
      recipients: recipientUserIds.length,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to send notification",
      error: error.message,
    });
  }
}

async function getRecentNotifications(req, res) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    const recentNotifications = await Notification.aggregate([
      {
        $sort: { _id: -1 },
      },
      {
        $group: {
          _id: {
            $ifNull: ["$batchId", { $toString: "$_id" }],
          },
          title: { $first: "$title" },
          message: { $first: "$message" },
          targetType: { $first: "$targetType" },
          eventId: { $first: "$eventId" },
          eventTitle: { $first: "$eventTitle" },
          createdAt: { $first: "$createdAt" },
          latestDocId: { $first: "$_id" },
          recipients: { $sum: 1 },
        },
      },
      {
        $sort: { latestDocId: -1 },
      },
      {
        $limit: limit,
      },
      {
        $project: {
          latestDocId: 0,
        },
      },
    ]);

    return res.status(200).json({
      ok: true,
      notifications: recentNotifications,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Failed to fetch recent notifications",
      error: error.message,
    });
  }
}

module.exports = {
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
};
