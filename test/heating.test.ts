import { describe, expect, it } from "vitest";

import { valueFromAngle } from "@/components/Dial";
import { clampTemp, formatTemp, MAX_TEMP, MIN_TEMP } from "@/lib/heating/limits";
import { copyDay, dayBlocks, defaultSchedule, MAX_POINTS_PER_DAY, nextSwitch, normalizeSchedule, scheduledTemp, suggestPoint, WEEKEND_DAYS } from "@/lib/heating/schedule";
import { simulate } from "@/lib/heating/simulation";

// Dinsdag 8 december 2026, lokale tijd
const at = (h: number, m = 0, day = 8) => new Date(2026, 11, day, h, m).getTime();

describe("grenzen", () => {
  it("houdt de temperatuur tussen 12 en 23 graden", () => {
    expect(clampTemp(5)).toBe(MIN_TEMP);
    expect(clampTemp(30)).toBe(MAX_TEMP);
    expect(clampTemp(Number.NaN)).toBe(MIN_TEMP);
    expect(clampTemp(20.3)).toBe(20.5);
    expect(clampTemp(20.2)).toBe(20);
  });
  it("schrijft met een komma", () => {
    expect(formatTemp(20.5)).toBe("20,5");
    expect(formatTemp(16)).toBe("16,0");
  });
});

describe("schema", () => {
  const s = defaultSchedule();
  it("kiest het juiste blok op een doordeweekse dag", () => {
    expect(scheduledTemp(s, at(7))).toBe(20);
    expect(scheduledTemp(s, at(12))).toBe(18);
    expect(scheduledTemp(s, at(23))).toBe(16);
  });
  it("neemt vroeg in de ochtend de stand van gisteravond", () => {
    expect(scheduledTemp(s, at(3))).toBe(16);
  });
  it("vindt het volgende schakelmoment, ook over middernacht", () => {
    expect(nextSwitch(s, at(12))).toEqual({ at: at(17), temp: 20.5 });
    expect(nextSwitch(s, at(23))).toEqual({ at: at(6, 30, 9), temp: 20 });
  });
  it("maakt blokken die de hele dag beslaan", () => {
    const blocks = dayBlocks(s, 1);
    expect(blocks[0]).toEqual({ from: 0, to: 390, temp: 16 });
    expect(blocks.at(-1)).toEqual({ from: 1350, to: 1440, temp: 16 });
  });
  it("ruimt rare invoer op", () => {
    const n = normalizeSchedule([[{ minute: 600, temp: 40 }, { minute: 60, temp: 5 }]]);
    expect(n).toHaveLength(7);
    expect(n[0]).toEqual([
      { minute: 60, temp: 12 },
      { minute: 600, temp: 23 },
    ]);
  });
});

describe("schema bewerken", () => {
  it("houdt maximaal 6 tijden per dag", () => {
    const veel = Array.from({ length: 9 }, (_, i) => ({ minute: i * 60, temp: 18 }));
    expect(normalizeSchedule([veel])[0]).toHaveLength(MAX_POINTS_PER_DAY);
  });
  it("kopieert een dag naar het weekend zonder de rest te raken", () => {
    const s = defaultSchedule();
    const c = copyDay(s, 0, WEEKEND_DAYS);
    expect(c[5]).toEqual(s[0]);
    expect(c[6]).toEqual(s[0]);
    expect(c[1]).toEqual(s[1]);
    expect(c[5]).not.toBe(s[0]); // echte kopie, geen gedeelde verwijzing
  });
  it("stelt een vrije, logische nieuwe tijd voor", () => {
    expect(suggestPoint([])).toEqual({ minute: 420, temp: 20 });
    // Standaard werkdag: grootste gat is 08:30-17:00, dus 12:45 op de temperatuur die daar al gold.
    expect(suggestPoint(defaultSchedule()[0])).toEqual({ minute: 765, temp: 18 });
    // Eén punt laat op de avond: grootste gat is de ochtend ervoor.
    expect(suggestPoint([{ minute: 1350, temp: 16 }])).toEqual({ minute: 675, temp: 16 });
  });
});

describe("simulatie", () => {
  it("warmt op naar de gewenste temperatuur en blijft daar in de buurt", () => {
    const start = { temp: 16, radiator: 0, heating: false, time: at(6) };
    const later = simulate(start, at(10), () => 20);
    expect(later.temp).toBeGreaterThan(19.5);
    expect(later.temp).toBeLessThan(20.6);
  });
  it("koelt af als de ketel niet hoeft te stoken", () => {
    const start = { temp: 20, radiator: 0, heating: false, time: at(22) };
    const later = simulate(start, at(23), () => 12);
    expect(later.heating).toBe(false);
    expect(later.temp).toBeLessThan(20);
  });
});

describe("draaiknop", () => {
  it("zet hoeken om naar temperaturen", () => {
    expect(valueFromAngle(135)).toBe(MIN_TEMP);
    expect(valueFromAngle(45)).toBe(MAX_TEMP);
    expect(valueFromAngle(270)).toBe(17.5); // bovenaan = midden van het bereik
    expect(valueFromAngle(100)).toBe(MIN_TEMP); // gat onderaan, linkerkant
    expect(valueFromAngle(80)).toBe(MAX_TEMP); // gat onderaan, rechterkant
  });
});
