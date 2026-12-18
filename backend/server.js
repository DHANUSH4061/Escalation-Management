require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
const { sweepEscalations } = require("./utils/escalation");

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT) || 5050;

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Conditional Escalation Management API",
      version: "1.0.0",
      description: "JWT-protected API for conditional issue escalation and role-based resolution.",
    },
    servers: [{ url: process.env.PUBLIC_API_URL || `http://localhost:${port}` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
    paths: {
      "/": { get: { summary: "Backend status", responses: { 200: { description: "Backend is running" } } } },
      "/health": { get: { summary: "Health check", responses: { 200: { description: "Connected" }, 503: { description: "Disconnected" } } } },
      "/api/health": { get: { summary: "Database health check", responses: { 200: { description: "Connected" }, 503: { description: "Disconnected" } } } },
      "/api/auth/register": { post: { summary: "Register a reporter, handler, or escalation manager", responses: { 201: { description: "Registered" }, 400: { description: "Invalid registration" } } } },
      "/api/auth/login": { post: { summary: "Authenticate and receive a JWT", responses: { 200: { description: "Authenticated" }, 401: { description: "Invalid credentials" } } } },
      "/api/auth/me": { get: { summary: "Get the authenticated user", security: [{ bearerAuth: [] }], responses: { 200: { description: "Authenticated user" }, 401: { description: "Unauthorized" } } } },
      "/api/issues": { post: { summary: "Create an issue", security: [{ bearerAuth: [] }], responses: { 201: { description: "Issue created" }, 403: { description: "Wrong role" } } } },
      "/api/issues/my": { get: { summary: "List the authenticated reporter's issues", security: [{ bearerAuth: [] }], responses: { 200: { description: "Issue list" } } } },
      "/api/issues/open": { get: { summary: "List issues available to handlers", security: [{ bearerAuth: [] }], responses: { 200: { description: "Issue list" } } } },
      "/api/issues/{id}/status": { patch: { summary: "Update a non-escalated issue status", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "Issue updated" }, 403: { description: "Escalated or assigned to another handler" } } } },
      "/api/issues/escalated": { get: { summary: "List unresolved escalated issues", security: [{ bearerAuth: [] }], responses: { 200: { description: "Escalated issue list" } } } },
      "/api/issues/{id}/resolve": { patch: { summary: "Resolve an escalated issue", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "Issue resolved" }, 403: { description: "Wrong role" } } } },
    },
  },
  apis: [],
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api/docs.json", (_req, res) => res.json(swaggerSpec));

app.get("/", (_req, res) => {
  res.send("Escalation Management Backend is running");
});

app.get("/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

app.get("/api/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

app.use("/api/docs", swaggerUi.serve);
app.use((req, res, next) => {
  if (!req.originalUrl.startsWith("/api/docs")) return next();
  return swaggerUi.setup(swaggerSpec)(req, res, next);
});

app.use((req, res, next) => {
  const knownPrefixes = ["/api/auth", "/api/issues", "/api/docs"];
  if (!knownPrefixes.some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`))) {
    return res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  }
  next();
});

app.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "Database is not connected" });
  }
  next();
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/issues", require("./routes/issue"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled API error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "An unexpected server error occurred",
  });
});

async function connectToDatabase() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not configured; database requests will return 503");
    return;
  }

  let retryDelay = 5000;
  while (mongoose.connection.readyState !== 1) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log("MongoDB connected");
      await sweepEscalations();
      return;
    } catch (err) {
      console.error("DB connection error:", err.message);
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
      retryDelay = Math.min(retryDelay * 2, 30000);
    }
  }
}

if (require.main === module) {
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running on port ${port}`);
  });
  connectToDatabase();

  const sweepIntervalMs = Number(process.env.ESCALATION_SWEEP_INTERVAL_MS) > 0
    ? Number(process.env.ESCALATION_SWEEP_INTERVAL_MS)
    : 60 * 1000;
  const escalationTimer = setInterval(async () => {
    if (mongoose.connection.readyState === 1) {
      await sweepEscalations();
    }
  }, sweepIntervalMs);
  escalationTimer.unref();
}

module.exports = app;
