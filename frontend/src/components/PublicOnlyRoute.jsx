import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const homeByRole = {
  REPORTER: "/reporter",
  HANDLER: "/handler",
  ESCALATION_MANAGER: "/escalation",
};

export default function PublicOnlyRoute({ children }) {
  const { status, user } = useAuth();
  if (status === "loading") return <div className="loading">Loading...</div>;
  if (status === "authenticated") return <Navigate to={homeByRole[user.role]} replace />;
  return children;
}
