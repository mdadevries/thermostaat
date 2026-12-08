"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { clampTemp } from "@/lib/heating/limits";
import { MockProvider } from "@/lib/heating/mock-provider";
import type { HeatingProvider, HeatingState } from "@/lib/heating/types";

let shared: HeatingProvider | null = null;

/** Eén provider voor de hele app. Later kiezen we hier MQTT of Home Assistant. */
export function getProvider(): HeatingProvider {
  if (!shared) shared = new MockProvider();
  return shared;
}

/** Hoe oud mogen de gegevens zijn voordat we "geen verbinding" tonen. */
export function staleAfterMs(kind: HeatingProvider["kind"]): number {
  // De echte Round stuurt elke paar minuten; de simulatie elke 2 seconden.
  return kind === "simulatie" ? 15_000 : 12 * 60_000;
}

export type Toast = { id: number; text: string; kind: "fout" | "ok" };

export function useHeating() {
  const [provider, setProvider] = useState<HeatingProvider | null>(null);
  const [state, setState] = useState<HeatingState | null>(null);
  const [pendingTarget, setPendingTarget] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const p = getProvider();
    let alive = true;
    p.getState().then((s) => {
      if (!alive) return;
      setProvider(p);
      setState(s);
    });
    const off = p.subscribe((s) => alive && setState(s));
    return () => {
      alive = false;
      off();
    };
  }, []);

  const say = useCallback((text: string, kind: Toast["kind"] = "fout") => {
    setToast({ id: Date.now(), text, kind });
  }, []);

  const commit = useCallback(
    async (value: number) => {
      if (!provider) return;
      try {
        const s = await provider.setTarget(value);
        setState(s);
      } catch {
        say("Dat lukte niet: geen verbinding met het huis. De thermostaat regelt gewoon verder.");
      } finally {
        setPendingTarget(null);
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
      else commitTimer.current = setTimeout(() => void commit(v), 700);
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

  return {
    provider,
    state,
    target: pendingTarget ?? state?.target ?? null,
    busy: pendingTarget != null,
    changeTarget,
    previewTarget,
    resumeSchedule,
    toast,
    dismissToast: () => setToast(null),
    say,
  };
}

/** Tikt elke `ms` milliseconden, voor "x min geleden" en de nu-lijn. */
export function useNow(ms = 5_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
