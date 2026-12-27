const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const todoRoutes = require("./routes/todo");
require("./reminder");

const app = express();

// Allow the production frontend and any explicitly configured frontend origins.
const allowedOrigins = new Set([
    "https://todo-list-eight-flax.vercel.app",
    ...(process.env.CORS_ORIGINS || "")
        .split(",")
        .map(origin => origin.trim().replace(/\/$/, ""))
        .filter(Boolean),
    ...(process.env.FRONTEND_URL
        ? [process.env.FRONTEND_URL.trim().replace(/\/$/, "")]
        : [])
]);

const corsOptions = {
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin.replace(/\/$/, ""))) {
            return callback(null, true);
        }
        console.warn("CORS blocked origin:", origin);
        return callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204
};

// Register CORS before parsers and API routes so OPTIONS preflights are answered.
app.use(cors(corsOptions));
app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on("finish", () => {
        console.log(`HTTP ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
    });
    next();
});
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => res.status(200).json({ message: "Todo API is running." }));
app.get("/healthz", (req, res) => {
    const databaseReady = mongoose.connection.readyState === 1;
    return res.status(databaseReady ? 200 : 503).json({
        status: databaseReady ? "ok" : "database_unavailable"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/todo", todoRoutes);
app.use((req, res) => res.status(404).json({ message: "API endpoint not found." }));
app.use((error, req, res, next) => {
    console.error("Unhandled server error:", error);
    res.status(500).json({ message: "An unexpected server error occurred." });
});

const PORT = process.env.PORT || 5000;
if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Add it to the backend environment variables.");
    process.exit(1);
}
if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing. Add a long random secret to the backend environment variables.");
    process.exit(1);
}

mongoose.connect(process.env.MONGO_URI, {
    dbName: "TodoList",
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000
})
    .then(() => {
        console.log(`MongoDB connected. Database: ${mongoose.connection.name}`);
        app.listen(PORT, () => console.log(`Todo API listening on port ${PORT}`));
    })
    .catch(error => {
        console.error("MongoDB connection failed:", error);
        process.exit(1);
    });
