import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type { User } from "../lib/types";
import { useT } from "../i18n";

/** /verify-email?token=… — the link in the confirmation email. */
export function VerifyEmail() {
  useDocumentTitle("Confirm your email");
  const t = useT();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { user, setUser } = useAuth();
  const [state, setState] = useState<"working" | "done" | "failed">("working");
  const [message, setMessage] = useState("");
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return; // the token works once; don't spend it twice in StrictMode
    sent.current = true;
    api<{ user: User }>("POST", "/api/auth/verify", { token }).then(
      () => {
        setState("done");
        // Refresh who's logged in here, so the banner disappears if it's the same account.
        api<{ user: User | null }>("GET", "/api/me").then((m) => setUser(m.user), () => {});
      },
      (e) => {
        setState("failed");
        setMessage((e as Error).message);
      }
    );
  }, [token, setUser]);

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek">{state === "failed" ? <><span lang="grc">οἴμοι</span> · {t("alas")}</> : <><span lang="grc">εὖ γε</span> · {t("well done")}</>}</p>
        {state === "working" && <h1>{t("Confirming…")}</h1>}
        {state === "done" && (
          <>
            <h1>{t("Email confirmed")}</h1>
            <p className="auth-lede">{t("Thank you! Your account is all set, and you can now post in the Agora.")}</p>
            <Link className="btn btn-primary" to={user ? "/module-1" : "/login"}>{user ? t("Continue the voyage →") : t("Log in →")}</Link>
          </>
        )}
        {state === "failed" && (
          <>
            <h1>{t("That link didn't work")}</h1>
            <p className="auth-lede">{message}</p>
            <Link className="btn btn-primary" to={user ? "/module-1" : "/login"}>{user ? t("Back to the voyage") : t("Log in")}</Link>
          </>
        )}
      </div>
    </main>
  );
}

/** /forgot-password */
export function ForgotPassword() {
  useDocumentTitle("Forgot your password?");
  const t = useT();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t("Please enter a valid email address."));
    setBusy(true);
    setError("");
    try {
      const r = await api<{ message: string }>("POST", "/api/auth/forgot", { email });
      setDone(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek"><span lang="grc">μνῆμαι</span> · {t("remembering")}</p>
        <h1>{t("Forgot your password?")}</h1>
        {done ? (
          <>
            <p className="auth-lede">{done} Check your spam folder if it doesn't arrive in a few minutes.</p>
            <Link className="btn btn-primary" to="/login">{t("Back to log in")}</Link>
          </>
        ) : (
          <>
            <p className="auth-lede">{t("Enter the email you signed up with, and we'll send you a link to choose a new password.")}</p>
            <form onSubmit={submit} noValidate>
              <label className="field">
                <span>{t("Email")}</span>
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t("Sending…") : t("Email me a reset link")}</button>
            </form>
            <p className="auth-switch">{t("Remembered it?")} <Link to="/login">{t("Log in")}</Link></p>
          </>
        )}
      </div>
    </main>
  );
}

/** /reset-password?token=… — the link in the reset email. */
export function ResetPassword() {
  useDocumentTitle("Choose a new password");
  const t = useT();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.password.length < 8) return setError(t("Your password needs at least 8 characters."));
    if (form.password !== form.confirm) return setError(t("The two passwords don't match."));
    setBusy(true);
    setError("");
    try {
      const { user } = await api<{ user: User }>("POST", "/api/auth/reset", { token, password: form.password });
      setUser(user);
      navigate("/module-1", { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek"><span lang="grc">νόστος</span> · {t("the return")}</p>
        <h1>{t("Choose a new password")}</h1>
        <p className="auth-lede">{t("After this, you'll be logged in here and signed out everywhere else.")}</p>
        <form onSubmit={submit} noValidate>
          <label className="field">
            <span>{t("New password")} <small>{t("(8 to 72 characters)")}</small></span>
            <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoFocus />
          </label>
          <label className="field">
            <span>{t("Confirm new password")}</span>
            <input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error} {/expired|used|expirou|usado/.test(error) && <Link to="/forgot-password">{t("Get a new link")}</Link>}
            </p>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t("Saving…") : t("Save new password")}</button>
        </form>
      </div>
    </main>
  );
}

/** Banner for logged-in users who haven't clicked the confirmation link yet. */
export function VerifyBanner() {
  const t = useT();
  const { user } = useAuth();
  const [state, setState] = useState<"idle" | "sending" | "sent" | string>("idle");
  if (!user || user.email_verified !== false) return null;
  async function resend() {
    setState("sending");
    try {
      await api("POST", "/api/auth/resend-verification");
      setState("sent");
    } catch (err) {
      setState((err as Error).message);
    }
  }
  return (
    <div className="verify-banner" role="status">
      <div className="container">
        <span aria-hidden="true">✉</span>
        <span>
          {t("Please confirm your email: we sent a link to {email}. You need it to post in the Agora.", { email: user.email })}
        </span>
        {state === "sent" ? (
          <span className="verify-sent">{t("Sent! Check your inbox (and spam).")}</span>
        ) : state === "idle" || state === "sending" ? (
          <button type="button" className="link-btn" onClick={resend} disabled={state === "sending"}>
            {state === "sending" ? t("Sending…") : t("Send it again")}
          </button>
        ) : (
          <span className="verify-sent">{state}</span>
        )}
      </div>
    </div>
  );
}
