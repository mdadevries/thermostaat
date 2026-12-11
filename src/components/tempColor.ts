/**
 * Kleur voor een temperatuur in balken en blokken: 16 °C en lager is koel blauwgrijs,
 * 22 °C en hoger vol oranje. Werkt in licht en donker thema omdat het CSS-variabelen mengt.
 */
export function tempColor(temp: number): string {
  const pct = Math.round(Math.min(1, Math.max(0, (temp - 16) / 6)) * 100);
  return `color-mix(in oklab, var(--block-warm) ${pct}%, var(--block-cool))`;
}

/** Tekst op een blok: donker op oranje (lichte tekst op oranje leest slecht), anders de gewone tekstkleur. */
export function tempTextClass(temp: number): string {
  return temp >= 20 ? "text-[#14181d]" : "text-fg/80";
}

/** 20 → "20°", 20.5 → "20,5°" */
export function shortTemp(temp: number): string {
  return `${temp % 1 ? temp.toFixed(1).replace(".", ",") : temp}°`;
}
