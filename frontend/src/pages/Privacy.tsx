import { Link } from "react-router";
import { useDocumentTitle } from "../components/Layout";

const EMAIL = "moroni.art.motta@gmail.com";

// Describes what the code actually stores. Keep it in step with the backend when that changes.
export function Privacy() {
  useDocumentTitle("Privacy");
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>Privacy policy</h1>
          <p className="banner-greek">Last updated: December 2026</p>
        </div>
      </section>

      <main className="container narrow legal">
        <p>
          A Creative Odyssey is a free Greek course run by one person, Moroni Motta. This page explains, in plain words, what the site stores about
          you and why. The short version: only what it needs to run your account, your progress and the forum. No ads, no trackers, and your data
          is never sold.
        </p>

        <h2>What we store</h2>
        <ul>
          <li><strong>Your account:</strong> your name, email address and password. The password is stored only as a secure one-way hash, so nobody (including me) can read it.</li>
          <li><strong>Your learning progress:</strong> flashcards seen, exercise scores and test results, so you can continue where you left off.</li>
          <li><strong>Forum posts:</strong> threads, replies and likes you write in the Agora. These are public: anyone can read them, along with your display name. Your email is never shown.</li>
          <li><strong>A login cookie:</strong> one cookie that keeps you signed in for up to 30 days. It isn't used for tracking or advertising.</li>
          <li><strong>Small preferences in your browser:</strong> such as your chosen text size. These stay on your device.</li>
        </ul>

        <h2>Donations</h2>
        <p>
          Donations are handled by <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">Stripe</a>. You type your card
          details on Stripe's page, never on this site, so they are never seen or stored here. Stripe tells us the amount and whether the payment
          succeeded, and uses your email to send a receipt.
        </p>

        <h2>Emails</h2>
        <p>
          We only email you about your account: a link to confirm your address when you sign up, and a password-reset link if you ask for
          one. No newsletters or marketing. These emails are delivered by <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Resend</a>.
        </p>

        <h2>Other services</h2>
        <p>
          The site's fonts are loaded from Google Fonts, so your browser connects to Google's servers to fetch them. There are no analytics or
          advertising scripts.
        </p>

        <h2>How long we keep it</h2>
        <p>
          Your account, progress and posts are kept until you ask for them to be deleted. Posts that break the forum rules may be removed by an admin
          at any time.
        </p>

        <h2>Your choices</h2>
        <p>
          You can edit or delete your own forum posts at any time. To get a copy of your data, correct it, or delete your account and everything
          linked to it, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> and it will be done within 30 days.
        </p>

        <h2>Questions</h2>
        <p>
          Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>, or learn more <Link to="/about">about the creator</Link>.
        </p>
      </main>
    </>
  );
}
