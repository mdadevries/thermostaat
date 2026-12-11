import { clampTemp } from "./limits";
import type { SwitchPoint, WeekSchedule } from "./types";

const DAY = 24 * 60 * 60 * 1000;

export const DAY_NAMES = ["Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag", "Zondag"];
export const DAY_SHORT = ["ma", "di", "wo", "do", "vr", "za", "zo"];

/** Net als bij Honeywell: maximaal 6 schakelmomenten per dag. */
export const MAX_POINTS_PER_DAY = 6;

export const WORKDAYS = [0, 1, 2, 3, 4];
export const WEEKEND_DAYS = [5, 6];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const hm = (h: number, m = 0) => h * 60 + m;

const WEEKDAY: SwitchPoint[] = [
  { minute: hm(6, 30), temp: 20 },
  { minute: hm(8, 30), temp: 18 },
  { minute: hm(17), temp: 20.5 },
  { minute: hm(22, 30), temp: 16 },
];
const WEEKEND: SwitchPoint[] = [
  { minute: hm(8), temp: 20 },
  { minute: hm(23), temp: 16 },
];

export function defaultSchedule(): WeekSchedule {
  return [WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKEND, WEEKEND].map((d) => d.map((p) => ({ ...p })));
}

/** Maandag = 0 ... zondag = 6, in lokale tijd. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Tijdstip (ms) van een schakelmoment op de dag `offset` dagen na de dag van `t`. */
function at(t: number, offsetDays: number, minute: number): number {
  const d = new Date(startOfDay(t));
  d.setDate(d.getDate() + offsetDays);
  d.setHours(0, minute, 0, 0);
  return d.getTime();
}

/** Ruimt een schema op: binnen de grenzen, gesorteerd, geen dubbele tijden. */
export function normalizeSchedule(schedule: WeekSchedule): WeekSchedule {
  return Array.from({ length: 7 }, (_, i) => {
    const byMinute = new Map<number, number>();
    for (const p of schedule[i] ?? []) {
      const minute = Math.min(24 * 60 - 1, Math.max(0, Math.round(p.minute)));
      byMinute.set(minute, clampTemp(p.temp));
    }
    return [...byMinute.entries()]
      .sort((a, b) => a[0] - b[0])
      .slice(0, MAX_POINTS_PER_DAY)
      .map(([minute, temp]) => ({ minute, temp }));
  });
}

/** Zet de dag `from` ook op de dagen in `to`. */
export function copyDay(schedule: WeekSchedule, from: number, to: number[]): WeekSchedule {
  const source = schedule[from] ?? [];
  return normalizeSchedule(schedule.map((day, i) => (to.includes(i) ? source.map((p) => ({ ...p })) : day)));
}

/**
 * Een logisch nieuw schakelmoment: midden in het grootste gat van de dag, met de temperatuur
 * die daar al gold. Er verandert dus niets aan de verwarming tot je de nieuwe regel aanpast.
 */
export function suggestPoint(points: SwitchPoint[]): SwitchPoint {
  if (!points.length) return { minute: 7 * 60, temp: 20 };
  const sorted = [...points].sort((a, b) => a.minute - b.minute);
  // Gaten tussen de punten, plus het stuk van het laatste punt tot middernacht.
  let best = { from: sorted.at(-1)!.minute, to: 24 * 60, temp: sorted.at(-1)!.temp };
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = { from: sorted[i].minute, to: sorted[i + 1].minute, temp: sorted[i].temp };
    if (gap.to - gap.from > best.to - best.from) best = gap;
  }
  if (sorted[0].minute > best.to - best.from) best = { from: 0, to: sorted[0].minute, temp: sorted.at(-1)!.temp };
  let minute = Math.round((best.from + best.to) / 2 / 15) * 15;
  const taken = new Set(points.map((p) => p.minute));
  while (taken.has(minute) || minute >= 24 * 60) minute = (minute + 15) % (24 * 60);
  return { minute, temp: best.temp };
}

/** Welke temperatuur geldt volgens het schema op tijdstip t? Zoekt zo nodig terug in de week. */
export function scheduledTemp(schedule: WeekSchedule, t: number, fallback = 16): number {
  const date = new Date(t);
  const day = weekdayIndex(date);
  const minute = minuteOfDay(date);
  for (let back = 0; back < 7; back++) {
    const points = schedule[(day - back + 7) % 7] ?? [];
    for (let i = points.length - 1; i >= 0; i--) {
      if (back > 0 || points[i].minute <= minute) return points[i].temp;
    }
  }
  return fallback;
}

/** Het eerstvolgende schakelmoment na t (binnen een week), of null bij een leeg schema. */
export function nextSwitch(schedule: WeekSchedule, t: number): { at: number; temp: number } | null {
  const day = weekdayIndex(new Date(t));
  for (let ahead = 0; ahead <= 7; ahead++) {
    const points = schedule[(day + ahead) % 7] ?? [];
    for (const p of points) {
      const when = at(t, ahead, p.minute);
      if (when > t) return { at: when, temp: p.temp };
    }
  }
  return null;
}

/** De blokken van één dag (0-1440 min), inclusief wat er van gisteren doorloopt. */
export function dayBlocks(schedule: WeekSchedule, dayIdx: number): { from: number; to: number; temp: number }[] {
  const points = schedule[dayIdx] ?? [];
  // Temperatuur om middernacht = laatste punt van een eerdere dag.
  let startTemp = 16;
  for (let back = 1; back <= 7; back++) {
    const prev = schedule[(dayIdx - back + 7) % 7] ?? [];
    if (prev.length) {
      startTemp = prev[prev.length - 1].temp;
      break;
    }
  }
  const blocks: { from: number; to: number; temp: number }[] = [];
  let from = 0;
  let temp = startTemp;
  for (const p of points) {
    if (p.minute > from) blocks.push({ from, to: p.minute, temp });
    from = p.minute;
    temp = p.temp;
  }
  blocks.push({ from, to: 24 * 60, temp });
  return blocks.filter((b) => b.to > b.from);
}

export function formatClock(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatMinute(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

/** "22:30", of "morgen 06:30", of "za 08:00" als het verder weg is. */
export function formatWhen(t: number, now: number): string {
  const days = Math.round((startOfDay(t) - startOfDay(now)) / DAY);
  const clock = formatClock(t);
  if (days <= 0) return clock;
  if (days === 1) return `morgen ${clock}`;
  return `${DAY_SHORT[weekdayIndex(new Date(t))]} ${clock}`;
}
