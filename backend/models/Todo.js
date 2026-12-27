const mongoose = require("mongoose");

const todoSchema = new mongoose.Schema(
    {
        userEmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            index: true
        },
        task: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },
        deadline: {
            type: Date,
            default: null
        },
        completed: {
            type: Boolean,
            default: false
        },
        reminder24Sent: { type: Boolean, default: false },
        reminder3Sent: { type: Boolean, default: false },
        reminder15Sent: { type: Boolean, default: false }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Todo", todoSchema, "todos");
