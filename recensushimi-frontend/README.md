# Recensushimi: frontend

Angular 22 (standalone, signals), senza librerie grafiche. Si installa sul telefono come app (PWA).

## Avvio in locale

Serve **Node 22.22.3 o superiore** (oppure 24.15+): controlla con `node -v`.

1. In IntelliJ avvia il backend con `AvvioLocaleH2`.
2. In WebStorm: **File > Open**, scegli la cartella `recensushimi-frontend`.
3. Nel terminale: `npm install`, poi `npm start`.
4. Apri http://localhost:4200 ed entra con `gabriele-locale` o `denise-locale`.

`npm test` esegue i test, `npm run build` prepara la versione di produzione in `dist/`.

## Indirizzo del backend

- `src/environments/environment.development.ts`: in locale, `http://localhost:8080`
- `src/environments/environment.ts`: in produzione, l'indirizzo del servizio su Render

## Struttura

| Cartella | Contenuto |
|---|---|
| `src/app/core` | API, login, elenco in memoria, filtri, foto, risveglio del server. Niente grafica |
| `src/app/shared` | Componenti riusati: card, stelle, confronto dei voti, finestre, foto |
| `src/app/pages` | Una cartella per schermata: login, home, dettaglio, modulo, statistiche, impostazioni |
| `src/styles` | `tokens.css` (colori, font, misure) e `base.css` (bottoni, chip, campi) |

## Per il redesign

Si parte da `src/styles/tokens.css`, poi `base.css`, poi i `.html` e `.css` dei singoli componenti. La cartella `core` e i file `.ts` delle pagine possono restare come sono.

## Vercel

`vercel.json` contiene già comando di build, cartella e regola per gli indirizzi interni. Il dominio assegnato da Vercel va messo nella variabile `APP_CORS_ORIGINI` del backend, senza `/` finale.
