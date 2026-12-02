import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { Composer } from "../components/ForumParts";
import { useAuth } from "../context/AuthContext";
import { useT } from "../i18n";
import { categoryName, forum, type Category } from "../lib/forum";

export function ForumNew() {
  useDocumentTitle("New thread");
  const t = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [cats, setCats] = useState<Category[]>([]);
  const [form, setForm] = useState({ category: params.get("category") ?? "", title: "", body: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    forum.categories().then((r) => setCats(r.categories), (e) => setError(e.message));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.category) return setError(t("Pick a category."));
    if (form.title.trim().length < 5) return setError(t("Give your thread a title (at least 5 characters)."));
    if (!form.body.trim()) return setError(t("Write something in the post."));
    setBusy(true);
    try {
      const { thread } = await forum.create(form);
      navigate(`/forum/${thread.id}`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label={t("Breadcrumb")}>
            <Link to="/forum">{t("The Agora")}</Link>
            <span>›</span> {t("New thread")}
          </nav>
          <h1>{t("Start a new thread")}</h1>
          <p className="greek banner-greek"><span lang="grc">λέγε, ὦ φίλε</span> · {t("speak, friend")}</p>
        </div>
      </section>

      <main className="container narrow forum-new">
        {user?.email_verified === false && (
          <p className="notice" role="status">{t("Confirm your email first: use the link we sent to {email}. Then you can post.", { email: user.email })}</p>
        )}
        <form className="card" onSubmit={submit}>
          <label className="field">
            <span>{t("Category")}</span>
            <select className="text-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">{t("Choose one…")}</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>{categoryName(c)}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t("Title")}</span>
            <input className="text-input" value={form.title} maxLength={150} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t("e.g. Why does πλάγχθη have no augment?")} />
          </label>
          <Composer label={t("Your post")} value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} rows={9}
            placeholder={t("Give enough detail for others to help: the line you're reading, what you tried…")}>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="btn btn-primary" disabled={busy}>{busy ? t("Posting…") : t("Post thread")}</button>
              <Link to="/forum">{t("Cancel")}</Link>
            </div>
          </Composer>
        </form>
      </main>
    </>
  );
}
