import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { emptyProgress } from "../lib/mastery";
import type { LessonProgress, ProgressData } from "../lib/types";
import { useAuth } from "./AuthContext";

interface ProgressState {
  data: ProgressData;
  loaded: boolean;
  get(id: string): LessonProgress;
  update(id: string, fn: (rec: LessonProgress) => void): void;
  /** Save now (also runs automatically after changes and when the tab is hidden). */
  flush(keepalive?: boolean): Promise<void>;
}

const ProgressContext = createContext<ProgressState | null>(null);

function clone(rec: LessonProgress): LessonProgress {
  return { ...rec, flashSeen: [...rec.flashSeen], ex: { ...rec.ex }, self: { ...rec.self } };
}

/**
 * Progress lives in memory for instant UI, and is saved to the server shortly after each
 * change and whenever the tab is hidden or closed.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<ProgressData>({});
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<ProgressData>({});
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  // Never save until the server copy has loaded: saving a partial copy would overwrite it.
  const canSave = useRef(false);

  useEffect(() => {
    setLoaded(false);
    canSave.current = false;
    ref.current = {};
    setData({});
    if (!user) return;
    let cancelled = false;
    api<{ progress: ProgressData }>("GET", "/api/progress")
      .then((d) => {
        if (cancelled) return;
        ref.current = d.progress ?? {};
        canSave.current = true;
        setData(ref.current);
      })
      .catch(() => {
        /* keep canSave false: work offline this session rather than clobber saved progress */
      })
      .finally(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, [user]);

  const flush = useCallback(
    async (keepalive = false) => {
      window.clearTimeout(timer.current);
      if (!dirty.current || !user || !canSave.current) return;
      dirty.current = false;
      try {
        const res = await fetch("/api/progress", {
          method: "PUT",
          keepalive,
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress: ref.current }),
        });
        if (!res.ok) dirty.current = true;
      } catch {
        dirty.current = true; // retry on the next change or page exit
      }
    },
    [user]
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush(true);
    };
    const onPageHide = () => void flush(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [flush]);

  const get = useCallback((id: string) => data[id] ?? emptyProgress(), [data]);

  const update = useCallback(
    (id: string, fn: (rec: LessonProgress) => void) => {
      const rec = clone(ref.current[id] ?? emptyProgress());
      fn(rec);
      ref.current = { ...ref.current, [id]: rec };
      setData(ref.current);
      dirty.current = true;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), 800);
    },
    [flush]
  );

  const value = useMemo(() => ({ data, loaded, get, update, flush }), [data, loaded, get, update, flush]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressState {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
