import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Loading, useDocumentTitle } from "../components/Layout";
import { AuthorName, Avatar, Composer, LibationButton, PostBody } from "../components/ForumParts";
import { useAuth } from "../context/AuthContext";
import { useI18n, useT } from "../i18n";
import { categoryName, forum, timeAgo, type Author, type Category, type Reply, type Thread } from "../lib/forum";
import { Gk } from "../lib/text";

export function ForumThread() {
  const { id: rawId } = useParams();
  const id = Number(rawId);
  const { t, plural } = useI18n();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState<{ thread: Thread; replies: Reply[] } | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  // Which post is being edited: "thread", a reply id, or nothing.
  const [editing, setEditing] = useState<"thread" | number | null>(null);
  // Admin moderation: replies ticked for bulk delete.
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const isAdmin = !!user?.is_admin;
  useDocumentTitle(data?.thread.title ?? "The Agora");

  useEffect(() => {
    setData(null);
    setError(null);
    setSelected(new Set());
    forum.thread(id).then(setData, setError);
    forum.categories().then((r) => setCats(r.categories), () => {});
  }, [id]);

  if (error) {
    return (
      <main className="container narrow" style={{ paddingBlock: "3rem" }}>
        <div className="card">
          <h2>{t("Thread not found")}</h2>
          <p>{error.message}</p>
          <Link to="/forum">← {t("Back to the Agora")}</Link>
        </div>
      </main>
    );
  }
  if (!data) return <Loading label={t("Opening the scroll…")} />;

  const { thread, replies } = data;
  const cat = cats.find((c) => c.id === thread.category);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return setFormError(t("Write something first."));
    setSending(true);
    setFormError("");
    try {
      const { reply } = await forum.reply(thread.id, draft);
      setData((d) => d && { thread: { ...d.thread, reply_count: d.thread.reply_count + 1 }, replies: [...d.replies, reply] });
      setDraft("");
      requestAnimationFrame(() => document.getElementById(`reply-${reply.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function saveThread(title: string, body: string) {
    const { thread: t } = await forum.editThread(thread.id, { title, body });
    setData((d) => d && { ...d, thread: { ...d.thread, title: t.title, body: t.body, edited_at: t.edited_at } });
    setEditing(null);
  }

  async function saveReply(r: Reply, body: string) {
    const { reply } = await forum.editReply(r.id, body);
    setData((d) => d && { ...d, replies: d.replies.map((x) => (x.id === r.id ? { ...x, body: reply.body, edited_at: reply.edited_at } : x)) });
    setEditing(null);
  }

  async function removeThread() {
    const question = thread.mine
      ? t("Delete this thread and all its replies? This can't be undone.")
      : t("Delete this thread by {name} and all its replies? This can't be undone.", { name: thread.author.name });
    if (!confirm(question)) return;
    try {
      await forum.deleteThread(thread.id);
      navigate("/forum", { replace: true });
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function removeReply(r: Reply) {
    if (!confirm(r.mine ? t("Delete your reply? This can't be undone.") : t("Delete this reply by {name}? This can't be undone.", { name: r.author.name }))) return;
    try {
      await forum.deleteReply(r.id);
      setData((d) => d && { thread: { ...d.thread, reply_count: d.thread.reply_count - 1 }, replies: d.replies.filter((x) => x.id !== r.id) });
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const dropReplies = (ids: Set<number>) =>
    setData((d) => d && {
      thread: { ...d.thread, reply_count: d.replies.filter((x) => !ids.has(x.id)).length },
      replies: d.replies.filter((x) => !ids.has(x.id)),
    });

  async function deleteSelected() {
    if (!confirm(selected.size === 1 ? t("Delete 1 selected reply? This can't be undone.") : t("Delete {n} selected replies? This can't be undone.", { n: selected.size }))) return;
    try {
      await forum.adminDelete({ replies: [...selected] });
      dropReplies(selected);
      setSelected(new Set());
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function purgeUser(a: Author) {
    if (!confirm(t("Delete EVERY thread and reply {name} has written, on the whole Agora? This can't be undone.", { name: a.name }))) return;
    try {
      const n = await forum.adminDelete({ user_id: a.id });
      alert(t("Deleted {threads} and {replies} by {name}.", { threads: plural(n.threads, "thread", "threads"), replies: plural(n.replies, "reply", "replies"), name: a.name }));
      if (a.id === thread.author.id) navigate("/forum", { replace: true });
      else {
        dropReplies(new Set(replies.filter((x) => x.author.id === a.id).map((x) => x.id)));
        setSelected(new Set());
      }
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const toggle = (rid: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(rid)) next.add(rid);
      return next;
    });

  // Admin tools on someone else's post.
  const modTools = (author: Author, onDelete: () => void, label = t("Delete")) =>
    isAdmin && author.id !== user?.id ? (
      <>
        <button type="button" className="link-btn danger" onClick={onDelete}>{label}</button>
        <button type="button" className="link-btn danger" onClick={() => purgeUser(author)}>{t("Delete all by {name}", { name: author.name })}</button>
      </>
    ) : null;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label={t("Breadcrumb")}>
            <Link to="/forum">{t("The Agora")}</Link>
            <span>›</span>
            {cat ? <Link to={`/forum?category=${cat.id}`}>{categoryName(cat)}</Link> : thread.category}
          </nav>
          <h1><Gk text={thread.title} /></h1>
          <p className="thread-banner-meta">
            {plural(thread.reply_count, "reply", "replies")} · {plural(thread.views, "view", "views")} · {t("started {when}", { when: timeAgo(thread.created_at) })}
          </p>
        </div>
      </section>

      <main className="container forum-thread">
        <article className="card featured-post">
          <div className="post-head">
            <Avatar author={thread.author} />
            <div>
              <strong><AuthorName author={thread.author} /></strong>
              <span>{timeAgo(thread.created_at)}<Edited at={thread.edited_at} /></span>
            </div>
          </div>
          {editing === "thread" ? (
            <EditPost title={thread.title} body={thread.body ?? ""} onSave={saveThread} onCancel={() => setEditing(null)} />
          ) : (
            <>
              <PostBody text={thread.body ?? ""} />
              <div className="post-actions">
                <LibationButton kind="t" id={thread.id} count={thread.libations} liked={thread.liked} />
                {user && <a href="#reply">{t("Reply")}</a>}
                {thread.mine && <button type="button" className="link-btn" onClick={() => setEditing("thread")}>{t("Edit")}</button>}
                {thread.mine && <button type="button" className="link-btn danger" onClick={removeThread}>{t("Delete thread")}</button>}
                {modTools(thread.author, removeThread, t("Delete thread"))}
              </div>
            </>
          )}
        </article>

        <h2 className="replies-heading">{replies.length ? plural(replies.length, "reply", "replies") : t("No replies yet")}</h2>
        {isAdmin && replies.length > 0 && (
          <div className="mod-bar" role="group" aria-label={t("Moderation")}>
            <span><span aria-hidden="true">👑</span> {selected.size ? t("{n} selected", { n: selected.size }) : t("Tick replies to delete several at once")}</span>
            <button type="button" className="link-btn" onClick={() => setSelected(new Set(replies.map((r) => r.id)))}>{t("Select all")}</button>
            {selected.size > 0 && (
              <>
                <button type="button" className="link-btn" onClick={() => setSelected(new Set())}>{t("Clear")}</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={deleteSelected}>{t("Delete selected")}</button>
              </>
            )}
          </div>
        )}
        <ol className="reply-list">
          {replies.map((r) => (
            <li key={r.id} id={`reply-${r.id}`} className={`card reply${selected.has(r.id) ? " selected" : ""}`}>
              <div className="post-head">
                {isAdmin && (
                  <input type="checkbox" className="mod-check" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={t("Select reply by {name}", { name: r.author.name })} />
                )}
                <Avatar author={r.author} />
                <div>
                  <strong><AuthorName author={r.author} />{r.author.id === thread.author.id && <span className="op-badge">{t("author")}</span>}</strong>
                  <span>{timeAgo(r.created_at)}<Edited at={r.edited_at} /></span>
                </div>
              </div>
              {editing === r.id ? (
                <EditPost body={r.body} onSave={(_, body) => saveReply(r, body)} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <PostBody text={r.body} />
                  <div className="post-actions">
                    <LibationButton kind="r" id={r.id} count={r.libations} liked={r.liked} />
                    {r.mine && <button type="button" className="link-btn" onClick={() => setEditing(r.id)}>{t("Edit")}</button>}
                    {r.mine && <button type="button" className="link-btn danger" onClick={() => removeReply(r)}>{t("Delete")}</button>}
                    {modTools(r.author, () => removeReply(r))}
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>

        <section id="reply" className="card reply-box">
          {user && user.email_verified === false ? (
            <p style={{ margin: 0 }}>{t("Confirm your email to reply: use the link we sent to {email}.", { email: user.email })}</p>
          ) : user ? (
            <form onSubmit={sendReply}>
              <Composer label={t("Your reply")} value={draft} onChange={setDraft} rows={5} placeholder={t("Share what you know, or ask a follow-up…")}>
                {formError && <p className="form-error" role="alert">{formError}</p>}
                <button className="btn btn-primary" disabled={sending}>{sending ? t("Posting…") : t("Post reply")}</button>
              </Composer>
            </form>
          ) : (
            <p style={{ margin: 0 }}>
              <Link to={`/login?next=${encodeURIComponent(location.pathname)}`}>{t("Log in")}</Link> {t("or")}{" "}
              <Link to={`/signup?next=${encodeURIComponent(location.pathname)}`}>{t("sign up")}</Link> {t("to join the conversation.")}
            </p>
          )}
        </section>
      </main>
    </>
  );
}

function Edited({ at }: { at?: string }) {
  const { t, locale } = useI18n();
  if (!at) return null;
  return <span className="edited" title={new Date(at).toLocaleString(locale)}> · {t("edited {when}", { when: timeAgo(at) })}</span>;
}

/** Inline editor for a thread (title + body) or a reply (body only). */
function EditPost({
  title,
  body,
  onSave,
  onCancel,
}: {
  title?: string;
  body: string;
  onSave(title: string, body: string): Promise<void>;
  onCancel(): void;
}) {
  const t = useT();
  const [titleDraft, setTitleDraft] = useState(title ?? "");
  const [b, setB] = useState(body);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (title !== undefined && titleDraft.trim().length < 5) return setError(t("The title needs at least 5 characters."));
    if (!b.trim()) return setError(t("The post can't be empty."));
    setBusy(true);
    setError("");
    try {
      await onSave(titleDraft, b);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="edit-post" onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      {title !== undefined && (
        <label className="field">
          <span>{t("Title")}</span>
          <input className="text-input" value={titleDraft} maxLength={150} onChange={(e) => setTitleDraft(e.target.value)} autoFocus />
        </label>
      )}
      <Composer label={title !== undefined ? t("Post") : t("Edit your reply")} value={b} onChange={setB} rows={6}>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? t("Saving…") : t("Save changes")}</button>
          <button type="button" className="link-btn" onClick={onCancel} disabled={busy}>{t("Cancel")}</button>
        </div>
      </Composer>
    </form>
  );
}
