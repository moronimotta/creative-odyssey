import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { finalSigma, fromBeta } from "../lib/greek";
import { msg, useT } from "../i18n";

/** What the keyboard needs from the focused field. */
interface FieldHandle {
  insert(text: string): void;
  backspace(): void;
  focus(): void;
}

interface KeyboardState {
  open: boolean;
  focusField(h: FieldHandle): void;
  toggleFor(h: FieldHandle): void;
}

const KeyboardContext = createContext<KeyboardState | null>(null);

const ROWS = ["ς ε ρ τ υ θ ι ο π", "α σ δ φ γ η ξ κ λ", "ζ χ ψ ω β ν μ"];
const MARK_KEYS: [string, string, string][] = [
  [")", "᾿", msg("smooth breathing")],
  ["(", "῾", msg("rough breathing")],
  ["/", "´", msg("acute")],
  ["\\", "`", msg("grave")],
  ["=", "῀", msg("circumflex")],
  ["|", "ͺ", msg("iota subscript")],
  ["’", "’", msg("apostrophe")],
  [" ", msg("space"), msg("space")],
];

/** One docked on-screen Greek keyboard for the whole app; it types into whichever Greek field has focus. */
export function GreekKeyboardProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const target = useRef<FieldHandle | null>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    document.body.classList.toggle("gk-open", open);
  }, [open]);

  const focusField = useCallback((h: FieldHandle) => {
    target.current = h;
  }, []);
  const toggleFor = useCallback(
    (h: FieldHandle) => {
      if (open && target.current === h) {
        setOpen(false);
      } else {
        target.current = h;
        setOpen(true);
        h.focus();
      }
    },
    [open]
  );

  const value = useMemo(() => ({ open, focusField, toggleFor }), [open, focusField, toggleFor]);
  const keep = (e: React.MouseEvent) => e.preventDefault(); // keep focus in the field

  return (
    <KeyboardContext.Provider value={value}>
      {children}
      {open && (
        <div className="gk-panel" role="group" aria-label={t("Greek keyboard")}>
          {ROWS.map((row) => (
            <div className="gk-row" key={row}>
              {row.split(" ").map((ch) => (
                <button key={ch} type="button" className="gk-key" onMouseDown={keep} onClick={() => target.current?.insert(ch)}>
                  {ch}
                </button>
              ))}
            </div>
          ))}
          <div className="gk-row gk-marks">
            {MARK_KEYS.map(([ins, label, name]) => (
              <button key={name} type="button" className="gk-key" aria-label={t(name)} onMouseDown={keep} onClick={() => target.current?.insert(ins)}>
                {ins === " " ? t(label) : label}
              </button>
            ))}
            <button type="button" className="gk-key" aria-label={t("delete")} onMouseDown={keep} onClick={() => target.current?.backspace()}>
              ⌫
            </button>
          </div>
          <p className="gk-help">
            {t("Type a letter, then tap a mark to add it. Or type Latin letters: a→α, h→η, w→ω, q→θ, c→ξ, y→ψ, f→φ, x→χ; marks ) ( / \\ = | after the vowel.")}
          </p>
          <button type="button" className="gk-close" onMouseDown={keep} onClick={() => setOpen(false)}>
            {t("Close keyboard")}
          </button>
        </div>
      )}
    </KeyboardContext.Provider>
  );
}

/**
 * A text field for Greek: converts Beta-Code typing as you go, fixes final sigma on blur,
 * and can be driven by the on-screen keyboard.
 */
export function GreekInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange(v: string): void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const kb = useContext(KeyboardContext);
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  useLayoutEffect(() => {
    if (caret.current != null && input.current) {
      input.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });

  const apply = (raw: string, at: number) => {
    const before = fromBeta(raw.slice(0, at));
    const next = before + fromBeta(raw.slice(at));
    caret.current = before.length;
    // Track the pending value right away, so key taps that land before React
    // re-renders build on each other instead of overwriting each other.
    latest.current = { ...latest.current, value: next };
    latest.current.onChange(next);
  };

  // Where the next key goes: the pending caret if a change hasn't rendered yet, else the DOM's.
  const selection = () => {
    const v = latest.current.value;
    if (caret.current != null) return [caret.current, caret.current] as const;
    const el = input.current;
    const s = el?.selectionStart ?? v.length;
    return [s, el?.selectionEnd ?? s] as const;
  };

  // Stable handle so the keyboard can keep a reference to this field.
  const handle = useRef<FieldHandle>({
    insert(text) {
      const v = latest.current.value;
      const [s, e] = selection();
      apply(v.slice(0, s) + text + v.slice(e), s + text.length);
    },
    backspace() {
      const v = latest.current.value;
      const [s, e] = selection();
      if (s !== e) return apply(v.slice(0, s) + v.slice(e), s);
      const chars = [...v.slice(0, s)];
      chars.pop();
      const before = chars.join("");
      apply(before + v.slice(s), before.length);
    },
    focus() {
      input.current?.focus();
    },
  }).current;

  return (
    <span className="gk-field">
      <input
        ref={input}
        type="text"
        className="text-input greek-input"
        lang="grc"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={placeholder}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => {
          const native = e.nativeEvent as InputEvent;
          if (native.isComposing) return onChange(e.target.value);
          apply(e.target.value, e.target.selectionStart ?? e.target.value.length);
        }}
        onFocus={() => kb?.focusField(handle)}
        onBlur={() => {
          const fixed = finalSigma(latest.current.value);
          if (fixed !== latest.current.value) onChange(fixed);
        }}
      />
      {kb && (
        <button type="button" className="gk-toggle" title={t("Greek keyboard")} aria-label={t("Greek keyboard")} onClick={() => kb.toggleFor(handle)}>
          αβγ
        </button>
      )}
    </span>
  );
}
