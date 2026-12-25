const cron = require("node-cron");
const nodemailer = require("nodemailer");
const Todo = require("./models/Todo");

require("dotenv").config();

const emailConfigured = Boolean(process.env.EMAIL && process.env.EMAIL_PASSWORD);
const transporter = emailConfigured
    ? nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASSWORD }
    })
    : null;

if (transporter) {
    transporter.verify(error => {
        if (error) console.error("Reminder email service is not ready:", error.message);
        else console.log("Reminder email service ready.");
    });
} else {
    console.log("Reminder emails are disabled until EMAIL and EMAIL_PASSWORD are configured.");
}

async function sendReminder(todo, subject) {
    if (!transporter) return false;
    await transporter.sendMail({
        from: process.env.EMAIL,
        to: todo.userEmail,
        subject,
        html: `
            <h2>${subject}</h2>
            <p>Task: <strong>${todo.task}</strong></p>
            <p>Deadline: ${new Date(todo.deadline).toLocaleString("en-IN")}</p>
        `
    });
    console.log("Reminder sent:", subject, todo.userEmail);
    return true;
}

cron.schedule("* * * * *", async () => {
    if (!transporter) return;
    try {
        const now = new Date();
        const todos = await Todo.find({
            completed: false,
            deadline: { $ne: null, $gt: now }
        });

        for (const todo of todos) {
            const diff = new Date(todo.deadline).getTime() - now.getTime();
            const reminders = [
                { window: 60 * 60 * 1000, lower: 23 * 60 * 60 * 1000, flag: "reminder24Sent", subject: "⏰ Due Tomorrow" },
                { window: 6 * 60 * 1000, lower: 2.9 * 60 * 60 * 1000, flag: "reminder3Sent", subject: "⏰ Due In 3 Hours" },
                { window: 60 * 1000, lower: 14 * 60 * 1000, flag: "reminder15Sent", subject: "🚨 Due In 15 Minutes" }
            ];

            for (const reminder of reminders) {
                const upper = reminder.flag === "reminder24Sent"
                    ? 24 * 60 * 60 * 1000
                    : reminder.flag === "reminder3Sent"
                        ? 3 * 60 * 60 * 1000
                        : 15 * 60 * 1000;
                if (diff <= upper && diff > reminder.lower && !todo[reminder.flag]) {
                    const sent = await sendReminder(todo, reminder.subject);
                    if (sent) {
                        todo[reminder.flag] = true;
                        await todo.save();
                    }
                }
            }
        }
    } catch (error) {
        console.error("Reminder job failed:", error);
    }
});
