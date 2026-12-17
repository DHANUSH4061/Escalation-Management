import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const role = user?.role;
  const roleLabel = {
    REPORTER: "Reporter",
    HANDLER: "Case handler",
    ESCALATION_MANAGER: "Escalation manager",
  }[role] || "Team member";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link className="brand" to="/">Escalation Desk</Link>
      {status === "authenticated" ? (
        <div className="nav-actions">
          <span className="account-label">{user?.name || "Account"}<span className="account-role">{roleLabel}</span></span>
          <button type="button" className="button secondary" onClick={handleLogout}>Logout</button>
        </div>
      ) : null}
    </nav>
  );
}
