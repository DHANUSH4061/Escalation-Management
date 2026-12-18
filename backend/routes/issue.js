const express = require("express");
const Issue = require("../models/Issue");
const { protect, authorize } = require("../middleware/auth");
const { sweepEscalations } = require("../utils/escalation");

const router = express.Router();


router.post("/", protect, authorize("REPORTER"), async (req, res) => {
  try {
    const { title, description, severity } = req.body;
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ message: "Description is required" });
    }
    if (!Number.isInteger(Number(severity)) || Number(severity) < 1 || Number(severity) > 5) {
      return res.status(400).json({ message: "Severity must be an integer from 1 to 5" });
    }
    const issue = await Issue.create({
      title: title.trim(),
      description: description.trim(),
      severity: Number(severity),
      createdBy: req.user.id,
    });
    await sweepEscalations(); // applies the severity rule immediately
    const saved = await Issue.findById(issue._id);
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get("/my", protect, authorize("REPORTER"), async (req, res) => {
  try {
    await sweepEscalations();
    const issues = await Issue.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get("/open", protect, authorize("HANDLER"), async (req, res) => {
  try {
    await sweepEscalations();
    const issues = await Issue.find({
      escalated: false,
      status: { $ne: "RESOLVED" },
      $or: [{ assignedTo: null }, { assignedTo: req.user.id }],
    })
      .sort({ createdAt: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch("/:id/status", protect, authorize("HANDLER"), async (req, res) => {
  try {
    const { status } = req.body;
    if (!["IN_PROGRESS", "RESOLVED"].includes(status)) {
      return res.status(400).json({ message: "Status must be IN_PROGRESS or RESOLVED" });
    }

    await sweepEscalations();
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });

    // BUSINESS RULE: handlers must not act on escalated issues
    if (issue.escalated) {
      return res.status(403).json({
        message: "This issue is escalated. Only an ESCALATION_MANAGER can resolve it",
      });
    }
    if (issue.status === "RESOLVED") {
      return res.status(400).json({ message: "Issue is already resolved" });
    }
    if (issue.assignedTo && issue.assignedTo.toString() !== req.user.id) {
      return res.status(403).json({ message: "This issue is assigned to another handler" });
    }

    issue.status = status;
    if (!issue.assignedTo) issue.assignedTo = req.user.id;
    if (status === "RESOLVED") {
      issue.resolvedAt = new Date();
      issue.resolvedBy = req.user.id;
    }
    await issue.save();
    res.json(issue);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid issue ID" });
    }
    res.status(500).json({ message: err.message });
  }
});

// GET /api/issues/escalated (ESCALATION_MANAGER views escalated issues)
router.get("/escalated", protect, authorize("ESCALATION_MANAGER"), async (req, res) => {
  try {
    await sweepEscalations();
    const issues = await Issue.find({ escalated: true, status: { $ne: "RESOLVED" } })
      .sort({ escalatedAt: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.patch("/:id/resolve", protect, authorize("ESCALATION_MANAGER"), async (req, res) => {
  try {
    await sweepEscalations();
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    if (!issue.escalated) {
      return res.status(400).json({ message: "Only escalated issues are resolved by an ESCALATION_MANAGER" });
    }
    if (issue.status === "RESOLVED") {
      return res.status(400).json({ message: "Issue is already resolved" });
    }

    issue.status = "RESOLVED";
    issue.resolvedAt = new Date();
    issue.resolvedBy = req.user.id;
    await issue.save();
    res.json(issue);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid issue ID" });
    }
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;