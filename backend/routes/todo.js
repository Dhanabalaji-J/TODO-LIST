const express = require("express");
const mongoose = require("mongoose");
const Todo = require("../models/Todo");
const authenticateToken = require("../middleware/authenticateToken");

const router = express.Router();
const ownerFilter = email => ({
    userEmail: { $regex: `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
});

router.get("/test", (req, res) => res.status(200).json({ message: "Todo route is working." }));
router.use(authenticateToken);

router.get("/", async (req, res) => {
    try {
        const todos = await Todo.find(ownerFilter(req.user.email)).sort({ createdAt: -1 });
        return res.status(200).json(todos);
    } catch (error) {
        console.error("Load todos error:", error);
        return res.status(500).json({ message: "Unable to load tasks." });
    }
});

router.post("/add", async (req, res) => {
    try {
        const task = String(req.body?.task || "").trim();
        const deadline = req.body?.deadline || null;
        if (!task) return res.status(400).json({ message: "Task is required." });
        if (task.length > 500) return res.status(400).json({ message: "Task must be 500 characters or fewer." });
        if (deadline && Number.isNaN(Date.parse(deadline))) return res.status(400).json({ message: "Please provide a valid deadline." });

        const todo = await Todo.create({
            userEmail: req.user.email.toLowerCase(),
            task,
            deadline,
            completed: false
        });
        return res.status(201).json({ message: "Task added successfully.", todo });
    } catch (error) {
        console.error("Add todo error:", error);
        return res.status(500).json({ message: "Unable to add this task." });
    }
});

router.patch("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "A valid task ID is required." });

        const updates = {};
        if (typeof req.body.task === "string") {
            const task = req.body.task.trim();
            if (!task || task.length > 500) return res.status(400).json({ message: "Task must contain 1–500 characters." });
            updates.task = task;
        }
        if (typeof req.body.completed === "boolean") updates.completed = req.body.completed;
        if (Object.prototype.hasOwnProperty.call(req.body, "deadline")) {
            if (req.body.deadline && Number.isNaN(Date.parse(req.body.deadline))) return res.status(400).json({ message: "Please provide a valid deadline." });
            updates.deadline = req.body.deadline || null;
            updates.reminder24Sent = false;
            updates.reminder3Sent = false;
            updates.reminder15Sent = false;
        }
        if (!Object.keys(updates).length) return res.status(400).json({ message: "No valid task changes were provided." });

        const todo = await Todo.findOneAndUpdate(
            { _id: req.params.id, ...ownerFilter(req.user.email) },
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!todo) return res.status(404).json({ message: "Task not found." });
        return res.status(200).json({ message: "Task updated successfully.", todo });
    } catch (error) {
        console.error("Update todo error:", error);
        return res.status(500).json({ message: "Unable to update this task." });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "A valid task ID is required." });
        const todo = await Todo.findOneAndDelete({ _id: req.params.id, ...ownerFilter(req.user.email) });
        if (!todo) return res.status(404).json({ message: "Task not found." });
        return res.status(200).json({ message: "Task deleted successfully." });
    } catch (error) {
        console.error("Delete todo error:", error);
        return res.status(500).json({ message: "Unable to delete this task." });
    }
});

module.exports = router;
