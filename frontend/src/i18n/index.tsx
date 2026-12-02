// English / Portuguese for the whole site.
//
// Strings are written in English right in the components, wrapped in t("…"). The English text is
// the key: pt.json maps it to Portuguese. Anything missing falls back to English, and a test lists
// every t("…") that still lacks a translation.
//
//   t("Log in")                       → "Entrar"
//   t("{n} replies", { n: 3 })        → "3 respostas"
//   plural(n, "reply", "replies")     → picks the form, then translates "{n} reply" / "{n} replies"
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import PTJSON from "./pt.json";

const PT: Record<string, string> = PTJSON;

export type Lang = "en" | "pt";
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "pt", label: "PT", name: "Português" },
];

const STORAGE_KEY = "co_lang";

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "pt") return saved;
  } catch {
    /* private mode */
  }
  const prefs = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  return prefs.some((l) => l?.toLowerCase().startsWith("pt")) ? "pt" : "en";
}

// The current language is also kept outside React, so the API client and the content
// loader (plain functions) can send it with each request.
let current: Lang = detect();
export const getLang = () => current;

type Vars = Record<string, string | number>;

export function translate(lang: Lang, text: string, vars?: Vars): string {
  let out = lang === "pt" ? PT[text] ?? text : text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return out;
}

interface I18n {
  lang: Lang;
  setLang(l: Lang): void;
  t(text: string, vars?: Vars): string;
  /** plural(3, "reply", "replies") → "3 replies" / "3 respostas" */
  plural(n: number, one: string, many: string): string;
  /** Dates and numbers in the reader's language. */
  locale: string;
}

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    current = l;
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* private mode */
    }
    setLangState(l);
  }, []);

  const value = useMemo<I18n>(() => {
    const t = (text: string, vars?: Vars) => translate(lang, text, vars);
    return {
      lang,
      setLang,
      t,
      plural: (n, one, many) => t(n === 1 ? `{n} ${one}` : `{n} ${many}`, { n }),
      locale: lang === "pt" ? "pt-BR" : "en",
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <LanguageProvider>");
  return ctx;
}

/** Renders a translated string with light emphasis: *italic* and **bold**. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("*") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : p
      )}
    </>
  );
}

/** A translated sentence with one [bracketed] part turned into a link: "Ask in [the Agora]."
 *  `to` is a page on this site; `href` an outside address (opens in a new tab). */
export function Linked({ text, to, href }: { text: string; to?: string; href?: string }) {
  const m = text.match(/^(.*?)\[([^\]]+)\](.*)$/s);
  if (!m) return <Rich text={text} />;
  const link = href ? (
    <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">{m[2]}</a>
  ) : (
    <Link to={to ?? "/"}>{m[2]}</Link>
  );
  return (
    <>
      <Rich text={m[1]} />
      {link}
      <Rich text={m[3]} />
    </>
  );
}

/** Marks an English string kept in data (arrays, constants) for translation; render it with t(). */
export const msg = (text: string) => text;

/** Shorthand: const t = useT(); */
export const useT = () => useI18n().t;
