"use client";

import { dayBlocks, formatMinute, minuteOfDay, weekdayIndex } from "@/lib/heating/schedule";
import { formatTemp } from "@/lib/heating/limits";
import type { HeatingMode, WeekSchedule } from "@/lib/heating/types";

/** Hoe warm een blok kleurt: 15 °C en lager is staalgrijs, 22 °C en hoger volle gloed. */
function fill(temp: number): string {
  const pct = Math.round(Math.min(1, Math.max(0, (temp - 15) / 7)) * 100);
  return `color-mix(in oklab, var(--heat) ${pct}%, var(--cool-soft))`;
}

type Props = { schedule: WeekSchedule; now: number; mode: HeatingMode; target: number };

/** De dag van vandaag als één balk, met een streepje op "nu". */
export function DayStrip({ schedule, now, mode, target }: Props) {
  const date = new Date(now);
  const nowMin = minuteOfDay(date);
  const blocks = dayBlocks(schedule, weekdayIndex(date));
  const pct = (m: number) => `${(m / 1440) * 100}%`;
  const overrideEnd = mode.kind === "handmatig" ? Math.min(1440, nowMin + (mode.until - now) / 60_000) : null;

  return (
    <div>
      <div className="relative h-11 overflow-hidden rounded-xl bg-surface-2">
        {blocks.map((b) => {
          const wide = b.to - b.from >= 150;
          const warm = b.temp >= 20;
          return (
            <div
              key={b.from}
              className="absolute inset-y-0 flex items-center justify-center border-r-2 border-[var(--surface)] last:border-r-0"
              style={{ left: pct(b.from), width: pct(b.to - b.from), background: fill(b.temp) }}
              title={`${formatMinute(b.from)}–${formatMinute(b.to === 1440 ? 0 : b.to)}: ${formatTemp(b.temp)}°`}
            >
              {wide && (
                <span className={`text-[13px] font-semibold ${warm ? "text-white" : "text-fg/70"}`}>{b.temp % 1 ? formatTemp(b.temp) : b.temp}°</span>
              )}
            </div>
          );
        })}
        {overrideEnd != null && overrideEnd > nowMin && (
          <div
            className="absolute inset-y-0 flex items-center justify-center"
            style={{
              left: pct(nowMin),
              width: pct(overrideEnd - nowMin),
              background: `repeating-linear-gradient(135deg, ${fill(target)} 0 6px, color-mix(in oklab, ${fill(target)} 70%, var(--surface)) 6px 12px)`,
            }}
            title={`Handmatig ${formatTemp(target)}°`}
          />
        )}
        <div className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-fg ring-2 ring-[var(--surface)]" style={{ left: pct(nowMin) }} />
      </div>
      <div className="relative mt-2 h-4 text-[11px] font-medium text-muted" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h} className={`absolute ${h === 0 ? "" : h === 24 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: pct(h * 60) }}>
            {String(h).padStart(2, "0")}:00
          </span>
        ))}
      </div>
    </div>
  );
}
