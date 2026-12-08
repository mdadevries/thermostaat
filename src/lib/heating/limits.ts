// Grenzen uit de eisen: nooit lager dan 12 °C (vorst), nooit hoger dan 23 °C.
export const MIN_TEMP = 12;
export const MAX_TEMP = 23;
export const STEP = 0.5;

/** Rond af op halve graden en houd binnen de grenzen. Ongeldige invoer wordt de minimumtemperatuur. */
export function clampTemp(value: number): number {
  if (!Number.isFinite(value)) return MIN_TEMP;
  const rounded = Math.round(value / STEP) * STEP;
  return Math.min(MAX_TEMP, Math.max(MIN_TEMP, rounded));
}

/** 20.5 → "20,5" (Nederlandse komma, altijd 1 decimaal). */
export function formatTemp(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

/** Splits voor de grote weergave: 20.5 → ["20", ",5"]. */
export function splitTemp(value: number): [string, string] {
  const [whole, dec] = value.toFixed(1).split(".");
  return [whole, `,${dec}`];
}
