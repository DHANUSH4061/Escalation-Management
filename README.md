# Escalation Management

A role-based case management app for reporting issues, working the support queue, and reviewing escalated cases.

## Features

- **Reporter:** submit cases with severity from 1 to 5 and track their status.
- **Handler:** work non-escalated cases and move them through open, in-progress, and resolved states.
- **Escalation manager:** review and resolve cases escalated by severity or response time.
- **Automatic escalation:** severity and timeout thresholds are configured in the backend environment.

## Stack

- Frontend: React, Vite, React Router
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Authentication: JSON Web Tokens

## Run locally

Requirements: Node.js, npm, and a running MongoDB instance.

1. Install frontend dependencies:

   ```sh
   npm install --prefix frontend
   ```

2. Install backend dependencies:

   ```sh
   npm install --prefix backend
   ```

3. Create `backend/.env` using `backend/.env.example` as a starting point. Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long, random value.

4. Start the backend in one terminal:

   ```sh
   cd backend
   npm run dev
   ```

5. Start the frontend from the project root in another terminal:

   ```sh
   npm run dev
   ```

The backend listens on port `5050` by default. The frontend uses `http://localhost:5050` unless `VITE_API_URL` is set in `frontend/.env`.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5050` |
| `MONGO_URI` | MongoDB connection string | No default; required |
| `JWT_SECRET` | Secret used to sign authentication tokens | No default; required |
| `SEVERITY_THRESHOLD` | Severity at or above which a case escalates | `4` |
| `ESCALATION_MINUTES` | Unresolved-case timeout before escalation | `2` |

Never commit `.env` files or real credentials. Use the example files as templates.

## Branches

- `main` — stable project baseline
- `develop` — integration work
- `frontend` — frontend work
- `backend` — backend work
- `testing` — testing work
- `docs` — documentation work

## Contributor

- [DHANUSH4061](https://github.com/DHANUSH4061)

## Project links

- Frontend: [frontend/](./frontend/)
- Backend: [backend/](./backend/)
