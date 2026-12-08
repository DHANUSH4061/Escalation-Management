const Issue = require("../models/Issue");
const sweepEscalations = async () => {
  const threshold = Number(process.env.SEVERITY_THRESHOLD || 4);
  const limitMs = Number(process.env.ESCALATION_MINUTES || 2) * 60 * 1000;

  const candidates = await Issue.find({ escalated: false, status: { $ne: "RESOLVED" } });

  for (const issue of candidates) {
    let reason = null;
    if (issue.severity >= threshold) {
      reason = "SEVERITY";
    } else if (Date.now() - new Date(issue.createdAt).getTime() > limitMs) {
      reason = "TIMEOUT";
    }

    if (reason) {
      issue.escalated = true;
      issue.escalatedAt = new Date();
      issue.escalationReason = reason;
      await issue.save();
    }
  }
};

module.exports = { sweepEscalations };
