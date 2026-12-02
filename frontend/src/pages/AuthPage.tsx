import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { Linked, useT } from "../i18n";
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
  const t = useT();

  if (ready && user) return <Navigate to={next} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError(t("Please enter a valid email address."));
    if (mode === "signup") {
      if (!form.name.trim()) return setError(t("Please tell us your name."));
      if (form.password.length < 8) return setError(t("Your password needs at least 8 characters."));
      if (form.password !== form.confirm) return setError(t("The two passwords don't match."));
    } else if (!form.password) {
      return setError(t("Please enter your password."));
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
        <p className="auth-greek">{mode === "login" ? <><span lang="grc">νόστος</span> · {t("the return")}</> : <span lang="grc">χαῖρε, ὦ ξένε</span>}</p>
        <h1>{mode === "login" ? t("Welcome back") : t("Join the crew")}</h1>
        {mode === "signup" ? (
          <p className="auth-lede">{t("A free account opens the lessons and saves your progress, flashcards and test scores, so you can pick up where you left off on any device.")}</p>
        ) : rawNext ? (
          <p className="auth-lede">
            <Linked to={`/signup${keepNext}`} text={t("You need an account to open the lessons. Log in, or [create one for free].")} />
          </p>
        ) : null}

        <form onSubmit={onSubmit} noValidate>
          {mode === "signup" && (
            <label className="field">
              <span>{t("Your name")}</span>
              <input name="name" autoComplete="name" maxLength={60} value={form.name} onChange={set("name")} required />
            </label>
          )}
          <label className="field">
            <span>{t("Email")}</span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
          </label>
          <label className="field">
            <span className="field-row">
              <span>{t("Password")} {mode === "signup" && <small>{t("(8 to 72 characters)")}</small>}</span>
              {mode === "login" && <Link className="field-link" to="/forgot-password">{t("Forgot password?")}</Link>}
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
              <span>{t("Confirm password")}</span>
              <input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} required />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {mode === "login" ? t("Log in") : t("Create account & set sail")}
          </button>
        </form>
        {mode === "signup" && (
          <p className="auth-fine">
            <Linked to="/privacy" text={t("By creating an account you agree to how we handle your data, explained in the [privacy policy].")} />
          </p>
        )}
        <p className="auth-switch">
          {mode === "login" ? (
            <>{t("New here?")} <Link to={`/signup${keepNext}`}>{t("Create a free account")}</Link></>
          ) : (
            <>{t("Already aboard?")} <Link to={`/login${keepNext}`}>{t("Log in")}</Link></>
          )}
        </p>
      </div>
    </main>
  );
}
