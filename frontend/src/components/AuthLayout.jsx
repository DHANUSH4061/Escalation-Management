import { Link } from "react-router-dom";

export default function AuthLayout({ activePage, children }) {
  return (
    <section className="auth-layout">
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-orbit auth-orbit-one" />
        <div className="auth-orbit auth-orbit-two" />
        <div className="auth-visual-grid" />
        <div className="auth-visual-mark">
          <span />
          <span />
          <span />
        </div>
      </aside>
      <div className="auth-form-column">
        <nav className="auth-tabs" aria-label="Account access">
          <Link className={activePage === "login" ? "auth-tab active" : "auth-tab"} to="/login">Login</Link>
          <Link className={activePage === "register" ? "auth-tab active" : "auth-tab"} to="/register">Register</Link>
        </nav>
        {children}
      </div>
    </section>
  );
}
