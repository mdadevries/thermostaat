"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { clampTemp, formatTemp, MAX_TEMP, MIN_TEMP, STEP } from "@/lib/heating/limits";
import {
  ALL_DAYS,
  copyDay,
  DAY_NAMES,
  DAY_SHORT,
  formatMinute,
  MAX_POINTS_PER_DAY,
  minuteOfDay,
  suggestPoint,
  weekdayIndex,
  WEEKEND_DAYS,
  WORKDAYS,
} from "@/lib/heating/schedule";
import type { SwitchPoint, WeekSchedule } from "@/lib/heating/types";

import { DayStrip } from "./DayStrip";
import { tempColor } from "./tempColor";
import type { Heating } from "./useHeating";

function setDay(schedule: WeekSchedule, day: number, points: SwitchPoint[]): WeekSchedule {
  return schedule.map((d, i) => (i === day ? points : d));
}

function TempStepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const btn = "flex h-11 w-10 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-30";
  return (
    <div className="flex items-center" role="group" aria-label={label}>
      <button type="button" className={btn} aria-label={`${label}: halve graad lager`} disabled={value <= MIN_TEMP} onClick={() => onChange(clampTemp(value - STEP))}>
        <Minus size={18} aria-hidden="true" />
      </button>
      <span className="w-[52px] text-center text-base font-semibold" aria-live="polite">
        {formatTemp(value)}°
      </span>
      <button type="button" className={btn} aria-label={`${label}: halve graad hoger`} disabled={value >= MAX_TEMP} onClick={() => onChange(clampTemp(value + STEP))}>
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Tijd kiezen met twee keuzelijsten (uur en minuut): altijd 24-uurs, op iPhone een draaiwiel. */
function TimeSelect({ minute, onChange, label }: { minute: number; onChange: (m: number) => void; label: string }) {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const minutes = [0, 15, 30, 45].includes(m) ? [0, 15, 30, 45] : [0, 15, 30, 45, m].sort((a, b) => a - b);
  const sel = "appearance-none bg-transparent py-2 text-center text-base font-semibold outline-none";
  return (
    <div role="group" aria-label={label} className="flex h-11 shrink-0 items-center rounded-xl bg-surface-2 px-2 focus-within:ring-2 focus-within:ring-fg">
      <select aria-label="Uur" className={`${sel} w-8`} value={h} onChange={(e) => onChange(Number(e.target.value) * 60 + m)}>
        {Array.from({ length: 24 }, (_, i) => (
          <option key={i} value={i}>
            {String(i).padStart(2, "0")}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="font-semibold">
        :
      </span>
      <select aria-label="Minuten" className={`${sel} w-8`} value={m} onChange={(e) => onChange(h * 60 + Number(e.target.value))}>
        {minutes.map((x) => (
          <option key={x} value={x}>
            {String(x).padStart(2, "0")}
          </option>
        ))}
      </select>
    </div>
  );
}

function DayEditor({ day, points, onChange, onCopy }: { day: number; points: SwitchPoint[]; onChange: (p: SwitchPoint[]) => void; onCopy: (to: number[], label: string) => void }) {
  const setTime = (index: number, minute: number) => {
    // Twee regels op dezelfde tijd kan niet; dan laten we de wijziging liggen.
    if (points.some((p, i) => i !== index && p.minute === minute)) return;
    onChange(points.map((p, i) => (i === index ? { ...p, minute } : p)));
  };

  const others = (label: string, days: number[]) => days.filter((d) => d !== day).length > 0 && { label, days: days.filter((d) => d !== day) };
  const copyTargets = [others("werkdagen", WORKDAYS), others("weekend", WEEKEND_DAYS), others("hele week", ALL_DAYS)].filter(Boolean) as { label: string; days: number[] }[];

  return (
    <section aria-labelledby="dag-titel" className="rounded-3xl bg-surface p-5 shadow-[var(--shadow)] lg:p-6">
      <h2 id="dag-titel" className="text-[17px] font-semibold">
        {DAY_NAMES[day]}
      </h2>
      <p className="mt-0.5 text-sm text-muted">Vanaf elke tijd geldt de temperatuur tot de volgende. Wijzigingen worden meteen bewaard.</p>

      <ul className="mt-4 divide-y divide-line">
        {points.map((p, i) => (
          <li key={i} className="flex items-center gap-2 py-2">
            <span aria-hidden="true" className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: tempColor(p.temp) }} />
            <TimeSelect label={`Vanaf ${formatMinute(p.minute)}`} minute={p.minute} onChange={(m) => setTime(i, m)} />
            <div className="ml-auto">
              <TempStepper label={`Temperatuur vanaf ${formatMinute(p.minute)}`} value={p.temp} onChange={(temp) => onChange(points.map((q, j) => (j === i ? { ...q, temp } : q)))} />
            </div>
            <button
              type="button"
              aria-label={`Tijd ${formatMinute(p.minute)} verwijderen`}
              disabled={points.length <= 1}
              onClick={() => onChange(points.filter((_, j) => j !== i))}
              className="-mr-2 flex h-11 w-10 shrink-0 items-center justify-center rounded-full text-muted transition active:scale-95 disabled:opacity-25"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={points.length >= MAX_POINTS_PER_DAY}
        onClick={() => onChange([...points, suggestPoint(points)])}
        className="mt-2 flex h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-40"
      >
        <Plus size={16} aria-hidden="true" />
        {points.length >= MAX_POINTS_PER_DAY ? `Maximaal ${MAX_POINTS_PER_DAY} tijden per dag` : "Tijd toevoegen"}
      </button>

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-sm font-semibold">Deze dag ook gebruiken voor</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {copyTargets.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => onCopy(t.days, t.label)}
              className="h-10 rounded-full border border-line px-4 text-sm font-semibold transition active:scale-95"
            >
              {t.label[0].toUpperCase() + t.label.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ScheduleScreen({ heating, now }: { heating: Heating; now: number }) {
  const { schedule, saveSchedule } = heating;
  const today = weekdayIndex(new Date(now));
  const [day, setSelected] = useState(today);

  if (!schedule) return <div className="mx-5 mt-4 h-96 animate-pulse rounded-3xl bg-surface lg:mx-0" role="status" aria-label="Laden" />;

  return (
    <div className="space-y-5 px-5 pt-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0 lg:px-0 lg:pt-6">
      <section aria-labelledby="week" className="rounded-3xl bg-surface p-5 shadow-[var(--shadow)] lg:p-6">
        <h2 id="week" className="text-[17px] font-semibold">
          Week
        </h2>
        <p className="mt-0.5 text-sm text-muted">Kies een dag om die aan te passen.</p>
        <ul className="mt-3 space-y-1">
          {ALL_DAYS.map((d) => {
            const active = d === day;
            return (
              <li key={d}>
                <button
                  type="button"
                  onClick={() => setSelected(d)}
                  aria-pressed={active}
                  aria-label={DAY_NAMES[d]}
                  className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors ${active ? "bg-surface-2" : ""}`}
                >
                  <span className={`w-7 shrink-0 text-sm ${d === today ? "font-bold text-fg" : "font-semibold text-muted"}`}>{DAY_SHORT[d]}</span>
                  <span className="flex-1">
                    <DayStrip schedule={schedule} day={d} size="sm" nowMinute={d === today ? minuteOfDay(new Date(now)) : undefined} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex justify-between pl-12 pr-2 text-[11px] font-medium text-muted" aria-hidden="true">
          <span>00:00</span>
          <span>12:00</span>
          <span>24:00</span>
        </div>
      </section>

      <DayEditor
        key={day}
        day={day}
        points={schedule[day] ?? []}
        onChange={(points) => void saveSchedule(setDay(schedule, day, points))}
        onCopy={(to, label) => void saveSchedule(copyDay(schedule, day, to), `${DAY_NAMES[day]} gekopieerd naar ${label}`)}
      />
    </div>
  );
}
