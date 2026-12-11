"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { clampTemp } from "@/lib/heating/limits";
import { MockProvider } from "@/lib/heating/mock-provider";
import { normalizeSchedule } from "@/lib/heating/schedule";
import type { HeatingProvider, HeatingState, WeekSchedule } from "@/lib/heating/types";

let shared: HeatingProvider | null = null;

/** Eén provider voor de hele app. Straks kiezen we hier de echte koppeling (MQTT). */
function getProvider(): HeatingProvider {
  if (!shared) shared = new MockProvider();
  return shared;
}

export type Toast = { id: number; text: string; kind: "fout" | "ok" };

const COMMIT_DELAY_MS = 700;

export function useHeating(now: number) {
  const [provider, setProvider] = useState<HeatingProvider | null>(null);
  const [state, setState] = useState<HeatingState | null>(null);
  const [schedule, setSchedule] = useState<WeekSchedule | null>(null);
  const [pendingTarget, setPendingTarget] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Alleen het antwoord op de laatste opdracht mag de optimistische waarde opruimen.
  const commitSeq = useRef(0);

  useEffect(() => {
    const p = getProvider();
    let alive = true;
    Promise.all([p.getState(), p.getSchedule()]).then(([s, sched]) => {
      if (!alive) return;
      setProvider(p);
      setState(s);
      setSchedule(sched);
    });
    const off = p.subscribe((s) => alive && setState(s));
    return () => {
      alive = false;
      off();
      if (commitTimer.current) clearTimeout(commitTimer.current);
    };
  }, []);

  const say = useCallback((text: string, kind: Toast["kind"] = "fout") => {
    setToast({ id: Date.now(), text, kind });
  }, []);

  const commit = useCallback(
    async (value: number) => {
      if (!provider) return;
      const seq = ++commitSeq.current;
      try {
        const s = await provider.setTarget(value);
        if (seq === commitSeq.current) setState(s);
      } catch {
        if (seq === commitSeq.current) say("Dat lukte niet: geen verbinding met het huis. De thermostaat regelt gewoon verder.");
      } finally {
        if (seq === commitSeq.current) setPendingTarget(null);
      }
    },
    [provider, say],
  );

  /** Direct tonen (optimistisch); versturen na een korte pauze, zodat snel tikken één opdracht wordt. */
  const changeTarget = useCallback(
    (value: number, { immediate = false } = {}) => {
      const v = clampTemp(value);
      setPendingTarget(v);
      if (commitTimer.current) clearTimeout(commitTimer.current);
      if (immediate) void commit(v);
      else commitTimer.current = setTimeout(() => void commit(v), COMMIT_DELAY_MS);
    },
    [commit],
  );

  /** Alleen lokaal bijwerken (tijdens slepen), nog niets versturen. */
  const previewTarget = useCallback((value: number) => {
    if (commitTimer.current) clearTimeout(commitTimer.current);
    setPendingTarget(clampTemp(value));
  }, []);

  const resumeSchedule = useCallback(async () => {
    if (!provider) return;
    try {
      setState(await provider.resumeSchedule());
    } catch {
      say("Dat lukte niet: geen verbinding met het huis.");
    }
  }, [provider, say]);

  /** Schema meteen tonen en op de achtergrond bewaren; lukt dat niet, dan terug naar de oude versie. */
  const saveSchedule = useCallback(
    async (next: WeekSchedule, okText?: string) => {
      if (!provider || !schedule) return;
      const before = schedule;
      const clean = normalizeSchedule(next);
      setSchedule(clean);
      try {
        await provider.setSchedule(clean);
        setState(await provider.getState());
        if (okText) say(okText, "ok");
      } catch {
        setSchedule(before);
        say("Schema niet bewaard: geen verbinding met het huis. Probeer het zo opnieuw.");
      }
    },
    [provider, schedule, say],
  );

  const stale = !!state && !!provider && now - state.updatedAt > provider.staleAfterMs;

  return {
    provider,
    state,
    schedule,
    stale,
    target: pendingTarget ?? state?.target ?? null,
    busy: pendingTarget != null,
    changeTarget,
    previewTarget,
    resumeSchedule,
    saveSchedule,
    toast,
    dismissToast: useCallback(() => setToast(null), []),
    say,
  };
}

export type Heating = ReturnType<typeof useHeating>;

/** Tikt elke `ms` milliseconden, voor "x min geleden" en de nu-lijn. */
export function useNow(ms = 5_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
