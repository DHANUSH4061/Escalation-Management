import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";
import RoleRoute from "./components/RoleRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ReporterDashboard from "./pages/ReporterDashboard";
import HandlerDashboard from "./pages/HandlerDashboard";
import EscalationDashboard from "./pages/EscalationDashboard";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const { status, user } = useAuth();

  const homeByRole = {
    REPORTER: "/reporter",
    HANDLER: "/handler",
    ESCALATION_MANAGER: "/escalation",
  };

  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
          <Route
            path="/reporter"
            element={
              <ProtectedRoute>
                <RoleRoute role="REPORTER"><ReporterDashboard /></RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/handler"
            element={
              <ProtectedRoute>
                <RoleRoute role="HANDLER"><HandlerDashboard /></RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/escalation"
            element={
              <ProtectedRoute>
                <RoleRoute role="ESCALATION_MANAGER"><EscalationDashboard /></RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              status === "loading"
                ? <div className="loading">Loading...</div>
                : <Navigate to={status === "authenticated" ? homeByRole[user.role] : "/login"} replace />
            }
          />
          <Route
            path="*"
            element={
              status === "loading"
                ? <div className="loading">Loading...</div>
                : <Navigate to={status === "authenticated" ? homeByRole[user.role] : "/login"} replace />
            }
          />
        </Routes>
      </main>
    </>
  );
}
