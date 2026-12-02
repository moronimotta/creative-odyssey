import { useRef, useState } from "react";
import { Link } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { useT } from "../i18n";

const EMAIL = "moroni.art.motta@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/moronimotta";

const CONFETTI_COLORS = ["#c8a04a", "#4a1329", "#16304f", "#b4532a", "#66703a", "#f5ecd7", "#d8b15c"];

/** Burst of confetti out of the middle of `host`; pieces clean themselves up. */
function burstConfetti(host: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { width, height } = host.getBoundingClientRect();
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.left = `${width / 2}px`;
    piece.style.top = `${height * 0.4}px`;
    if (i % 3 === 0) piece.style.borderRadius = "50%";
    host.appendChild(piece);

    // Fly out and up, then fall with gravity while spinning.
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 220;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed - 140;
    const spin = (Math.random() - 0.5) * 1080;
    const anim = piece.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg) scale(0.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) rotate(${spin * 0.5}deg) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 380}px)) rotate(${spin}deg) scale(0.9)`, opacity: 0 },
      ],
      { duration: 1400 + Math.random() * 700, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }
    );
    anim.onfinish = () => piece.remove();
    setTimeout(() => piece.remove(), 2500); // in case the animation never finishes (background tab)
  }
}

export function About() {
  useDocumentTitle("About");
  const t = useT();
  const photo = useRef<HTMLElement>(null);
  const [kudos, setKudos] = useState(0);
  const giveKudos = () => {
    setKudos((k) => k + 1);
    if (photo.current) burstConfetti(photo.current);
  };
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1 lang="el">ο άντρας, ο θρύλος, ο ήρωας</h1>
          <p className="banner-greek">{t("The man, the legend, the hero")}</p>
        </div>
      </section>

      <main className="container about">
        <div className="about-side">
          <figure className="about-photo" ref={photo}>
            <img src="/images/moroni.jpg" alt={t("Moroni Motta, the creator of A Creative Odyssey")} width={675} height={900} />
          </figure>
          <button type="button" className="btn btn-gold btn-block kudos-btn" onClick={giveKudos}>
            🎉 {t("Give me")} <span lang="grc">κῦδος</span>
          </button>
          <p className="kudos-thanks" role="status">
            {kudos > 0 && (kudos === 1 ? `Ευχαριστώ! ${t("Thank you!")}` : `Ευχαριστώ! × ${kudos}`)}
          </p>
        </div>

        <div className="about-text">
          <h2><span lang="grc">Χαῖρε!</span> {t("I'm Moroni.")}</h2>
          <p>{t("I'm 25, I'm from Brazil, and I study Software Engineering at BYU–Idaho.")}</p>
          <p>
            {t("I love biblical studies. I plan to earn a master's degree and then a PhD in the study of religion, and that road runs straight through Greek, so I'm learning it too.")}
          </p>
          <p>
            {t("A Creative Odyssey is my way of making ancient languages easier to approach: lively introductory lessons that are completely free. If you spot a mistake, have an idea, or just want to say hello, I'd love to hear from you.")}
          </p>

          <div className="card about-contact">
            <h3>{t("Get in touch")}</h3>
            <ul>
              <li>
                <span aria-hidden="true">✉</span> <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              </li>
              <li>
                <span aria-hidden="true">in</span>{" "}
                <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">linkedin.com/in/moronimotta</a>
              </li>
            </ul>
          </div>

          <div className="card about-support">
            <h3>{t("Support the project")}</h3>
            <p>{t("If you like the project and want to help it grow, you can make a one-time gift of any amount.")}</p>
            {/* A membership option can go here later. */}
            <Link className="btn btn-primary" to="/support">☕ {t("Support the project")}</Link>
          </div>
        </div>
      </main>
    </>
  );
}
