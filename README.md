# Albi e Manu - Wedding website
The website I used for my wedding!

Static site (HTML, CSS, JavaScript, [Bootstrap](https://getbootstrap.com/)) hosted for free on **GitHub Pages**.
RSVP answers are handled by a free Cloudflare Worker that stores one JSON file per guest
in a private GitHub repository: see [worker/README.md](worker/README.md).

## Struttura

| Pagina | File |
|---|---|
| Home | `index.html` |
| RSVP | `rsvp.html` (+ `static/js/config.js` con l'indirizzo del Worker) |
| Quiz | `quiz.html` |
| Lista nozze | `listanozze.html`, dati in `static/data/gifts.json` |
| Grazie | `thanks.html` |
| Libretto messa | `cerimonia.html` → `static/messa.pdf` |

GitHub Pages serve anche gli indirizzi senza `.html` (`/rsvp`, `/quiz`, `/listanozze`, `/cerimonia`).

- **Foto della gallery:** aggiungi l'immagine in `static/images/photogallery/` e un
  blocco `<button class="wedding-gallery-item">` corrispondente in `index.html`.
- **Aggiungere un oggetto:** inserisci l'immagine in `static/images/listanozze/` e
  aggiungi titolo, costo e percorso immagine in `static/data/gifts.json`.
- **Contributi raccolti:** vengono salvati dal Worker nel repository privato nel
  file `gift-contributions.json` e nella cartella `gift-contributions/`.

## Pubblicazione su GitHub Pages

1. Crea un repository su GitHub e fai push di questa cartella. I file `.env`,
   `credentials/` e `.venv/` sono esclusi dal `.gitignore`.
2. Settings → Pages → Build and deployment → Source: **Deploy from a branch**,
   branch `main`, cartella `/ (root)`.
3. Il sito sarà su `https://<utente>.github.io/<repository>/`. Per un dominio tuo
   usa il campo "Custom domain" nella stessa pagina.
4. Configura gli RSVP seguendo [worker/README.md](worker/README.md).

## Prova in locale

```bash
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>. Aprire i file con doppio clic non basta: la lista
nozze legge il CSV con `fetch`, che non funziona con `file://`.
