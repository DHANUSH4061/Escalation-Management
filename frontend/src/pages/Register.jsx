import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "REPORTER" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await register(form);
      navigate(form.role === "REPORTER" ? "/reporter" : form.role === "HANDLER" ? "/handler" : "/escalation");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  return (
    <AuthLayout activePage="register">
      <section className="auth-card">
        <h1>Create account</h1>
        {error && <div className="alert">{error}</div>}
        <form onSubmit={submit}>
          <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
          <label>Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="REPORTER">Reporter</option>
              <option value="HANDLER">Handler</option>
              <option value="ESCALATION_MANAGER">Escalation Manager</option>
            </select>
          </label>
          <button className="button" type="submit">Register</button>
        </form>
        <p className="muted">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </AuthLayout>
  );
}
