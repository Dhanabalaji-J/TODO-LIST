# Todo List Application

A full-stack personal task manager built with HTML, CSS, JavaScript, Node.js, Express and MongoDB.

## Features
- Account signup and login with bcrypt password hashing
- JWT-based authenticated sessions
- User-specific task storage
- Create, edit, complete, undo and delete tasks
- Search and filter tasks
- Task statistics, progress and due-today count
- Optional email deadline reminders (24 hours, 3 hours and 15 minutes before a deadline)

## Repository structure
- `FRONTEND/` — static HTML, CSS and JavaScript
- `backend/` — Express API, MongoDB models, JWT middleware and optional reminder service

The backend directory intentionally uses lowercase `backend`, matching the Render service Root Directory. Linux paths are case-sensitive.

## Render backend deployment
| Setting | Value |
|---|---|
| Runtime | Node |
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/healthz` |

Required environment variables: `MONGO_URI`, `JWT_SECRET`.

Optional reminder variables: `EMAIL`, `EMAIL_PASSWORD`.

Do not commit real secrets or put them in frontend code. Keep the same `JWT_SECRET` across deploys; changing it invalidates existing login sessions.

## Local setup
1. Install Node.js and use MongoDB Atlas or a local MongoDB server.
2. Open a terminal in `backend/` and run `npm install`.
3. Copy `.env.example` to `.env` and fill in your own values.
4. Run `npm start`.
5. Serve `FRONTEND/` with a local static server (for example VS Code Live Server). Do not open HTML files using a `file://` URL.

## API
All API paths below are relative to `/api`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | Public | Create account |
| POST | `/auth/login` | Public | Verify credentials and return JWT |
| GET | `/todo/` | JWT | List signed-in user's tasks |
| POST | `/todo/add` | JWT | Create task |
| PATCH | `/todo/:id` | JWT | Edit task or completion |
| DELETE | `/todo/:id` | JWT | Delete task |

Protected requests must include `Authorization: Bearer <token>`. Task ownership comes from the verified JWT, never a client-supplied email.

## Validation
Run backend syntax checks from `backend/` with `npm test`.

The `/healthz` endpoint returns HTTP 200 when MongoDB is connected and HTTP 503 otherwise.

## Author
Dhanabalaji J
