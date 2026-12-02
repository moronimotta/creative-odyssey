import { Fragment, type ReactNode } from "react";
import { GREEK_RUN } from "./greek";

/** Renders text with every run of Greek wrapped in <span lang="grc"> (accessibility + font). */
export function Gk({ text, className }: { text?: string | null; className?: string }) {
  if (!text) return null;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(GREEK_RUN)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    out.push(
      <span key={i} lang="grc" className="greek">
        {m[0]}
      </span>
    );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return className ? <span className={className}>{out}</span> : <>{out}</>;
}

/** Tiny inline Markdown (**bold**, *italic*) + Greek wrapping, for short strings in the data. */
export function InlineMd({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}><Gk text={p.slice(2, -2)} /></strong>;
        if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}><Gk text={p.slice(1, -1)} /></em>;
        return <Fragment key={i}><Gk text={p} /></Fragment>;
      })}
    </>
  );
}

/**
 * HTML produced by tools/build_content.rb from the repo's own spec (escaped at build time).
 * Never pass user-supplied strings here.
 */
export function TrustedHtml({ html, className = "prose" }: { html?: string; className?: string }) {
  if (!html) return null;
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
