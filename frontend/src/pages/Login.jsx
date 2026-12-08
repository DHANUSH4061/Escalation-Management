import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(form),
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("name", data.name);
      navigate(data.role === "REPORTER" ? "/reporter" : data.role === "HANDLER" ? "/handler" : "/escalation");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout activePage="login">
      <section className="auth-card">
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage escalation requests.</p>
        {error && <div className="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
          <button className="button" type="submit">Sign in</button>
        </form>
        <p className="muted">No account? <Link to="/register">Register</Link></p>
      </section>
    </AuthLayout>
  );
}
