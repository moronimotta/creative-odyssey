import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useProgress } from "../context/ProgressContext";
import { clearContent } from "../lib/content";
import { VerifyBanner } from "../pages/AccountPages";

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

function Header() {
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
            A Creative Odyssey<small lang="grc">Ὀδύσσεια · learn Greek</small>
          </span>
        </Link>
        <button className="nav-toggle" aria-expanded={menuOpen} aria-controls="nav-links" aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
          ☰
        </button>
        <ul className={`nav-links${menuOpen ? " open" : ""}`} id="nav-links">
          <li><NavLink to="/" end>Home</NavLink></li>
          <NavMenu
            label="Learn"
            active={path.startsWith("/module-1") || path === "/dictionary"}
            items={[
              { to: "/module-1", label: "Module 1: The Cyclops", hint: "8 lessons, a story and a test" },
              { to: "/dictionary", label: "Dictionary", hint: "Meanings and word origins" },
            ]}
          />
          <NavMenu
            label="Community"
            active={path.startsWith("/forum") || path === "/about"}
            items={[
              { to: "/forum", label: "The Agora", hint: "Ask, answer, discuss" },
              { to: "/about", label: "About the creator" },
            ]}
          />
          <li><NavLink className="nav-support" to="/support">☕ Support</NavLink></li>
          {ready && user ? (
            <NavMenu
              className="nav-account"
              label={<>{user.is_admin && <span title="Admin">👑 </span>}{user.name.split(" ")[0]}</>}
              items={[
                () => <span className="nav-dropdown-note">Signed in as {user.email}</span>,
                { to: "/module-1", label: "My voyage", hint: "Lessons and progress" },
                () => (
                  <button type="button" className="nav-dropdown-btn" onClick={onLogout} disabled={leaving}>
                    {leaving ? "Logging out…" : "Log out"}
                  </button>
                ),
              ]}
            />
          ) : ready ? (
            <>
              <li><NavLink to="/login">Log in</NavLink></li>
              <li><Link className="btn btn-gold btn-sm" to="/signup">Sign up</Link></li>
            </>
          ) : null}
        </ul>
      </nav>
      <div className="meander" aria-hidden="true" />
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="meander" aria-hidden="true" />
      <div className="container footer-inner">
        <div>
          <p className="footer-quote" lang="grc">ἀρχὴ δέ τοι ἥμισυ παντός</p>
          <p>“The beginning is half of everything.”</p>
        </div>
        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/module-1">The Voyage</Link>
          <Link to="/dictionary">Dictionary</Link>
          <Link to="/forum">The Agora</Link>
          <Link to="/about">About</Link>
          <Link to="/support">Support</Link>
          <Link to="/privacy">Privacy</Link>
        </div>
        <p>
          © {new Date().getFullYear()} A Creative Odyssey · Course content{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · Code MIT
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
  const { user, ready } = useAuth();
  const progress = useProgress();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (!progress.loaded) return <Loading label="Loading your progress…" />;
  return <Outlet />;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading-ship" aria-hidden="true">⛵</span> {label}
    </div>
  );
}

export function ErrorCard({ error, back = "/module-1" }: { error: Error; back?: string }) {
  return (
    <main className="container narrow">
      <div className="card">
        <h2>This page couldn't be loaded</h2>
        <p>{error.message}</p>
        <Link to={back}>← Back</Link>
      </div>
    </main>
  );
}

const SIZES = [100, 115, 130, 150, 175, 200];

/** Text size control (spec §5.1), remembered in this browser. */
export function TextSize() {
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
    <div className="text-size" role="group" aria-label="Text size">
      <button type="button" aria-label="Smaller text" onClick={() => setIdx((i) => Math.max(0, i - 1))}>A−</button>
      <button type="button" aria-label="Larger text" onClick={() => setIdx((i) => Math.min(SIZES.length - 1, i + 1))}>A+</button>
    </div>
  );
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} — A Creative Odyssey` : "A Creative Odyssey — Learn Greek through Homer";
  }, [title]);
}
