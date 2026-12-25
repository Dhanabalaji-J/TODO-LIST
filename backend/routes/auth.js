const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailLookup(email) {
    return { email: { $regex: `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } };
}

router.post("/signup", async (req, res) => {
    try {
        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");

        if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required." });
        if (!EMAIL_PATTERN.test(email)) return res.status(400).json({ message: "Please enter a valid email address." });
        if (!PASSWORD_PATTERN.test(password)) {
            return res.status(400).json({ message: "Password must be at least 8 characters and include uppercase, lowercase, a number and a special symbol." });
        }

        // Case-insensitive lookup also prevents duplicate accounts for legacy mixed-case emails.
        const existingUser = await User.findOne(emailLookup(email));
        if (existingUser) return res.status(409).json({ message: "An account with this email already exists. Please log in." });

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({ name, email, password: passwordHash });
        return res.status(201).json({
            message: "Account created successfully. Please log in.",
            user: { name: user.name, email: user.email }
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists. Please log in." });
        console.error("Signup error:", error);
        return res.status(500).json({ message: "Unable to create your account right now. Please try again." });
    }
});

router.post("/login", async (req, res) => {
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");
        if (!email || !password) return res.status(400).json({ message: "Email and password are required." });

        // Existing accounts created before email normalization remain able to sign in.
        const user = await User.findOne(emailLookup(email));
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password. Please try again." });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured.");
            return res.status(503).json({ message: "Login is temporarily unavailable. Please try again later." });
        }

        const normalizedEmail = user.email.trim().toLowerCase();
        const token = jwt.sign(
            { userId: user._id.toString(), email: normalizedEmail },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            message: "Login successful.",
            token,
            name: user.name,
            email: normalizedEmail
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ message: "Unable to log in right now. Please try again." });
    }
});

module.exports = router;
