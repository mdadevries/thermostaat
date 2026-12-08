// Een eenvoudig maar geloofwaardig huismodel, zodat de app al "leeft" zonder hardware.
//
//   - Buiten is het december: 3-9 °C, warmst rond 15:00.
//   - Het huis verliest warmte naar buiten (sneller naarmate het binnen warmer is).
//   - Stookt de ketel, dan worden de radiatoren in ±15 min warm; gaat hij uit, dan koelen ze
//     ook weer af. Daardoor loopt de temperatuur na het uitslaan nog even door, net als echt.
//   - De ketel slaat aan/uit met een kleine marge rond de gewenste temperatuur en stookt
//     zachter naarmate het bijna warm genoeg is (moduleren, zoals een OpenTherm-ketel).

export type SimState = {
  /** Binnentemperatuur in °C. */
  temp: number;
  /** Warmte die de radiatoren nu afgeven, in °C per uur. */
  radiator: number;
  heating: boolean;
  /** Tot welk tijdstip (ms) is er gerekend. */
  time: number;
};

const MINUTE = 60_000;
const LOSS_PER_HOUR = 0.09; // deel van het verschil binnen/buiten dat per uur weglekt
const BOILER_POWER = 3; // °C per uur bij volle radiatoren
const RADIATOR_LAG_H = 0.2; // tijdconstante van de radiatoren
const ON_BELOW = 0.2; // ketel aan als het zoveel kouder is dan gewenst
const OFF_ABOVE = 0.05; // ketel uit als het zoveel warmer is dan gewenst

export function outsideTemp(t: number): number {
  const d = new Date(t);
  const hour = d.getHours() + d.getMinutes() / 60;
  return 6 + 3 * Math.sin(((hour - 9) / 24) * 2 * Math.PI);
}

/**
 * Reken het huis door tot `until`, in stapjes van 1 minuut.
 * `targetAt` geeft de gewenste temperatuur op elk moment; `speed` versnelt alleen de natuurkunde
 * (handig om te zien dat het werkt), de klok en het schema lopen gewoon mee met de echte tijd.
 */
export function simulate(state: SimState, until: number, targetAt: (t: number) => number, speed = 1): SimState {
  let { temp, radiator, heating, time } = state;
  // Nooit meer dan 2 dagen terugrekenen; daarna is het begin toch "vergeten".
  if (until - time > 2 * 24 * 60 * MINUTE) time = until - 2 * 24 * 60 * MINUTE;
  // Elke stap is 1 minuut "huistijd"; versneld zijn de stappen in echte tijd dus korter.
  const stepMs = Math.max(5_000, MINUTE / speed);
  while (time + stepMs <= until) {
    time += stepMs;
    const target = targetAt(time);
    heating = boilerShouldRun(heating, temp, target);
    const dtH = (speed * stepMs) / 3_600_000;
    // Moduleren (OpenTherm): dichter bij de gewenste temperatuur stookt de ketel zachter.
    const aim = heating ? BOILER_POWER * Math.min(1, Math.max(0.2, (target + 0.4 - temp) / 0.8)) : 0;
    radiator += (aim - radiator) * Math.min(1, dtH / RADIATOR_LAG_H);
    temp += (radiator - LOSS_PER_HOUR * (temp - outsideTemp(time))) * dtH;
  }
  return { temp, radiator, heating, time };
}

/** Thermostaat-logica met een kleine marge, zodat de ketel niet steeds aan en uit springt. */
export function boilerShouldRun(running: boolean, temp: number, target: number): boolean {
  if (running && temp >= target + OFF_ABOVE) return false;
  if (!running && temp < target - ON_BELOW) return true;
  return running;
}
