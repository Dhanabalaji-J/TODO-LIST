const express = require("express");
const mongoose = require("mongoose");
const Todo = require("../models/Todo");

const router = express.Router();

router.get("/test", (req, res) => {
    res.status(200).json({ message: "Todo route is working." });
});

router.get("/:email", async (req, res) => {
    try {
        const email = String(req.params.email || "").trim().toLowerCase();
        if (!email) return res.status(400).json({ message: "User email is required." });

        const todos = await Todo.find({ userEmail: email }).sort({ createdAt: -1 });
        return res.status(200).json(todos);
    } catch (error) {
        console.error("Load todos error:", error);
        return res.status(500).json({ message: "Unable to load tasks." });
    }
});

router.post("/add", async (req, res) => {
    try {
        const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
        const task = String(req.body?.task || "").trim();
        const deadline = req.body?.deadline || null;

        if (!userEmail || !task) {
            return res.status(400).json({ message: "User email and task are required." });
        }
        if (task.length > 500) {
            return res.status(400).json({ message: "Task must be 500 characters or fewer." });
        }
        if (deadline && Number.isNaN(Date.parse(deadline))) {
            return res.status(400).json({ message: "Please provide a valid deadline." });
        }

        const todo = await Todo.create({ userEmail, task, deadline, completed: false });
        return res.status(201).json({ message: "Task added successfully.", todo });
    } catch (error) {
        console.error("Add todo error:", error);
        return res.status(500).json({ message: "Unable to add this task." });
    }
});

router.patch("/:id", async (req, res) => {
    try {
        const userEmail = String(req.body?.userEmail || "").trim().toLowerCase();
        if (!mongoose.isValidObjectId(req.params.id) || !userEmail) {
            return res.status(400).json({ message: "A valid task and user are required." });
        }

        const updates = {};
        if (typeof req.body.task === "string") {
            const task = req.body.task.trim();
            if (!task || task.length > 500) {
                return res.status(400).json({ message: "Task must contain 1–500 characters." });
            }
            updates.task = task;
        }
        if (typeof req.body.completed === "boolean") updates.completed = req.body.completed;
        if (Object.prototype.hasOwnProperty.call(req.body, "deadline")) {
            if (req.body.deadline && Number.isNaN(Date.parse(req.body.deadline))) {
                return res.status(400).json({ message: "Please provide a valid deadline." });
            }
            updates.deadline = req.body.deadline || null;
            updates.reminder24Sent = false;
            updates.reminder3Sent = false;
            updates.reminder15Sent = false;
        }

        const todo = await Todo.findOneAndUpdate(
            { _id: req.params.id, userEmail },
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
        const userEmail = String(req.query.email || "").trim().toLowerCase();
        if (!mongoose.isValidObjectId(req.params.id) || !userEmail) {
            return res.status(400).json({ message: "A valid task and user are required." });
        }

        const todo = await Todo.findOneAndDelete({ _id: req.params.id, userEmail });
        if (!todo) return res.status(404).json({ message: "Task not found." });

        return res.status(200).json({ message: "Task deleted successfully." });
    } catch (error) {
        console.error("Delete todo error:", error);
        return res.status(500).json({ message: "Unable to delete this task." });
    }
});

module.exports = router;
