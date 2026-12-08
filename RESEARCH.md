# Onderzoek: hardware en overnemen van de verwarming

Uitgezocht op 8 december 2026, vóór het kopen van hardware. Per vraag: kort antwoord, wat het voor ons betekent, en de bron.

> **Samenvatting**
> - Het bordje bestaat kant-en-klaar (ESP32-S3 + CC1101 op 868 MHz, als USB-stick). Geen solderwerk nodig.
> - **Let op:** de standaard firmware praat MQTT zonder versleuteling. HiveMQ Cloud eist versleuteling (TLS). We moeten de firmware dus licht aanpassen (één regel) en zelf bouwen, of een andere broker kiezen. Dat is te doen, maar het is extra werk.
> - **Beste route voor overnemen:** het bordje doet zich voor als een Honeywell **RFG100-internetgateway** en wordt gekoppeld aan de Round. De Round blijft dan de baas over de ketel en krijgt alleen een nieuwe gewenste temperatuur doorgestuurd. Valt het bordje uit, dan regelt de Round gewoon zelf verder. Dat haalt de failsafe-eis.
> - Deze route is nog **niet bewezen** met ramses_esp: de maker van ramses_rf noemt het "mogelijk, maar lastig". Fase 3 (alleen meeluisteren) is daarom een goede, risicoloze eerste test.

---

## 1. Werkt `ramses_esp` op een ESP32-S3 + CC1101 met MQTT via wifi?

**Ja.** `ramses_esp` is een versie van evofw3 voor de ESP32-S3 met een TI CC1101-radio, en heeft naast USB ook een MQTT-koppeling. De maker verkoopt het ook als kant-en-klare USB-stick (ESP32-S3-WROOM-1 + CC1101-module + SMA-antenne).

**Configureren** gaat via de seriële console (USB) met commando's als `wifi ssid ...`, `wifi password ...`, `mqtt broker mqtt://...`, `mqtt user ...`, `mqtt password ...`. Updates kunnen daarna draadloos (`ota start`).

**MQTT-onderwerpen** (`RAMSES/GATEWAY/<gateway-id>/...`):

| Onderwerp | Richting | Inhoud |
|---|---|---|
| `.../rx` | bordje → broker | `{"msg": "<ontvangen bericht>", "ts": "<tijd>"}` |
| `.../tx` | broker → bordje | `{"msg": "<te versturen bericht>"}` |
| `.../cmd/cmd` en `.../cmd/result` | beide | console-commando's op afstand |
| `RAMSES/GATEWAY/<id>` | bordje → broker | `online`, of `offline` als de verbinding wegvalt (last will) |

Dat laatste is handig: de app ziet meteen of het bordje online is.

**Belangrijk probleem: geen TLS.** In de broncode (versie 0.5.3) zet de MQTT-module alleen adres, gebruiker en wachtwoord. Er wordt geen certificatenbundel meegegeven, dus `mqtts://` (poort 8883) zal niet werken. HiveMQ Cloud (gratis) accepteert alleen versleutelde verbindingen. Oplossing: één regel toevoegen (`crt_bundle_attach = esp_crt_bundle_attach`, de OTA-module doet dit al) en de firmware zelf bouwen met GitHub Actions. Onversleuteld via internet is geen optie: dan kan iedereen meelezen en commando's sturen.

**Welk bordje:** de kant-en-klare stick van Indalo-Tech. Zelf bouwen kan ook, maar let op: de firmware gebruikt GPIO 35-40 voor de CC1101, en die pinnen zijn op ESP32-S3-bordjes met octal PSRAM (de "N8R8"/"N16R8"-varianten) al bezet. De CC1101 moet de **868 MHz**-versie zijn (niet 433). Zelf bouwen betekent losse draadjes en een eigen firmwarebuild; dat raad ik af.

Bronnen:
- https://github.com/IndaloTech/ramses_esp (README, broncode `components/ramses-mqtt/ramses-mqtt.c`, `components/cc1101/Kconfig.projbuild`)
- https://github.com/IndaloTech/ramses_esp/wiki/Hardware
- https://github.com/IndaloTech/ramses_esp/wiki/MQTT
- https://github.com/IndaloTech/ramses_esp/wiki/Serial-Interface
- Winkel: https://indalo-tech.onlineweb.shop/

## 2. Hoe nemen we de regeling over?

Drie routes vergeleken:

| Route | Hoe | Failsafe? | Oordeel |
|---|---|---|---|
| **A. Bordje als nep-RFG100 koppelen aan de Round** | De Round kan officieel gekoppeld worden aan een RFG100-internetgateway; daarmee kan de Honeywell-app de temperatuur op afstand zetten. Het bordje doet zich voor als zo'n gateway en stuurt de Round een nieuwe gewenste temperatuur (bericht `2349`, "zone mode"). | **Ja.** De Round blijft de thermostaat én de baas over de ketel. Valt het bordje uit, dan houdt de Round gewoon zijn laatste stand en kun je hem altijd met de hand draaien. | **Aanbevolen** |
| B. Bordje als nieuwe thermostaat koppelen aan de ontvanger | Het bordje wordt de "baas" van de R8810/BDR91; de Round alleen nog meter. | **Nee.** Valt het bordje of internet uit, dan krijgt de ontvanger geen opdrachten meer; waarschijnlijk stopt de ketel dan na een tijdje met stoken. Risico op een koud huis. Ook verliest de Round zijn koppeling met de ketel. | Afgeraden |
| C. Nepberichten "namens de Round" sturen | Zelf `2309`/`30C9` uitzenden met het adres van de Round. | **Nee.** De Round overschrijft het binnen een paar minuten, en twee apparaten met hetzelfde adres geeft onvoorspelbaar gedrag. | Afgeraden |

**Hoe route A werkt (uit pakketlogs):**
```
RQ --- 34:225071 30:258557 --:------ 2349 001 00                           ← Round vraagt gateway: welke stand?
RP --- 30:253184 34:010943 --:------ 2349 013 00064000FFFFFF00110E0507E5   ← gateway: 16,00 °C, met datum/tijd
W  --- 30:253184 34:010943 --:------ 313F 009 006000070E0507E500           ← gateway zet de klok van de Round gelijk
```
(`34:` = Round, `30:` = RFG100. `0640` hex = 1600 = 16,00 °C.)

**Open punten bij route A** (eerlijk):
- Niemand heeft publiek laten zien dat dit met ramses_esp werkt. De maker van ramses_rf antwoordde op precies deze vraag: "Yes - but difficult...".
- Het koppelen (bericht `1FC9`) en het beantwoorden van de vraag van de Round (`RQ 2349`) moeten **binnen een fractie van een seconde**. Een Vercel-app kan dat niet, want die draait alleen als iemand hem opent. Opties: (1) een klein stukje extra firmware op het bordje dat zelf antwoordt met de laatst bekende stand, of (2) eenmalig koppelen met een laptop en daarna alleen nog zelf `W 2349` sturen als je iets verandert. Welke nodig is, merken we pas met de echte Round.
- Voor het **weekschema** moet iets op de schakelmomenten een opdracht sturen. Vercel Hobby mag maar één geplande taak per dag. Oplossing: een gratis externe "wekker" (bijv. cron-job.org) die elke 5 minuten de app aanroept. Geen apparaat thuis nodig.
- Sinds 2025 gebruiken sommige nieuwe Honeywell-apparaten (na een firmware-update) "Ramses-III"-berichten die ramses_rf niet kan lezen. Jouw systeem is waarschijnlijk ouder, maar dat zien we pas in fase 3.

Bronnen:
- Resideo: T87RF direct aan R8810 koppelen kan, en met een RFG100 wordt hij op afstand te bedienen: https://support.resideo.com/s/article/Is-it-possible-to-bind-the-T87RF-thermostat-directly-to-the-R8810-Opentherm-Module-without-using-the-evohome-controller?language=en_US
- Koppelhandleiding (RFG100 ↔ T87RF): https://homecomfort-techlit.resideo.com/emeadocuments/pim%20-%20renamed/wirelessbinding-ig-uk01.pdf
- Vraag + antwoord maker: https://github.com/ramses-rf/ramses_cc/issues/206
- Pakketvoorbeelden RFG100 ↔ Round: broncode https://github.com/ramses-rf/ramses_rf (`src/ramses_rf/protocol/ramses.py`, `payloads/heating.py`)
- Ramses-III-waarschuwing: https://github.com/ramses-rf/ramses_cc (README)

## 3. Verschil tussen R8810 en BDR91?

Voor het **overnemen** maakt het niet uit: bij route A praten we met de Round, niet met het kastje.

Voor wat de app kan **laten zien** wel:

| | R8810 (OpenTherm-brug) | BDR91 (relais) |
|---|---|---|
| Hoe de ketel geregeld wordt | Modulerend: de Round vraagt een aanvoertemperatuur | Alleen aan/uit (TPI) |
| Ketel stookt ja/nee | Ja (`3EF0`, en OpenTherm-status in `3220`) | Ja, relaisstand (`3EF0` / `0008`) |
| Aanvoer-/retourtemperatuur, modulatie, waterdruk | Ja, via OpenTherm-berichten (`3220`) | Nee |
| Werkt met de Round | Ja | Ja |

Je Nefit TopLine ondersteunt OpenTherm, dus een R8810 ligt voor de hand. De sticker bevestigt het.

Bron: https://www.resideo.com/emea/en/products/comfort/thermostats/thermostat-accessories/r8810a1018-opentherm-bridge-r8810a1018, https://github.com/zxdavb/ramses_protocol/wiki/3220:-OpenTherm-Message

## 4. Welke RAMSES II-berichten hebben we nodig?

Opbouw van een bericht: `<soort> --- <van> <naar> --:------ <code> <lengte> <inhoud in hex>`. Soort is `I` (melding), `RQ` (vraag), `RP` (antwoord) of `W` (opdracht). Temperaturen zijn 2 bytes in honderdsten van een graad (`07D0` = 2000 = 20,00 °C; `7FFF` = onbekend).

| Code | Wat | Van wie | Gebruik in de app |
|---|---|---|---|
| `30C9` | Gemeten temperatuur | Round (elke paar minuten) | "Nu 19,8° in huis" |
| `2309` | Gewenste temperatuur | Round | "Gewenst" |
| `2349` | Stand (schema/handmatig + temp + eindtijd) | Round vraagt, gateway antwoordt/zet | Temperatuur zetten (route A) |
| `3EF0` | Stand van de ketel/relais (aan, modulatie) | R8810 of BDR91 | "Ketel stookt" |
| `3220` | OpenTherm-gegevens (aanvoer, druk, status) | R8810 ↔ Round | Extra info (alleen R8810) |
| `22D9` | Gevraagde aanvoertemperatuur | regelaar → R8810 | Extra info |
| `0008` / `3B00` | Warmtevraag / TPI-ritme | Round → BDR91 | "Ketel stookt" bij BDR91 |
| `1FC9` | Koppelen | beide | Eenmalig, route A |
| `313F` | Datum en tijd | gateway → Round | Route A |
| `1060` | Batterijstand | Round | Waarschuwing "batterij bijna leeg" |

Bron: https://github.com/ramses-rf/ramses_protocol/wiki/Decoding-Data-Fields en de parsers in https://github.com/ramses-rf/ramses_rf

## 5. Slimme radiatorknoppen (fase 5)

| | Honeywell HR92 | Zigbee-knoppen (bijv. Sonoff TRVZB) |
|---|---|---|
| Radio | 868 MHz, hetzelfde bordje hoort ze | Zigbee, extra stick/hub nodig |
| Koppelen | Alleen aan een evohome-regelaar. Aan een Round of nep-gateway is niet bedoeld; zelf een regelaar nadoen ondersteunt ramses_rf niet. | Aan een Zigbee-hub |
| Zonder computer thuis | Lastig: iets moet de knoppen hun gewenste temperatuur sturen | Kan met een hub die zelf naar MQTT praat (bijv. Sonoff ZBBridge-Pro met Tasmota), zonder computer |
| Prijs | Duurder per knop | Goedkoper per knop, plus eenmalig een hub |

**Voorlopig oordeel:** Zigbee-knoppen met een zelfstandige Zigbee-naar-MQTT-hub passen beter bij "geen computer die altijd aan staat". HR92 is technisch het mooist, maar vraagt om een evohome-regelaar. We beslissen dit pas in fase 5; het heeft geen invloed op wat je nu koopt.

Bronnen: https://resideo.com/emea/en/products/comfort/radiator-valves-and-thermostats/radiator-thermostats/hr92-radiator-controller-hr92, evohome-installatiehandleiding https://evohome.resideo.com/app/uploads/2022/12/32303494-001_C-EN.pdf

---

## Voorlopige bestellijst (fase 2)

1. **RAMSES_ESP-stick van Indalo-Tech** (ESP32-S3 + CC1101 868 MHz, met antenne): https://indalo-tech.onlineweb.shop/
2. **USB-lader** (5 V, 1 A is genoeg) en een USB-kabel die past. Een oude telefoonlader werkt prima.
3. Verder niets. Geen solderwerk, niets aan 230 V of de ketel.

Pas definitief bestellen na de sticker-check en je akkoord op route A.
