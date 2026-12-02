import { Link } from "react-router";
import { useDocumentTitle } from "../components/Layout";

export function NotFound() {
  useDocumentTitle("Lost at sea");
  return (
    <main className="auth-page">
      <div className="auth-card card">
        <p className="auth-greek" lang="grc">πλάγχθη · driven off course</p>
        <h1>Lost at sea</h1>
        <p className="auth-lede">There's no page here. Even Odysseus took a wrong turn or two.</p>
        <Link className="btn btn-primary" to="/">Sail home →</Link>
      </div>
    </main>
  );
}
