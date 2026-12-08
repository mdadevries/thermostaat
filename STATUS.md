# Status

_Laatst bijgewerkt: 8 december 2026_

## Waar staan we

**Fase 1 (app met simulatie): bezig.** Het hoofdscherm "Nu" werkt met een gesimuleerd huis en wacht op Max' mening over het ontwerp.

| Fase | Status |
|---|---|
| 1. App met simulatie | Hoofdscherm af, wacht op feedback. Schema-scherm nog te bouwen. |
| 2. Hardware kopen | Onderzoek klaar (zie `RESEARCH.md`). Wacht op sticker-check en akkoord route A. |
| 3. Meeluisteren | Nog niet begonnen |
| 4. Overnemen | Nog niet begonnen |
| 5. Per verdieping | Nog niet begonnen |

## Wat er al werkt

- Inloggen met één wachtwoord voor het huis (versleutelde cookie, half jaar geldig).
- Scherm **Nu**: draaiknop (slepen, of − / +, of pijltjestoetsen), groot getal "Gewenst", "Nu … in huis", ketelstatus met kleur (oranje = stookt, blauwgrijs = uit), dagbalk met het schema van vandaag en een streepje op "nu".
- Handmatig zetten geldt tot het volgende schakelmoment, met knop **Terug naar schema** (zoals de Round zelf).
- Melding "Geen verbinding, de verwarming draait gewoon op de thermostaat" als er te lang geen gegevens komen.
- Simulatie: huis warmt op en koelt af (met modulerende ketel en buitentemperatuur), loopt door als de app dicht is. In Instellingen: sneller opwarmen, verbinding laten wegvallen, opnieuw beginnen.
- Licht en donker thema, PWA (op beginscherm te zetten), werkt op 360 px breed.
- Grenzen 12-23 °C, stappen van 0,5 °C. Geen ketelinstellingen in de app.

## Volgende stappen

1. Feedback van Max op het hoofdscherm verwerken.
2. Scherm **Schema**: weekschema als blokken per dag, makkelijk aan te passen.
3. Scherm **Instellingen** afmaken (wat er straks echt in moet).
4. Max: Vercel koppelen (zie README) en de app op zijn iPhone testen.
5. Max: sticker van het witte kastje checken (R8810 of BDR91).

## Beslissingen

| Datum | Besluit | Waarom |
|---|---|---|
| 8 dec 2026 | Eigen repo `mdadevries/thermostaat`, los van Thuis | Eigen login, verwarming los van de muziek-app; zelfde stack en stijl |
| 8 dec 2026 | Next.js 16 + Tailwind 4 + jose, zoals Thuis | Zelfde werkwijze en hosting (Vercel) |
| 8 dec 2026 | Adapterlaag `HeatingProvider` met `MockProvider` | Later wisselen naar MQTT of Home Assistant zonder de schermen te herschrijven |
| 8 dec 2026 | Simulatie draait in de browser (localStorage) | Geen database nodig in fase 1 |
| 8 dec 2026 | Handmatig = tot het volgende schakelmoment | Zelfde gedrag als de Round; huisgenoten hoeven niets nieuws te leren |
| 8 dec 2026 | Lettertype Manrope, lokaal meegeleverd | Rustige vormen en duidelijke cijfers; geen Google Fonts nodig bij het bouwen |
| 8 dec 2026 | Voorkeursroute overnemen: bordje als nep-RFG100 aan de Round (route A) | Enige route die de failsafe-eis haalt; zie `RESEARCH.md` |

## Open punten

- Firmware `ramses_esp` heeft geen TLS voor MQTT; HiveMQ Cloud eist dat. Kleine aanpassing + eigen build nodig (fase 2).
- Route A is nog niet bewezen met ramses_esp; snelle antwoorden aan de Round vragen mogelijk extra firmware (fase 4).
- Weekschema in fase 4 heeft een externe "wekker" nodig (bijv. cron-job.org), want Vercel Hobby plant maar één taak per dag.
