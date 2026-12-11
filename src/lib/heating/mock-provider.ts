import { clampTemp } from "./limits";
import { defaultSchedule, nextSwitch, normalizeSchedule, scheduledTemp } from "./schedule";
import { boilerShouldRun, simulate, type SimState } from "./simulation";
import type { HeatingProvider, HeatingState, WeekSchedule } from "./types";

// Simulatie die in de browser draait. Bewaart alles in localStorage, zodat het huis
// "doorloopt" als je de app sluit en later weer opent.

const KEY = "thermostaat-simulatie-v1";
const TICK_MS = 2_000;
const LATENCY_MS = 350;

type Stored = {
  sim: SimState;
  schedule: WeekSchedule;
  override: { temp: number; until: number } | null;
  speed: number;
  offline: boolean;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class MockProvider implements HeatingProvider {
  readonly kind = "simulatie" as const;
  /** De simulatie meldt zich elke 2 seconden; de echte Round straks elke paar minuten. */
  readonly staleAfterMs = 15_000;
  private data: Stored;
  private listeners = new Set<(s: HeatingState) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastState: HeatingState | null = null;

  constructor(private now: () => number = Date.now) {
    this.data = this.load();
    this.advance();
  }

  // ------------------------------------------------------------ opslag
  private load(): Stored {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as Stored;
        if (parsed?.sim && Array.isArray(parsed.schedule)) {
          return { ...parsed, schedule: normalizeSchedule(parsed.schedule) };
        }
      }
    } catch {
      // kapotte of geblokkeerde opslag: gewoon opnieuw beginnen
    }
    // Eerste keer: reken een dag terug, zodat het huis meteen een realistische stand heeft.
    const now = this.now();
    return {
      sim: { temp: 17, radiator: 0, heating: false, time: now - 24 * 60 * 60_000 },
      schedule: defaultSchedule(),
      override: null,
      speed: 1,
      offline: false,
    };
  }

  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // privémodus of vol: simulatie werkt dan alleen tijdens deze sessie
    }
  }

  // ------------------------------------------------------------ rekenen
  private targetAt = (t: number): number => {
    const o = this.data.override;
    if (o && t < o.until) return o.temp;
    return scheduledTemp(this.data.schedule, t);
  };

  private advance() {
    const now = this.now();
    this.data.sim = simulate(this.data.sim, now, this.targetAt, this.data.speed);
    if (this.data.override && now >= this.data.override.until) this.data.override = null;
    this.save();
  }

  /** Na een nieuwe gewenste temperatuur reageert de ketel meteen, niet pas bij de volgende minuut. */
  private react() {
    const { sim } = this.data;
    sim.heating = boilerShouldRun(sim.heating, sim.temp, this.targetAt(this.now()));
  }

  private snapshot(): HeatingState {
    const now = this.now();
    const { sim, override, schedule } = this.data;
    const state: HeatingState = {
      current: Math.round(sim.temp * 10) / 10,
      target: this.targetAt(now),
      heating: sim.heating,
      mode: override ? { kind: "handmatig", until: override.until } : { kind: "schema" },
      next: nextSwitch(schedule, now),
      updatedAt: now,
    };
    // Gesimuleerde storing: de laatste gegevens blijven staan en worden steeds ouder.
    if (this.data.offline && this.lastState) return this.lastState;
    this.lastState = state;
    return state;
  }

  private emit() {
    const s = this.snapshot();
    for (const l of this.listeners) l(s);
  }

  private async guard() {
    await wait(LATENCY_MS);
    if (this.data.offline) throw new Error("Geen verbinding met het huis");
  }

  // ------------------------------------------------------------ HeatingProvider
  async getState(): Promise<HeatingState> {
    this.advance();
    return this.snapshot();
  }

  async setTarget(temp: number): Promise<HeatingState> {
    await this.guard();
    this.advance();
    const now = this.now();
    const until = nextSwitch(this.data.schedule, now)?.at ?? now + 24 * 60 * 60_000;
    this.data.override = { temp: clampTemp(temp), until };
    this.react();
    this.save();
    this.emit();
    return this.snapshot();
  }

  async resumeSchedule(): Promise<HeatingState> {
    await this.guard();
    this.data.override = null;
    this.advance();
    this.react();
    this.emit();
    return this.snapshot();
  }

  async getSchedule(): Promise<WeekSchedule> {
    return normalizeSchedule(this.data.schedule);
  }

  async setSchedule(schedule: WeekSchedule): Promise<void> {
    await this.guard();
    this.data.schedule = normalizeSchedule(schedule);
    this.save();
    this.emit();
  }

  subscribe(listener: (s: HeatingState) => void): () => void {
    this.listeners.add(listener);
    if (!this.timer) {
      this.timer = setInterval(() => {
        this.advance();
        this.emit();
      }, TICK_MS);
    }
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size && this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    };
  }

  // ------------------------------------------------------------ alleen voor de simulatie
  get speed() {
    return this.data.speed;
  }
  setSpeed(speed: number) {
    this.advance();
    this.data.speed = speed;
    this.save();
  }
  get offline() {
    return this.data.offline;
  }
  setOffline(offline: boolean) {
    this.data.offline = offline;
    this.save();
    this.emit();
  }
  reset() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    this.lastState = null;
    this.data = this.load();
    this.advance();
    this.emit();
  }
}
