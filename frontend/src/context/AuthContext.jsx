import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMe, loginUser, registerUser } from "../api/authApi";
import { setUnauthorizedHandler } from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const navigate = useNavigate();

  useEffect(() => {
    getMe({ skipAuthRedirect: true })
      .then((response) => {
        setUser(response.data.user);
        setStatus("authenticated");
      })
      .catch(() => {
        localStorage.removeItem("token");
        setUser(null);
        setStatus("guest");
      });
  }, []);

  const forceLogout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    setStatus("guest");
    navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => setUnauthorizedHandler(forceLogout), [forceLogout]);

  const login = async (email, password) => {
    const response = await loginUser({ email, password });
    localStorage.setItem("token", response.data.token);
    setUser(response.data.user);
    setStatus("authenticated");
    return response.data;
  };

  const register = async (data) => {
    const response = await registerUser(data);
    localStorage.setItem("token", response.data.token);
    setUser(response.data.user);
    setStatus("authenticated");
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setStatus("guest");
  };

  return (
    <AuthContext.Provider value={{ user, status, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
