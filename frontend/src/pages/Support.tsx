import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { DonateForm, formatUSD } from "../components/Donate";
import { useDocumentTitle } from "../components/Layout";
import { Linked, Rich, useT } from "../i18n";
import { api } from "../lib/api";

export function Support() {
  useDocumentTitle("Support the project");
  const t = useT();
  const [params] = useSearchParams();
  const canceled = params.has("canceled");

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>{t("Support the project")}</h1>
          <p className="greek banner-greek"><span lang="grc">ξενία</span> · {t("hospitality")}</p>
        </div>
      </section>

      <main className="container narrow support-page">
        {canceled && (
          <p className="notice" role="status">{t("No problem: the payment was cancelled and nothing was charged.")}</p>
        )}
        <div className="card support-card">
          <h2>{t("Pour a libation for the crew")}</h2>
          <p>
            {t("In Homer, a good host offers food and drink to every traveller. A Creative Odyssey is free: no ads, no paywall, no selling your data. If it has helped you on your journey, you can return the favour with a gift of any size.")}
          </p>
          <p>{t("Donations pay for hosting and for the time it takes to write new modules.")}</p>
          <DonateForm />
        </div>
        <div className="card">
          <h3>{t("Other ways to help")}</h3>
          <ul className="support-list">
            <li><Linked to="/forum" text={t("Answer someone's question in [the Agora].")} /></li>
            <li><Linked to="/about" text={t("Spotted a mistake in the Greek or the English? [Let me know].")} /></li>
            <li>{t("Tell a friend who has always wanted to read Homer.")}</li>
          </ul>
        </div>
      </main>
    </>
  );
}

/** Where Stripe sends people after paying. */
export function SupportThanks() {
  useDocumentTitle("Thank you");
  const t = useT();
  const [params] = useSearchParams();
  const id = params.get("session_id") ?? "";
  const [amount, setAmount] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    api<{ amount_cents: number; paid: boolean }>("GET", `/api/donate/session/${encodeURIComponent(id)}`).then(
      (r) => r.paid && setAmount(r.amount_cents),
      () => {}
    );
  }, [id]);

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek"><span lang="grc">εὐχαριστῶ</span> · {t("thank you")}</p>
        <h1>{t("Thank you!")}</h1>
        <p className="auth-lede">
          {amount !== null ? <Rich text={t("Your gift of **{amount}** has arrived safely in port.", { amount: formatUSD(amount) })} /> : t("Your gift has arrived safely in port.")}{" "}
          {t("It helps keep the lessons free for everyone. Stripe will email you a receipt.")}
        </p>
        <Link className="btn btn-primary" to="/module-1">{t("Back to the voyage →")}</Link>
      </div>
    </main>
  );
}
