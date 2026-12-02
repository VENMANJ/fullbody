// Opslag: lokale cache + wachtrij die offline overleeft, gesynchroniseerd met Supabase.
// Zonder Supabase-config draait alles lokaal (testmodus).
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const BASE = (SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = SUPABASE_KEY || '';
export const MODE = BASE && KEY ? 'cloud' : 'local';
const COLLS = ['exercises', 'logs', 'body'];

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const empty = () => ({ exercises: {}, logs: {}, body: {} });

let state = Object.assign(empty(), LS.get('fb-cache', {}));
let outbox = LS.get('fb-outbox', {});        // "coll/id" -> {op, coll, id, data, n}
let session = LS.get('fb-session', null);    // {access_token, refresh_token, expires_at, user}
let seq = Date.now();
let flushing = false, retryT = null, lastPull = 0;
const subs = new Set();

const emit = (what) => subs.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });
const saveCache = () => LS.set('fb-cache', state);
const saveOutbox = () => LS.set('fb-outbox', outbox);
const status = (msg, err) => { store.status = { msg, err: !!err }; emit('status'); };

/* ---------- auth (Supabase GoTrue via fetch) ---------- */
async function authCall(path, body) {
  const r = await fetch(BASE + '/auth/v1/' + path, {
    method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j.msg || j.error_description || j.message || ('fout ' + r.status);
    const e = new Error(m); e.status = r.status; e.code = j.error_code || j.code; throw e;
  }
  return j;
}
function keepSession(j) {
  session = { access_token: j.access_token, refresh_token: j.refresh_token,
    expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: j.user ? { id: j.user.id, email: j.user.email } : session && session.user };
  LS.set('fb-session', session);
}
let refreshing = null;
async function token() {
  if (!session) throw Object.assign(new Error('niet ingelogd'), { auth: true });
  if (session.expires_at * 1000 - Date.now() > 60000) return session.access_token;
  if (!refreshing) {
    refreshing = authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
      .then(keepSession)
      .catch((e) => { if (e.status === 400 || e.status === 401) { session = null; LS.del('fb-session'); emit('auth'); } throw e; })
      .finally(() => { refreshing = null; });
  }
  await refreshing;
  return session.access_token;
}
async function api(path, opts = {}) {
  const t = await token();
  const r = await fetch(BASE + '/rest/v1/' + path, Object.assign({}, opts, {
    headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, opts.headers || {}),
  }));
  if (r.status === 401) { session.expires_at = 0; }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.message || 'fout ' + r.status), { status: r.status }); }
  return r.status === 204 ? null : r.json().catch(() => null);
}

/* ---------- sync ---------- */
function overlayOutbox(st) {
  for (const k in outbox) {
    const o = outbox[k];
    if (o.op === 'del') delete st[o.coll][o.id]; else st[o.coll][o.id] = o.data;
  }
  return st;
}
async function pull() {
  if (MODE !== 'cloud' || !session) return;
  const fresh = empty();
  let from = 0;
  for (;;) {
    const rows = await api('docs?select=coll,id,data&order=coll,id&limit=1000&offset=' + from);
    rows.forEach((r) => { if (fresh[r.coll]) fresh[r.coll][r.id] = r.data; });
    if (rows.length < 1000) break;
    from += 1000;
  }
  state = overlayOutbox(fresh);
  saveCache();
  lastPull = Date.now();
  emit('data');
}
async function flush() {
  if (MODE !== 'cloud') return;
  if (flushing) return;
  const keys = Object.keys(outbox);
  if (!keys.length) { status(''); return; }
  if (!session) { status('Log in om je ' + keys.length + ' wijziging(en) op te slaan.', true); return; }
  flushing = true; clearTimeout(retryT);
  try {
    const snap = keys.map((k) => outbox[k]);
    const puts = snap.filter((o) => o.op === 'put');
    for (let i = 0; i < puts.length; i += 200) {
      const chunk = puts.slice(i, i + 200);
      await api('docs?on_conflict=user_id,coll,id', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(chunk.map((o) => ({ user_id: session.user.id, coll: o.coll, id: o.id, data: o.data, updated_at: new Date().toISOString() }))),
      });
      chunk.forEach((o) => { const k = o.coll + '/' + o.id; if (outbox[k] && outbox[k].n === o.n) delete outbox[k]; });
      saveOutbox();
    }
    for (const o of snap.filter((x) => x.op === 'del')) {
      await api('docs?coll=eq.' + encodeURIComponent(o.coll) + '&id=eq.' + encodeURIComponent(o.id), { method: 'DELETE' });
      const k = o.coll + '/' + o.id; if (outbox[k] && outbox[k].n === o.n) delete outbox[k];
      saveOutbox();
    }
    flushing = false;
    if (Object.keys(outbox).length) return flush();
    status('Opgeslagen');
  } catch (e) {
    flushing = false;
    if (e.auth) { status('Log opnieuw in om op te slaan.', true); return; }
    const n = Object.keys(outbox).length;
    status('Geen verbinding: ' + n + ' wijziging' + (n === 1 ? '' : 'en') + ' wacht' + (n === 1 ? '' : 'en') + ' veilig op dit toestel.', true);
    retryT = setTimeout(flush, 10000);
  }
}
function queue(o) {
  o.n = ++seq;
  if (MODE === 'local') return;
  outbox[o.coll + '/' + o.id] = o;
  saveOutbox();
  status('Opslaan…');
  flush();
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flush());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || MODE !== 'cloud' || !session) return;
    flush();
    if (Date.now() - lastPull > 30000 && !Object.keys(outbox).length) pull().catch(() => {});
  });
}

export const store = {
  mode: MODE,
  status: { msg: '', err: false },
  get data() { return state; },
  get user() { return session && session.user; },
  get pending() { return Object.keys(outbox).length; },
  on(f) { subs.add(f); return () => subs.delete(f); },

  put(coll, id, data) { state[coll][id] = data; saveCache(); queue({ op: 'put', coll, id, data }); emit('data'); },
  del(coll, id) { delete state[coll][id]; saveCache(); queue({ op: 'del', coll, id }); emit('data'); },

  async start() {
    if (MODE === 'local' || !session) return;
    try { await pull(); } catch (e) {
      if (!e.auth) status('Offline: je ziet de laatst bewaarde gegevens. Nieuwe sets worden later opgeslagen.', true);
    }
    flush();
  },
  async signIn(email, password) {
    keepSession(await authCall('token?grant_type=password', { email, password }));
    await pull(); flush(); emit('auth');
  },
  async signUp(email, password) {
    const j = await authCall('signup', { email, password });
    if (j.access_token) { keepSession(j); await pull(); emit('auth'); return 'in'; }
    return 'confirm';
  },
  signOut() {
    session = null; state = empty(); outbox = {};
    ['fb-session', 'fb-cache', 'fb-outbox'].forEach(LS.del);
    emit('auth'); emit('data');
  },
  importAll(obj, { replace = false } = {}) {
    let n = 0;
    COLLS.forEach((c) => {
      const src = obj[c] || {};
      if (replace) Object.keys(state[c]).forEach((id) => { if (!(id in src)) { delete state[c][id]; queueSilent({ op: 'del', coll: c, id }); } });
      for (const id in src) { state[c][id] = src[id]; queueSilent({ op: 'put', coll: c, id, data: src[id] }); n++; }
    });
    saveCache(); saveOutbox(); emit('data');
    if (MODE === 'cloud') { status('Importeren…'); flush(); }
    return n;
  },
  exportAll() { return JSON.parse(JSON.stringify(Object.assign({ app: 'fullbody', version: 1, exported: new Date().toISOString().slice(0, 10) }, state))); },
  retry() { flush(); },
};
function queueSilent(o) { o.n = ++seq; if (MODE === 'cloud') outbox[o.coll + '/' + o.id] = o; }
