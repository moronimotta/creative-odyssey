import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Loading, useDocumentTitle } from "../components/Layout";
import { AuthorName, Avatar } from "../components/ForumParts";
import { useAuth } from "../context/AuthContext";
import { msg, useI18n } from "../i18n";
import { categoryName, forum, timeAgo, type Category, type Sort, type Thread } from "../lib/forum";
import { Gk } from "../lib/text";

const SORTS: [Sort, string][] = [["latest", msg("Latest")], ["top", msg("Top")], ["unanswered", msg("Unanswered")]];

/** The Agora's front page: categories, search, sort and the thread list. Filters live in the URL. */
export function Forum() {
  useDocumentTitle("The Agora");
  const { t, plural } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const sort = (params.get("sort") as Sort) || "latest";
  const page = Number(params.get("page")) || 1;

  const [cats, setCats] = useState<{ categories: Category[]; total: number } | null>(null);
  const [list, setList] = useState<{ threads: Thread[]; page: number; pages: number; total: number } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [search, setSearch] = useState(q);
  // Admin moderation mode: tick threads, then delete them together.
  const isAdmin = !!user?.is_admin;
  const [moderating, setModerating] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [reload, setReload] = useState(0);

  const update = (changes: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "" || (k === "sort" && v === "latest") || (k === "page" && v === 1)) next.delete(k);
      else next.set(k, String(v));
    }
    if (!("page" in changes)) next.delete("page"); // any new filter starts at page 1
    setParams(next, { replace: "q" in changes });
  };

  useEffect(() => {
    forum.categories().then(setCats, () => {});
  }, []);

  useEffect(() => {
    let stale = false;
    setError(null);
    forum.threads({ category, q, sort, page }).then(
      (r) => !stale && setList(r),
      (e) => !stale && setError(e)
    );
    return () => {
      stale = true;
    };
  }, [category, q, sort, page, reload]);

  useEffect(() => setSelected(new Set()), [category, q, sort, page]);

  async function deleteSelected() {
    const n = selected.size;
    if (!confirm(n === 1 ? t("Delete 1 thread and all its replies? This can't be undone.") : t("Delete {n} threads and all their replies? This can't be undone.", { n }))) return;
    try {
      await forum.adminDelete({ threads: [...selected] });
      setSelected(new Set());
      setReload((r) => r + 1);
      forum.categories().then(setCats, () => {});
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Search as you type, but wait for a pause.
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => update({ q: search.trim() }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const catById = Object.fromEntries((cats?.categories ?? []).map((c) => [c.id, c]));
  const newLink = user ? `/forum/new${category ? `?category=${category}` : ""}` : "/login?next=%2Fforum%2Fnew";

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>{t("The Agora")}</h1>
          <p className="greek banner-greek"><span lang="grc">ἡ ἀγορά</span> · {t("where travellers gather to talk")}</p>
        </div>
      </section>

      <main className="container forum-layout">
        <aside className="forum-side">
          <Link className="btn btn-primary btn-block" to={newLink}>+ {t("Start a new thread")}</Link>
          <nav className="card" aria-label={t("Forum categories")}>
            <h2>{t("Categories")}</h2>
            <ul className="cat-list">
              <li>
                <button type="button" className={!category ? "active" : ""} onClick={() => update({ category: null })}>
                  <span>{t("All discussions")}</span>
                  <span className="count">{cats?.total ?? ""}</span>
                </button>
              </li>
              {cats?.categories.map((c) => (
                <li key={c.id}>
                  <button type="button" className={category === c.id ? "active" : ""} onClick={() => update({ category: c.id })}>
                    <span><span className="cat-dot" style={{ background: c.color }} />{categoryName(c)}</span>
                    <span className="count">{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="card">
            <h2>{t("Agora rules")}</h2>
            <p className="muted" style={{ margin: 0, fontSize: "1rem" }}>
              {t("Practise")} <span className="greek" lang="grc">ξενία</span>: {t("be a gracious host to newcomers. No question is too small — even Telemachus had to start somewhere.")}
            </p>
          </div>
        </aside>

        <div>
          <div className="forum-toolbar">
            <label className="search">
              <span aria-hidden="true">🔍</span>
              <span className="visually-hidden">{t("Search threads")}</span>
              <input type="search" placeholder={t("Search the Agora…")} value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <div className="tabs" role="group" aria-label={t("Sort threads")}>
              {SORTS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={sort === id} onClick={() => update({ sort: id })}>{t(label)}</button>
              ))}
            </div>
            {isAdmin && (
              <button type="button" className={`btn btn-sm ${moderating ? "btn-gold" : "btn-ghost-dark"}`} aria-pressed={moderating}
                onClick={() => { setModerating((m) => !m); setSelected(new Set()); }}>
                👑 {moderating ? t("Done moderating") : t("Moderate")}
              </button>
            )}
          </div>

          {moderating && list && list.threads.length > 0 && (
            <div className="mod-bar" role="group" aria-label={t("Moderation")}>
              <span>{selected.size ? t("{n} selected", { n: selected.size }) : t("Tick the threads to delete")}</span>
              <button type="button" className="link-btn" onClick={() => setSelected(new Set(list.threads.map((th) => th.id)))}>
                {t("Select all {n} on this page", { n: list.threads.length })}
              </button>
              {selected.size > 0 && (
                <>
                  <button type="button" className="link-btn" onClick={() => setSelected(new Set())}>{t("Clear")}</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={deleteSelected}>{t("Delete selected")}</button>
                </>
              )}
            </div>
          )}

          {error ? (
            <div className="card"><p>{error.message}</p></div>
          ) : !list ? (
            <Loading label={t("Gathering the townsfolk…")} />
          ) : (
            <>
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <ul className="thread-list">
                  {list.threads.map((th) => {
                    const cat = catById[th.category];
                    return (
                      <li className={`thread${th.pinned ? " pinned" : ""}${moderating ? " moderating" : ""}${selected.has(th.id) ? " selected" : ""}`} key={th.id}>
                        {moderating && (
                          <input type="checkbox" className="mod-check" checked={selected.has(th.id)} onChange={() => toggle(th.id)} aria-label={t("Select “{title}”", { title: th.title })} />
                        )}
                        <Avatar author={th.author} />
                        <div>
                          <Link className="thread-title" to={`/forum/${th.id}`}><Gk text={th.title} /></Link>
                          {th.excerpt && <p className="thread-excerpt"><Gk text={th.excerpt} /></p>}
                          <div className="thread-meta">
                            {th.pinned && <span className="tag tag-pinned">{t("Pinned")}</span>}
                            {cat && <span className="tag" style={{ borderColor: cat.color, color: cat.color }}>{categoryName(cat)}</span>}
                            <span>{t("by")} <strong><AuthorName author={th.author} /></strong></span>
                            <span>· {th.reply_count ? t("last reply {when}", { when: timeAgo(th.last_activity_at) }) : timeAgo(th.created_at)}</span>
                          </div>
                        </div>
                        <div className="thread-stats">
                          <div><strong>{th.reply_count}</strong>{th.reply_count === 1 ? t("reply") : t("replies")}</div>
                          <div><strong>{th.libations}</strong>🏺</div>
                          <div><strong>{th.views}</strong>{th.views === 1 ? t("view") : t("views")}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {!list.threads.length && (
                  <div className="forum-empty">
                    {q || category || sort === "unanswered" ? (
                      <p>{t("No threads match.")} <button type="button" className="link-btn" onClick={() => { setSearch(""); setParams({}); }}>{t("Clear the filters")}</button></p>
                    ) : (
                      <>
                        <p className="greek" lang="grc">Σιγή…</p>
                        <p>{t("The Agora is quiet. Be the first to start a conversation!")}</p>
                        <Link className="btn btn-primary" to={newLink}>{t("Start a thread")}</Link>
                      </>
                    )}
                  </div>
                )}
              </div>
              <p className="dict-count">{plural(list.total, "thread", "threads")}</p>

              {list.pages > 1 && (
                <nav className="pagination" aria-label={t("Pages")}>
                  {list.page > 1 && <button type="button" onClick={() => update({ page: list.page - 1 })} aria-label={t("Previous page")}>←</button>}
                  {Array.from({ length: list.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} type="button" aria-current={n === list.page ? "page" : undefined} onClick={() => update({ page: n })}>{n}</button>
                  ))}
                  {list.page < list.pages && <button type="button" onClick={() => update({ page: list.page + 1 })} aria-label={t("Next page")}>→</button>}
                </nav>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
