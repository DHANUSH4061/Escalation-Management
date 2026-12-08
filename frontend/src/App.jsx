import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ReporterDashboard from "./pages/ReporterDashboard";
import HandlerDashboard from "./pages/HandlerDashboard";
import EscalationDashboard from "./pages/EscalationDashboard";

export default function App() {
  const role = localStorage.getItem("role");

  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/reporter"
            element={
              <ProtectedRoute role="REPORTER">
                <ReporterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/handler"
            element={
              <ProtectedRoute role="HANDLER">
                <HandlerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/escalation"
            element={
              <ProtectedRoute role="ESCALATION_MANAGER">
                <EscalationDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={
              <Navigate
                to={
                  role === "REPORTER"
                    ? "/reporter"
                    : role === "HANDLER"
                      ? "/handler"
                      : role === "ESCALATION_MANAGER"
                        ? "/escalation"
                        : "/login"
                }
                replace
              />
            }
          />
        </Routes>
      </main>
    </>
  );
}
