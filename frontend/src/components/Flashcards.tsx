import { useState } from "react";
import { shuffle } from "../lib/mastery";
import type { Vocab } from "../lib/types";
import { useT } from "../i18n";

export function Flashcards({ vocab, seen, onSeen }: { vocab: Vocab[]; seen: string[]; onSeen(id: string): void }) {
  const t = useT();
  const [deck, setDeck] = useState(vocab);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dir, setDir] = useState<"gr" | "en">("gr");
  const card = deck[i % deck.length];
  const seenCount = vocab.filter((v) => seen.includes(v.id)).length;

  if (!card) return null;
  const side = flipped ? (dir === "gr" ? "en" : "gr") : dir;

  const flip = () => {
    setFlipped((f) => !f);
    if (!flipped) onSeen(card.id);
  };
  const next = (ok: boolean) => {
    if (!ok) setDeck((d) => [...d, card]); // see it again later this round
    setI((n) => (n + 1) % (ok ? deck.length : deck.length + 1));
    setFlipped(false);
  };

  return (
    <div className="flashcards">
      <div className="fc-head">
        <h3>{t("Flashcards")}</h3>
        <div className="fc-tools">
          <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => { setDir((d) => (d === "gr" ? "en" : "gr")); setFlipped(false); }}>
            {dir === "gr" ? t("Greek → English") : t("English → Greek")}
          </button>
          <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => { setDeck(shuffle(vocab)); setI(0); setFlipped(false); }}>
            Shuffle
          </button>
        </div>
      </div>
      <button type="button" className={`fc-card${flipped ? " flipped" : ""}`} aria-live="polite" onClick={flip}>
        <span className="fc-face" key={`${card.id}-${side}`}>
          {side === "gr" ? (
            <>
              <span className="fc-gr" lang="grc">{card.gr}</span>
              {card.translit && <small>{card.translit}</small>}
            </>
          ) : (
            <span className="fc-en">{card.en}</span>
          )}
          {!flipped && <small className="fc-hint">{t("tap to flip")}</small>}
        </span>
      </button>
      {flipped && (
        <div className="fc-rate">
          <button type="button" className="btn btn-sm btn-ghost-dark" onClick={() => next(false)}>{t("Again")}</button>
          <button type="button" className="btn btn-sm btn-olive" onClick={() => next(true)}>{t("Got it")}</button>
        </div>
      )}
      <p className="fc-count">
        Card {(i % deck.length) + 1} of {deck.length} · {seenCount} of {vocab.length} seen
      </p>
    </div>
  );
}
