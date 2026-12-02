import { useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { GreekInput } from "../context/GreekKeyboard";
import { finalSigma } from "../lib/greek";
import { avatarColor, forum, initial, type Author } from "../lib/forum";
import { Gk } from "../lib/text";
import { useI18n, useT } from "../i18n";

export function Avatar({ author }: { author: Author }) {
  return (
    <div className={`avatar${author.is_admin ? " avatar-admin" : ""}`} style={{ background: avatarColor(author.id) }} aria-hidden="true" lang="grc">
      {initial(author.name)}
      {author.is_admin && <span className="avatar-crown">👑</span>}
    </div>
  );
}

/** The author's name, with a crown for admins. */
export function AuthorName({ author }: { author: Author }) {
  const t = useT();
  return (
    <>
      {author.name}
      {author.is_admin && (
        <span className="admin-badge" title={t("Admin of A Creative Odyssey")}>
          <span aria-hidden="true">👑</span> {t("Admin")}
        </span>
      )}
    </>
  );
}

/**
 * A post's text. Posts are plain text (never HTML): blank lines split paragraphs,
 * and lines starting with "> " become a quote, handy for quoting Greek.
 */
export function PostBody({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="post-body">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith(">"))) {
          return (
            <blockquote key={i}>
              {lines.map((l, j) => (
                <span key={j}>
                  {j > 0 && <br />}
                  <Gk text={l.replace(/^>\s?/, "")} />
                </span>
              ))}
            </blockquote>
          );
        }
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Gk text={l} />
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** 🏺 "Pour a libation": the Agora's like button. */
export function LibationButton({ kind, id, count, liked }: { kind: "t" | "r"; id: number; count: number; liked: boolean }) {
  const { t, plural } = useI18n();
  const { user } = useAuth();
  const location = useLocation();
  const [state, setState] = useState({ count, liked });
  const [busy, setBusy] = useState(false);
  const label = plural(state.count, "libation", "libations");

  if (!user) {
    return (
      <Link className="libation" to={`/login?next=${encodeURIComponent(location.pathname)}`} title={t("Log in to pour a libation")}>
        🏺 {label}
      </Link>
    );
  }
  async function toggle() {
    setBusy(true);
    // Optimistic: flip now, settle with the server's numbers.
    setState((s) => ({ liked: !s.liked, count: s.count + (s.liked ? -1 : 1) }));
    try {
      const r = await forum.libation(kind, id);
      setState({ count: r.libations, liked: r.liked });
    } catch {
      setState({ count, liked }); // back to what the page loaded with
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" className={`libation${state.liked ? " poured" : ""}`} aria-pressed={state.liked} onClick={toggle} disabled={busy}
      title={state.liked ? t("Take back your libation") : t("Pour a libation (like this post)")}>
      🏺 {label}
    </button>
  );
}

/** Insert Greek into a textarea: type Beta Code (or use the keyboard), then insert it at the cursor. */
function GreekInserter({ onInsert }: { onInsert(text: string): void }) {
  const t = useT();
  const [greek, setGreek] = useState("");
  const insert = () => {
    if (!greek.trim()) return;
    onInsert(finalSigma(greek));
    setGreek("");
  };
  return (
    // Enter inserts the Greek instead of submitting the surrounding form.
    <div className="greek-inserter" onKeyDown={(e) => {
      if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
        e.preventDefault();
        insert();
      }
    }}>
      <GreekInput value={greek} onChange={setGreek} placeholder={t("Type Greek: lo/gos → λόγος")} ariaLabel={t("Greek to insert")} />
      <button type="button" className="btn btn-ghost-dark btn-sm" disabled={!greek.trim()} onClick={insert}>
        {t("Insert Greek")}
      </button>
    </div>
  );
}

/** Textarea for a post or reply, with a Greek inserter. */
export function Composer({
  value,
  onChange,
  placeholder,
  rows = 6,
  label,
  children,
}: {
  value: string;
  onChange(v: string): void;
  placeholder?: string;
  rows?: number;
  label: string;
  children?: ReactNode;
}) {
  const t = useT();
  const area = useRef<HTMLTextAreaElement>(null);
  const insert = (text: string) => {
    const el = area.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    const next = value.slice(0, s) + text + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(s + text.length, s + text.length);
    });
  };
  return (
    <div className="composer">
      <label className="field">
        <span>{label}</span>
        <textarea ref={area} className="text-input" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={10000} />
      </label>
      <GreekInserter onInsert={insert} />
      <p className="composer-help">{t("Plain text. Leave a blank line between paragraphs; start a line with > to quote.")}</p>
      {children}
    </div>
  );
}
