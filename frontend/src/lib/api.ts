// Same-origin JSON client for the Go API. The session is an HttpOnly cookie, so no token
// handling here: the browser sends it automatically.

import { getLang } from "../i18n";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

// Reads (GET) are retried when the server is briefly unreachable or still starting up
// (a cold start on the host can take a few seconds). Writes are never retried, so nothing is sent twice.
const RETRY_DELAYS_MS = [700, 1800];
const RETRYABLE_STATUS = new Set([502, 503, 504]);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function api<T = unknown>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  let res: Response | null = null;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(path, {
        method,
        credentials: "same-origin",
        // X-Lang: the server answers error messages (and sends emails) in the reader's language.
        headers: method === "GET" ? { "X-Lang": getLang() } : { "Content-Type": "application/json", "X-Lang": getLang() },
        body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
      });
    } catch {
      res = null;
    }
    const retry = method === "GET" && attempt < RETRY_DELAYS_MS.length && (res === null || RETRYABLE_STATUS.has(res.status));
    if (!retry) break;
    await wait(RETRY_DELAYS_MS[attempt]);
  }
  if (res === null) {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty body (204) or an HTML error page */
  }
  if (!res.ok) {
    const msg =
      (data as { error?: string } | null)?.error ??
      (RETRYABLE_STATUS.has(res.status) ? "The server is waking up. Please try again in a moment." : `Request failed (${res.status})`);
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

/** Only allow redirects back to our own routes. */
export function safeNext(next: string | null): string {
  return next && /^\/(?!\/)[\w\-./?=&%#]*$/.test(next) ? next : "/module-1";
}
