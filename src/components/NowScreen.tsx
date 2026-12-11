"use client";

import { Flame, Minus, Plus, WifiOff } from "lucide-react";
import { useState } from "react";

import { clampTemp, formatTemp, MAX_TEMP, MIN_TEMP, STEP } from "@/lib/heating/limits";
import { formatWhen, minuteOfDay, weekdayIndex } from "@/lib/heating/schedule";

import { BigTemp, useCountUp } from "./AnimatedTemp";
import { DayStrip } from "./DayStrip";
import { Dial } from "./Dial";
import type { Heating } from "./useHeating";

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
      <Icon size={22} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

function BoilerStatus({ heating, stale }: { heating: boolean; stale: boolean }) {
  const on = heating && !stale;
  return (
    <div
      className={`flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors duration-700 ${on ? "bg-tone-soft text-tone-ink" : "bg-surface-2 text-muted"}`}
      role="status"
    >
      <Flame size={18} strokeWidth={2.2} className={on ? "flicker" : "opacity-60"} fill={on ? "currentColor" : "none"} fillOpacity={0.25} aria-hidden="true" />
      {stale ? "Ketel onbekend" : on ? "Ketel stookt" : "Ketel uit"}
    </div>
  );
}

export function NowScreen({ heating, now }: { heating: Heating; now: number }) {
  const { state, schedule, stale, target, busy, changeTarget, previewTarget, resumeSchedule } = heating;
  // Na een eigen wijziging springt het grote getal direct mee in plaats van op te tellen.
  const [userTouched, setUserTouched] = useState(false);
  const current = useCountUp(state?.current ?? MIN_TEMP, false);

  if (!state || target == null) {
    return <div className="mx-auto mt-16 aspect-square w-[min(84vw,340px)] animate-pulse rounded-full bg-surface" role="status" aria-label="Laden" />;
  }

  const touch = () => setUserTouched(true);
  const manual = state.mode.kind === "handmatig";
  const date = new Date(now);

  return (
    <div className="flex flex-col lg:grid lg:min-h-[calc(100dvh-11rem)] lg:grid-cols-2 lg:content-center lg:items-center lg:gap-12">
      {stale && (
        <div role="status" className="mx-5 mb-2 flex items-start gap-3 rounded-2xl bg-surface p-4 text-sm shadow-[var(--shadow)] lg:col-span-2 lg:mx-0">
          <WifiOff size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
          <p>
            <span className="font-semibold">Geen verbinding.</span> De verwarming draait gewoon op de thermostaat. Je ziet de laatst bekende waarden.
          </p>
        </div>
      )}

      <section aria-label="Temperatuur" className="relative pt-2">
        <div aria-hidden="true" className="glow pointer-events-none absolute left-1/2 top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2" />
        <Dial
          value={target}
          current={state.current}
          disabled={stale}
          onPreview={(v) => {
            touch();
            previewTarget(v);
          }}
          onCommit={(v) => {
            touch();
            changeTarget(v, { immediate: true });
          }}
        >
          <span className="text-[15px] font-medium text-muted">Gewenst</span>
          <BigTemp value={target} instant={userTouched} />
          <span className="mt-2 text-[15px] text-muted">
            Nu <span className="font-semibold text-fg">{formatTemp(Math.round(current * 10) / 10)}°</span> in huis
          </span>
        </Dial>

        <div className="relative mx-auto -mt-6 flex max-w-[400px] items-center justify-between px-6">
          <StepButton
            dir={-1}
            disabled={stale || target <= MIN_TEMP}
            onClick={() => {
              touch();
              changeTarget(clampTemp(target - STEP));
            }}
          />
          <BoilerStatus heating={state.heating} stale={stale} />
          <StepButton
            dir={1}
            disabled={stale || target >= MAX_TEMP}
            onClick={() => {
              touch();
              changeTarget(clampTemp(target + STEP));
            }}
          />
        </div>
      </section>

      <section aria-labelledby="vandaag" className="mx-5 mt-8 rounded-3xl bg-surface p-5 shadow-[var(--shadow)] lg:mx-0 lg:mt-0 lg:p-6">
        <h2 id="vandaag" className="text-[17px] font-semibold">
          {manual ? `Handmatig op ${formatTemp(target)}°` : "Volgens schema"}
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          {state.mode.kind === "handmatig"
            ? `Tot ${formatWhen(state.mode.until, now)}, daarna weer het schema.`
            : state.next
              ? `Om ${formatWhen(state.next.at, now)} naar ${formatTemp(state.next.temp)}°`
              : "Geen schema ingesteld."}
        </p>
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
        {schedule && (
          <div className="mt-4">
            <DayStrip
              schedule={schedule}
              day={weekdayIndex(date)}
              nowMinute={minuteOfDay(date)}
              override={state.mode.kind === "handmatig" ? { mode: state.mode, target, minutesLeft: (state.mode.until - now) / 60_000 } : undefined}
            />
          </div>
        )}
      </section>
    </div>
  );
}
