# Verwarming

Webapp om vanaf je telefoon de verwarming thuis te regelen: temperatuur zetten, weekschema, en later per verdieping.

```
Telefoon ──> Vercel (deze app) ──> MQTT-broker (cloud) ──> ESP32-bordje thuis ──868 MHz──> Round / ketel
```

Nu draait de app nog op een **gesimuleerd huis** (fase 1). Hardware komt later; zie `STATUS.md` en `RESEARCH.md`.

## Op Vercel zetten (± 5 min)

1. <https://vercel.com/new> → importeer `mdadevries/thermostaat` (Root Directory leeg laten).
2. Environment Variables:

| Naam | Waarde |
|---|---|
| `APP_PASSWORD` | Het wachtwoord voor jou en je huisgenoten, minimaal 8 tekens |
| `SESSION_SECRET` | Willekeurig, minimaal 32 tekens. In Terminal: `openssl rand -hex 32` |

3. **Deploy**. Open de link op je iPhone → Deel-knop → **Zet op beginscherm**.

Wachtwoord veranderen? Pas `APP_PASSWORD` aan en klik **Redeploy**: iedereen moet dan opnieuw inloggen.

## Lokaal draaien

```bash
npm install
printf 'APP_PASSWORD=testwachtwoord\nSESSION_SECRET=%s\n' "$(openssl rand -hex 32)" > .env.local
npm run dev
```

Controles: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Opbouw

| Map | Wat |
|---|---|
| `src/lib/heating/types.ts` | De `HeatingProvider`-interface waar alle schermen mee praten |
| `src/lib/heating/mock-provider.ts` | Simulatie in de browser |
| `src/lib/heating/simulation.ts` | Huismodel: opwarmen, afkoelen, ketel aan/uit |
| `src/lib/heating/schedule.ts` | Weekschema-logica |
| `src/components/` | Schermen: `NowScreen`, `Dial` (draaiknop), `DayStrip` (dagbalk) |
| `src/lib/server/` | Login en sessie |
