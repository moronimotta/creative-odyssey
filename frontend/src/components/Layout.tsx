import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useProgress } from "../context/ProgressContext";
import { clearContent } from "../lib/content";
import { VerifyBanner } from "../pages/AccountPages";
import { LANGS, useI18n, useT } from "../i18n";

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="#c8a04a" strokeWidth="1.5" />
      <path d="M20 8 L20 26 M20 9 L29 24 L20 24 Z" fill="#c8a04a" stroke="#c8a04a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 27 H31 L27 31 H13 Z" fill="#f5ecd7" />
    </svg>
  );
}

interface MenuItem {
  to: string;
  label: string;
  hint?: string;
}

/** A nav dropdown (disclosure pattern): click to open; Escape, outside click or navigating closes it. */
function NavMenu({ label, items, active, className = "" }: { label: ReactNode; items: (MenuItem | (() => ReactNode))[]; active?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <li className={`nav-menu${open ? " open" : ""} ${className}`} ref={ref}>
      <button type="button" className={`nav-menu-btn${active ? " active" : ""}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label} <span className="caret" aria-hidden="true">▾</span>
      </button>
      <ul className="nav-dropdown">
        {items.map((it, i) =>
          typeof it === "function" ? (
            <li key={i}>{it()}</li>
          ) : (
            <li key={it.to}>
              <NavLink to={it.to} end>
                {it.label}
                {it.hint && <small>{it.hint}</small>}
              </NavLink>
            </li>
          )
        )}
      </ul>
    </li>
  );
}

/** EN | PT switch. */
function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t("Language")}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" lang={l.id === "pt" ? "pt-BR" : "en"} aria-pressed={lang === l.id} title={l.name} onClick={() => setLang(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

function Header() {
  const t = useT();
  const { user, ready, logout } = useAuth();
  const progress = useProgress();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const path = location.pathname;

  useEffect(() => setMenuOpen(false), [path]);

  async function onLogout() {
    setLeaving(true);
    await progress.flush();
    // Leave protected pages first; otherwise their guard sees the user vanish and
    // redirects to the login page instead of home.
    navigate("/");
    try {
      await logout();
    } finally {
      clearContent();
      setLeaving(false);
    }
  }

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Main">
        <Link className="brand" to="/">
          <BrandMark />
          <span className="brand-name">
            A Creative Odyssey<small><span lang="grc">Ὀδύσσεια</span> · {t("learn Greek")}</small>
          </span>
        </Link>
        <button className="nav-toggle" aria-expanded={menuOpen} aria-controls="nav-links" aria-label={t("Menu")} onClick={() => setMenuOpen((o) => !o)}>
          ☰
        </button>
        <ul className={`nav-links${menuOpen ? " open" : ""}`} id="nav-links">
          <li><NavLink to="/" end>{t("Home")}</NavLink></li>
          <NavMenu
            label={t("Learn")}
            active={path.startsWith("/module-1") || path === "/dictionary"}
            items={[
              { to: "/module-1", label: t("Module 1: The Cyclops"), hint: t("8 lessons, a story and a test") },
              { to: "/dictionary", label: t("Dictionary"), hint: t("Meanings and word origins") },
            ]}
          />
          <NavMenu
            label={t("Community")}
            active={path.startsWith("/forum") || path === "/about"}
            items={[
              { to: "/forum", label: t("The Agora"), hint: t("Ask, answer, discuss") },
              { to: "/about", label: t("About the creator") },
            ]}
          />
          <li><NavLink className="nav-support" to="/support">☕ {t("Support")}</NavLink></li>
          {ready && user ? (
            <NavMenu
              className="nav-account"
              label={<>{user.is_admin && <span title={t("Admin")}>👑 </span>}{user.name.split(" ")[0]}</>}
              items={[
                () => <span className="nav-dropdown-note">{t("Signed in as {email}", { email: user.email })}</span>,
                { to: "/module-1", label: t("My voyage"), hint: t("Lessons and progress") },
                () => (
                  <button type="button" className="nav-dropdown-btn" onClick={onLogout} disabled={leaving}>
                    {leaving ? t("Logging out…") : t("Log out")}
                  </button>
                ),
              ]}
            />
          ) : ready ? (
            <>
              <li><NavLink to="/login">{t("Log in")}</NavLink></li>
              <li><Link className="btn btn-gold btn-sm" to="/signup">{t("Sign up")}</Link></li>
            </>
          ) : null}
          <li className="nav-lang"><LanguageSwitch /></li>
        </ul>
      </nav>
      <div className="meander" aria-hidden="true" />
    </header>
  );
}

function Footer() {
  const t = useT();
  return (
    <footer className="site-footer">
      <div className="meander" aria-hidden="true" />
      <div className="container footer-inner">
        <div>
          <p className="footer-quote" lang="grc">ἀρχὴ δέ τοι ἥμισυ παντός</p>
          <p>{t("“The beginning is half of everything.”")}</p>
        </div>
        <div className="footer-links">
          <Link to="/">{t("Home")}</Link>
          <Link to="/module-1">{t("The Voyage")}</Link>
          <Link to="/dictionary">{t("Dictionary")}</Link>
          <Link to="/forum">{t("The Agora")}</Link>
          <Link to="/about">{t("About")}</Link>
          <Link to="/support">{t("Support")}</Link>
          <Link to="/privacy">{t("Privacy")}</Link>
        </div>
        <p>
          © {new Date().getFullYear()} A Creative Odyssey · {t("Course content")}{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · {t("Code MIT")}
        </p>
      </div>
    </footer>
  );
}

/** Scroll to the top on page change, or to the #anchor if there is one. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // Wait a frame so the target section has rendered.
      requestAnimationFrame(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView());
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname, hash]);
  return null;
}

export function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollManager />
      <Header />
      <VerifyBanner />
      {/* keyed by path so each page fades in */}
      <div className="page-fade" key={pathname}>
        <Outlet />
      </div>
      <Footer />
    </>
  );
}

export function RequireAuth() {
  const t = useT();
  const { user, ready } = useAuth();
  const progress = useProgress();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (!progress.loaded) return <Loading label={t("Loading your progress…")} />;
  return <Outlet />;
}

export function Loading({ label }: { label?: string }) {
  const t = useT();
  return (
    <div className="loading" role="status">
      <span className="loading-ship" aria-hidden="true">⛵</span> {label ?? t("Loading…")}
    </div>
  );
}

export function ErrorCard({ error, back = "/module-1" }: { error: Error; back?: string }) {
  const t = useT();
  return (
    <main className="container narrow">
      <div className="card">
        <h2>{t("This page couldn't be loaded")}</h2>
        <p>{error.message}</p>
        <Link to={back}>← {t("Back")}</Link>
      </div>
    </main>
  );
}

const SIZES = [100, 115, 130, 150, 175, 200];

/** Text size control (spec §5.1), remembered in this browser. */
export function TextSize() {
  const t = useT();
  const [idx, setIdx] = useState(() => {
    try {
      return Math.max(0, SIZES.indexOf(Number(localStorage.getItem("co_text_size") ?? 100)));
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    document.documentElement.style.fontSize = SIZES[idx] + "%";
    try {
      localStorage.setItem("co_text_size", String(SIZES[idx]));
    } catch {
      /* private mode */
    }
  }, [idx]);
  return (
    <div className="text-size" role="group" aria-label={t("Text size")}>
      <button type="button" aria-label={t("Smaller text")} onClick={() => setIdx((i) => Math.max(0, i - 1))}>A−</button>
      <button type="button" aria-label={t("Larger text")} onClick={() => setIdx((i) => Math.min(SIZES.length - 1, i + 1))}>A+</button>
    </div>
  );
}

/** Sets the tab title. Pass English; it's translated here. */
export function useDocumentTitle(title: string) {
  const t = useT();
  useEffect(() => {
    document.title = title ? `${t(title)} — A Creative Odyssey` : `A Creative Odyssey — ${t("Learn Greek through Homer")}`;
  }, [title, t]);
}
