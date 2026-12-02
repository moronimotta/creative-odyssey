import { Link } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { useT } from "../i18n";

export function NotFound() {
  useDocumentTitle("Lost at sea");
  const t = useT();
  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek"><span lang="grc">πλάγχθη</span> · {t("driven off course")}</p>
        <h1>{t("Lost at sea")}</h1>
        <p className="auth-lede">{t("There's no page here. Even Odysseus took a wrong turn or two.")}</p>
        <Link className="btn btn-primary" to="/">{t("Sail home →")}</Link>
      </div>
    </main>
  );
}
