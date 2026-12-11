// Gedeelde types voor alles wat met de verwarming te maken heeft.
// De UI praat alleen met een HeatingProvider; welke er achter zit (simulatie,
// ESP32 via MQTT of Home Assistant) maakt voor de schermen niet uit.

/** Een schakelmoment in het schema: vanaf `minute` (minuten na middernacht) geldt `temp`. */
export type SwitchPoint = { minute: number; temp: number };

/** 7 dagen, maandag = 0 ... zondag = 6. Elke dag gesorteerd op tijd. */
export type WeekSchedule = SwitchPoint[][];

export type HeatingMode =
  | { kind: "schema" }
  /** Handmatig gezet; geldt tot het volgende schakelmoment (zoals de Round zelf ook doet). */
  | { kind: "handmatig"; until: number };

export type HeatingState = {
  /** Gemeten temperatuur in huis (bij de Round). */
  current: number;
  /** Gewenste temperatuur die nu geldt. */
  target: number;
  /** Stookt de ketel op dit moment? */
  heating: boolean;
  mode: HeatingMode;
  /** Volgende wijziging volgens het schema, of null als er geen schema is. */
  next: { at: number; temp: number } | null;
  /** Tijdstip (ms) waarop de gegevens voor het laatst uit huis kwamen. */
  updatedAt: number;
};

export type ProviderKind = "simulatie" | "mqtt" | "homeassistant";

export interface HeatingProvider {
  readonly kind: ProviderKind;
  /** Hoe oud de gegevens mogen zijn voordat de app "Geen verbinding" toont. */
  readonly staleAfterMs: number;
  getState(): Promise<HeatingState>;
  /** Zet de gewenste temperatuur tot het volgende schakelmoment. */
  setTarget(temp: number): Promise<HeatingState>;
  /** Handmatige stand opheffen, terug naar het schema. */
  resumeSchedule(): Promise<HeatingState>;
  getSchedule(): Promise<WeekSchedule>;
  setSchedule(schedule: WeekSchedule): Promise<void>;
  /** Wordt aangeroepen zodra er nieuwe gegevens zijn. Geeft een opruimfunctie terug. */
  subscribe(listener: (state: HeatingState) => void): () => void;
}
