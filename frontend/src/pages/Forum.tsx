import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Loading, useDocumentTitle } from "../components/Layout";
import { AuthorName, Avatar } from "../components/ForumParts";
import { useAuth } from "../context/AuthContext";
import { forum, plural, timeAgo, type Category, type Sort, type Thread } from "../lib/forum";
import { Gk } from "../lib/text";

const SORTS: [Sort, string][] = [["latest", "Latest"], ["top", "Top"], ["unanswered", "Unanswered"]];

/** The Agora's front page: categories, search, sort and the thread list. Filters live in the URL. */
export function Forum() {
  useDocumentTitle("The Agora");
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
    if (!confirm(`Delete ${n} ${n === 1 ? "thread" : "threads"} and all their replies? This can't be undone.`)) return;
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
    const t = setTimeout(() => update({ q: search.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const catById = Object.fromEntries((cats?.categories ?? []).map((c) => [c.id, c]));
  const newLink = user ? `/forum/new${category ? `?category=${category}` : ""}` : "/login?next=%2Fforum%2Fnew";

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <h1>The Agora</h1>
          <p className="greek banner-greek" lang="grc">ἡ ἀγορά · where travellers gather to talk</p>
        </div>
      </section>

      <main className="container forum-layout">
        <aside className="forum-side">
          <Link className="btn btn-primary btn-block" to={newLink}>+ Start a new thread</Link>
          <nav className="card" aria-label="Forum categories">
            <h2>Categories</h2>
            <ul className="cat-list">
              <li>
                <button type="button" className={!category ? "active" : ""} onClick={() => update({ category: null })}>
                  <span>All discussions</span>
                  <span className="count">{cats?.total ?? ""}</span>
                </button>
              </li>
              {cats?.categories.map((c) => (
                <li key={c.id}>
                  <button type="button" className={category === c.id ? "active" : ""} onClick={() => update({ category: c.id })}>
                    <span><span className="cat-dot" style={{ background: c.color }} />{c.name}</span>
                    <span className="count">{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="card">
            <h2>Agora rules</h2>
            <p className="muted" style={{ margin: 0, fontSize: "1rem" }}>
              Practise <span className="greek" lang="grc">ξενία</span>: be a gracious host to newcomers. No question is too small — even Telemachus had to start somewhere.
            </p>
          </div>
        </aside>

        <div>
          <div className="forum-toolbar">
            <label className="search">
              <span aria-hidden="true">🔍</span>
              <span className="visually-hidden">Search threads</span>
              <input type="search" placeholder="Search the Agora…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <div className="tabs" role="group" aria-label="Sort threads">
              {SORTS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={sort === id} onClick={() => update({ sort: id })}>{label}</button>
              ))}
            </div>
            {isAdmin && (
              <button type="button" className={`btn btn-sm ${moderating ? "btn-gold" : "btn-ghost-dark"}`} aria-pressed={moderating}
                onClick={() => { setModerating((m) => !m); setSelected(new Set()); }}>
                👑 {moderating ? "Done moderating" : "Moderate"}
              </button>
            )}
          </div>

          {moderating && list && list.threads.length > 0 && (
            <div className="mod-bar" role="group" aria-label="Moderation">
              <span>{selected.size ? `${selected.size} selected` : "Tick the threads to delete"}</span>
              <button type="button" className="link-btn" onClick={() => setSelected(new Set(list.threads.map((t) => t.id)))}>
                Select all {list.threads.length} on this page
              </button>
              {selected.size > 0 && (
                <>
                  <button type="button" className="link-btn" onClick={() => setSelected(new Set())}>Clear</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={deleteSelected}>Delete selected</button>
                </>
              )}
            </div>
          )}

          {error ? (
            <div className="card"><p>{error.message}</p></div>
          ) : !list ? (
            <Loading label="Gathering the townsfolk…" />
          ) : (
            <>
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <ul className="thread-list">
                  {list.threads.map((t) => {
                    const cat = catById[t.category];
                    return (
                      <li className={`thread${t.pinned ? " pinned" : ""}${moderating ? " moderating" : ""}${selected.has(t.id) ? " selected" : ""}`} key={t.id}>
                        {moderating && (
                          <input type="checkbox" className="mod-check" checked={selected.has(t.id)} onChange={() => toggle(t.id)} aria-label={`Select “${t.title}”`} />
                        )}
                        <Avatar author={t.author} />
                        <div>
                          <Link className="thread-title" to={`/forum/${t.id}`}><Gk text={t.title} /></Link>
                          {t.excerpt && <p className="thread-excerpt"><Gk text={t.excerpt} /></p>}
                          <div className="thread-meta">
                            {t.pinned && <span className="tag tag-pinned">Pinned</span>}
                            {cat && <span className="tag" style={{ borderColor: cat.color, color: cat.color }}>{cat.name}</span>}
                            <span>by <strong><AuthorName author={t.author} /></strong></span>
                            <span>· {t.reply_count ? `last reply ${timeAgo(t.last_activity_at)}` : timeAgo(t.created_at)}</span>
                          </div>
                        </div>
                        <div className="thread-stats">
                          <div><strong>{t.reply_count}</strong>{t.reply_count === 1 ? "reply" : "replies"}</div>
                          <div><strong>{t.libations}</strong>🏺</div>
                          <div><strong>{t.views}</strong>views</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {!list.threads.length && (
                  <div className="forum-empty">
                    {q || category || sort === "unanswered" ? (
                      <p>No threads match. <button type="button" className="link-btn" onClick={() => { setSearch(""); setParams({}); }}>Clear the filters</button></p>
                    ) : (
                      <>
                        <p className="greek" lang="grc">Σιγή…</p>
                        <p>The Agora is quiet. Be the first to start a conversation!</p>
                        <Link className="btn btn-primary" to={newLink}>Start a thread</Link>
                      </>
                    )}
                  </div>
                )}
              </div>
              <p className="dict-count">{plural(list.total, "thread")}</p>

              {list.pages > 1 && (
                <nav className="pagination" aria-label="Pages">
                  {list.page > 1 && <button type="button" onClick={() => update({ page: list.page - 1 })} aria-label="Previous page">←</button>}
                  {Array.from({ length: list.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} type="button" aria-current={n === list.page ? "page" : undefined} onClick={() => update({ page: n })}>{n}</button>
                  ))}
                  {list.page < list.pages && <button type="button" onClick={() => update({ page: list.page + 1 })} aria-label="Next page">→</button>}
                </nav>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
