import { Link, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const name = localStorage.getItem("name");
  const roleLabel = {
    REPORTER: "Reporter",
    HANDLER: "Case handler",
    ESCALATION_MANAGER: "Escalation manager",
  }[role] || "Team member";

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link className="brand" to="/">Escalation Desk</Link>
      {token ? (
        <div className="nav-actions">
          <span className="account-label">{name || "Account"}<span className="account-role">{roleLabel}</span></span>
          <button type="button" className="button secondary" onClick={logout}>Logout</button>
        </div>
      ) : null}
    </nav>
  );
}
