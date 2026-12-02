import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("api retries", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("retries a GET after a network error (cold start), then succeeds", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(json(200, { ok: 1 }));
    vi.stubGlobal("fetch", fetch);
    const p = api("GET", "/api/me");
    await vi.runAllTimersAsync();
    await expect(p).resolves.toEqual({ ok: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("never retries a write", async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetch);
    await expect(api("POST", "/api/forum/threads", {})).rejects.toThrow("Can't reach the server");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("gives up after a few tries with a clear message", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue(new Response("<html>bad gateway</html>", { status: 502 }));
    vi.stubGlobal("fetch", fetch);
    const p = api("GET", "/api/me").catch((e: Error) => e.message);
    await vi.runAllTimersAsync();
    expect(await p).toMatch(/waking up/);
    expect(fetch).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
