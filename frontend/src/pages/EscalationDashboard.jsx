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
  if (reason === "SEVERITY") return "Severity threshold";
  if (reason === "TIMEOUT") return "Response time exceeded";
  return "Escalated";
};

export default function EscalationDashboard() {
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState("");

  const loadIssues = async () => {
    setLoadError("");
    setLoading(true);
    try {
      setIssues(await apiRequest("/api/issues/escalated"));
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  const filteredIssues = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchesFilter = filter === "ALL" || issue.escalationReason === filter;
      const matchesQuery = !normalizedQuery
        || `${issue.title} ${issue.description}`.toLowerCase().includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [filter, issues, query]);

  const resolveIssue = async (id) => {
    setError("");
    setResolvingId(id);
    try {
      await apiRequest(`/api/issues/${id}/resolve`, { method: "PATCH" });
      await loadIssues();
    } catch (err) {
      setError(err.message);
    } finally {
      setResolvingId("");
    }
  };

  const severityEscalations = issues.filter((issue) => issue.escalationReason === "SEVERITY").length;
  const timeEscalations = issues.filter((issue) => issue.escalationReason === "TIMEOUT").length;

  return (
    <section className="workspace-page">
      <header className="page-header">
        <div>
          <div className="page-eyebrow"><span className="brand-spark" /> ESCALATION MANAGEMENT</div>
          <h1>Escalation queue</h1>
          <p>Review cases that crossed the configured severity or response-time threshold.</p>
        </div>
        <button type="button" className="button secondary refresh-button" onClick={loadIssues} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh queue"}
        </button>
      </header>

      {loadError && <div className="alert" role="alert">{loadError}</div>}
      {error && <div className="alert" role="alert">{error}</div>}

      <div className="metric-grid">
        <MetricCard label="Open escalations" value={loading || loadError ? "—" : issues.length} tone="violet" />
        <MetricCard label="Severity trigger" value={loading || loadError ? "—" : severityEscalations} tone="orange" />
        <MetricCard label="Time trigger" value={loading || loadError ? "—" : timeEscalations} tone="blue" />
      </div>

      <section className="surface queue-surface">
        <div className="surface-header queue-header">
          <div>
            <span className="section-label">MANAGER WORKSPACE</span>
            <h2>Cases requiring escalation review</h2>
            <p>Resolve a case here once the escalation has been addressed.</p>
          </div>
          <label className="search-field">
            <span className="sr-only">Search escalated cases</span>
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cases" />
          </label>
        </div>

        <div className="queue-filters" aria-label="Filter escalated cases">
          {[
            ["ALL", "All cases"],
            ["SEVERITY", "Severity"],
            ["TIMEOUT", "Response time"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={filter === value ? "filter-chip selected" : "filter-chip"}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
              <span>{loading || loadError ? "—" : value === "ALL" ? issues.length : issues.filter((issue) => issue.escalationReason === value).length}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="queue-state">Loading escalation queue…</div>
        ) : loadError ? (
          <div className="queue-state queue-state-error">The queue could not be loaded. Refresh after checking the connection.</div>
        ) : filteredIssues.length === 0 ? (
          <div className="queue-state">
            <span className="state-mark">✓</span>
            <strong>{issues.length === 0 ? "No open escalations" : "No cases match this view"}</strong>
            <span>{issues.length === 0 ? "Escalated cases will appear here when a case meets the configured threshold." : "Try another filter or search term."}</span>
          </div>
        ) : (
          <div className="case-list">
            {filteredIssues.map((issue) => (
              <article className="case-row" key={issue._id}>
                <div className="case-priority-mark" />
                <div className="case-main">
                  <div className="case-topline">
                    <span className={`severity-pill severity-${issue.severity}`}>Severity {issue.severity}</span>
                    <span className={`reason-pill reason-${issue.escalationReason?.toLowerCase() || "other"}`}>
                      {reasonLabel(issue.escalationReason)}
                    </span>
                  </div>
                  <h3>{issue.title}</h3>
                  <p className="case-description">{issue.description}</p>
                  <div className="case-meta">
                    <span>Escalated {formatDate(issue.escalatedAt)}</span>
                    <span className="meta-separator">·</span>
                    <span>Case status: {issue.status.replace("_", " ").toLowerCase()}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="button resolve-button"
                  onClick={() => resolveIssue(issue._id)}
                  disabled={resolvingId === issue._id}
                >
                  {resolvingId === issue._id ? "Resolving…" : "Resolve case"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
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
