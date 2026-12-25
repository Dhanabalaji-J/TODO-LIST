# Todo List Application

A full-stack task manager built with HTML, CSS, JavaScript, Node.js, Express and MongoDB.

## Features

- Signup and login with hashed passwords
- JWT-based login sessions
- Create tasks with optional deadlines
- Edit, complete, undo and delete tasks
- Search and filter tasks
- Task statistics and due-today count
- Email deadline reminders (when email environment variables are configured)

## Project structure

- `FRONTEND/` — static HTML, CSS and JavaScript
- `BACKEND/` — Express API, MongoDB models, authentication middleware and reminder service

## Backend environment variables

Configure these in the backend hosting service (Render) before deploying:

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long, random secret used to sign login tokens |
| `EMAIL` | Gmail address used by the reminder service |
| `EMAIL_PASSWORD` | Gmail app password used by the reminder service |

Generate a strong JWT secret; do not commit it to GitHub or put it in frontend code. The JWT secret must remain the same across backend restarts/deploys so existing sessions can continue to be verified until expiry.

The backend start command is `npm start` from the `BACKEND` directory.

## Authentication and API flow

- `POST /api/auth/signup` creates an account and hashes its password.
- `POST /api/auth/login` verifies credentials and returns a JWT.
- Todo API requests require `Authorization: Bearer <token>`.
- `GET /api/todo/` lists the signed-in user's tasks.
- `POST /api/todo/add` creates a task.
- `PATCH /api/todo/:id` updates a task.
- `DELETE /api/todo/:id` deletes a task.

## Run locally

1. Install Node.js and MongoDB (or use a MongoDB Atlas connection string).
2. Open a terminal in `BACKEND` and run `npm install`.
3. Create `BACKEND/.env` with the variables listed above.
4. Run `npm start`.
5. Serve the `FRONTEND` folder using a local static web server (for example, VS Code Live Server).

Do not open the HTML files directly with a `file://` URL; use a local web server so browser requests behave consistently.

## Author

Dhanabalaji J
