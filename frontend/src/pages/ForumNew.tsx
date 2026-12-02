import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useDocumentTitle } from "../components/Layout";
import { Composer } from "../components/ForumParts";
import { useAuth } from "../context/AuthContext";
import { forum, type Category } from "../lib/forum";

export function ForumNew() {
  useDocumentTitle("New thread");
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
    if (!form.category) return setError("Pick a category.");
    if (form.title.trim().length < 5) return setError("Give your thread a title (at least 5 characters).");
    if (!form.body.trim()) return setError("Write something in the post.");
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
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/forum">The Agora</Link>
            <span>›</span> New thread
          </nav>
          <h1>Start a new thread</h1>
          <p className="greek banner-greek" lang="grc">λέγε, ὦ φίλε · speak, friend</p>
        </div>
      </section>

      <main className="container narrow forum-new">
        {user?.email_verified === false && (
          <p className="notice" role="status">Confirm your email first: use the link we sent to {user.email}. Then you can post.</p>
        )}
        <form className="card" onSubmit={submit}>
          <label className="field">
            <span>Category</span>
            <select className="text-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Choose one…</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Title</span>
            <input className="text-input" value={form.title} maxLength={150} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Why does πλάγχθη have no augment?" />
          </label>
          <Composer label="Your post" value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} rows={9}
            placeholder="Give enough detail for others to help: the line you're reading, what you tried…">
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="btn btn-primary" disabled={busy}>{busy ? "Posting…" : "Post thread"}</button>
              <Link to="/forum">Cancel</Link>
            </div>
          </Composer>
        </form>
      </main>
    </>
  );
}
