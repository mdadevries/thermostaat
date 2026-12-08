"use client";

import { Flame, Minus, Plus, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { clampTemp, formatTemp, MAX_TEMP, MIN_TEMP, STEP } from "@/lib/heating/limits";
import { formatWhen } from "@/lib/heating/schedule";
import type { WeekSchedule } from "@/lib/heating/types";

import { BigTemp, useCountUp } from "./AnimatedTemp";
import { DayStrip } from "./DayStrip";
import { Dial } from "./Dial";
import type { useHeating } from "./useHeating";

type Heating = ReturnType<typeof useHeating>;

function StepButton({ dir, disabled, onClick }: { dir: -1 | 1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? Minus : Plus;
  return (
    <button
      type="button"
      aria-label={dir < 0 ? "Halve graad lager" : "Halve graad hoger"}
      disabled={disabled}
      onClick={onClick}
      className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-fg shadow-[var(--shadow)] transition active:scale-95 disabled:opacity-35 disabled:active:scale-100"
    >
      <Icon size={22} strokeWidth={2} />
    </button>
  );
}

export function NowScreen({ heating, now, stale }: { heating: Heating; now: number; stale: boolean }) {
  const { state, target, busy, changeTarget, previewTarget, resumeSchedule, provider } = heating;
  const [schedule, setSchedule] = useState<WeekSchedule | null>(null);
  const [userTouched, setUserTouched] = useState(false);

  useEffect(() => {
    provider?.getSchedule().then(setSchedule);
  }, [provider, state?.mode.kind]);

  const current = useCountUp(state?.current ?? MIN_TEMP, false);

  if (!state || target == null) {
    return <div className="mx-auto mt-24 h-[min(84vw,340px)] w-[min(84vw,340px)] animate-pulse rounded-full bg-surface" aria-label="Laden" />;
  }

  const step = (dir: -1 | 1) => {
    setUserTouched(true);
    changeTarget(clampTemp(target + dir * STEP));
  };

  const boiler = state.heating && !stale;
  const manual = state.mode.kind === "handmatig";

  return (
    <div className="flex flex-col">
      {stale && (
        <div role="status" className="mx-5 mb-2 flex items-start gap-3 rounded-2xl bg-surface p-4 text-sm shadow-[var(--shadow)]">
          <WifiOff size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
          <p>
            <span className="font-semibold">Geen verbinding.</span> De verwarming draait gewoon op de thermostaat. Je ziet de laatst bekende waarden.
          </p>
        </div>
      )}

      {/* Hoofdonderdeel: de draaiknop */}
      <section aria-label="Temperatuur" className="relative pt-2">
        <div aria-hidden="true" className="glow pointer-events-none absolute left-1/2 top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2" />
        <Dial
          value={target}
          current={state.current}
          disabled={stale}
          onPreview={(v) => {
            setUserTouched(true);
            previewTarget(v);
          }}
          onCommit={(v) => {
            setUserTouched(true);
            changeTarget(v, { immediate: true });
          }}
        >
          <span className="text-[15px] font-medium text-muted">Gewenst</span>
          <BigTemp value={target} instant={userTouched} />
          <span className="sr-only">Gewenst {formatTemp(target)} graden.</span>
          <span className="mt-2 text-[15px] text-muted">
            Nu <span className="font-semibold text-fg">{formatTemp(Math.round(current * 10) / 10)}°</span> in huis
          </span>
        </Dial>

        <div className="relative -mt-6 flex items-center justify-between px-6">
          <StepButton dir={-1} disabled={stale || target <= MIN_TEMP} onClick={() => step(-1)} />
          <div
            className={`flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors duration-700 ${boiler ? "bg-tone-soft text-tone-ink" : "bg-surface-2 text-muted"}`}
            role="status"
          >
            <Flame size={18} strokeWidth={2.2} className={boiler ? "flicker" : "opacity-60"} fill={boiler ? "currentColor" : "none"} fillOpacity={0.25} aria-hidden="true" />
            {stale ? "Ketel onbekend" : boiler ? "Ketel stookt" : "Ketel uit"}
          </div>
          <StepButton dir={1} disabled={stale || target >= MAX_TEMP} onClick={() => step(1)} />
        </div>
      </section>

      {/* Vandaag */}
      <section aria-labelledby="vandaag" className="mx-5 mt-8 rounded-3xl bg-surface p-5 shadow-[var(--shadow)]">
        <div className="mb-4">
          <div>
            <h2 id="vandaag" className="text-[17px] font-semibold">
              {manual ? `Handmatig op ${formatTemp(target)}°` : "Volgens schema"}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {manual
                ? `Tot ${formatWhen(state.mode.kind === "handmatig" ? state.mode.until : now, now)}, daarna weer het schema.`
                : state.next
                  ? `Om ${formatWhen(state.next.at, now)} naar ${formatTemp(state.next.temp)}°`
                  : "Geen schema ingesteld."}
            </p>
          </div>
          {manual && (
            <button
              type="button"
              onClick={() => {
                setUserTouched(false);
                void resumeSchedule();
              }}
              disabled={stale || busy}
              className="mt-3 h-11 rounded-full bg-surface-2 px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-40"
            >
              Terug naar schema
            </button>
          )}
        </div>
        {schedule && <DayStrip schedule={schedule} now={now} mode={state.mode} target={target} />}
      </section>
    </div>
  );
}
