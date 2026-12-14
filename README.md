# Dayleaf

Dayleaf is a personal task board and notebook built for a full-stack interview assignment. Users can sign in, manage their tasks, and organize private notes with folders and tags.

## Features

- **Accounts:** Register, sign in, and sign out. Passwords are hashed with bcrypt, and sign-in sessions are stored in MongoDB.
- **Task board:** Create, view, edit, and delete tasks in **To do**, **In progress**, and **Done**. Start a task manually or by checking its first subtask. Checking the last subtask completes the task.
- **Notebook:** Create, edit, and delete private notes. Organize them by folder and tag, format entries in Markdown, and export notes.
- **Access control:** The API checks task ownership or an authorized admin role before allowing task access. Public registration creates regular users. Notes are always scoped to their owner.

## Stack

- **Frontend:** React, Vite, and plain CSS
- **Backend:** Node.js, Express, bcrypt, and Express sessions
- **Database:** MongoDB with Mongoose

## Run locally

You’ll need **Node.js 20.19+ on the 20.x line, or Node.js 22.12+**, npm, and a MongoDB connection. If you use MongoDB Atlas, create a database user and allow your current IP address in Atlas.

From the repository root:

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

Copy `backend/.env.example` to `backend/.env` using your file explorer or one of these commands:

```powershell
Copy-Item backend/.env.example backend/.env
```

```sh
cp backend/.env.example backend/.env
```

Set the following values in `backend/.env`:

| Variable | Value |
| --- | --- |
| `PORT` | `5000` for local development |
| `MONGODB_URI` | Your MongoDB connection string, including a database name |
| `SESSION_SECRET` | A private random string used to sign session cookies |

Generate a session secret locally with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Start the frontend and backend together:

```sh
npm run dev
```

Open [Dayleaf](http://localhost:5173/) and register an account. The backend's [health endpoint](http://localhost:5000/api/health) confirms that the API is running. Press **Ctrl+C** to stop both development servers. If either port is already in use, stop the duplicate development server first.

To run either service by itself, use `npm run dev:frontend` or `npm run dev:backend` from the root.

## Load sample tasks and notes

Use your own MongoDB database in `backend/.env`. For MongoDB running locally, an example URI is `mongodb://127.0.0.1:27017/dayleaf`. For Atlas, use your own cluster connection string with a database name.

1. Start the app and register a demo account.
2. In a second terminal at the repository root, run the command below with the email you registered.
3. Sign in with that account and refresh the task board and Notebook.

```sh
npm run seed -- reviewer@example.com
```

The command adds **six tasks** with subtasks, two per board column, and **six notes** across three folders with tags. It assigns the demo data to the selected account. Running the command again skips existing samples and preserves your edits.


## Interview demo

1. Register or sign in and refresh to demonstrate that the session persists.
2. Create a task with two subtasks. Check the first to move it to **In progress**, then check the second to move it to **Done**.
3. Edit and delete a disposable task to demonstrate the rest of CRUD. Use a second account to demonstrate that tasks are private to regular users.
4. Open **Notebook**, save a note with a folder and tags, and show how to find it again. The notebook is a bonus feature.

To explain the task update, trace the request from React through the Express session and ownership checks to MongoDB. After the API confirms the save, React uses the returned status to place the card in the right column.

## Project structure

- `frontend/src/pages/` — authentication, task board, and notebook views.
- `frontend/src/components/` — shared forms, task cards, navigation, and dialogs.
- `backend/routes/` — authentication, task, and note endpoints.
- `backend/models/` — Mongoose schemas for users, tasks, and notes.
- `backend/middleware/` — session-based authentication checks.

Run `npm run lint` to check the frontend and `npm run build` to create the production frontend bundle.
