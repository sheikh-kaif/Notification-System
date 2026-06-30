// rabbitmq.js
// Single source of truth for the RabbitMQ connection + channel.
// Other modules (routes/scms.js, consumer.js) call getChannel() to publish
// or consume — they never open their own connection.

const amqp = require("amqplib");

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672";

// Exchange + queue names — shared constants so producer (scms.js) and
// consumer (consumer.js) can never drift apart on naming.
const EXCHANGE_NAME = "scms.exchange";
const QUEUE_INDENT_CREATED = "indent.created";
const QUEUE_INDENT_APPROVED = "indent.approved";

let connection = null;
let channel = null;
let connecting = false;
let reconnectTimer = null;

const RECONNECT_DELAY_MS = 5000;

async function connectRabbitMQ() {
  if (channel) return channel;
  if (connecting) {
    // Avoid racing multiple simultaneous connect attempts on startup
    await new Promise((resolve) => {
      const check = setInterval(() => {
        if (!connecting) {
          clearInterval(check);
          resolve();
        }
      }, 200);
    });
    return channel;
  }

  connecting = true;
  try {
    console.log(`[RabbitMQ] Connecting to ${RABBITMQ_URL}...`);
    connection = await amqp.connect(RABBITMQ_URL);
    channel = await connection.createChannel();

    // Topic exchange so we can route different indent events to different
    // queues without producer/consumer needing to agree on much beyond
    // the routing key string.
    await channel.assertExchange(EXCHANGE_NAME, "topic", { durable: true });

    // Declare + bind both queues up front, so messages are never published
    // into a void before a consumer happens to declare the queue itself.
    await channel.assertQueue(QUEUE_INDENT_CREATED, { durable: true });
    await channel.bindQueue(QUEUE_INDENT_CREATED, EXCHANGE_NAME, QUEUE_INDENT_CREATED);

    await channel.assertQueue(QUEUE_INDENT_APPROVED, { durable: true });
    await channel.bindQueue(QUEUE_INDENT_APPROVED, EXCHANGE_NAME, QUEUE_INDENT_APPROVED);

    connection.on("error", (err) => {
      console.error("[RabbitMQ] Connection error:", err.message);
    });

    connection.on("close", () => {
      console.warn("[RabbitMQ] Connection closed. Scheduling reconnect...");
      channel = null;
      connection = null;
      scheduleReconnect();
    });

    console.log("[RabbitMQ] Connected. Exchange + queues ready.");
    return channel;
  } catch (err) {
    console.error("[RabbitMQ] Failed to connect:", err.message);
    channel = null;
    connection = null;
    scheduleReconnect();
    return null;
  } finally {
    connecting = false;
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    await connectRabbitMQ();
  }, RECONNECT_DELAY_MS);
}

function getChannel() {
  return channel; // may be null if not connected yet — callers must check
}

function isReady() {
  return !!channel;
}

/**
 * Publish a JSON payload to one of the known queues via the exchange.
 * Returns false (does not throw) if RabbitMQ is unavailable, so route
 * handlers can fall back gracefully instead of 500-ing the whole request.
 */
function publishToQueue(queueName, payload) {
  if (!channel) {
    console.warn(`[RabbitMQ] Cannot publish to "${queueName}" — channel not ready.`);
    return false;
  }
  try {
    const buffer = Buffer.from(JSON.stringify(payload));
    const ok = channel.publish(EXCHANGE_NAME, queueName, buffer, {
      persistent: true,
      contentType: "application/json",
    });
    console.log(`[RabbitMQ] Published -> queue="${queueName}" ok=${ok}`);
    return ok;
  } catch (err) {
    console.error(`[RabbitMQ] Publish to "${queueName}" failed:`, err.message);
    return false;
  }
}

module.exports = {
  connectRabbitMQ,
  getChannel,
  isReady,
  publishToQueue,
  EXCHANGE_NAME,
  QUEUE_INDENT_CREATED,
  QUEUE_INDENT_APPROVED,
};