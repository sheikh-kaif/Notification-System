// consumer.js
// Consumes indent events off RabbitMQ and turns them into:
//   1. A persisted Notification document (so history/REST endpoints work
//      even if nobody is online to receive it live).
//   2. A live Socket.io push to the target user, if they're connected.
//
// Started once from index.js after the RabbitMQ connection is up.

const Notification = require("./models/Notification");
const {
  getChannel,
  QUEUE_INDENT_CREATED,
  QUEUE_INDENT_APPROVED,
} = require("./rabbitmq");

function relayToUser(io, users, targetUserId, senderId, message, extra = {}) {
  const targetUser = users[targetUserId];
  if (targetUser && io) {
    io.to(targetUser.socketId).emit("receive-notification", {
      senderId,
      message,
      timestamp: new Date(),
      ...extra
    });
    return true;
  }
  return false;
}

function startConsumer(io, users) {
  const channel = getChannel();

  if (!channel) {
    console.error("[Consumer] No RabbitMQ channel available — consumer not started.");
    return;
  }

  // ── Indent created -> notify the approver ──────────────────────────
  channel.consume(
    QUEUE_INDENT_CREATED,
    async (msg) => {
      if (!msg) return;
      try {
        const data = JSON.parse(msg.content.toString());
        const message = `New indent raised by ${data.senderId} for ${data.quantity}x "${data.itemName}". Requesting approval.`;

        await Notification.create({
          senderId: data.senderId,
          targetUserId: data.targetUserId,
          message,
          read: false,
          timestamp: new Date(),
        });

        relayToUser(io, users, data.targetUserId, data.senderId, message, {
          type: "INDENT_CREATED",
          itemName: data.itemName,
          quantity: data.quantity,
          indentId: data.indentId,
          priority: data.priority || "Normal",
          requestedBy: data.senderId
        });

        channel.ack(msg);
      } catch (err) {
        console.error("[Consumer] Failed to process indent.created message:", err.message);
        channel.nack(msg, false, false);
      }
    },
    { noAck: false }
  );

  // ── Indent approved -> notify the original requester ───────────────
  channel.consume(
    QUEUE_INDENT_APPROVED,
    async (msg) => {
      if (!msg) return;
      try {
        const data = JSON.parse(msg.content.toString());
        const message = `Your indent for ${data.quantity}x "${data.itemName}" has been APPROVED by ${data.senderId}.`;

        await Notification.create({
          senderId: data.senderId,
          targetUserId: data.targetUserId,
          message,
          read: false,
          timestamp: new Date(),
        });

        relayToUser(io, users, data.targetUserId, data.senderId, message, {
          type: "INDENT_APPROVED",
          itemName: data.itemName,
          quantity: data.quantity,
          indentId: data.indentId,
          priority: data.priority || "Normal",
          requestedBy: data.targetUserId
        });

        channel.ack(msg);
      } catch (err) {
        console.error("[Consumer] Failed to process indent.approved message:", err.message);
        channel.nack(msg, false, false);
      }
    },
    { noAck: false }
  );

  console.log("[Consumer] Listening on indent.created and indent.approved queues.");
}

module.exports = startConsumer;