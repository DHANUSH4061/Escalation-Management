import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api";

export default function HandlerDashboard() {
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");

  const loadIssues = async () => {
    setLoadError("");
    setLoading(true);
    try {
      setIssues(await apiRequest("/api/issues/open"));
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
      const matchesFilter = filter === "ALL" || issue.status === filter;
      const matchesQuery = !normalizedQuery
        || `${issue.title} ${issue.description}`.toLowerCase().includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [filter, issues, query]);

  const updateStatus = async (id, status) => {
    setError("");
    setUpdatingId(id);
    try {
      await apiRequest(`/api/issues/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadIssues();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  const inProgressCount = issues.filter((issue) => issue.status === "IN_PROGRESS").length;
  const highSeverityCount = issues.filter((issue) => issue.severity >= 4).length;

  return (
    <section className="workspace-page">
      <header className="page-header">
        <div>
          <div className="page-eyebrow"><span className="brand-spark" /> SUPPORT WORKSPACE</div>
          <h1>Work queue</h1>
          <p>Pick up open cases, keep reporters updated, and resolve issues before they escalate.</p>
        </div>
        <button type="button" className="button secondary refresh-button" onClick={loadIssues} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh queue"}
        </button>
      </header>

      {loadError && <div className="alert" role="alert">{loadError}</div>}
      {error && <div className="alert" role="alert">{error}</div>}

      <div className="metric-grid">
        <MetricCard label="Cases in queue" value={loading || loadError ? "—" : issues.length} tone="violet" />
        <MetricCard label="In progress" value={loading || loadError ? "—" : inProgressCount} tone="blue" />
        <MetricCard label="Severity 4–5" value={loading || loadError ? "—" : highSeverityCount} tone="orange" />
      </div>

      <section className="surface queue-surface">
        <div className="surface-header queue-header">
          <div>
            <span className="section-label">UNESCALATED CASES</span>
            <h2>Support queue</h2>
            <p>Escalated cases are managed separately by the escalation manager.</p>
          </div>
          <label className="search-field">
            <span className="sr-only">Search open cases</span>
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cases" />
          </label>
        </div>

        <div className="queue-filters" aria-label="Filter support cases">
          {[
            ["ALL", "All cases", issues.length],
            ["OPEN", "Open", issues.filter((issue) => issue.status === "OPEN").length],
            ["IN_PROGRESS", "In progress", inProgressCount],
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
          <div className="queue-state">Loading support queue…</div>
        ) : loadError ? (
          <div className="queue-state queue-state-error">The support queue could not be loaded. Refresh after checking the connection.</div>
        ) : filteredIssues.length === 0 ? (
          <div className="queue-state">
            <span className="state-mark">✓</span>
            <strong>{issues.length === 0 ? "No cases waiting" : "No cases match this view"}</strong>
            <span>{issues.length === 0 ? "New cases will appear here when reporters submit them." : "Try another filter or search term."}</span>
          </div>
        ) : (
          <div className="case-list">
            {filteredIssues.map((issue) => (
              <article className="case-row handler-case-row" key={issue._id}>
                <div className="case-priority-mark" />
                <div className="case-main">
                  <div className="case-topline">
                    <span className={`severity-pill severity-${issue.severity}`}>Severity {issue.severity}</span>
                    <span className={`status-pill status-${issue.status.toLowerCase()}`}>{issue.status.replace("_", " ")}</span>
                  </div>
                  <h3>{issue.title}</h3>
                  <p className="case-description">{issue.description}</p>
                  <div className="case-meta"><span>Created {formatDate(issue.createdAt)}</span></div>
                </div>
                <div className="case-actions">
                  {issue.status === "OPEN" && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => updateStatus(issue._id, "IN_PROGRESS")}
                      disabled={updatingId === issue._id}
                    >
                      {updatingId === issue._id ? "Updating…" : "Start work"}
                    </button>
                  )}
                  {issue.status === "IN_PROGRESS" && (
                    <button
                      type="button"
                      className="button"
                      onClick={() => updateStatus(issue._id, "RESOLVED")}
                      disabled={updatingId === issue._id}
                    >
                      {updatingId === issue._id ? "Updating…" : "Resolve case"}
                    </button>
                  )}
                </div>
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

function formatDate(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Time unavailable"
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
