// A Creative Odyssey — shared app code: API client, auth, content, progress, layout.
//
// Accounts, sessions and progress live on the Go server (backend/). The session is an
// HttpOnly cookie, so this code never sees a token; it just calls same-origin /api/*.

// Browser-only preferences (text size). Never used for anything that must persist.
const Store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

const Api = {
  async req(method, path, body) {
    let res;
    try {
      res = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: method === "GET" ? {} : { "Content-Type": "application/json" },
        body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
      });
    } catch {
      throw new Error("Can't reach the server. Check your connection and try again.");
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
      const err = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  },
};

const Auth = {
  _user: null,

  current() {
    return this._user;
  },

  // Called once per page before anything renders.
  async load() {
    try {
      this._user = (await Api.req("GET", "/api/me")).user;
    } catch {
      this._user = null;
    }
    return this._user;
  },

  async signup({ name, email, password }) {
    this._user = (await Api.req("POST", "/api/auth/signup", { name, email, password })).user;
    return this._user;
  },

  async login({ email, password }) {
    this._user = (await Api.req("POST", "/api/auth/login", { email, password })).user;
    return this._user;
  },

  async logout() {
    await Progress.flush();
    try { await Api.req("POST", "/api/auth/logout"); } finally { this._user = null; }
  },

  // Only allow redirects back to our own pages.
  safeNext(next) {
    return next && /^[a-z0-9-]+\.html(\?[^#\s]*)?(#\S*)?$/i.test(next) ? next : "module.html";
  },

  require() {
    if (this.current()) return true;
    const here = location.pathname.split("/").pop() + location.search;
    location.replace("login.html?next=" + encodeURIComponent(here));
    return false;
  },
};

const Content = {
  _cache: {},
  async _get(file) {
    if (!this._cache[file]) {
      this._cache[file] = Api.req("GET", `/api/modules/1/${file}`).catch((err) => {
        if (err.status === 401) Auth.require(); // session expired: back to login
        throw err;
      });
    }
    return this._cache[file];
  },
  module() { return this._get("module.json"); },
  lesson(n) { return this._get(`lesson-${n}.json`); },
  test() { return this._get("test.json"); },
  async allLessons() {
    const m = await this.module();
    return Promise.all(m.lesson_summaries.map((l) => this.lesson(l.n)));
  },
};

// Progress is loaded once per page, changed in memory (so pages stay synchronous), and
// saved to the server shortly after each change, and again when the page is left.
const Progress = {
  _data: {},
  _timer: null,
  _dirty: false,

  async load() {
    if (!Auth.current()) return;
    try {
      this._data = (await Api.req("GET", "/api/progress")).progress || {};
    } catch {
      this._data = {};
    }
  },
  all() {
    return this._data;
  },
  lesson(id) {
    return this._data[id] || { flashSeen: [], ex: {}, self: {}, readingDone: false, visited: false };
  },
  update(id, fn) {
    const rec = this.lesson(id);
    fn(rec);
    this._data[id] = rec;
    this._dirty = true;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), 800);
    document.dispatchEvent(new CustomEvent("progress:change", { detail: { id } }));
    return rec;
  },
  // keepalive lets the save finish even while the page is unloading.
  async flush(keepalive = false) {
    clearTimeout(this._timer);
    if (!this._dirty || !Auth.current()) return;
    this._dirty = false;
    try {
      const res = await fetch("/api/progress", {
        method: "PUT",
        keepalive,
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress: this._data }),
      });
      if (!res.ok) this._dirty = true;
    } catch {
      this._dirty = true; // try again on the next change or page exit
    }
  },
};
addEventListener("pagehide", () => Progress.flush(true));

// Which exercise types are auto-graded (and so count toward the 80% mastery rule).
const AUTO_TYPES = new Set(["match", "mcq", "fill_blank", "label", "parse", "translate_en_gr", "conjugate", "decline", "stem_id"]);
function isAutoGraded(ex) {
  return AUTO_TYPES.has(ex.type) || (ex.type === "translate_gr_en" && ex.mode === "autograde_exact_set");
}

// Mastery checklist for a lesson (§6.7). Returns { items:[{label, done}], mastered, started }.
function masteryFor(lesson, rec = Progress.lesson(lesson.id)) {
  const items = [];
  const core = (lesson.vocab || []).filter((v) => v.freq_tier === "core");
  if (core.length) {
    const seen = core.filter((v) => rec.flashSeen.includes(v.id)).length;
    items.push({ label: `See every core word in flashcards (${seen}/${core.length})`, done: seen === core.length });
  } else if ((lesson.vocab || []).length) {
    const seen = lesson.vocab.filter((v) => rec.flashSeen.includes(v.id)).length;
    items.push({ label: `Go through the names in flashcards (${seen}/${lesson.vocab.length})`, done: seen === lesson.vocab.length });
  }
  if (lesson.reading?.lines?.length) {
    items.push({ label: "Read the passage once with the English hidden", done: !!rec.readingDone });
  }
  (lesson.exercises || []).filter(isAutoGraded).forEach((ex) => {
    const best = rec.ex[ex.id]?.best;
    items.push({
      label: `${ex.title || "Exercise"}: 80% or better${best != null ? ` (best ${Math.round(best * 100)}%)` : ""}`,
      done: best != null && best >= 0.8,
    });
  });
  const started = rec.visited || rec.flashSeen.length > 0 || Object.keys(rec.ex).length > 0;
  return { items, mastered: items.length > 0 && items.every((i) => i.done), started };
}

// ---------- helpers ----------

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Escape text and wrap runs of Greek in <span lang="grc">.
const GREEK_RUN = /[\p{Script=Greek}\p{M}᾽’]+(?:[ ,.·;\-]+[\p{Script=Greek}\p{M}᾽’]+|\([\p{Script=Greek}]+\))*/gu;
function greekify(text) {
  return escapeHTML(text ?? "").replace(GREEK_RUN, (m) => `<span lang="grc" class="greek">${m}</span>`);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function param(name) {
  return new URLSearchParams(location.search).get(name);
}

// ---------- layout ----------

const BRAND_SVG = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="20" r="18.5" fill="none" stroke="#c8a04a" stroke-width="1.5"/>
  <path d="M20 8 L20 26 M20 9 L29 24 L20 24 Z" fill="#c8a04a" stroke="#c8a04a" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M9 27 H31 L27 31 H13 Z" fill="#f5ecd7"/></svg>`;

function renderHeader() {
  const slot = document.getElementById("site-header");
  if (!slot) return;
  const page = document.body.dataset.page;
  const user = Auth.current();
  const link = (href, label, key) =>
    `<li><a href="${href}"${page === key ? ' aria-current="page"' : ""}>${label}</a></li>`;
  const authLinks = user
    ? `<li class="nav-user">Χαῖρε, <strong>${escapeHTML(user.name.split(" ")[0])}</strong></li>
       <li><button type="button" class="btn btn-ghost btn-sm" data-logout>Log out</button></li>`
    : `${link("login.html", "Log in", "login")}
       <li><a class="btn btn-gold btn-sm" href="signup.html">Sign up</a></li>`;
  slot.outerHTML = `
  <header class="site-header">
    <nav class="nav container" aria-label="Main">
      <a class="brand" href="index.html">${BRAND_SVG}
        <span class="brand-name">A Creative Odyssey<small lang="grc">Ὀδύσσεια · learn Greek</small></span></a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="nav-links" aria-label="Menu">☰</button>
      <ul class="nav-links" id="nav-links">
        ${link("index.html", "Home", "home")}
        ${link("module.html", "The Voyage", "voyage")}
        ${link("forum.html", "The Agora", "forum")}
        ${link("index.html#coffee", "☕ Support", "")}
        ${authLinks}
      </ul>
    </nav>
    <div class="meander" aria-hidden="true"></div>
  </header>`;

  document.querySelector("[data-logout]")?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try { await Auth.logout(); } catch { /* the cookie is cleared server-side or expires anyway */ }
    location.href = "index.html";
  });
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function renderFooter() {
  const slot = document.getElementById("site-footer");
  if (!slot) return;
  slot.outerHTML = `
  <footer class="site-footer">
    <div class="meander" aria-hidden="true"></div>
    <div class="container footer-inner">
      <div>
        <p class="footer-quote" lang="grc">ἀρχὴ δέ τοι ἥμισυ παντός</p>
        <p>“The beginning is half of everything.”</p>
      </div>
      <div class="footer-links">
        <a href="index.html">Home</a>
        <a href="module.html">The Voyage</a>
        <a href="forum.html">The Agora</a>
        <a href="index.html#coffee">Support</a>
      </div>
      <p>© ${new Date().getFullYear()} A Creative Odyssey · Course content CC BY-SA 4.0 (proposed)</p>
    </div>
  </footer>`;
}

// Text size control (spec §5.1): stored per browser.
function initTextSize() {
  const sizes = [100, 115, 130, 150, 175, 200];
  let idx = Math.max(0, sizes.indexOf(Store.get("co_text_size", 100)));
  const apply = () => (document.documentElement.style.fontSize = sizes[idx] + "%");
  apply();
  document.querySelectorAll("[data-text-size]").forEach((btn) =>
    btn.addEventListener("click", () => {
      idx = Math.min(sizes.length - 1, Math.max(0, idx + Number(btn.dataset.textSize)));
      Store.set("co_text_size", sizes[idx]);
      apply();
    })
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  await Auth.load();
  if (document.body.dataset.auth === "required" && !Auth.require()) return;
  await Progress.load();
  renderHeader();
  renderFooter();
  initTextSize();

  // Home: coffee tier picker
  const tiers = document.querySelectorAll(".coffee-tiers button");
  tiers.forEach((btn) =>
    btn.addEventListener("click", () => {
      tiers.forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
    })
  );

  // Home: swap the CTA when already signed in
  if (Auth.current()) {
    document.querySelectorAll("[data-cta-start]").forEach((a) => {
      a.href = "module.html";
      a.textContent = "Continue the voyage →";
    });
  }

  // Forum: sort tabs + live filter
  const tabs = document.querySelectorAll(".tabs button");
  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      tabs.forEach((x) => x.setAttribute("aria-pressed", "false"));
      t.setAttribute("aria-pressed", "true");
    })
  );
  const search = document.querySelector("#thread-search");
  search?.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    document.querySelectorAll(".thread").forEach((t) => {
      t.hidden = q && !t.textContent.toLowerCase().includes(q);
    });
  });

  document.dispatchEvent(new Event("app:ready"));
});
