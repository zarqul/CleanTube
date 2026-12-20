# CleanTube

Chrome-utvidelse (Manifest V3) som gjør YouTube renere:

- **Skjuler alle Shorts** – på startsiden, under Abonnementer, i søk, på kanalsider (Shorts-fanen), i forslag, varsler, sidemenyen og «Shorts»-filteret.
- **Åpner Shorts-lenker i vanlig spiller** – `/shorts/ID` blir til `/watch?v=ID`.
- **Fjerner Premium-mas** – «Prøv Premium»-popups, upsell-dialoger, bannere på startsiden og Premium-lenker i menyen. Popups avvises med «Nei takk», og videoen startes igjen hvis popupen pauset den.

Hver funksjon kan slås av og på fra utvidelsens popup.

## Installasjon

1. Åpne `chrome://extensions`.
2. Slå på **Utviklermodus** øverst til høyre.
3. Klikk **Last inn upakket utvidelse** og velg mappen `youtube-ren`.
4. Last inn YouTube-fanene på nytt.

## Filer

| Fil | Innhold |
| --- | --- |
| `youtube-ren/manifest.json` | Oppsett for utvidelsen |
| `youtube-ren/block.css` | CSS-reglene som skjuler Shorts og Premium-elementer |
| `youtube-ren/content.js` | Omdirigering, tekstbaserte treff og lukking av Premium-popups |
| `youtube-ren/popup.html`, `popup.js` | Brytere for innstillingene |

## Når YouTube endrer seg

YouTube bytter jevnlig navn på elementene sine. Dukker Shorts eller Premium-meldinger opp igjen, finn elementet med Chromes utviklerverktøy og legg til en ny regel i `block.css`.
