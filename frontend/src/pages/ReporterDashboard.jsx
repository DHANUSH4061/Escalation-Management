import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api";

const formatDate = (value) => {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Time unavailable"
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
};

const reasonLabel = (reason) => {
  if (reason === "SEVERITY") return "Escalated by severity";
  if (reason === "TIMEOUT") return "Escalated by response time";
  return "Escalated";
};

export default function ReporterDashboard() {
  const [issues, setIssues] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", severity: 1 });
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadIssues = async () => {
    setLoadError("");
    setLoading(true);
    try {
      setIssues(await apiRequest("/api/issues/my"));
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await apiRequest("/api/issues", {
        method: "POST",
        body: JSON.stringify({ ...form, severity: Number(form.severity) }),
      });
      setForm({ title: "", description: "", severity: 1 });
      setSuccess("Your case has been submitted.");
      await loadIssues();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredIssues = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchesFilter = filter === "ALL"
        || (filter === "ACTIVE" && issue.status !== "RESOLVED")
        || (filter === "ESCALATED" && issue.escalated)
        || (filter === "RESOLVED" && issue.status === "RESOLVED");
      const matchesQuery = !normalizedQuery
        || `${issue.title} ${issue.description}`.toLowerCase().includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [filter, issues, query]);

  const activeCount = issues.filter((issue) => issue.status !== "RESOLVED").length;
  const escalatedCount = issues.filter((issue) => issue.escalated && issue.status !== "RESOLVED").length;
  const resolvedCount = issues.filter((issue) => issue.status === "RESOLVED").length;

  return (
    <section className="workspace-page">
      <header className="page-header">
        <div>
          <div className="page-eyebrow"><span className="brand-spark" /> REPORTER WORKSPACE</div>
          <h1>My cases</h1>
          <p>Report an issue and follow it from submission through resolution.</p>
        </div>
        <span className="workspace-indicator"><span /> CASE MANAGEMENT</span>
      </header>

      {error && <div className="alert" role="alert">{error}</div>}
      {loadError && <div className="alert" role="alert">{loadError}</div>}
      {success && <div className="success-message" role="status">{success}</div>}

      <div className="metric-grid">
        <MetricCard label="Active cases" value={loading || loadError ? "—" : activeCount} tone="violet" />
        <MetricCard label="Escalated" value={loading || loadError ? "—" : escalatedCount} tone="orange" />
        <MetricCard label="Resolved" value={loading || loadError ? "—" : resolvedCount} tone="green" />
      </div>

      <div className="reporter-layout">
        <section className="surface report-surface">
          <div className="surface-header">
            <span className="section-label">NEW CASE</span>
            <h2>Report an issue</h2>
            <p>Share enough detail for the support team to investigate.</p>
          </div>
          <form className="case-form" onSubmit={submit}>
            <label>
              Case title
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                maxLength={120}
                placeholder="Briefly describe the issue"
                required
              />
              <span className="field-note">{form.title.length}/120 characters</span>
            </label>
            <label>
              Description
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                maxLength={2000}
                placeholder="What happened, and what were you trying to do?"
                required
              />
              <span className="field-note">Include any details that may help with investigation.</span>
            </label>
            <label>
              Severity
              <select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })}>
                <option value="1">1 · Low impact</option>
                <option value="2">2 · Limited impact</option>
                <option value="3">3 · Moderate impact</option>
                <option value="4">4 · High impact</option>
                <option value="5">5 · Critical impact</option>
              </select>
              <span className="field-note">Higher-severity cases may be escalated automatically.</span>
            </label>
            <button className="button submit-button" type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit case"}
            </button>
          </form>
        </section>

        <section className="surface cases-surface">
          <div className="surface-header cases-heading">
            <div>
              <span className="section-label">CASE ACTIVITY</span>
              <h2>Your reported cases</h2>
              <p>Track status, severity, and escalation progress.</p>
            </div>
            <label className="search-field">
              <span className="sr-only">Search your cases</span>
              <span className="search-icon" aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cases" />
            </label>
          </div>

          <div className="queue-filters" aria-label="Filter your cases">
            {[
              ["ALL", "All cases", issues.length],
              ["ACTIVE", "Active", activeCount],
              ["ESCALATED", "Escalated", escalatedCount],
              ["RESOLVED", "Resolved", resolvedCount],
            ].map(([value, label, count]) => (
              <button
                type="button"
                className={filter === value ? "filter-chip selected" : "filter-chip"}
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}<span>{loading || loadError ? "—" : count}</span>
              </button>
            ))}
          </div>

          {loading ? (
            <div className="queue-state">Loading your cases…</div>
          ) : loadError ? (
            <div className="queue-state queue-state-error">Your cases could not be loaded. Refresh the page to try again.</div>
          ) : filteredIssues.length === 0 ? (
            <div className="queue-state">
              <span className="state-mark">{issues.length === 0 ? "+" : "⌕"}</span>
              <strong>{issues.length === 0 ? "No cases reported yet" : "No cases match this view"}</strong>
              <span>{issues.length === 0 ? "Use the form to submit your first issue." : "Try another filter or search term."}</span>
            </div>
          ) : (
            <div className="case-list">
              {filteredIssues.map((issue) => <IssueCard key={issue._id} issue={issue} />)}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

function MetricCard({ label, value, tone }) {
  return (
    <article className="metric-card">
      <span className={`metric-icon metric-icon-${tone}`} aria-hidden="true" />
      <div><span className="metric-label">{label}</span><strong>{value}</strong></div>
    </article>
  );
}

function IssueCard({ issue }) {
  return (
    <article className="case-row reporter-case-row">
      <div className="case-priority-mark" />
      <div className="case-main">
        <div className="case-topline">
          <span className={`severity-pill severity-${issue.severity}`}>Severity {issue.severity}</span>
          <span className={`status-pill status-${issue.status.toLowerCase()}`}>{issue.status.replace("_", " ")}</span>
          {issue.escalated && <span className="reason-pill">{reasonLabel(issue.escalationReason)}</span>}
        </div>
        <h3>{issue.title}</h3>
        <p className="case-description">{issue.description}</p>
        <div className="case-meta">
          <span>Submitted {formatDate(issue.createdAt)}</span>
          {issue.escalatedAt && <><span className="meta-separator">·</span><span>Escalated {formatDate(issue.escalatedAt)}</span></>}
        </div>
      </div>
    </article>
  );
}
