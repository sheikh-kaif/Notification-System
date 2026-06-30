const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Indent = require("../models/Indent");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { verifyToken } = require("../middleware/auth");
const {
  publishToQueue,
  isReady,
  QUEUE_INDENT_CREATED,
  QUEUE_INDENT_APPROVED,
} = require("../rabbitmq");

// In-memory fallbacks if MongoDB is not connected
let inMemoryIndents = [];
let inMemoryNotifications = [];

// Helper to check DB connection status
const isDbConnected = () => mongoose.connection.readyState === 1;

// ── RabbitMQ-backed notification dispatch ─────────────────────────────
//
// Flow:
//   1. Route publishes an event (indent.created / indent.approved) onto
//      the RabbitMQ exchange.
//   2. consumer.js (started once in index.js) picks the message off the
//      matching queue, persists a Notification document, and pushes it
//      live to the target user's socket if they're connected.
//
// If RabbitMQ is unreachable, the route still writes the Notification
// directly (below) so history isn't lost — the queue is the live-push
// path, not the only persistence path.

// ── SCMS APIs ───────────────────────────────────────────────────────────

// 1. POST /api/indent/create
router.post("/indent/create", verifyToken, async (req, res) => {
  try {
    const { itemName, quantity, approverId, priority } = req.body;
    // requestedBy comes from the authenticated user, not the request body,
    // so it can't be spoofed and always matches who's actually logged in.
    const requestedBy = req.userId;

    if (!itemName || !quantity || !approverId) {
      return res.status(400).json({ message: "Item name, quantity, and approverId are required" });
    }

    const indentData = {
      itemName,
      quantity: Number(quantity),
      approverId,
      priority: priority || "Normal",
      requestedBy,
      status: "PENDING",
    };

    let createdIndent;

    if (isDbConnected()) {
      try {
        createdIndent = await Indent.create(indentData);
        createdIndent = createdIndent.toObject();
        createdIndent.id = createdIndent._id.toString();
      } catch (dbErr) {
        console.error("DB Save failed, falling back to in-memory:", dbErr.message);
      }
    }

    if (!createdIndent) {
      const id = (inMemoryIndents.length + 1).toString();
      createdIndent = {
        id,
        _id: id,
        ...indentData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryIndents.unshift(createdIndent);
    }

    // Publish to RabbitMQ. The consumer persists the Notification and
    // relays it live — we don't double-write it here to avoid duplicate
    // Notification documents when RabbitMQ IS available.
    const published = publishToQueue(QUEUE_INDENT_CREATED, {
      senderId: requestedBy,
      targetUserId: approverId,
      itemName,
      quantity: Number(quantity),
      indentId: createdIndent.id,
      priority: priority || "Normal",
    });

    // If RabbitMQ is down, fall back to writing the notification directly
    // so it isn't silently lost (just won't be pushed live).
    if (!published) {
      const notificationMsg = `New indent raised by ${requestedBy} for ${quantity}x "${itemName}". Requesting approval.`;
      const notificationData = {
        senderId: requestedBy,
        targetUserId: approverId,
        message: notificationMsg,
        read: false,
        timestamp: new Date(),
      };
      if (isDbConnected()) {
        try {
          await Notification.create(notificationData);
        } catch (dbErr) {
          console.error("DB Notification Save failed:", dbErr.message);
        }
      }
      inMemoryNotifications.unshift(notificationData);
    }

    return res.status(201).json({
      ...createdIndent,
      notificationQueued: published,
      message: "Indent created successfully",
    });
  } catch (error) {
    console.error("Error creating indent:", error);
    return res.status(500).json({ message: error.message });
  }
});

// 2. GET /api/indent/list
router.get("/indent/list", verifyToken, async (req, res) => {
  try {
    let list = [];
    if (isDbConnected()) {
      try {
        const dbIndents = await Indent.find().sort({ createdAt: -1 });
        list = dbIndents.map((i) => {
          const obj = i.toObject();
          obj.id = obj._id.toString();
          return obj;
        });
      } catch (dbErr) {
        console.error("DB List failed, falling back to in-memory:", dbErr.message);
        list = inMemoryIndents;
      }
    } else {
      list = inMemoryIndents;
    }
    return res.json(list);
  } catch (error) {
    console.error("Error fetching indents:", error);
    return res.status(500).json({ message: error.message });
  }
});

// 3. POST /api/indent/approve
router.post("/indent/approve", verifyToken, async (req, res) => {
  try {
    const { indentId } = req.body;
    // approvedBy comes from the authenticated user
    const approvedBy = req.userId;

    if (!indentId) {
      return res.status(400).json({ message: "indentId is required" });
    }

    let updatedIndent = null;

    if (isDbConnected()) {
      try {
        const indent = await Indent.findById(indentId);
        if (indent) {
          indent.status = "APPROVED";
          indent.approvedBy = approvedBy;
          await indent.save();
          updatedIndent = indent.toObject();
          updatedIndent.id = updatedIndent._id.toString();
        }
      } catch (dbErr) {
        console.error("DB Approve failed, falling back to in-memory:", dbErr.message);
      }
    }

    if (!updatedIndent) {
      const idx = inMemoryIndents.findIndex((i) => i.id === indentId);
      if (idx !== -1) {
        inMemoryIndents[idx].status = "APPROVED";
        inMemoryIndents[idx].approvedBy = approvedBy;
        updatedIndent = inMemoryIndents[idx];
      }
    }

    if (!updatedIndent) {
      return res.status(404).json({ message: "Indent not found" });
    }

    const published = publishToQueue(QUEUE_INDENT_APPROVED, {
      senderId: approvedBy,
      targetUserId: updatedIndent.requestedBy,
      itemName: updatedIndent.itemName,
      quantity: updatedIndent.quantity,
      indentId: updatedIndent.id,
      priority: updatedIndent.priority || "Normal",
    });

    if (!published) {
      const notificationMsg = `Your indent for ${updatedIndent.quantity}x "${updatedIndent.itemName}" has been APPROVED by ${approvedBy}.`;
      const notificationData = {
        senderId: approvedBy,
        targetUserId: updatedIndent.requestedBy,
        message: notificationMsg,
        read: false,
        timestamp: new Date(),
      };
      if (isDbConnected()) {
        try {
          await Notification.create(notificationData);
        } catch (dbErr) {
          console.error("DB Notification Save failed:", dbErr.message);
        }
      }
      inMemoryNotifications.unshift(notificationData);
    }

    return res.json({
      ...updatedIndent,
      notificationQueued: published,
      message: "Indent approved successfully",
    });
  } catch (error) {
    console.error("Error approving indent:", error);
    return res.status(500).json({ message: error.message });
  }
});

// 4. GET /api/indent/:id
router.get("/indent/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    let indent = null;

    if (isDbConnected()) {
      try {
        const dbIndent = await Indent.findById(id);
        if (dbIndent) {
          indent = dbIndent.toObject();
          indent.id = indent._id.toString();
        }
      } catch (dbErr) {
        console.error("DB Fetch ID failed, falling back to in-memory:", dbErr.message);
      }
    }

    if (!indent) {
      indent = inMemoryIndents.find((i) => i.id === id);
    }

    if (!indent) {
      return res.status(404).json({ message: "Indent not found" });
    }

    return res.json(indent);
  } catch (error) {
    console.error("Error fetching indent details:", error);
    return res.status(500).json({ message: error.message });
  }
});

// 5. GET /api/user/profile
router.get("/user/profile", verifyToken, async (req, res) => {
  try {
    const User = require("../models/User");
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ── Notification Service APIs ──────────────────────────────────────────

// 6. GET /api/notification/health
router.get("/notification/health", (req, res) => {
  return res.json({
    status: "HEALTHY",
    service: "Notification Service",
    dbConnected: isDbConnected(),
    rabbitMqConnected: isReady(),
    timestamp: new Date(),
  });
});

// 7. GET /api/notification/users/online
router.get("/notification/users/online", verifyToken, (req, res) => {
  const users = req.app.get("users") || {};
  const onlineList = Object.keys(users).map((u) => ({
    userId: u,
    socketId: users[u].socketId,
  }));
  return res.json(onlineList);
});

// 8. POST /api/notification/test/:userId
router.post("/notification/test/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { message } = req.body;
    const finalMessage = message || "System generated test notification";

    const notificationData = {
      senderId: "SYSTEM_TEST",
      targetUserId: userId,
      message: finalMessage,
      read: false,
      timestamp: new Date(),
    };

    if (isDbConnected()) {
      try {
        await Notification.create(notificationData);
      } catch (dbErr) {
        console.error("DB test notification Save failed:", dbErr.message);
      }
    }
    inMemoryNotifications.unshift(notificationData);

    const io = req.app.get("io");
    const users = req.app.get("users") || {};
    const targetUser = users[userId];
    let delivered = false;
    if (targetUser && io) {
      io.to(targetUser.socketId).emit("receive-notification", {
        senderId: "SYSTEM_TEST",
        message: finalMessage,
        timestamp: new Date(),
      });
      delivered = true;
    }

    return res.json({
      success: true,
      delivered,
      message: delivered ? "Test notification pushed live" : "User offline. Notification stored in history.",
      data: notificationData,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// 9. GET /api/notification/history/:userId
router.get("/notification/history/:userId", verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    let list = [];

    if (isDbConnected()) {
      try {
        const dbNotifs = await Notification.find({ targetUserId: userId }).sort({ createdAt: -1 });
        list = dbNotifs.map((n) => {
          const obj = n.toObject();
          obj.id = obj._id.toString();
          return obj;
        });
      } catch (dbErr) {
        console.error("DB history failed, falling back to in-memory:", dbErr.message);
        list = inMemoryNotifications.filter((n) => n.targetUserId === userId);
      }
    } else {
      list = inMemoryNotifications.filter((n) => n.targetUserId === userId);
    }

    return res.json(list);
  } catch (error) {
    console.error("Error fetching notification history:", error);
    return res.status(500).json({ message: error.message });
  }
});

// 10. GET /api/users
router.get("/users", verifyToken, async (req, res) => {
  try {
    if (isDbConnected()) {
      const dbUsers = await User.find({}, "username email");
      return res.json(dbUsers.map(u => ({ id: u._id.toString(), username: u.username, email: u.email })));
    }
    return res.json([]);
  } catch (err) {
    console.error("Error listing users:", err);
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;