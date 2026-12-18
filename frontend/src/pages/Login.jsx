import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const data = await login(form.email, form.password);
      const role = data.user.role;
      navigate(role === "REPORTER" ? "/reporter" : role === "HANDLER" ? "/handler" : "/escalation");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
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
