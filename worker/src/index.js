/**
 * Cloudflare Worker per gli RSVP del matrimonio.
 *
 * Legge la lista degli invitati da `invitati.json` e salva ogni risposta in
 * `rsvp/<nome-cognome>.json`, entrambi in un repository GitHub PRIVATO.
 *
 * Variabili (wrangler.toml o pannello Cloudflare):
 *   GITHUB_REPO     es. "tuo-utente/manuealbi-rsvp" (repository privato)
 *   GITHUB_BRANCH   es. "main"
 *   ALLOWED_ORIGIN  es. "https://tuo-utente.github.io" (più origini separate da virgola)
 * Segreto:
 *   GITHUB_TOKEN    token "fine-grained" con permesso Contents: Read and write
 *                   solo sul repository privato.
 */

const MENUS = ['Classico', 'Vegetariano', 'Senza glutine', 'Senza lattosio', 'Altro'];
const CHILD_MENUS = [...MENUS, 'Bambino'];
const GUESTS_PATH = 'invitati.json';
const GIFTS_PATH = 'gift-contributions.json';
const GUESTS_CACHE_MS = 60_000;

let guestsCache = { names: null, loadedAt: 0 };

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    try {
      if (request.method === 'GET' && url.pathname === '/invitati') {
        return await searchGuests(url, env, cors);
      }
      if (request.method === 'POST' && url.pathname === '/rsvp') {
        return await saveRsvp(request, env, cors);
      }
      if (request.method === 'GET' && url.pathname === '/gifts') {
        return await getGiftContributions(env, cors);
      }
      if (request.method === 'POST' && url.pathname === '/gifts') {
        return await addGiftContribution(request, env, cors);
      }
      return json({ error: 'Indirizzo non trovato.' }, 404, cors);
    } catch (error) {
      console.error(error);
      return json({ error: 'Non è stato possibile completare la richiesta. Riprova più tardi.' }, 503, cors);
    }
  },
};

async function searchGuests(url, env, cors) {
  const query = (url.searchParams.get('q') || '').trim().slice(0, 60).toLocaleLowerCase('it');
  if (query.length < 2) {
    return json({ names: [] }, 200, cors);
  }
  const guests = await loadGuests(env);
  const names = [...new Set(guests)]
    .filter((name) => name.toLocaleLowerCase('it').startsWith(query))
    .sort((a, b) => a.localeCompare(b, 'it'))
    .slice(0, 10);
  return json({ names }, 200, cors);
}

async function getGiftContributions(env, cors) {
  const file = await getFile(env, GIFTS_PATH);
  if (!file) {
    return json({ contributions: {} }, 200, cors);
  }
  const data = JSON.parse(decodeBase64(file.content));
  return json({ contributions: data && typeof data === 'object' ? data : {} }, 200, cors);
}

async function addGiftContribution(request, env, cors) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Formato della richiesta non valido.' }, 415, cors);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return json({ error: 'Contributo non valido.' }, 400, cors);
  }

  const giftId = typeof payload.giftId === 'string' ? payload.giftId.trim().slice(0, 80) : '';
  const amount = Number(payload.amount);
  const name = typeof payload.name === 'string' ? payload.name.trim().slice(0, 80) : '';
  const wish = typeof payload.wish === 'string' ? payload.wish.trim().slice(0, 500) : '';
  if (!giftId || !Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return json({ error: 'Controlla l’oggetto e l’importo indicato.' }, 400, cors);
  }

  let contributions = {};
  const file = await getFile(env, GIFTS_PATH);
  if (file) {
    const data = JSON.parse(decodeBase64(file.content));
    if (data && typeof data === 'object') contributions = data;
  }
  const current = Number(contributions[giftId]?.amount);
  const wishes = Array.isArray(contributions[giftId]?.wishes)
    ? contributions[giftId].wishes
    : [];
  contributions[giftId] = {
    amount: (Number.isFinite(current) ? current : 0) + amount,
    updatedAt: new Date().toISOString(),
    wishes: wish
      ? [...wishes, {
          name,
          wish,
          registrato_il: new Date().toISOString(),
        }]
      : wishes,
  };

  const record = {
    giftId,
    amount,
    name,
    augurio: wish,
    registrato_il: new Date().toISOString(),
  };
  await writeFile(env, GIFTS_PATH, JSON.stringify(contributions, null, 2) + '\n',
                  `Regalo: ${giftId} +${amount} EUR`);
  await writeFile(env, `gift-contributions/${slugify(giftId)}-${Date.now()}.json`,
                  JSON.stringify(record, null, 2) + '\n',
                  `Contributo regalo: ${giftId}`);
  return json({
    message: 'Grazie! Il tuo contributo è stato registrato.',
    contributions,
  }, 200, cors);
}

async function saveRsvp(request, env, cors) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Formato della richiesta non valido.' }, 415, cors);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return json({ error: 'Risposta non valida.' }, 400, cors);
  }

  let { name, confirmed, has_children: hasChildren, menu, children = [] } = payload;
  if (typeof name !== 'string' || !name.trim() ||
      typeof confirmed !== 'boolean' || typeof hasChildren !== 'boolean') {
    return json({ error: 'Seleziona il tuo nome e indica se sarai presente.' }, 400, cors);
  }
  name = name.trim();

  if (confirmed) {
    if (typeof menu !== 'string' || !MENUS.includes(menu)) {
      return json({ error: 'Seleziona un menù.' }, 400, cors);
    }
    if (!Array.isArray(children) || hasChildren !== (children.length > 0) || children.length > 20) {
      return json({ error: 'I dati dei bambini non sono validi.' }, 400, cors);
    }
    for (const child of children) {
      if (!child || typeof child !== 'object' ||
          !Number.isInteger(child.age) || child.age < 0 || child.age > 17 ||
          typeof child.menu !== 'string' || !CHILD_MENUS.includes(child.menu)) {
        return json({ error: 'Controlla età e menù di ogni bambino.' }, 400, cors);
      }
    }
  } else {
    menu = null;
    children = [];
  }

  const guests = await loadGuests(env, true);
  if (!guests.includes(name)) {
    return json({ error: 'Nome non trovato nella lista degli invitati.' }, 404, cors);
  }

  const cleanChildren = children.map((child) => ({ eta: child.age, menu: child.menu }));
  const record = {
    nome: name,
    confermato: confirmed,
    menu,
    bambini: cleanChildren.filter((child) => child.eta >= 4).length,
    neonati: cleanChildren.filter((child) => child.eta < 4).length,
    dettaglio_bambini: cleanChildren,
    aggiornato_il: new Date().toISOString(),
  };

  await writeFile(env, `rsvp/${slugify(name)}.json`, JSON.stringify(record, null, 2) + '\n',
                  `RSVP: ${name} (${confirmed ? 'presente' : 'assente'})`);
  return json({ message: 'La tua risposta è stata registrata. Grazie!' }, 200, cors);
}

async function loadGuests(env, fresh = false) {
  const now = Date.now();
  if (!fresh && guestsCache.names && now - guestsCache.loadedAt < GUESTS_CACHE_MS) {
    return guestsCache.names;
  }
  const file = await getFile(env, GUESTS_PATH);
  if (!file) {
    throw new Error(`${GUESTS_PATH} non trovato nel repository privato.`);
  }
  const data = JSON.parse(decodeBase64(file.content));
  if (!Array.isArray(data)) {
    throw new Error(`${GUESTS_PATH} deve contenere un elenco di nomi.`);
  }
  const names = data.filter((value) => typeof value === 'string').map((value) => value.trim()).filter(Boolean);
  guestsCache = { names, loadedAt: now };
  return names;
}

async function getFile(env, path) {
  const response = await github(env, `contents/${encodePath(path)}?ref=${encodeURIComponent(branch(env))}`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GitHub GET ${path}: ${response.status} ${await response.text()}`);
  }
  return response.json();
}

async function writeFile(env, path, content, message) {
  // Due tentativi: se la risposta viene inviata due volte di seguito, il secondo
  // salvataggio rilegge lo "sha" aggiornato invece di fallire per conflitto.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await getFile(env, path);
    const response = await github(env, `contents/${encodePath(path)}`, {
      method: 'PUT',
      body: JSON.stringify({
        message,
        content: encodeBase64(content),
        branch: branch(env),
        ...(existing ? { sha: existing.sha } : {}),
      }),
    });
    if (response.ok) {
      return;
    }
    if (response.status !== 409 && response.status !== 422) {
      throw new Error(`GitHub PUT ${path}: ${response.status} ${await response.text()}`);
    }
  }
  throw new Error(`GitHub PUT ${path}: conflitto non risolto`);
}

function github(env, path, init = {}) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
    throw new Error('GITHUB_TOKEN o GITHUB_REPO non configurati.');
  }
  return fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'wedding-rsvp-worker',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
}

function branch(env) {
  return env.GITHUB_BRANCH || 'main';
}

function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function slugify(name) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'invitato';
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function decodeBase64(value) {
  const binary = atob(value.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

function corsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGIN || '*').split(',').map((origin) => origin.trim());
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = allowed.includes('*') ? '*' : (allowed.includes(origin) ? origin : allowed[0]);
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  });
}
