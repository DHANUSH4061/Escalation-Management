# Escalation Management

A role-based case management app for reporting issues, working the support queue, and reviewing escalated cases. The React frontend communicates with an Express API backed by MongoDB.

## Project structure

```text
conditional-escalation/
├── backend/
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Issue.js
│   │   └── user.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── issue.js
│   ├── utils/
│   │   └── escalation.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── package.json
└── README.md
```

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, CSS |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens and bcrypt |

## Roles and permissions

| Role | Capabilities |
| --- | --- |
| `REPORTER` | Create issues and view their own issues. |
| `HANDLER` | View non-escalated issues and move them to in-progress or resolved. |
| `ESCALATION_MANAGER` | Review escalated issues and resolve them. |

Handlers cannot update issues after they have been escalated. Registration accepts one of the three roles; restrict account creation to trusted users before exposing the app publicly.

## Application architecture

The browser sends requests from the React app to the Express API. Protected requests include a JWT bearer token; API routes use Mongoose to read and update MongoDB.

![Application architecture](./docs/images/application-architecture.svg)

## End-to-end workflow

1. A user registers with a supported role and signs in. The API returns a JWT that the frontend stores and includes with protected requests.
2. A reporter submits an issue with a title, description, and severity. The API checks the user's role, stores the issue, then runs the escalation check.
3. Handlers load the open queue and update non-escalated issues. Escalation managers load escalated issues and resolve them.
4. Protected actions are authorized by the API, persisted in MongoDB, and returned to the frontend as JSON.

![End-to-end workflow](./docs/images/end-to-end-workflow.svg)

## Escalation workflow

The backend checks unresolved issues that have not already been escalated. It first compares severity with `SEVERITY_THRESHOLD`; if that does not match, it checks whether the issue age exceeds `ESCALATION_MINUTES`. Severity takes precedence if both conditions are met.

![Escalation workflow](./docs/images/escalation-workflow.svg)

The backend runs a persisted database sweep at startup and periodically according to `ESCALATION_SWEEP_INTERVAL_MS`. Checks also run during issue creation and issue list or status requests, so escalation remains reflected immediately even without waiting for the timer. The manager queue only returns unresolved escalated issues, and handlers cannot update escalated issues.

## API endpoints

Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check API and database status. |
| `POST` | `/api/auth/register` | Public | Create an account with a supported role. |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT. |
| `GET` | `/api/auth/me` | Protected | Get the authenticated user. |
| `POST` | `/api/issues` | `REPORTER` | Create an issue. |
| `GET` | `/api/issues/my` | `REPORTER` | List the reporter's own issues. |
| `GET` | `/api/issues/open` | `HANDLER` | List unresolved, non-escalated issues. |
| `PATCH` | `/api/issues/:id/status` | `HANDLER` | Set an issue to `IN_PROGRESS` or `RESOLVED`. |
| `GET` | `/api/issues/escalated` | `ESCALATION_MANAGER` | List unresolved escalated issues. |
| `PATCH` | `/api/issues/:id/resolve` | `ESCALATION_MANAGER` | Resolve an escalated issue. |
| `GET` | `/api/docs` | Public | Open Swagger UI API documentation. |
| `GET` | `/api/docs.json` | Public | Download the generated OpenAPI 3 specification. |

## Database collections

Mongoose stores application data in the `users` and `issues` collections.

| Collection | Fields |
| --- | --- |
| `users` | `name`, unique `email`, bcrypt-hashed `password`, and `role` (`REPORTER`, `HANDLER`, or `ESCALATION_MANAGER`). |
| `issues` | `title`, `description`, `severity` (1–5), `status`, `createdBy`, optional `assignedTo`, `escalated`, `escalatedAt`, `escalationReason`, `resolvedAt`, `resolvedBy`, and timestamps. |

## Run locally

### Requirements

- Node.js and npm
- A running MongoDB instance

### Install dependencies

From the project root:

```sh
npm install --prefix backend
npm install --prefix frontend
```

### Configure environment

Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long, private value.

The frontend uses `http://localhost:5050` by default. To use a different API address, set `VITE_API_URL` in `frontend/.env` (see `frontend/.env.example`).

### Start the app

Run the backend in one terminal:

```sh
cd backend
npm run dev
```

Run the frontend from the project root in another terminal:

```sh
npm run dev
```

By default, Vite serves the frontend at `http://localhost:5173` and the API at `http://localhost:5050`.

## Deployment

This repository does not include a deployment manifest. The following is a manual Render setup; other hosting providers need equivalent build settings and environment variables.

### Submission URLs

- Live frontend: _Add the deployed frontend URL here._
- Live backend: _Add the deployed backend URL here._
- Swagger UI: _Add the deployed backend URL followed by `/api/docs`._

### Prepare the database

Create a MongoDB Atlas cluster and database user. Configure Atlas network access to allow the deployed API to connect, preferably using the narrowest allowlist supported by your hosting plan. Keep the connection string private.

### Deploy the API

Create a Render **Web Service** for this repository:

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `node server.js` |

Set these backend environment variables in Render:

- `MONGO_URI`: Atlas connection string, including the `conditional-escalation` database name.
- `JWT_SECRET`: a long, randomly generated secret.
- `SEVERITY_THRESHOLD`: optional; defaults to `4`.
- `ESCALATION_MINUTES`: optional; defaults to `2`.

Render provides `PORT` to the service. The API listens on that port.

### Deploy the frontend

Create a Render **Static Site** for the same repository:

| Setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Build command | `npm install && npm run build` |
| Publish directory | `dist` |

Set `VITE_API_URL` to the deployed API's base URL, such as `https://your-api.onrender.com` (without a trailing slash). Add a rewrite from `/*` to `/index.html` so React Router routes load on refresh. `VITE_API_URL` is used at build time, so rebuild the static site after changing it.

After deployment, open the static site's URL and verify that sign-in and the role-specific issue queues can reach the API. Never commit production credentials or `.env` files.

![Deployment architecture](./docs/images/deployment.svg)

## Configuration

| Variable | Purpose | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5050` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/conditional-escalation` |
| `JWT_SECRET` | Secret used to sign tokens | Set a private random value |
| `SEVERITY_THRESHOLD` | Severity at or above which an issue is escalated | `4` |
| `ESCALATION_MINUTES` | Unresolved issue age before timeout escalation | `2` |
| `ESCALATION_SWEEP_INTERVAL_MS` | Automatic escalation sweep interval | `60000` |
| `PUBLIC_API_URL` | Public API URL displayed in Swagger | `http://localhost:5050` |
| `VITE_API_URL` | API base URL used by the frontend | `http://localhost:5050` |

Never commit `.env` files, database credentials, or JWT secrets.
