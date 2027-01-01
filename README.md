# Todo List Application

A full-stack personal task manager with account authentication, user-specific tasks, search and progress tracking. The frontend is a lightweight HTML/CSS/JavaScript application backed by an Express API and MongoDB.

<p align="center">
  <a href="https://todo-list-eight-flax.vercel.app/">Live application</a> ·
  <a href="https://github.com/Dhanabalaji-J/TODO-LIST">Source code</a>
</p>

## Features

- Sign up and log in with bcrypt password hashing and JWT authentication.
- Keep task data scoped to the authenticated user.
- Create, edit, complete, reopen and delete tasks.
- Search and filter tasks.
- View task statistics, progress and tasks due today.
- Optional email deadline reminders.
- Responsive frontend interface.

## Architecture

```mermaid
flowchart LR
  A[Browser UI<br/>HTML CSS JavaScript] -->|HTTP + Bearer token| B[Express API]
  B --> C[JWT authentication]
  B --> D[(MongoDB)]
  B --> E[Email reminder service]
```

## Technology stack

- **Frontend:** HTML, CSS and JavaScript
- **Backend:** Node.js and Express 5
- **Database:** MongoDB with Mongoose
- **Authentication:** bcryptjs and JSON Web Tokens
- **Reminders:** node-cron and Nodemailer

## Repository structure

```text
TODO-LIST/
├── FRONTEND/       # Browser application
├── backend/        # Express API, models, routes and reminder service
└── README.md
```

The backend folder is intentionally lowercase to match the configured Render service root directory on case-sensitive systems.

## Local setup

**Prerequisites:** Node.js, npm and MongoDB Atlas or a local MongoDB server.

### 1. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and provide:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
EMAIL=your_reminder_sender_email
EMAIL_PASSWORD=your_email_app_password
```

The email values are optional unless you want email reminders. Keep the `.env` file private.

### 2. Start the API

```bash
npm start
```

The API starts on port 5000 by default. Its health endpoint is `/healthz`.

### 3. Open the frontend

Serve the `FRONTEND/` directory using a local static server such as VS Code Live Server. Do not open the HTML file directly with a `file://` URL.

## API reference

All routes are prefixed with `/api`.

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | Public | Create an account |
| POST | `/auth/login` | Public | Log in |
| GET | `/todo/` | JWT | List the current user's tasks |
| POST | `/todo/add` | JWT | Create a task |
| PATCH | `/todo/:id` | JWT | Update task fields or completion |
| DELETE | `/todo/:id` | JWT | Delete a task |

Send protected requests with `Authorization: Bearer <token>`. The server derives task ownership from the verified token.

## Deployment

- Frontend: [Vercel](https://todo-list-eight-flax.vercel.app/)
- Backend: Render (service root directory: `backend`; build command: `npm install`; start command: `npm start`).
- Configure `MONGO_URI`, `JWT_SECRET` and allowed frontend origins in the backend service environment.

## Validation

From `backend/`:

```bash
npm test
```

This runs Node.js syntax checks for the server, authentication route, todo route and authentication middleware.

## Author

Dhanabalaji J
