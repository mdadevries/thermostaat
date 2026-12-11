import { formatTemp } from "@/lib/heating/limits";
import { dayBlocks, formatMinute } from "@/lib/heating/schedule";
import type { HeatingMode, WeekSchedule } from "@/lib/heating/types";

import { shortTemp, tempColor, tempTextClass } from "./tempColor";

type Props = {
  schedule: WeekSchedule;
  day: number;
  /** Alleen bij vandaag: minuut van "nu" voor het streepje, en de handmatige stand. */
  nowMinute?: number;
  override?: { mode: HeatingMode; target: number; minutesLeft: number };
  size?: "lg" | "sm";
  showAxis?: boolean;
};

const pct = (m: number) => `${(m / 1440) * 100}%`;

/** Een dag als balk met blokken per temperatuur. */
export function DayStrip({ schedule, day, nowMinute, override, size = "lg", showAxis = size === "lg" }: Props) {
  const blocks = dayBlocks(schedule, day);
  const overrideEnd = override && override.mode.kind === "handmatig" && nowMinute != null ? Math.min(1440, nowMinute + override.minutesLeft) : null;
  const summary = blocks.map((b) => `vanaf ${formatMinute(b.from)} ${formatTemp(b.temp)} graden`).join(", ");

  return (
    <div>
      <p className="sr-only">{summary}</p>
      <div className={`relative overflow-hidden bg-surface-2 ${size === "lg" ? "h-11 rounded-xl" : "h-7 rounded-lg"}`} aria-hidden="true">
        {blocks.map((b) => (
          <div
            key={b.from}
            className="absolute inset-y-0 flex items-center justify-center border-r-2 border-[var(--surface)] last:border-r-0"
            style={{ left: pct(b.from), width: pct(b.to - b.from), background: tempColor(b.temp) }}
          >
            {b.to - b.from >= (size === "lg" ? 150 : 210) && (
              <span className={`font-semibold ${size === "lg" ? "text-[13px]" : "text-[11px]"} ${tempTextClass(b.temp)}`}>{shortTemp(b.temp)}</span>
            )}
          </div>
        ))}
        {overrideEnd != null && nowMinute != null && overrideEnd > nowMinute && override && (
          <div
            className="absolute inset-y-0"
            style={{
              left: pct(nowMinute),
              width: pct(overrideEnd - nowMinute),
              background: `repeating-linear-gradient(135deg, ${tempColor(override.target)} 0 6px, color-mix(in oklab, ${tempColor(override.target)} 70%, var(--surface)) 6px 12px)`,
            }}
          />
        )}
        {nowMinute != null && (
          <div className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-fg ring-2 ring-[var(--surface)]" style={{ left: pct(nowMinute) }} />
        )}
      </div>
      {showAxis && (
        <div className="relative mt-2 h-4 text-[11px] font-medium text-muted" aria-hidden="true">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h} className={`absolute ${h === 0 ? "" : h === 24 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: pct(h * 60) }}>
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
