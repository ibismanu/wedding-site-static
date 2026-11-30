# RSVP: come metterlo online

Il sito è statico (GitHub Pages) e non può salvare dati. Le risposte RSVP passano
da un piccolo **Cloudflare Worker** gratuito, che:

- cerca i nomi in `invitati.json`;
- salva ogni risposta in `rsvp/<nome-cognome>.json`.

Entrambi i file stanno in un **repository GitHub privato**, separato da quello del
sito, così né la lista degli invitati né le risposte sono pubbliche.

Se un invitato risponde di nuovo, il suo file viene sovrascritto: vale sempre
l'ultima risposta, e la cronologia dei commit tiene traccia delle precedenti.

## 1. Repository privato per i dati

1. Su GitHub crea un nuovo repository **privato**, ad esempio `manuealbi-rsvp`,
   spuntando "Add a README" così ha già il branch `main`.
2. Prepara la lista degli invitati. Esporta il foglio come CSV (colonne `Nome`,
   `Cognome`, `Invitato`, `Età Bambino`) e lancia:

   ```bash
   python worker/strumenti/crea_invitati.py invitati.csv > invitati.json
   ```

   In alternativa scrivi `invitati.json` a mano, come elenco di nomi e cognomi:

   ```json
   ["Mario Rossi", "Maria Bianchi"]
   ```

3. Carica `invitati.json` nella radice del repository privato (Add file → Upload
   files). Per aggiungere o togliere invitati in seguito basta modificare questo
   file: il Worker lo rilegge entro un minuto.

## 2. Token GitHub

1. GitHub → Settings → Developer settings → Personal access tokens →
   **Fine-grained tokens** → Generate new token.
2. Repository access: **Only select repositories** → solo `manuealbi-rsvp`.
3. Permissions → Repository permissions → **Contents: Read and write**.
4. Scegli una scadenza che vada oltre la data del matrimonio, poi copia il token.

## 3. Cloudflare Worker

Ti serve un account gratuito su <https://dash.cloudflare.com>.

### Dal pannello web (senza installare nulla)

1. Workers & Pages → Create → Worker. Chiamalo `manuealbi-rsvp` e premi Deploy.
2. "Edit code": sostituisci tutto il contenuto con [src/index.js](src/index.js) e premi Deploy.
3. Settings → Variables and Secrets e aggiungi:
   - `GITHUB_REPO` (Text): `tuo-utente/manuealbi-rsvp`
   - `GITHUB_BRANCH` (Text): `main`
   - `ALLOWED_ORIGIN` (Text): `https://tuo-utente.github.io`. È l'indirizzo del
     sito senza il percorso finale; se usi un dominio tuo, scrivi quello. Per più
     indirizzi separali con una virgola.
   - `GITHUB_TOKEN` (**Secret**): il token del punto 2.
4. Annota l'indirizzo del Worker, ad esempio `https://manuealbi-rsvp.tuo-account.workers.dev`.

### Oppure da terminale

```bash
cd worker
# modifica le [vars] in wrangler.toml
npx wrangler login
npx wrangler secret put GITHUB_TOKEN
npx wrangler deploy
```

Verifica: aprendo `https://<indirizzo-worker>/invitati?q=ma` nel browser deve
comparire qualcosa come `{"names":["Maria Bianchi", ...]}`.

## 4. Collegare il sito

In [../static/js/config.js](../static/js/config.js) imposta l'indirizzo del Worker:

```js
window.RSVP_API_URL = 'https://manuealbi-rsvp.tuo-account.workers.dev';
```

Poi fai commit e push del sito.

## 5. Vedere le risposte

- **Dal browser:** apri il repository privato su GitHub, cartella `rsvp/`. C'è un
  file per invitato, e la lista dei commit mostra le risposte in ordine di arrivo.
  Se attivi le notifiche ("Watch → All activity") ricevi un'email a ogni commit.
- **Riepilogo completo** (presenti, assenti, chi non ha risposto, totali per menù):

  ```bash
  git clone https://github.com/tuo-utente/manuealbi-rsvp.git   # la prima volta
  cd manuealbi-rsvp && git pull
  python /percorso/sito/worker/strumenti/riepilogo_rsvp.py . --csv riepilogo.csv
  ```

  Il file `riepilogo.csv` si apre con Excel, LibreOffice o Google Fogli.

## Limiti del piano gratuito

Cloudflare Workers Free consente 100.000 richieste al giorno, molto più del
necessario. L'API GitHub con un token consente 5.000 richieste all'ora, e ogni
RSVP ne usa circa tre.
