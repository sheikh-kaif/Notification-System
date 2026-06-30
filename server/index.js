require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const { connectRabbitMQ } = require("./rabbitmq");
const startConsumer = require("./consumer");

const authRoutes = require("./routes/auth");
const scmsRoutes = require("./routes/scms");

const app = express();

// CORS configuration - allow frontend to access
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);
app.use(express.json());

// MongoDB Connection with better error handling
const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/notification-system";
console.log("Connecting to MongoDB:", mongoUri);

mongoose
  .connect(mongoUri)
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    console.error("Make sure MongoDB is running or use a MongoDB Atlas connection string");
  });

// Routes
app.use("/api/auth", authRoutes);
app.use("/api", scmsRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({ message: "Server is running" });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

const users = {}; // userId -> { socketId, email }
app.set("io", io);
app.set("users", users);

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

// Middleware to verify token on socket connection
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error("Authentication error"));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.id;
    socket.userEmail = decoded.email;
    next();
  } catch (error) {
    next(new Error("Authentication error"));
  }
});

io.on("connection", (socket) => {
  console.log("User Connected:", socket.userId, "- Socket ID:", socket.id);

  // Auto-register immediately on connect using the verified JWT userId —
  // no separate "register-user" round trip needed (the token already
  // proved who this is, no reason to trust a client-supplied id instead).
  users[socket.userId] = {
    socketId: socket.id,
    email: socket.userEmail,
  };
  console.log("Registered Users:", Object.keys(users));
  io.emit("users-online", Object.keys(users));

  // Kept for backward compatibility with any existing frontend code that
  // still emits "register-user" explicitly — it's a no-op confirmation
  // since registration already happened above.
  socket.on("register-user", (userId) => {
    if (userId !== socket.userId) {
      console.warn(
        `[Socket.io] register-user payload (${userId}) does not match authenticated user (${socket.userId}) — ignoring.`
      );
      return;
    }
    users[socket.userId] = { socketId: socket.id, email: socket.userEmail };
    io.emit("users-online", Object.keys(users));
  });

  socket.on("disconnect", () => {
    for (const [userId, userInfo] of Object.entries(users)) {
      if (userInfo.socketId === socket.id) {
        delete users[userId];
        break;
      }
    }
    console.log("User Disconnected:", socket.id);
    io.emit("users-online", Object.keys(users));
  });
});

const PORT = process.env.PORT || 5000;

async function start() {
  // Connect RabbitMQ BEFORE starting the consumer — startConsumer needs
  // an active channel (getChannel() must not return null).
  await connectRabbitMQ();
  startConsumer(io, users);

  server.listen(PORT, () => {
    console.log(`Server Running on Port ${PORT}`);
  });
}

start();