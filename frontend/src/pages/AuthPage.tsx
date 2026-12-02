import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { safeNext } from "../lib/api";

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const { user, ready, login, signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawNext = params.get("next");
  const next = safeNext(rawNext);
  const keepNext = rawNext ? `?next=${encodeURIComponent(next)}` : "";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useDocumentTitle(mode === "login" ? "Log in" : "Sign up");

  if (ready && user) return <Navigate to={next} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Please enter a valid email address.");
    if (mode === "signup") {
      if (!form.name.trim()) return setError("Please tell us your name.");
      if (form.password.length < 8) return setError("Your password needs at least 8 characters.");
      if (form.password !== form.confirm) return setError("The two passwords don't match.");
    } else if (!form.password) {
      return setError("Please enter your password.");
    }
    setBusy(true);
    try {
      if (mode === "signup") await signup({ name: form.name, email: form.email, password: form.password });
      else await login({ email: form.email, password: form.password });
      navigate(next, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek" lang="grc">{mode === "login" ? "νόστος · the return" : "χαῖρε, ὦ ξένε"}</p>
        <h1>{mode === "login" ? "Welcome back" : "Join the crew"}</h1>
        {mode === "signup" ? (
          <p className="auth-lede">A free account opens the lessons and saves your progress, flashcards and test scores, so you can pick up where you left off on any device.</p>
        ) : rawNext ? (
          <p className="auth-lede">
            You need an account to open the lessons. Log in, or <Link to={`/signup${keepNext}`}>create one for free</Link>.
          </p>
        ) : null}

        <form onSubmit={onSubmit} noValidate>
          {mode === "signup" && (
            <label className="field">
              <span>Your name</span>
              <input name="name" autoComplete="name" maxLength={60} value={form.name} onChange={set("name")} required />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
          </label>
          <label className="field">
            <span className="field-row">
              <span>Password {mode === "signup" && <small>(8 to 72 characters)</small>}</span>
              {mode === "login" && <Link className="field-link" to="/forgot-password">Forgot password?</Link>}
            </span>
            <input
              name="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={form.password}
              onChange={set("password")}
              required
            />
          </label>
          {mode === "signup" && (
            <label className="field">
              <span>Confirm password</span>
              <input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} required />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {mode === "login" ? "Log in" : "Create account & set sail"}
          </button>
        </form>
        {mode === "signup" && (
          <p className="auth-fine">
            By creating an account you agree to how we handle your data, explained in the <Link to="/privacy">privacy policy</Link>.
          </p>
        )}
        <p className="auth-switch">
          {mode === "login" ? (
            <>New here? <Link to={`/signup${keepNext}`}>Create a free account</Link></>
          ) : (
            <>Already aboard? <Link to={`/login${keepNext}`}>Log in</Link></>
          )}
        </p>
      </div>
    </main>
  );
}
