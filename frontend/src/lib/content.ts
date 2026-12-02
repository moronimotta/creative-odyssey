import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "./api";
import type { Lesson, Module, ModuleTest } from "./types";

// Lesson data is fetched once per session and kept here, so going back and forth between
// pages renders instantly instead of waiting on the network.
const pending = new Map<string, Promise<unknown>>();
const resolved = new Map<string, unknown>();

function load<T>(file: string): Promise<T> {
  let p = pending.get(file) as Promise<T> | undefined;
  if (!p) {
    p = api<T>("GET", `/api/modules/1/${file}`).then(
      (data) => {
        resolved.set(file, data);
        return data;
      },
      (err) => {
        pending.delete(file);
        throw err;
      }
    );
    pending.set(file, p);
  }
  return p;
}

export const loadModule = () => load<Module>("module.json");
export const loadLesson = (n: number) => load<Lesson>(`lesson-${n}.json`);
export const loadTest = () => load<ModuleTest>("test.json");
export async function loadAllLessons(): Promise<Lesson[]> {
  const mod = await loadModule();
  return Promise.all(mod.lesson_summaries.map((s) => loadLesson(s.n)));
}

/** Forget cached content (on logout). */
export function clearContent() {
  pending.clear();
  resolved.clear();
}

type Loader<T> = { key: string; load: () => Promise<T>; peek: () => T | undefined };

export const sources = {
  module: (): Loader<Module> => ({ key: "module", load: loadModule, peek: () => resolved.get("module.json") as Module | undefined }),
  test: (): Loader<ModuleTest> => ({ key: "test", load: loadTest, peek: () => resolved.get("test.json") as ModuleTest | undefined }),
  allLessons: (): Loader<Lesson[]> => ({
    key: "all",
    load: loadAllLessons,
    peek: () => {
      const mod = resolved.get("module.json") as Module | undefined;
      if (!mod) return undefined;
      const all = mod.lesson_summaries.map((s) => resolved.get(`lesson-${s.n}.json`) as Lesson | undefined);
      return all.every(Boolean) ? (all as Lesson[]) : undefined;
    },
  }),
};

/** Load content, rendering synchronously from cache when it's already there. */
export function useContent<T>(source: Loader<T>): { data?: T; error?: Error } {
  const { sessionExpired } = useAuth();
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>(() => ({ key: source.key, data: source.peek() }));

  useEffect(() => {
    const cached = source.peek();
    if (cached) {
      setState({ key: source.key, data: cached });
      return;
    }
    let cancelled = false;
    source.load().then(
      (data) => !cancelled && setState({ key: source.key, data }),
      (error: Error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) sessionExpired();
        setState({ key: source.key, error });
      }
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.key]);

  return state.key === source.key ? state : { data: source.peek() };
}
