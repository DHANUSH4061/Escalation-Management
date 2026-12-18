const Issue = require("../models/Issue");
const getEscalationConfig = () => {
  const threshold = Number(process.env.SEVERITY_THRESHOLD);
  const escalationMinutes = Number(process.env.ESCALATION_MINUTES);

  return {
    threshold: Number.isFinite(threshold) && threshold >= 1 && threshold <= 5
      ? threshold
      : 4,
    limitMs: (Number.isFinite(escalationMinutes) && escalationMinutes >= 0
      ? escalationMinutes
      : 2) * 60 * 1000,
  };
};

const sweepEscalations = async () => {
  const { threshold, limitMs } = getEscalationConfig();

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
