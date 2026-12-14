const express = require("express");
const cors = require("cors");
require("dotenv").config();
if (!process.env.SESSION_SECRET) {
  throw new Error("Missing SESSION_SECRET in backend/.env");
}
if (!process.env.MONGODB_URI) {
  throw new Error("Missing MONGODB_URI in backend/.env");
}
const mongoose = require("mongoose"); 
const authRoutes = require("./routes/auth");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const taskRoutes = require("./routes/tasks");
const noteRoutes = require("./routes/notes");

const app = express();
const PORT = process.env.PORT || 5000;

// Allow requests from the React development server.
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// Read JSON bodies sent with API requests.
app.use(express.json());
app.use(
  session({
    name: "accordia.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "sessions",
    }),

    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notes", noteRoutes);

// Confirm that the API server is running.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Dayleaf API is running",
  });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Dayleaf API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error.name);
    process.exit(1);
  }
}

startServer();
