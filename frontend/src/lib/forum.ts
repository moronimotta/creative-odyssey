// Agora (forum) API types and helpers.
import { getLang, msg, translate } from "../i18n";
import { api } from "./api";

export interface Category {
  id: string;
  name: string;
  color: string;
  count: number;
}

export interface Author {
  id: number;
  name: string;
  is_admin?: boolean;
}

export interface Thread {
  id: number;
  category: string;
  title: string;
  excerpt?: string;
  body?: string;
  author: Author;
  pinned: boolean;
  reply_count: number;
  views: number;
  libations: number;
  liked: boolean;
  mine: boolean;
  created_at: string;
  edited_at?: string;
  last_activity_at: string;
}

export interface Reply {
  id: number;
  body: string;
  author: Author;
  libations: number;
  liked: boolean;
  mine: boolean;
  created_at: string;
  edited_at?: string;
}

export type Sort = "latest" | "top" | "unanswered";

export const forum = {
  categories: () => api<{ categories: Category[]; total: number }>("GET", "/api/forum/categories"),
  threads: (p: { category?: string; q?: string; sort?: Sort; page?: number }) => {
    const qs = new URLSearchParams();
    if (p.category) qs.set("category", p.category);
    if (p.q) qs.set("q", p.q);
    if (p.sort && p.sort !== "latest") qs.set("sort", p.sort);
    if (p.page && p.page > 1) qs.set("page", String(p.page));
    const s = qs.toString();
    return api<{ threads: Thread[]; page: number; pages: number; total: number }>("GET", "/api/forum/threads" + (s ? "?" + s : ""));
  },
  thread: (id: number) => api<{ thread: Thread; replies: Reply[] }>("GET", `/api/forum/threads/${id}`),
  create: (b: { category: string; title: string; body: string }) => api<{ thread: Thread }>("POST", "/api/forum/threads", b),
  reply: (id: number, body: string) => api<{ reply: Reply }>("POST", `/api/forum/threads/${id}/replies`, { body }),
  editThread: (id: number, b: { title: string; body: string }) => api<{ thread: Thread }>("PUT", `/api/forum/threads/${id}`, b),
  editReply: (id: number, body: string) => api<{ reply: Reply }>("PUT", `/api/forum/replies/${id}`, { body }),
  deleteThread: (id: number) => api("DELETE", `/api/forum/threads/${id}`),
  deleteReply: (id: number) => api("DELETE", `/api/forum/replies/${id}`),
  /** Admins only: delete selected threads/replies, or (with user_id) everything one person wrote. */
  adminDelete: (b: { threads?: number[]; replies?: number[]; user_id?: number }) =>
    api<{ threads: number; replies: number }>("POST", "/api/forum/admin/delete", b),
  libation: (kind: "t" | "r", id: number) => api<{ liked: boolean; libations: number }>("POST", "/api/forum/libations", { kind, id }),
};

const AVATAR_COLORS = ["#4a1329", "#16304f", "#b4532a", "#66703a", "#6e2240", "#2f4f4f"];
export const avatarColor = (id: number) => AVATAR_COLORS[id % AVATAR_COLORS.length];
// Latin → Greek capital, by sound. Digraphs first: Theo → Θ, Philip → Φ, Christina → Χ, Psyche → Ψ.
const DIGRAPHS: Record<string, string> = { th: "Θ", ph: "Φ", ch: "Χ", kh: "Χ", ps: "Ψ" };
const LATIN_TO_GREEK: Record<string, string> = {
  a: "Α", b: "Β", c: "Κ", d: "Δ", e: "Ε", f: "Φ", g: "Γ", h: "Η", i: "Ι", j: "Ι", k: "Κ", l: "Λ", m: "Μ",
  n: "Ν", o: "Ο", p: "Π", q: "Κ", r: "Ρ", s: "Σ", t: "Τ", u: "Υ", v: "Β", w: "Ω", x: "Ξ", y: "Υ", z: "Ζ",
};

/** The avatar letter: always a Greek capital. "Moroni" → Μ, "Theo" → Θ, "Ágata" → Α, "Ὀδυσσεύς" → Ο. */
export function initial(name: string): string {
  const plain = name.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const first = [...plain][0];
  if (!first) return "Ω";
  if (/\p{Script=Greek}/u.test(first)) return first.toUpperCase();
  return DIGRAPHS[plain.slice(0, 2)] ?? LATIN_TO_GREEK[first] ?? "Ω";
}

const tr = (text: string, vars?: Record<string, string | number>) => translate(getLang(), text, vars);

/** "3 hours ago" / "há 3 horas", "yesterday", "12 Mar 2026" */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return tr("just now");
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? tr("{n} minute ago", { n: m }) : tr("{n} minutes ago", { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? tr("{n} hour ago", { n: h }) : tr("{n} hours ago", { n: h });
  const d = Math.floor(h / 24);
  if (d === 1) return tr("yesterday");
  if (d < 7) return tr("{n} days ago", { n: d });
  return new Date(iso).toLocaleDateString(getLang() === "pt" ? "pt-BR" : "en", { day: "numeric", month: "short", year: "numeric" });
}

// Category names come from the server in English; shown translated by id.
const CATEGORY_NAMES: Record<string, string> = {
  grammar: msg("Grammar questions"),
  translation: msg("Translation help"),
  "module-1": msg("Module 1: The Cyclops"),
  pronunciation: msg("Pronunciation & metre"),
  symposium: msg("The Symposium (off-topic)"),
};
export const categoryName = (c: { id: string; name: string }) => tr(CATEGORY_NAMES[c.id] ?? c.name);

