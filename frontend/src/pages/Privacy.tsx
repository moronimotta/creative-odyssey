import { useDocumentTitle } from "../components/Layout";
import { Linked, Rich, useT } from "../i18n";

const EMAIL = "moroni.art.motta@gmail.com";

// Describes what the code actually stores. Keep it in step with the backend when that changes.
export function Privacy() {
  useDocumentTitle("Privacy");
  const t = useT();
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>{t("Privacy policy")}</h1>
          <p className="banner-greek">{t("Last updated: December 2026")}</p>
        </div>
      </section>

      <main className="container narrow legal">
        <p>
          {t("A Creative Odyssey is a free Greek course run by one person, Moroni Motta. This page explains, in plain words, what the site stores about you and why. The short version: only what it needs to run your account, your progress and the forum. No ads, no trackers, and your data is never sold.")}
        </p>

        <h2>{t("What we store")}</h2>
        <ul>
          <li><Rich text={t("**Your account:** your name, email address and password. The password is stored only as a secure one-way hash, so nobody (including me) can read it.")} /></li>
          <li><Rich text={t("**Your learning progress:** flashcards seen, exercise scores and test results, so you can continue where you left off.")} /></li>
          <li><Rich text={t("**Forum posts:** threads, replies and likes you write in the Agora. These are public: anyone can read them, along with your display name. Your email is never shown.")} /></li>
          <li><Rich text={t("**A login cookie:** one cookie that keeps you signed in for up to 30 days. It isn't used for tracking or advertising.")} /></li>
          <li><Rich text={t("**Small preferences in your browser:** such as your language and text size. These stay on your device.")} /></li>
        </ul>

        <h2>{t("Donations")}</h2>
        <p>
          <Linked href="https://stripe.com/privacy" text={t("Donations are handled by [Stripe]. You type your card details on Stripe's page, never on this site, so they are never seen or stored here. Stripe tells us the amount and whether the payment succeeded, and uses your email to send a receipt.")} />
        </p>

        <h2>{t("Emails")}</h2>
        <p>
          <Linked href="https://resend.com/legal/privacy-policy" text={t("We only email you about your account: a link to confirm your address when you sign up, and a password-reset link if you ask for one. No newsletters or marketing. These emails are delivered by [Resend].")} />
        </p>

        <h2>{t("Other services")}</h2>
        <p>
          {t("The site's fonts are loaded from Google Fonts, so your browser connects to Google's servers to fetch them. There are no analytics or advertising scripts.")}
        </p>

        <h2>{t("How long we keep it")}</h2>
        <p>
          {t("Your account, progress and posts are kept until you ask for them to be deleted. Posts that break the forum rules may be removed by an admin at any time.")}
        </p>

        <h2>{t("Your choices")}</h2>
        <p>
          <Linked href={`mailto:${EMAIL}`} text={t("You can edit or delete your own forum posts at any time. To get a copy of your data, correct it, or delete your account and everything linked to it, email [{email}] and it will be done within 30 days.", { email: EMAIL })} />
        </p>

        <h2>{t("Questions")}</h2>
        <p>
          <Linked href={`mailto:${EMAIL}`} text={t("Write to [{email}].", { email: EMAIL })} />{" "}
          <Linked to="/about" text={t("Or learn more [about the creator].")} />
        </p>
      </main>
    </>
  );
}
