import { store, MODE } from './store.js';
import { parseQuick } from './quick.js';

/* ---------- constanten ---------- */
const ICONS = {
  fiets: '<circle class="m" cx="40" cy="70" r="10"/><path class="m" d="M30 82h50M78 82l-8-40h12M46 56l26 0"/><circle class="h" cx="58" cy="18" r="7"/><path class="p" d="M56 26 46 52M48 34l22 8M46 52l12 6-4 14M46 52l-4 14"/>',
  beenpers: '<path class="m" d="M14 78 52 78 20 52M88 14l14 22"/><circle class="h" cx="24" cy="44" r="7"/><path class="p" d="M28 52 46 72M46 72l20-22 18 4M46 72l14-6 22-8"/><path class="wl" d="M84 46l14-12"/>',
  chest: '<path class="m" d="M30 20v52M30 72h30M20 82h50"/><circle class="h" cx="40" cy="22" r="7"/><path class="p" d="M40 30v28h16v18M40 40h28"/><path class="wl" d="M70 32v16"/>',
  pulldown: '<path class="m" d="M60 4v14M34 84h52"/><path class="wl" d="M36 18h48"/><circle class="h" cx="60" cy="36" r="7"/><path class="p" d="M60 44v22M40 18l6 22 14 6M80 18l-6 22-14 6M60 66l-14 0v16M60 66l14 0v16"/>',
  row: '<path class="m" d="M66 24v32M20 74h40M30 74v8M54 74v8"/><circle class="h" cx="58" cy="20" r="7"/><path class="p" d="M56 28 46 56M50 38h-12l-6 10M46 56h-18v18"/><path class="wl" d="M28 40v16"/>',
  beencurl: '<path class="m" d="M16 56h70M30 56v24M76 56v24"/><circle class="h" cx="22" cy="44" r="7"/><path class="p" d="M30 48h44M74 48l16-18"/><path class="wl" d="M84 24l12 12"/>',
  beenstrek: '<path class="m" d="M30 20v52M30 72h30M20 82h50"/><circle class="h" cx="38" cy="22" r="7"/><path class="p" d="M38 30v28h20l26-10"/><path class="wl" d="M84 42v14"/>',
  lateral: '<path class="m" d="M40 84h40"/><circle class="h" cx="60" cy="14" r="7"/><path class="p" d="M60 22v30M60 30l-26 6M60 30l26 6M60 52l-8 30M60 52l8 30"/><rect class="w" x="26" y="31" width="10" height="10" rx="2"/><rect class="w" x="84" y="31" width="10" height="10" rx="2"/>',
  biceps: '<path class="m" d="M86 6v78M86 74h-10"/><circle class="h" cx="56" cy="16" r="7"/><path class="p" d="M56 24v30M56 32l-4 18 12-6M56 54l-6 28M56 54l6 28"/><path class="wl" d="M64 44h-14M64 44l22 28"/>',
  pushdown: '<path class="m" d="M86 6v78M86 8l-20 0"/><circle class="h" cx="56" cy="16" r="7"/><path class="p" d="M56 24v30M56 32l-6 12 8 12M56 54l-6 28M56 54l6 28"/><path class="wl" d="M66 8l-6 46M52 56h14"/>',
  hack: '<path class="m" d="M30 84h60M38 84 78 10M70 84 98 70"/><circle class="h" cx="66" cy="26" r="7"/><path class="p" d="M62 34 52 56M52 56l24 4-6 22M60 40l-14 4"/><path class="wl" d="M44 42l10 6"/>',
  core: '<path class="m" d="M10 80h100"/><circle class="h" cx="22" cy="54" r="7"/><path class="p" d="M30 58l70 10M36 60l-4 18h10M100 68v10"/>',
};
const icon = (k) => '<svg viewBox="0 0 120 90" aria-hidden="true">' + (ICONS[k] || ICONS.core) + '</svg>';
const FEEL = { makkelijk: 'Makkelijk', goed: 'Goed', zwaar: 'Zwaar' };
const METRICS = [
  ['weight', 'Gewicht', 'kg'], ['waist', 'Buikomtrek', 'cm'], ['fatPct', 'Vetpercentage', '%'], ['fatKg', 'Vetmassa', 'kg'],
  ['muscleKg', 'Spiermassa', 'kg'], ['waterPct', 'Vocht', '%'], ['visceral', 'Visceraal vet', 'niveau'], ['bmr', 'Basaal metabolisme', 'kcal'],
  ['bmi', 'BMI', ''], ['armCm', 'Bovenarm', 'cm'], ['chestCm', 'Borst', 'cm'], ['shoulderCm', 'Schouders', 'cm'],
];
const WEEK_GOAL = 2, TIME_GOAL = 75, TIME_WARN = 60, PAUSE_DAYS = 10, BODY_DAYS = 28;

/* ---------- hulpjes ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => (n == null || n === '' || isNaN(n) ? '–' : (Math.round(n * 100) / 100).toLocaleString('nl-NL'));
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dnum = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const dshort = (s) => dnum(s).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
const addDays = (s, n) => { const d = dnum(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((dnum(b) - dnum(a)) / 864e5);
const monday = (s) => { const d = dnum(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const weekNo = (s) => { const d = dnum(s), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

/* ---------- toestand ---------- */
const S = { tab: LS.get('fb-tab', 'home'), date: today(), p: null, draft: null, progEx: null, bodyMsg: '', moreMsg: '', quick: null, qtext: '', vars: {}, skip: {}, short: false, loginMsg: '' };
if (!['home', 'prog', 'body', 'more'].includes(S.tab)) S.tab = 'home';
const loadSkip = () => { S.skip = LS.get('fb-skip-' + S.date, {}); S.short = !!LS.get('fb-short-' + S.date, false); };
const keepSkip = () => LS.set('fb-skip-' + S.date, S.skip);
loadSkip();
$('#date').value = S.date;

const D = () => store.data;
const exercises = () => Object.entries(D().exercises).map(([id, d]) => Object.assign({}, d, { id })).filter((x) => x.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
let EX = [];
const strength = () => EX.filter((e) => e.type !== 'cardio');
const prioOf = (e) => (e.prio == null ? 9 : e.prio);
const byPrio = (a, b) => prioOf(a) - prioOf(b) || (a.order || 0) - (b.order || 0);
const altOf = (ex) => (ex && ex.alt ? EX.find((e) => e.id === ex.alt) || null : null);
// Van een paar (lat pulldown / low row) is in de korte training er één verplicht: die van vandaag, anders die het langst geleden is.
function pairPick(pair) {
  const mem = EX.filter((e) => e.pair === pair), on = mem.filter(started);
  if (on.length) return on.sort(byPrio)[0].id;
  const lastD = (e) => { const h = history(e.id, S.date); return h.length ? h[h.length - 1].date : ''; };
  return mem.slice().sort((a, b) => (lastD(a) < lastD(b) ? -1 : lastD(a) > lastD(b) ? 1 : byPrio(a, b)))[0].id;
}
const isMust = (e) => !e.standby && prioOf(e) <= 4 && (!e.pair || pairPick(e.pair) === e.id);
const required = () => (S.short ? EX.filter(isMust) : EX.filter((e) => !e.optional && !e.standby));
const kgTxt = (ex, kg) => (kg === 0 && ex && ex.zeroLabel ? ex.zeroLabel : fmt(kg) + ' kg');

/* ---------- progressie ---------- */
const logOf = (ex, date = S.date) => D().logs[date + '_' + ex.id];
const savedSets = (ex) => { const l = logOf(ex); return (l && Array.isArray(l.sets) && l.sets) || []; };
const workSets = (l) => (l && Array.isArray(l.sets) ? l.sets.filter((s) => !s.rp) : []);
const workKg = (l) => { const w = workSets(l); return w.length ? w[w.length - 1].kg : 0; };
const atWork = (l) => { const w = workKg(l); return workSets(l).filter((s) => s.kg === w); };
const isComplete = (ex, l) => { const at = atWork(l); return at.length >= ex.sets && at.slice(0, ex.sets).every((s) => s.reps >= ex.repHigh); };
const isLow = (ex, l) => atWork(l).some((s) => s.reps < ex.repLow - 2);
const totReps = (ex, l) => atWork(l).slice(0, ex.sets).reduce((a, s) => a + s.reps, 0);
const snap = (ex, k) => { const st = ex.step || 2.5; return Math.max(0, Math.round(Math.round(k / st) * st * 100) / 100); };
const capKg = (ex, k) => (ex.maxKg ? Math.min(k, ex.maxKg) : k);
const variantOf = (ex, id) => (ex.variants || []).find((v) => v.id === id) || null;
const vName = (ex, id) => (id ? (variantOf(ex, id) || { name: id }).name : 'Normaal');

function history(exId, before, variant) {
  return Object.values(D().logs)
    .filter((l) => l.ex === exId && workSets(l).length && (!before || l.date < before) && (variant === undefined || (l.variant || '') === (variant || '')))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}
function currentVariant(ex) {
  if (!ex.variants || !ex.variants.length) return '';
  if (S.vars[ex.id] != null) return S.vars[ex.id];
  const l = logOf(ex); if (l && workSets(l).length) return l.variant || '';
  const h = history(ex.id, S.date); return h.length ? h[h.length - 1].variant || '' : '';
}
// Een variant mag eigen sets/herhalingen hebben (bijv. tempo 3×10–12).
function eff(ex, v) {
  const vo = v ? variantOf(ex, v) : null; if (!vo) return ex;
  const o = Object.assign({}, ex); ['sets', 'repLow', 'repHigh'].forEach((k) => { if (vo[k] != null) o[k] = vo[k]; }); return o;
}
function nextVariant(ex, v) {
  const list = ['', ...(ex.variants || []).map((x) => x.id)];
  const i = list.indexOf(v || '');
  return i >= 0 && i < list.length - 1 ? variantOf(ex, list[i + 1]) : null;
}
function timeTarget(ex, date) {
  const h = history(ex.id, date);
  if (!h.length) return { kg: 0, goal: ex.repLow, reps: ex.sets + ' × ' + ex.repLow + ' s', why: 'Eerste keer: ' + ex.sets + ' × ' + ex.repLow + ' seconden, met goede houding. Liever korter en strak dan lang en doorgezakt.', last: null };
  const last = h[h.length - 1], w = workSets(last), mn = Math.min(...w.map((s) => s.reps)), full = w.length >= ex.sets;
  const goal = full ? Math.min(ex.repHigh || 60, mn + (ex.step || 5)) : mn;
  return { kg: 0, goal, reps: ex.sets + ' × ' + goal + ' s', why: full ? 'Vorige keer ' + ex.sets + ' × minstens ' + mn + ' s: nu ' + (goal - mn) + ' s langer.' : 'Vorige keer niet alle sets gedaan. Zelfde tijd, nu alle ' + ex.sets + ' sets.', last };
}
function target(ex, date, variant) {
  if (ex.type === 'time') return timeTarget(ex, date);
  const v = variant ?? currentVariant(ex);
  ex = eff(ex, v);
  const h = history(ex.id, date, v), range = ex.sets + '×' + ex.repLow + '–' + ex.repHigh, top = ex.sets + '×' + ex.repHigh;
  if (!h.length) {
    if (v) {
      const base = history(ex.id, date, ''), bw = base.length ? workKg(base[base.length - 1]) : null;
      const kg = bw == null ? null : v === 'eenbeen' ? snap(ex, bw / 2) : bw;
      return { kg, reps: range, why: 'Eerste keer ' + vName(ex, v).toLowerCase() + '. ' + ((variantOf(ex, v) || {}).tip || '') + (kg != null ? ' Begin op ' + fmt(kg) + ' kg en stel bij als het te zwaar of te licht is.' : ''), last: null };
    }
    if (ex.startKg != null) return { kg: ex.startKg, reps: range, why: ex.startWhy || 'Eerste keer: rustig de beweging leren.', last: null };
    return { kg: null, reps: range, why: 'Nog geen gegevens. Zoek een gewicht waarmee je ' + ex.repLow + '–' + ex.repHigh + ' herhalingen haalt met nog 1–2 in de tank.', last: null };
  }
  const last = h[h.length - 1], w = workKg(last), at = atWork(last), prev = h[h.length - 2];
  const gap = daysBetween(last.date, date), atMax = !!ex.maxKg && w >= ex.maxKg;
  if (gap > PAUSE_DAYS) {
    const back = gap > 21 ? snap(ex, w - ex.step) : w;
    return { kg: back, reps: range, pause: gap, why: 'Laatste keer ' + gap + ' dagen geleden. Na een pauze ga je niet omhoog: eerst weer op niveau komen' + (gap > 21 ? ', daarom een stap lichter.' : '.'), last };
  }
  if (isComplete(ex, last)) {
    if (atMax) {
      const nv = nextVariant(ex, v), ax = !nv ? altOf(ex) : null;
      return { kg: w, reps: top, atMax: true, suggest: nv, suggestEx: ax, why: fmt(w) + ' kg is het maximum van het apparaat en je haalt ' + top + (v ? ' (' + vName(ex, v).toLowerCase() + ')' : '') + '. ' + (nv ? 'Volgende stap: ' + nv.name.toLowerCase() + '. ' + nv.tip : ax ? 'Volgende stap: ' + ax.name.toLowerCase() + ' als hoofdoefening voor je benen; ' + ex.name.toLowerCase() + ' daarna als tweede beenoefening met hoge herhalingen.' : 'Houd dit vast: strakke uitvoering, volle diepte.'), last };
    }
    let kg, why;
    if (last.feel === 'makkelijk') { kg = w + ex.bigStep; why = 'Vorige keer alles gehaald en het voelde makkelijk: grote stap omhoog (+' + fmt(ex.bigStep) + ' kg).'; }
    else if (last.feel === 'zwaar') {
      const prevSame = prev && workKg(prev) === w && isComplete(ex, prev);
      if (prevSame) { kg = w + ex.step; why = 'Twee keer op rij alles gehaald op ' + fmt(w) + ' kg, ook al voelde het zwaar: tijd voor een kleine stap (+' + fmt(ex.step) + ' kg).'; }
      else return { kg: w, reps: top, why: 'Vorige keer alles gehaald, maar het was zwaar. Zelfde gewicht, nu met strakke uitvoering. Lukt het weer, dan volgende keer omhoog.', last };
    } else { kg = w + ex.step; why = 'Vorige keer alles gehaald: kleine stap omhoog (+' + fmt(ex.step) + ' kg).' + (last.feel ? '' : ' Je gevoel ontbrak, dus ik kies de voorzichtige stap.'); }
    kg = snap(ex, kg);
    if (capKg(ex, kg) < kg) { kg = ex.maxKg; why += ' Begrensd op het maximum van het apparaat (' + fmt(ex.maxKg) + ' kg).'; }
    return { kg, reps: range, why, last };
  }
  if (atMax) return { kg: w, reps: top, atMax: true, why: 'Je zit op het maximum van het apparaat (' + fmt(ex.maxKg) + ' kg). Verder via herhalingen: werk naar ' + top + '.', last };
  const same = prev && workKg(prev) === w;
  if (same && isLow(ex, last) && isLow(ex, prev)) return { kg: snap(ex, w - ex.step), reps: range, why: 'Twee keer achter elkaar onder ' + (ex.repLow - 2) + ' herhalingen: iets lichter (−' + fmt(ex.step) + ' kg).', last };
  if (same && !isComplete(ex, prev) && totReps(ex, last) <= totReps(ex, prev)) {
    const since = h.find((l) => workKg(l) >= w);
    return { kg: w, reps: top, stuck: true, since: since.date, extraRest: 60, why: 'Twee trainingen op rij niet gehaald op ' + fmt(w) + ' kg (laatst ' + at.map((s) => s.reps).join('-') + '). Zelfde gewicht, maar neem vóór je laatste set een minuut extra rust. De timer telt die er vanzelf bij.', last };
  }
  return { kg: w, reps: top, why: 'Nog niet alles gehaald (' + at.map((s) => s.reps).join('-') + '). Zelfde gewicht; pak in minstens één set een herhaling meer.', last };
}
const unit = (ex) => (ex.type === 'time' ? ' s' : '');
function setsTxt(l, ex) {
  if (ex && ex.type === 'time') return workSets(l).map((s) => s.reps + ' s').join(' · ');
  const g = [];
  workSets(l).forEach((s) => { const k = g.length && g[g.length - 1].kg === s.kg ? g[g.length - 1] : null; k ? k.r.push(s.reps) : g.push({ kg: s.kg, r: [s.reps] }); });
  const rp = l.sets.filter((s) => s.rp).map((s) => s.reps);
  const exx = ex || EX.find((e) => e.id === l.ex);
  return g.map((x) => kgTxt(exx, x.kg) + ': ' + x.r.join('-')).join(' · ') + (rp.length ? ' +' + rp.join('+') + ' rp' : '') + (l.variant ? ' (' + vName(EX.find((e) => e.id === l.ex) || {}, l.variant).toLowerCase() + ')' : '');
}
const trainDates = () => [...new Set(Object.values(D().logs).filter((l) => (Array.isArray(l.sets) && l.sets.length) || l.done).map((l) => l.date))].sort();
const isDone = (ex) => (ex.type === 'cardio' ? !!(logOf(ex) && logOf(ex).done) : workSets(logOf(ex)).length >= ex.sets);
// Gedekt = zelf gedaan, of het alternatief (beenpers ↔ hack squat) is gedaan.
const covered = (ex) => isDone(ex) || (!!altOf(ex) && isDone(altOf(ex)));
const inFlow = (ex) => (S.short ? isMust(ex) || started(ex) : !ex.standby || started(ex));
const needsWork = (ex) => !S.skip[ex.id] && inFlow(ex) && (ex.type === 'cardio' ? !isDone(ex) : started(ex) ? !isDone(ex) || !logOf(ex).feel : !(S.short && covered(ex)));
const groupOf = (ex) => (/superset/i.test(ex.phase || '') ? strength().filter((e) => e.phase === ex.phase) : [ex]);
const cardioMin = (ex) => { const m = /(\d+)\s*min/.exec(ex.detail || ''); return m ? +m[1] : 0; };
const started = (e) => { const l = logOf(e); return !!(l && (l.done || (l.sets && l.sets.length))); };

/* ---------- trainingsduur ---------- */
function startTime(date = S.date) {
  let a = LS.get('fb-start-' + date, null);
  Object.values(D().logs).forEach((l) => { if (l.date === date && Array.isArray(l.sets)) l.sets.forEach((s) => { if (s.t && (!a || s.t < a)) a = s.t; }); });
  return a;
}
function elapsedMin() {
  if (S.date !== today()) return null;
  const a = startTime(); return a ? Math.max(0, Math.floor((Date.now() - a) / 6e4)) : null;
}
function dropCandidate() {
  return EX.filter((e) => e.optional && !e.standby && !isDone(e) && S.skip[e.id] !== 'drop').sort((a, b) => (a.drop || 99) - (b.drop || 99))[0] || null;
}

/* ---------- opslaan ---------- */
function saveLog(ex, mut, date = S.date) {
  const id = date + '_' + ex.id, cur = D().logs[id] || { date, ex: ex.id, sets: [], feel: null };
  const next = JSON.parse(JSON.stringify(cur)); mut(next); next.updated = Date.now();
  if (!next.sets.length && !next.done && !next.feel && !next.note) store.del('logs', id); else store.put('logs', id, next);
}
function status(msg, err) { document.querySelectorAll('.st').forEach((el) => { el.textContent = msg || ''; el.className = 'st' + (err ? ' err' : ''); }); }
store.on((what) => {
  if (what === 'status') status(store.status.msg, store.status.err);
  if (what === 'data' || what === 'auth') { EX = exercises(); render(); }
});

/* ---------- rusttimer ---------- */
const T = { end: 0, total: 0, label: '', over: false, int: null };
function startTimer(sec, label) { T.end = Date.now() + sec * 1000; T.total = sec; T.label = label; T.over = false; clearInterval(T.int); T.int = setInterval(tick, 250); }
function stopTimer() { clearInterval(T.int); T.end = 0; T.over = false; }
function tick() {
  if (!T.end) return;
  const left = Math.ceil((T.end - Date.now()) / 1000), box = $('#rt');
  if (left <= 0 && !T.over) { T.over = true; clearInterval(T.int); try { navigator.vibrate && navigator.vibrate([250, 120, 250]); } catch (e) {} beep(); }
  if (!box) return;
  box.classList.toggle('over', T.over);
  $('#rt-time').textContent = T.over ? '0:00' : Math.floor(left / 60) + ':' + pad(left % 60);
  $('#rt-lbl').textContent = T.over ? 'Klaar. ' + T.label : 'Rust · straks: ' + T.label;
  $('#rt-bar').style.width = (T.over ? 0 : Math.max(0, Math.min(100, (T.end - Date.now()) / (T.total * 10)))) + '%';
}
let actx = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep() { try { unlockAudio(); [0, 0.28, 0.56].forEach((d) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.value = 0.25; o.connect(g).connect(actx.destination); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + 0.2); }); } catch (e) {} }
let wl = null;
async function wake(on) { try { if (on) { if (!wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } else if (wl) { const w = wl; wl = null; await w.release(); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (S.p) wake(true); tick(); } });
setInterval(() => { if (S.p && !document.hidden) { const el = $('#ptime'); if (el) { const m = elapsedMin(); el.textContent = m == null ? '' : m + ' min'; el.classList.toggle('warn', m != null && m >= TIME_GOAL); } } }, 20000);

/* ---------- render ---------- */
let pending = false;
function render(force) {
  const a = document.activeElement;
  if (!force && a && a.matches && a.matches('#main input,#main textarea,#main select,#player input')) { pending = true; return; }
  pending = false;
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
  const needLogin = MODE === 'cloud' && !store.user;
  $('#tabs').hidden = needLogin;
  $('#title').textContent = needLogin ? 'Inloggen' : S.tab === 'prog' ? 'Progressie' : S.tab === 'body' ? 'Lichaam' : S.tab === 'more' ? 'Meer' : S.date === today() ? 'Vandaag' : dshort(S.date);
  $('#date').parentElement.hidden = needLogin || S.tab !== 'home';
  $('#main').innerHTML = needLogin ? renderLogin() : S.tab === 'home' ? renderHome() : S.tab === 'prog' ? renderProg() : S.tab === 'body' ? renderBody() : renderMore();
  const pl = $('#player');
  if (S.p && !needLogin) { pl.hidden = false; pl.innerHTML = renderPlayer(); tick(); } else { pl.hidden = true; pl.innerHTML = ''; }
  document.body.style.overflow = S.p ? 'hidden' : '';
  status(store.status.msg, store.status.err);
}
document.addEventListener('focusout', () => setTimeout(() => { if (pending) render(); }, 0));

function renderLogin() {
  return '<div class="login"><p>Log in om je trainingen te bewaren en op al je apparaten te zien.</p>' +
    '<input id="l-email" type="email" autocomplete="username" placeholder="E-mailadres">' +
    '<input id="l-pw" type="password" autocomplete="current-password" placeholder="Wachtwoord">' +
    '<button class="cta" data-act="login">Inloggen</button>' +
    '<button class="btn2" data-act="signup">Nieuw account aanmaken</button>' +
    '<p class="muted">' + esc(S.loginMsg || 'Eerste keer? Vul je e-mail en een zelfgekozen wachtwoord in en kies "Nieuw account aanmaken". Je krijgt dan een bevestigingsmail.') + '</p></div>';
}

function coachNotes() {
  const out = [], dates = trainDates(), t = today();
  if (dates.length) {
    const wk = dates.filter((d) => d >= monday(t) && d <= t).length, last = dates[dates.length - 1], ago = daysBetween(last, t);
    const m = dates.filter((d) => daysBetween(d, t) < 28 && d <= t).length;
    if (wk >= WEEK_GOAL) out.push({ tone: 'good', html: '<b>Deze week ' + wk + ' van ' + WEEK_GOAL + ' trainingen gedaan.</b> Afgelopen 4 weken: ' + m + ' in totaal.' });
    else out.push({ tone: m / 4 < WEEK_GOAL - 0.5 ? 'warn' : '', html: '<b>Deze week ' + wk + ' van ' + WEEK_GOAL + '.</b> Afgelopen 4 weken deed je ' + m + ' trainingen, gemiddeld ' + fmt(Math.round((m / 4) * 10) / 10) + ' per week. Laatste was ' + (ago === 0 ? 'vandaag' : ago === 1 ? 'gisteren' : ago + ' dagen geleden') + ' (' + dshort(last) + ').' });
    if (ago > PAUSE_DAYS) out.push({ tone: 'warn', html: '<b>' + ago + ' dagen niet getraind.</b> De doelen staan vandaag bewust niet hoger dan de vorige keer. Eerst weer op niveau komen.' });
  }
  const st = strength().filter((e) => e.type !== 'time').map((ex) => ({ ex, t: target(ex, addDays(t, 1)) }));
  st.filter((x) => x.t.stuck).forEach((x) => out.push({ tone: 'warn', html: '<b>' + esc(x.ex.name) + ' staat stil op ' + fmt(x.t.kg) + ' kg</b> sinds ' + dshort(x.t.since) + '; je laatste set zakt in (' + atWork(x.t.last).map((s) => s.reps).join('-') + '). Neem vóór de laatste set een minuut extra rust. De timer regelt dat.' }));
  st.filter((x) => x.t.suggestEx && !x.ex.standby).forEach((x) => out.push({ tone: '', html: '<b>' + esc(x.ex.name) + ': uitgespeeld.</b> Maximum van het apparaat en alle varianten gehaald. Volgende stap: ' + esc(x.t.suggestEx.name.toLowerCase()) + ' als hoofdoefening, ' + esc(x.ex.name.toLowerCase()) + ' daarna met hoge herhalingen.' }));
  st.filter((x) => x.t.suggest).forEach((x) => out.push({ tone: '', html: '<b>' + esc(x.ex.name) + ': maximum van het apparaat gehaald.</b> Volgende stap is ' + esc(x.t.suggest.name.toLowerCase()) + '. Kies die variant bij de oefening.' }));
  const b = Object.values(D().body).sort((a, c) => (a.date < c.date ? -1 : 1)), lb = b[b.length - 1];
  if (!lb || daysBetween(lb.date, t) >= BODY_DAYS) out.push({ tone: 'warn', html: '<b>' + (lb ? 'Laatste meting is ' + daysBetween(lb.date, t) + ' dagen oud.' : 'Nog geen enkele meting.') + '</b> Zonder gewicht en buikomtrek weet je niet of je vet verliest. Eén keer per maand op de HUP-weegschaal is genoeg. <button class="link" data-act="tab" data-tab="body">Meting invullen</button>' });
  const lastD = dates.filter((d) => d < t).pop();
  if (lastD) {
    const miss = strength().filter((ex) => { const l = D().logs[lastD + '_' + ex.id]; return l && workSets(l).length >= ex.sets && !l.feel; });
    if (miss.length) out.push({ tone: '', html: '<b>Bij ' + miss.length + ' oefening' + (miss.length > 1 ? 'en' : '') + ' ontbrak je gevoel</b> op ' + dshort(lastD) + ' (' + miss.map((e) => esc(e.name)).join(', ') + '). Dan kies ik altijd de kleine stap.' });
  }
  let best = null;
  strength().filter((e) => e.type !== 'time').forEach((ex) => { const h = history(ex.id, null, ''); if (h.length < 2) return; const a = workKg(h[0]), z = workKg(h[h.length - 1]); if (a > 0 && z > a) { const pc = (z - a) / a; if (!best || pc > best.pc) best = { ex, a, z, pc, d: h[0].date }; } });
  if (best) out.push({ tone: 'good', html: '<b>' + esc(best.ex.name) + ': van ' + fmt(best.a) + ' naar ' + fmt(best.z) + ' kg</b> sinds ' + dshort(best.d) + ' (+' + Math.round(best.pc * 100) + '%).' });
  return out;
}
function weeksHtml() {
  const dates = trainDates(), m0 = monday(today()); let h = '';
  for (let k = 5; k >= 0; k--) {
    const a = addDays(m0, -7 * k), z = addDays(a, 7), n = dates.filter((d) => d >= a && d < z).length;
    let dots = ''; for (let i = 0; i < WEEK_GOAL; i++) dots += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    h += '<div class="wk' + (k === 0 ? ' now' : '') + '" title="' + n + ' trainingen"><span class="dots">' + dots + '</span><span>wk ' + weekNo(a) + (n > WEEK_GOAL ? ' +' + (n - WEEK_GOAL) : '') + '</span></div>';
  }
  return '<div class="weeks" role="img" aria-label="Trainingen per week, laatste zes weken">' + h + '</div>';
}
function quickHtml(placeholder) {
  let h = '<div class="quick"><input id="q-in" enterkeyhint="done" autocomplete="off" autocapitalize="off" placeholder="' + esc(placeholder) + '" value="' + esc(S.qtext) + '"><button data-act="qparse">OK</button></div>';
  if (S.quick) {
    h += S.quick.map((it, k) => {
      const bad = it.problems.length && !it.skip;
      let body;
      if (it.skip) body = '<span class="s">Bezet: later doen</span>';
      else if (it.ex && it.ex.type === 'cardio') body = '<span class="s">Afvinken als gedaan</span>';
      else body = '<span class="s">' + (it.sets.length ? esc(setsTxt({ sets: it.sets, ex: it.ex && it.ex.id }, it.ex)) : '–') + '</span>' +
        (it.assumedKg ? '<span class="w">Gewicht niet genoemd: ik neem ' + fmt(it.sets[0].kg) + ' kg aan.</span>' : '') +
        (it.mode ? '<span class="muted">' + it.mode + '</span>' : '');
      const feel = it.ex && it.ex.type !== 'cardio' && !it.skip ? '<div class="feelbtns">' + ['makkelijk', 'goed', 'zwaar'].map((f) => '<button data-act="qfeel" data-k="' + k + '" data-v="' + f + '" aria-pressed="' + (it.feel === f) + '">' + FEEL[f] + '</button>').join('') + '</div>' : '';
      return '<div class="qitem' + (bad ? ' bad' : '') + '"><span class="t">' + esc(it.ex ? it.ex.name : '?') + '</span>' + body + feel + it.problems.filter(() => !it.skip).map((p) => '<span class="w">' + esc(p) + '</span>').join('') + '</div>';
    }).join('');
    const ok = S.quick.some((it) => !it.problems.length || it.skip);
    h += '<div class="row"><button class="cta" style="flex:1" data-act="qsave"' + (ok ? '' : ' disabled') + '>Opslaan</button><button class="btn2" data-act="qcancel">Annuleer</button></div>';
  }
  return h;
}
function renderHome() {
  if (!EX.length) return '<div class="empty"><b>Nog geen schema.</b> Ga naar <button class="link" data-act="tab" data-tab="more">Meer</button> en importeer je bestand (migratie.json).</div>';
  const req = required(), fin = (e) => covered(e) || S.skip[e.id] === 'drop', doneN = req.filter(fin).length, isStarted = EX.some(started), all = req.every(fin);
  const mins = Math.round(req.filter((e) => e.type !== 'cardio').reduce((a, e) => a + e.sets * (45 + (e.rest || 90)), 0) / 60 + req.reduce((a, e) => a + (e.type === 'cardio' ? cardioMin(e) : 0), 0));
  const el = elapsedMin(), nStr = req.filter((e) => e.type !== 'cardio').length;
  let h = '<section class="hero"><div><div class="big">' + (all ? 'Training gedaan' : isStarted ? 'Training loopt' : (S.short ? 'Korte training · ' : 'Fullbody · ') + nStr + ' oefeningen') + '</div>' +
    '<div class="sub">' + (isStarted ? doneN + ' van ' + req.length + (S.short ? ' must-onderdelen' : ' vaste onderdelen') + ' klaar' + (el != null ? ' · ' + el + ' min bezig' : '') : 'Ongeveer ' + mins + ' minuten' + (S.short ? ', alleen de must-oefeningen' : ' zonder de optionele oefeningen')) + '</div></div>' +
    (isStarted ? '<div class="bar"><i style="width:' + Math.round((doneN / req.length) * 100) + '%"></i></div>' : '') +
    '<div class="vars mode" role="group" aria-label="Soort training"><button data-act="short" data-v="0" aria-pressed="' + !S.short + '">Volledig</button><button data-act="short" data-v="1" aria-pressed="' + S.short + '">Kort · ±40 min</button></div>' +
    '<button class="cta" data-act="start">' + (all ? 'Bekijk samenvatting' : isStarted ? 'Ga verder' : 'Start training') + '</button>' + weeksHtml() + '</section>';
  if (!S.p) h += '<section class="panel"><h2>Snel invoeren</h2>' + quickHtml('bijv. chest press 55 12,12,8 zwaar') + (S.quick ? '' : '<p class="muted">Eén oefening per regel. Ook: "lat 3x12 met 55", "beenpers 190 15 15 12 goed", "+4 rp", "zijwaarts bezet", "plank 30,30,30".</p>') + '</section>';
  const notes = coachNotes();
  if (notes.length) h += '<section class="panel"><h2>Coach</h2>' + notes.map((n) => '<div class="note ' + n.tone + '"><p>' + n.html + '</p></div>').join('') + '</section>';
  if (S.short) {
    const must = EX.filter(isMust).sort(byPrio), rest = EX.filter((e) => !isMust(e)).sort(byPrio);
    h += '<div class="list"><p class="phase">Must · in deze volgorde</p>' + must.map(itemHtml).join('') + '</div>' +
      '<details class="tip later-list"><summary>Tijd over? Daarna in deze volgorde (' + rest.length + ')</summary><div class="list">' + rest.map(itemHtml).join('') + '</div></details>';
    return h;
  }
  let phase = ''; h += '<div class="list">';
  EX.forEach((ex) => {
    if (ex.phase && ex.phase !== phase) { phase = ex.phase; h += '<p class="phase">' + esc(phase) + '</p>'; }
    h += itemHtml(ex);
  });
  return h + '</div>';
}
function itemHtml(ex) {
    const i = EX.indexOf(ex), done = isDone(ex), sk = S.skip[ex.id], ax = altOf(ex), viaAlt = !done && !started(ex) && ax && isDone(ax); let mid, badge, h = '';
    if (ex.type === 'cardio') { mid = '<span class="target">' + esc(ex.detail || '') + '</span>'; badge = done ? '<span class="badge">Klaar</span>' : '<span class="chev">›</span>'; }
    else {
      const t = target(ex, S.date), n = workSets(logOf(ex)).length, l = logOf(ex);
      mid = '<span class="target">' + (t.kg === 0 && ex.zeroLabel ? esc(ex.zeroLabel) + ' ' : t.kg ? fmt(t.kg) + ' <small>kg</small> ' : '') + esc(t.reps) + '</span><span class="prev">' + (n ? 'Nu: ' + esc(setsTxt(l, ex)) : t.last ? dshort(t.last.date) + ': ' + esc(setsTxt(t.last, ex)) + (t.last.feel ? ' · ' + FEEL[t.last.feel].toLowerCase() : '') : 'Nog niet eerder gedaan') + '</span>';
      badge = done ? '<span class="badge">' + (l.feel ? FEEL[l.feel] : 'Klaar') + '</span>' : n ? '<span class="badge part">' + n + '/' + ex.sets + '</span>' : '<span class="chev">›</span>';
    }
    if (!done && sk === 'later') badge = '<span class="badge later">Later</span>';
    if (!done && sk === 'drop') badge = '<span class="badge drop">Geschrapt</span>';
    if (viaAlt) badge = '<span class="badge">Via ' + esc(ax.name.toLowerCase()) + '</span>';
    const tag = ex.standby && ax ? 'alternatief ' + ax.name.toLowerCase() : ex.optional ? 'optioneel' : S.short && ex.pair && isMust(ex) ? 'deze keer' : '';
    h += '<button class="item' + (done || (S.short && viaAlt) ? ' done' : '') + (!done && sk === 'drop' ? ' drop' : '') + '" data-act="open" data-i="' + i + '"><span class="pic">' + icon(ex.icon) + '</span><span class="info"><span class="name">' + esc(ex.name) + (tag ? '<span class="opt">' + esc(tag) + '</span>' : '') + '</span>' + mid + '</span>' + badge + '</button>';
    return h;
}

function getDraft(ex, t) {
  const sv = savedSets(ex), e = S.p.edit, k = ex.id + ':' + (e != null ? 'e' + e : 'n' + sv.length) + ':' + (S.p.rp ? 'rp' : '');
  if (!S.draft || S.draft.k !== k) {
    let kg, reps;
    const ws = workSets({ sets: sv });
    if (e != null && sv[e]) { kg = sv[e].kg; reps = sv[e].reps; }
    else if (S.p.rp) { kg = ws.length ? ws[ws.length - 1].kg : t.kg; reps = 4; }
    else if (ex.type === 'time') { kg = 0; reps = t.goal; }
    else if (ws.length) { const l = ws[ws.length - 1]; kg = l.kg; reps = Math.min(eff(ex, currentVariant(ex)).repHigh, l.reps); }
    else { kg = t.kg ?? ''; reps = eff(ex, currentVariant(ex)).repHigh; }
    S.draft = { k, kg, reps };
  }
  return S.draft;
}
function nextIdx(from) {
  const mate = groupOf(EX[from]).find((e) => e !== EX[from] && needsWork(e)); if (mate) return EX.indexOf(mate);
  // Normaal: schema-volgorde vanaf hier. Korte training: altijd de belangrijkste die nog open staat.
  const idx = []; for (let k = 1; k <= EX.length; k++) { const j = (from + k) % EX.length; if (j !== from) idx.push(j); }
  if (S.short) idx.sort((a, b) => byPrio(EX[a], EX[b]));
  for (const j of idx) if (needsWork(EX[j])) return j;
  for (const j of idx) { const e = EX[j]; if (S.skip[e.id] === 'later' && !isDone(e) && inFlow(e) && !(S.short && covered(e))) return j; }
  return -1;
}
function timerHtml() {
  if (!T.end) return '';
  return '<div id="rt"><div class="top"><span id="rt-time">0:00</span><span id="rt-lbl"></span></div><div class="bar"><i id="rt-bar" style="width:100%"></i></div><div class="btns"><button data-act="tplus">+15 s</button><button data-act="tstop">' + (T.over ? 'Sluiten' : 'Sla rust over') + '</button></div></div>';
}
function timeAlert() {
  const m = elapsedMin(), d = dropCandidate();
  if (m == null || m < TIME_WARN || !d) return '';
  return '<div class="alert' + (m >= TIME_GOAL ? ' warn' : '') + '"><p><b>Je bent ' + m + ' minuten bezig</b> (doel: onder ' + TIME_GOAL + '). Schrap als eerste: <b>' + esc(d.name) + '</b>.</p><div class="row"><button data-act="drop" data-ex="' + d.id + '">Schrap ' + esc(d.name) + '</button></div></div>';
}
// Prioriteitsoefeningen met `early: N` horen bij de eerste N bovenlichaamoefeningen (chest press: 1e of 2e).
function orderAlert(ex, n) {
  if (n || ex.zone !== 'boven') return '';
  const upper = EX.filter((e) => e.zone === 'boven' && e !== ex && started(e)).length;
  if (ex.early) {
    if (upper < ex.early) return '';
    return '<div class="alert"><p><b>' + esc(ex.name) + ' is nu je ' + (upper + 1) + 'e bovenlichaamoefening.</b> Afgesproken is als 1e of 2e: later zakt je laatste set meestal in. Neem in elk geval de volle rust vóór de laatste set.</p></div>';
  }
  const late = EX.filter((e) => e.early && e.zone === 'boven' && !started(e) && !S.skip[e.id] && upper + 1 >= e.early && (!S.short || isMust(e)));
  if (!late.length) return '';
  const e = late[0];
  return '<div class="alert"><p><b>Eerst ' + esc(e.name.toLowerCase()) + '?</b> Doe je nu ' + esc(ex.name.toLowerCase()) + ', dan wordt ' + esc(e.name.toLowerCase()) + ' je ' + (upper + 2) + 'e bovenlichaamoefening en zakt je laatste set meestal in.</p><div class="row"><button data-act="open" data-i="' + EX.indexOf(e) + '">Eerst ' + esc(e.name.toLowerCase()) + '</button></div></div>';
}
function renderPlayer() {
  const p = S.p, m = elapsedMin();
  const top = '<div class="ptop"><button class="x" data-act="close" aria-label="Terug naar overzicht">✕</button><div class="segs">' +
    EX.map((e, j) => '<button class="seg' + (isDone(e) ? ' d' : '') + (p.mode !== 'sum' && j === p.i ? ' c' : '') + '" data-act="open" data-i="' + j + '" aria-label="' + esc(e.name) + '"></button>').join('') +
    '</div><span class="ptime' + (m != null && m >= TIME_GOAL ? ' warn' : '') + '" id="ptime">' + (m == null ? '' : m + ' min') + '</span></div><div class="st" role="status"></div>';
  if (p.mode === 'sum') return '<div class="pin">' + top + renderSummary() + '</div>';
  const ex = EX[p.i];
  if (!ex) { S.p = null; return ''; }
  const nx = nextIdx(p.i), nextLbl = nx < 0 ? 'Training afronden' : 'Volgende: ' + esc(EX[nx].name) + (S.skip[EX[nx].id] === 'later' ? ' (later)' : '');
  let h = '<div class="pin">' + top + '<div class="phead"><div><span class="eyebrow">' + esc(ex.phase || '') + (ex.optional ? ' · optioneel' : '') + '</span><h1>' + esc(ex.name) + '</h1></div><span class="pic">' + icon(ex.icon) + '</span></div>' + timeAlert();
  if (ex.type === 'cardio') {
    const cm = cardioMin(ex), done = isDone(ex);
    h += '<div class="goal">' + esc(ex.detail || '') + '</div>' + (ex.tip ? '<div class="why">' + esc(ex.tip) + '</div>' : '') + timerHtml() +
      (cm && !T.end && !done ? '<button class="cta alt" data-act="cardiotimer">Start timer · ' + cm + ' min</button>' : '') +
      '<button class="cta" data-act="cardiodone">' + (done ? nextLbl : 'Klaar · ' + nextLbl.replace('Volgende: ', 'naar ')) + '</button>' +
      '<div class="row">' + (!done ? '<button class="ghost" data-act="skip">' + (ex.optional ? 'Overslaan' : 'Later') + '</button>' : '') + '</div></div>';
    return h;
  }
  const isT = ex.type === 'time', v = currentVariant(ex), t = target(ex, S.date, v), sv = savedSets(ex), ws = workSets({ sets: sv }), n = ws.length, l = logOf(ex), g = groupOf(ex);
  const entering = p.edit != null || n < ex.sets || p.extra || p.rp;
  if (ex.variants && ex.variants.length) {
    h += '<div class="vars">' + ['', ...ex.variants.map((x) => x.id)].map((id) => '<button data-act="var" data-v="' + id + '" aria-pressed="' + (id === v) + '"' + (n && id !== v ? ' disabled' : '') + '>' + esc(vName(ex, id)) + '</button>').join('') + '</div>';
  }
  h += orderAlert(ex, n);
  h += '<div><div class="goal">' + (t.kg === 0 && ex.zeroLabel ? esc(ex.zeroLabel) + ' · ' : t.kg ? fmt(t.kg) + ' <small>kg</small> · ' : '') + esc(t.reps) + ' <small>doel</small></div>' +
    '<div class="prev">' + (t.last ? 'Vorige keer ' + dshort(t.last.date) + ': ' + esc(setsTxt(t.last, ex)) + (t.last.feel ? ' · ' + FEEL[t.last.feel].toLowerCase() : '') : 'Nog niet eerder gedaan') + '</div></div>' +
    (ex.warmup && !n ? '<div class="warmup">' + esc(ex.warmup) + '</div>' : '') +
    '<div class="why">' + esc(t.why) + (g.length > 1 ? ' Superset met ' + g.filter((e) => e !== ex).map((e) => esc(e.name)).join(' en ') + ': wissel af zonder rust, rust pas na elke ronde.' : '') + '</div>' +
    (t.suggest && t.suggest.id !== v ? '<div class="row"><button class="btn2" data-act="var" data-v="' + t.suggest.id + '">Probeer ' + esc(t.suggest.name.toLowerCase()) + '</button></div>' : '') +
    (t.suggestEx && !n ? '<div class="row"><button class="btn2" data-act="open" data-i="' + EX.indexOf(t.suggestEx) + '">Naar ' + esc(t.suggestEx.name.toLowerCase()) + '</button></div>' : '') +
    (ex.tip ? '<details class="tip"><summary>Techniek</summary>' + esc(ex.tip) + (v && variantOf(ex, v) ? ' ' + esc(variantOf(ex, v).tip) : '') + '</details>' : '');
  const rows = Math.max(ex.sets, sv.length + (p.extra || p.rp ? 1 : 0)); let chips = '';
  for (let i = 0; i < rows; i++) {
    const s = sv[i];
    if (s) chips += '<button class="chip ok' + (s.rp ? ' rp' : '') + (p.edit === i ? ' cur' : '') + '" data-act="edit" data-i="' + i + '" aria-label="Set ' + (i + 1) + ' wijzigen">' + (isT ? s.reps + ' s' : (s.rp ? 'rp ' : '') + (s.kg === 0 && ex.zeroLabel ? 'slede' : fmt(s.kg)) + ' × ' + s.reps) + '</button>';
    else chips += '<span class="chip' + (i === sv.length && p.edit == null ? ' cur' : '') + '">' + (p.rp && i === sv.length ? 'Rest-pause' : 'Set ' + (i + 1)) + '</span>';
  }
  h += '<div class="chips">' + chips + '</div>' + timerHtml();
  if (entering) {
    const d = getDraft(ex, t), si = p.edit != null ? p.edit : sv.length;
    h += '<div class="steps">' +
      (isT ? '' : '<div class="stp"><button data-act="step" data-f="kg" data-d="-1" aria-label="Lichter">−</button><span class="mid"><input id="in-kg" inputmode="decimal" data-f="kg" value="' + esc(d.kg === '' ? '' : fmt(d.kg)) + '"><label for="in-kg">kg' + (ex.kgNote ? ' ' + esc(ex.kgNote) : '') + ' · stap ' + fmt(ex.step || 2.5) + (ex.maxKg ? ' · max ' + fmt(ex.maxKg) : '') + '</label></span><button data-act="step" data-f="kg" data-d="1" aria-label="Zwaarder">+</button></div>') +
      '<div class="stp"><button data-act="step" data-f="reps" data-d="-1" aria-label="Minder">−</button><span class="mid"><input id="in-reps" inputmode="numeric" data-f="reps" value="' + esc(d.reps) + '"><label for="in-reps">' + (isT ? 'seconden' : 'herhalingen') + '</label></span><button data-act="step" data-f="reps" data-d="1" aria-label="Meer">+</button></div></div>' +
      (isT && !T.end && p.edit == null ? '<button class="cta alt" data-act="holdtimer">Start timer · ' + esc(d.reps) + ' s</button>' : '') +
      '<button class="cta" data-act="set">' + (p.rp && p.edit == null ? 'Rest-pause opslaan' : 'Set ' + (si + 1) + (p.edit != null ? ' wijzigen' : ' klaar')) + '</button>';
    h += '<div class="row">' + (p.edit != null || p.rp || p.extra ? '<button class="ghost" data-act="canceledit">Annuleer</button>' : '') +
      (sv.length && p.edit == null && !p.rp ? '<button class="ghost" data-act="delset">Laatste set wissen</button>' : '') +
      (p.edit == null && n < ex.sets && !p.rp ? '<button class="ghost" data-act="skip">' + (ex.optional || ex.standby || p.back ? 'Vandaag overslaan' : 'Bezet · later') + '</button>' : '') +
      (p.edit == null && !n && !p.rp && altOf(ex) && !isDone(altOf(ex)) ? '<button class="ghost" data-act="toalt">Bezet · ' + esc(altOf(ex).name.toLowerCase()) + '</button>' : '') +
      (ex.optional && p.edit == null && !n ? '<button class="ghost" data-act="drop" data-ex="' + ex.id + '">Schrappen</button>' : '') + '</div>';
  } else {
    h += '<div class="lbl">Hoe voelde de laatste set?</div><div class="feelbtns">' +
      [['makkelijk', '3+ over'], ['goed', '1–2 over'], ['zwaar', 'niets over']].map(([k, s]) => '<button data-act="feel" data-v="' + k + '" aria-pressed="' + (l.feel === k) + '">' + FEEL[k] + '<small>' + s + '</small></button>').join('') + '</div>' +
      '<button class="cta' + (l.feel ? '' : ' alt') + '" data-act="next">' + nextLbl + '</button>' +
      '<div class="row"><button class="ghost" data-act="extra">+ extra set</button>' + (isT ? '' : '<button class="ghost" data-act="rp">+ rest-pause</button>') + '<button class="ghost" data-act="delset">Laatste set wissen</button></div>';
  }
  h += '<details class="tip"' + (S.quick ? ' open' : '') + '><summary>Typen in plaats van tikken</summary>' + quickHtml(isT ? 'bijv. 30,35,30' : 'bijv. 12,12,8 ' + (t.kg ? fmt(t.kg) : '50') + ' zwaar') + '</details>';
  return h + '</div>';
}
function dayStats(date) {
  let sets = 0, reps = 0, vol = 0;
  Object.values(D().logs).forEach((l) => { if (l.date !== date || !Array.isArray(l.sets)) return; const ex = EX.find((e) => e.id === l.ex); if (ex && ex.type === 'time') return; l.sets.forEach((s) => { sets++; reps += s.reps; vol += s.kg * s.reps; }); });
  const a = startTime(date); let z = 0;
  Object.values(D().logs).forEach((l) => { if (l.date === date && Array.isArray(l.sets)) l.sets.forEach((s) => { if (s.t) z = Math.max(z, s.t); }); });
  return { sets, reps, vol, min: a && z - a >= 6e4 ? Math.round((z - a) / 6e4) : null };
}
function renderSummary() {
  const d = S.date, s = dayStats(d), prevD = trainDates().filter((x) => x < d).pop(), ps = prevD ? dayStats(prevD) : null;
  const dv = ps && ps.vol ? Math.round(((s.vol - ps.vol) / ps.vol) * 100) : null;
  let h = '<div><span class="eyebrow">' + dshort(d) + '</span><h1>Training gedaan</h1></div><div class="stats">' +
    '<div class="stat"><span class="k">Getild</span><span class="v">' + fmt(Math.round(s.vol)) + ' <small>kg</small></span><span class="d">' + (dv == null ? 'gewicht × herhalingen' : (dv >= 0 ? '+' : '') + dv + '% t.o.v. ' + dshort(prevD)) + '</span></div>' +
    '<div class="stat"><span class="k">Sets</span><span class="v">' + s.sets + '</span><span class="d">' + s.reps + ' herhalingen</span></div>' +
    (s.min != null ? '<div class="stat"><span class="k">Duur</span><span class="v">' + s.min + ' <small>min</small></span><span class="d">' + (s.min <= TIME_GOAL ? 'binnen je doel van ' + TIME_GOAL : 'doel is onder ' + TIME_GOAL) + '</span></div>' : '') + '</div>';
  const wins = [];
  strength().forEach((ex) => {
    const l = logOf(ex); if (!l || !workSets(l).length) return; const hs = history(ex.id, d, l.variant || ''); if (!hs.length) return;
    if (ex.type === 'time') { const mx = Math.max(...hs.flatMap((x) => workSets(x).map((q) => q.reps))), now = Math.max(...workSets(l).map((q) => q.reps)); if (now > mx) wins.push('<b>' + esc(ex.name) + '</b>: langste tijd tot nu toe, ' + now + ' s'); return; }
    const w = workKg(l), mx = Math.max(...hs.map(workKg)), lp = hs[hs.length - 1];
    if (w > mx) wins.push('<b>' + esc(ex.name) + '</b>: zwaarste gewicht tot nu toe, ' + fmt(w) + ' kg');
    else if (w === workKg(lp) && totReps(ex, l) > totReps(ex, lp)) wins.push('<b>' + esc(ex.name) + '</b>: ' + ((n) => n + (n === 1 ? ' herhaling' : ' herhalingen'))(totReps(ex, l) - totReps(ex, lp)) + ' meer op ' + fmt(w) + ' kg');
  });
  if (wins.length) h += '<section class="panel"><h2>Vooruitgang vandaag</h2>' + wins.map((w) => '<div class="note good"><p>' + w + '</p></div>').join('') + '</section>';
  const nd = addDays(d, 1);
  h += '<section class="panel"><h2>Volgende training</h2><div class="tbl"><table><tbody>' + strength().map((ex) => { const t = target(ex, nd); return '<tr><td>' + esc(ex.name) + '</td><td><b>' + (ex.type === 'time' ? '' : t.kg != null ? kgTxt(ex, t.kg) : 'gewicht zoeken') + '</b></td><td>' + esc(t.reps) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<p class="muted">Berekend uit wat je vandaag haalde en hoe het voelde.</p></section>';
  const miss = strength().filter((ex) => isDone(ex) && !logOf(ex).feel), open = required().filter((ex) => !covered(ex));
  if (miss.length) h += '<p class="muted">Gevoel ontbreekt nog bij: ' + miss.map((e) => esc(e.name)).join(', ') + '. Tik op het streepje van die oefening bovenaan om het aan te vullen.</p>';
  if (open.length) h += '<p class="muted">Niet (helemaal) gedaan: ' + open.map((e) => esc(e.name)).join(', ') + '.</p>';
  return h + '<button class="cta" data-act="close">Terug naar overzicht</button>';
}

function chartSvg(points, u) {
  if (points.length < 2) return '<p class="muted">' + (points.length ? 'Na de volgende keer verschijnt hier een lijn.' : 'Nog geen gegevens.') + '</p>';
  const W = 380, H = 200, L = 40, R = 12, T0 = 22, B = 28, ys = points.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys); if (lo === hi) { lo -= 1; hi += 1; } const padY = (hi - lo) * 0.15; lo -= padY; hi += padY;
  const X = (i) => L + (i * (W - L - R)) / (points.length - 1), Y = (v) => T0 + ((hi - v) * (H - T0 - B)) / (hi - lo);
  const ticks = []; for (let k = 0; k < 4; k++) ticks.push(lo + ((hi - lo) * k) / 3);
  const g = ticks.map((v) => '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + fmt(Math.round(v * 10) / 10) + '</text>').join('');
  const d = points.map((p, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(p.y)).join(' ');
  const area = d + ' L' + X(points.length - 1) + ' ' + (H - B) + ' L' + X(0) + ' ' + (H - B) + ' Z';
  const step = Math.ceil(points.length / 4);
  const labels = points.map((p, i) => (i % step === 0 || i === points.length - 1 ? '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="' + (i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle') + '">' + dshort(p.x) + '</text>' : '')).join('');
  const dots = points.map((p, i) => '<circle class="' + (i === points.length - 1 ? 'last' : 'pt') + '" cx="' + X(i) + '" cy="' + Y(p.y) + '" r="' + (i === points.length - 1 ? 5 : 3.5) + '"/>').join('');
  const lp = points[points.length - 1];
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verloop in ' + esc(u) + '">' + g + '<path class="area" d="' + area + '"/><path class="ln" d="' + d + '"/>' + dots + labels +
    '<text class="val" x="' + (W - R - 4) + '" y="' + Math.max(14, Y(lp.y) - 10) + '" text-anchor="end">' + fmt(lp.y) + ' ' + esc(u) + '</text></svg>';
}
function renderProg() {
  const list = strength();
  if (!list.length) return '<div class="empty">Nog geen oefeningen.</div>';
  if (!S.progEx || !list.find((e) => e.id === S.progEx)) S.progEx = list[0].id;
  const ex = list.find((e) => e.id === S.progEx), h = history(ex.id), isT = ex.type === 'time';
  let html = '<section class="panel"><h2>Werkgewicht, eerste training → nu</h2><div>' + list.map((e) => {
    const hs = history(e.id, null, e.type === 'time' ? undefined : ''); let v = '–', dl = '';
    const val = (l) => (e.type === 'time' ? Math.max(...workSets(l).map((s) => s.reps)) : workKg(l)), u = e.type === 'time' ? ' s' : ' kg';
    if (hs.length) {
      const a = val(hs[0]), z = val(hs[hs.length - 1]); v = hs.length > 1 ? fmt(a) + ' → ' + fmt(z) + u : fmt(z) + u;
      if (hs.length > 1) { const pc = a ? Math.round(((z - a) / a) * 100) : 0; dl = '<span class="delta ' + (pc > 0 ? 'up' : pc < 0 ? 'down' : '') + '">' + (pc > 0 ? '+' : '') + pc + '%</span>'; } else dl = '<span class="delta">1×</span>';
    }
    return '<button class="prow" data-act="progex" data-ex="' + e.id + '" aria-pressed="' + (e.id === ex.id) + '"><span class="pn">' + esc(e.name) + '</span><span class="pv">' + v + '</span>' + dl + '</button>';
  }).join('') + '</div></section>';
  const base = isT ? h : h.filter((l) => !l.variant);
  html += '<section class="panel"><h2>' + esc(ex.name) + ': ' + (isT ? 'langste set' : 'werkgewicht') + '</h2>' + chartSvg(base.map((l) => ({ x: l.date, y: isT ? Math.max(...workSets(l).map((s) => s.reps)) : workKg(l) })), isT ? 's' : 'kg') + (ex.maxKg ? '<p class="muted">Maximum van het apparaat: ' + fmt(ex.maxKg) + ' kg.</p>' : '') + '</section>';
  if (!isT) html += '<section class="panel"><h2>' + esc(ex.name) + ': volume per training</h2><p class="muted">Gewicht × herhalingen, opgeteld over alle sets.</p>' + chartSvg(base.map((l) => ({ x: l.date, y: l.sets.reduce((a, s) => a + s.kg * s.reps, 0) })), 'kg') + '</section>';
  html += '<section class="panel"><h2>Geschiedenis</h2>' + (h.length ? '<div class="tbl"><table><thead><tr><th>Datum</th><th>Sets</th><th>Gevoel</th></tr></thead><tbody>' +
    h.slice().reverse().map((l) => '<tr><td>' + dshort(l.date) + '</td><td>' + esc(setsTxt(l, ex)) + (l.note ? '<br><span class="muted">' + esc(l.note) + '</span>' : '') + '</td><td>' + (l.feel ? FEEL[l.feel] : '–') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Nog niet gelogd.</p>') + '</section>';
  return html;
}
function renderBody() {
  const b = Object.values(D().body).sort((a, c) => (a.date < c.date ? -1 : 1)), used = METRICS.filter(([k]) => b.some((x) => x[k] != null));
  let html = '';
  if (b.length) {
    const last = b[b.length - 1];
    html += '<section class="panel"><h2>Laatste meting · ' + dshort(last.date) + '</h2><div class="stats">' + used.map(([k, n, u]) => {
      const withK = b.filter((x) => x[k] != null), v = withK[withK.length - 1][k], f = withK[0], dd = withK.length > 1 ? v - f[k] : null;
      return '<div class="stat"><span class="k">' + n + '</span><span class="v">' + fmt(v) + (u ? ' <small>' + u + '</small>' : '') + '</span><span class="d">' + (dd == null ? 'Eerste meting' : (dd > 0 ? '+' : '') + fmt(dd) + ' sinds ' + dshort(f.date)) + '</span></div>';
    }).join('') + '</div></section>';
  } else html += '<div class="empty"><b>Nog geen metingen.</b> Begin met gewicht en buikomtrek. Buikomtrek meet je ter hoogte van je navel, staand, na een normale uitademing. Eén keer per maand is genoeg; liefst op hetzelfde moment van de dag.</div>';
  const f = (k, label) => '<label class="fld">' + label + '<input id="b-' + k + '" inputmode="decimal"></label>';
  html += '<section class="panel"><h2>Nieuwe meting</h2><div class="form">' +
    '<label class="fld">Datum<input type="date" id="b-date" value="' + today() + '"></label>' + f('weight', 'Gewicht (kg)') + f('waist', 'Buikomtrek (cm)') + '</div>' +
    '<details class="more"><summary>Weegschaal HUP</summary><div class="form">' + f('fatPct', 'Vet (%)') + f('fatKg', 'Vetmassa (kg)') + f('muscleKg', 'Spiermassa (kg)') + f('waterPct', 'Vocht (%)') + f('visceral', 'Visceraal vet') + f('bmr', 'Basaal metab. (kcal)') + f('bmi', 'BMI') + '</div></details>' +
    '<details class="more"><summary>Omtrek (optioneel)</summary><p class="muted">Om te zien of je in centimeters breder wordt. Meet ontspannen, altijd op dezelfde plek.</p><div class="form">' + f('armCm', 'Bovenarm (cm)') + f('chestCm', 'Borst (cm)') + f('shoulderCm', 'Schouders (cm)') + '</div></details>' +
    '<label class="fld">Notitie<input id="b-note" style="font:500 16px var(--body)"></label>' +
    '<button class="cta" data-act="bodysave">Meting bewaren</button><p class="muted">' + esc(S.bodyMsg || 'Alleen gewicht invullen mag ook. Een bestaande datum wordt aangevuld.') + '</p></section>';
  for (const [k, n, u] of used) { const pts = b.filter((x) => x[k] != null).map((x) => ({ x: x.date, y: x[k] })); if (pts.length > 1) html += '<section class="panel"><h2>' + n + '</h2>' + chartSvg(pts, u) + '</section>'; }
  if (b.length) html += '<section class="panel"><h2>Alle metingen</h2><div class="tbl"><table class="mtable"><tbody>' + b.slice().reverse().map((x) => '<tr><td>' + dshort(x.date) + '</td><td>' + METRICS.filter(([k]) => x[k] != null).map(([k, n, u]) => n + ' ' + fmt(x[k]) + (u ? ' ' + u : '')).join(' · ') + (x.note ? '<br><span class="muted">' + esc(x.note) + '</span>' : '') + '</td><td><button data-act="bodydel" data-d="' + x.date + '">Wis</button></td></tr>').join('') + '</tbody></table></div></section>';
  return html;
}
function renderMore() {
  let h = '<section class="panel"><h2>Account</h2>';
  if (MODE === 'local') h += '<p>Lokale testmodus: alles staat alleen in deze browser. Vul <code>config.js</code> in om met Supabase te synchroniseren.</p>';
  else h += '<p>Ingelogd als <b>' + esc(store.user && store.user.email) + '</b>.</p><p class="muted">' + (store.pending ? store.pending + ' wijziging(en) wachten op verbinding.' : 'Alles is opgeslagen.') + '</p><div class="row"><button class="btn2" data-act="sync">Nu synchroniseren</button><button class="btn2 danger" data-act="logout">Uitloggen</button></div>';
  h += '</section>';
  h += '<section class="panel"><h2>Importeren</h2><p class="muted">Kies een JSON-bestand (migratie.json of een eerdere export). Bestaande gegevens met dezelfde datum en oefening worden overschreven; de rest blijft staan.</p>' +
    '<input type="file" id="imp" accept=".json,application/json">' +
    (MODE === 'local' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '<button class="btn2" data-act="impdev">Laad ../migratie.json (alleen lokaal)</button>' : '') + '</section>';
  h += '<section class="panel"><h2>Exporteren</h2><p class="muted">Een back-up van al je gegevens, of een tabel voor Excel.</p><div class="row"><button class="btn2" data-act="expjson">JSON</button><button class="btn2" data-act="expcsv">CSV (sets)</button></div></section>';
  h += '<section class="panel"><h2>Schema</h2><p class="muted">Wijzigingen gelden vanaf nu; je geschiedenis blijft altijd bewaard.</p>' + Object.entries(D().exercises).map(([id, d]) => Object.assign({}, d, { id })).sort((a, b) => (a.order || 0) - (b.order || 0)).map((ex) => {
    const inp = (k, label, val) => '<label class="fld">' + label + '<input data-ef="' + k + '" inputmode="decimal" value="' + esc(val ?? '') + '"></label>';
    const fields = ex.type === 'cardio' ? '<label class="fld">Omschrijving<input data-ef="detail" style="font:500 16px var(--body)" value="' + esc(ex.detail || '') + '"></label>'
      : inp('sets', 'Sets', ex.sets) + inp('repLow', ex.type === 'time' ? 'Min. sec' : 'Herh. laag', ex.repLow) + inp('repHigh', ex.type === 'time' ? 'Max. sec' : 'Herh. hoog', ex.repHigh) + inp('step', ex.type === 'time' ? 'Stap (s)' : 'Stap (kg)', ex.step) + (ex.type === 'time' ? '' : inp('bigStep', 'Grote stap', ex.bigStep) + inp('maxKg', 'Max apparaat', ex.maxKg)) + inp('rest', 'Rust (s)', ex.rest) + (ex.type === 'time' ? '' : inp('restLast', 'Rust laatste set', ex.restLast));
    return '<details class="exedit" data-ex="' + ex.id + '"><summary>' + esc(ex.name) + '<span>' + (ex.active === false ? 'uit' : ex.type === 'cardio' ? esc(ex.detail || '') : ex.sets + '×' + ex.repLow + '–' + ex.repHigh) + (ex.optional ? ' · optioneel' : '') + '</span></summary><div class="form">' + inp('order', 'Volgorde', ex.order) + inp('prio', 'Prioriteit (1 = must)', ex.prio) + fields + '</div>' +
      '<div class="row"><label class="fld" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-ef="optional"' + (ex.optional ? ' checked' : '') + '> optioneel</label><label class="fld" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-ef="active"' + (ex.active !== false ? ' checked' : '') + '> in schema</label></div>' +
      '<button class="btn2" data-act="exsave" data-ex="' + ex.id + '">Bewaar ' + esc(ex.name) + '</button></details>';
  }).join('') + '<p class="muted">' + esc(S.moreMsg) + '</p></section>';
  return h;
}

/* ---------- interactie ---------- */
function openPlayer(i) {
  if (i == null) { const c = EX.filter(needsWork); if (S.short) c.sort(byPrio); i = c.length ? EX.indexOf(c[0]) : -1; if (i < 0) i = nextIdx(EX.length - 1); S.p = i < 0 ? { i: 0, mode: 'sum' } : { i }; }
  else S.p = { i };
  if (S.p.mode !== 'sum' && EX[S.p.i] && S.skip[EX[S.p.i].id]) { delete S.skip[EX[S.p.i].id]; keepSkip(); }
  if (S.date === today() && !LS.get('fb-start-' + S.date, null)) LS.set('fb-start-' + S.date, Date.now());
  S.p.edit = null; S.p.extra = false; S.p.rp = false; S.draft = null; S.quick = null; S.qtext = '';
  wake(true); unlockAudio(); render(true); $('#player').scrollTop = 0;
}
function advance() {
  const j = nextIdx(S.p.i);
  if (j < 0) { S.p = { i: S.p.i, mode: 'sum' }; stopTimer(); }
  else { const back = S.skip[EX[j].id] === 'later'; if (back) { delete S.skip[EX[j].id]; keepSkip(); } S.p = { i: j, edit: null, extra: false, rp: false, back }; }
  S.draft = null; S.quick = null; S.qtext = ''; render(true); $('#player').scrollTop = 0;
}
function afterSet(ex) {
  const cnt = (e) => workSets(logOf(e)).length, g = groupOf(ex), t = target(ex, S.date);
  if (g.length > 1) {
    const at = g.indexOf(ex);
    for (let k = 1; k < g.length; k++) { const o = g[(at + k) % g.length]; if (cnt(o) < cnt(ex) && cnt(o) < o.sets && !S.skip[o.id]) { stopTimer(); S.p = { i: EX.indexOf(o), edit: null, extra: false, rp: false }; S.draft = null; return; } }
    const nxt = g.find((e) => cnt(e) < e.sets && !S.skip[e.id]);
    if (nxt) { S.p = { i: EX.indexOf(nxt), edit: null, extra: false, rp: false }; S.draft = null; startTimer(ex.rest || 60, nxt.name + ', set ' + (cnt(nxt) + 1)); return; }
  }
  const n = cnt(ex), lastNext = n === ex.sets - 1;
  if (n < ex.sets) startTimer((lastNext && ex.restLast ? ex.restLast : ex.rest || 90) + (lastNext && t.extraRest ? t.extraRest : 0), ex.name + ', set ' + (n + 1) + (lastNext && t.extraRest ? ' (1 min extra)' : ''));
  else { const j = nextIdx(S.p.i); if (j >= 0) startTimer(ex.rest || 90, EX[j].name); else stopTimer(); }
}
function guessKg(ex) {
  if (!ex || ex.type === 'cardio') return null;
  if (ex.type === 'time') return 0;
  const ws = workSets(logOf(ex)); if (ws.length) return ws[ws.length - 1].kg;
  const t = target(ex, S.date); return t.kg ?? null;
}
function parseNow(text) {
  const ctx = S.p && S.p.mode !== 'sum' ? EX[S.p.i] : null;
  const items = parseQuick(text, EX, ctx, guessKg);
  items.forEach((it) => {
    if (!it.ex || it.skip || it.ex.type === 'cardio') { if (it.ex && it.ex.type === 'cardio') it.problems = []; return; }
    const have = workSets(logOf(it.ex)).length, nw = it.sets.filter((s) => !s.rp).length;
    it.append = (nw <= 1 && have < it.ex.sets && have > 0) || (nw === 0 && it.sets.length > 0);
    it.mode = !have ? '' : it.append ? 'Wordt toegevoegd aan de ' + have + ' set(s) van vandaag.' : 'Vervangt de ' + have + ' set(s) die vandaag al staan.';
  });
  S.quick = items.length ? items : null;
}
function saveQuick() {
  let n = 0;
  (S.quick || []).forEach((it) => {
    if (!it.ex) return;
    if (it.skip) { S.skip[it.ex.id] = 'later'; keepSkip(); n++; return; }
    if (it.ex.type === 'cardio') { saveLog(it.ex, (l) => { l.cardio = true; l.done = true; }); n++; return; }
    if (it.problems.length) return;
    const now = Date.now(), v = currentVariant(it.ex);
    saveLog(it.ex, (l) => {
      const add = it.sets.map((s) => Object.assign({}, s, { t: now }));
      l.sets = it.append ? l.sets.concat(add) : add;
      if (it.feel) l.feel = it.feel;
      if (v) l.variant = v;
    });
    n++;
  });
  S.quick = null; S.qtext = '';
  status(n ? n + ' oefening' + (n > 1 ? 'en' : '') + ' bijgewerkt.' : 'Niets opgeslagen.', !n);
}
function download(name, text, type) {
  const blob = new Blob([text], { type }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function csv() {
  const rows = [['datum', 'oefening', 'set', 'kg', 'herhalingen', 'rest_pause', 'variant', 'gevoel', 'notitie']];
  const name = (id) => (D().exercises[id] || {}).name || id;
  Object.values(D().logs).sort((a, b) => (a.date + a.ex < b.date + b.ex ? -1 : 1)).forEach((l) => (l.sets || []).forEach((s, i) => rows.push([l.date, name(l.ex), i + 1, String(s.kg).replace('.', ','), s.reps, s.rp ? 'ja' : '', l.variant || '', l.feel || '', l.note || ''])));
  return rows.map((r) => r.map((c) => { c = String(c ?? ''); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';')).join('\r\n');
}
function doImport(obj, label) {
  if (!obj || typeof obj !== 'object' || (!obj.exercises && !obj.logs)) { S.moreMsg = 'Dit bestand herken ik niet.'; render(true); return; }
  const c = (k) => Object.keys(obj[k] || {}).length;
  if (!confirm('Importeren uit ' + label + ': ' + c('exercises') + ' oefeningen, ' + c('logs') + ' trainingslogs, ' + c('body') + ' metingen. Doorgaan?')) return;
  const n = store.importAll(obj);
  S.moreMsg = n + ' items geïmporteerd.'; render(true);
}

let lastSet = 0;
document.addEventListener('click', async (e) => {
  const tb = e.target.closest('#tabs button');
  const b = tb || e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = tb ? 'tab' : b.dataset.act;
  if (act === 'tab') { S.tab = b.dataset.tab; LS.set('fb-tab', S.tab); S.p = null; render(true); window.scrollTo(0, 0); return; }
  if (act === 'login' || act === 'signup') {
    const email = $('#l-email').value.trim(), pw = $('#l-pw').value;
    if (!email || pw.length < 6) { S.loginMsg = 'Vul je e-mail en een wachtwoord van minstens 6 tekens in.'; render(true); return; }
    b.disabled = true;
    try {
      if (act === 'login') { await store.signIn(email, pw); S.loginMsg = ''; }
      else { const r = await store.signUp(email, pw); S.loginMsg = r === 'confirm' ? 'Account aangemaakt. Bevestig via de link in je mail en log daarna hier in.' : ''; }
    } catch (err) { S.loginMsg = /invalid login/i.test(err.message) ? 'E-mail of wachtwoord klopt niet. Nog geen account? Tik dan op "Nieuw account aanmaken" (de grijze knop), niet op Inloggen.' : /already registered|already exists/i.test(err.message) ? 'Dit e-mailadres heeft al een account. Tik op Inloggen.' : /password/i.test(err.message) ? 'Wachtwoord niet sterk genoeg: ' + err.message : /not confirmed/i.test(err.message) ? 'Bevestig eerst je e-mailadres via de link in je mail.' : 'Lukt niet: ' + err.message; }
    render(true); return;
  }
  if (act === 'start') { openPlayer(null); return; }
  if (act === 'open') { openPlayer(+b.dataset.i); return; }
  if (act === 'progex') { S.progEx = b.dataset.ex; render(true); return; }
  if (act === 'bodysave') { saveBody(); return; }
  if (act === 'bodydel') { if (confirm('Meting van ' + dshort(b.dataset.d) + ' wissen?')) store.del('body', b.dataset.d); return; }
  if (act === 'sync') { store.retry(); store.start(); return; }
  if (act === 'logout') { if (confirm('Uitloggen? Niet-opgeslagen wijzigingen op dit toestel gaan verloren.')) store.signOut(); return; }
  if (act === 'expjson') { download('fullbody-' + today() + '.json', JSON.stringify(store.exportAll(), null, 1), 'application/json'); return; }
  if (act === 'expcsv') { download('fullbody-sets-' + today() + '.csv', '﻿' + csv(), 'text/csv'); return; }
  if (act === 'impdev') { try { const r = await fetch('../migratie.json', { cache: 'no-store' }); doImport(await r.json(), 'migratie.json'); } catch (err) { S.moreMsg = 'Niet gevonden: ' + err.message; render(true); } return; }
  if (act === 'exsave') { saveExercise(b.dataset.ex); return; }
  if (act === 'qparse') { S.qtext = $('#q-in').value; parseNow(S.qtext); render(true); return; }
  if (act === 'qfeel') { const it = S.quick[+b.dataset.k]; it.feel = it.feel === b.dataset.v ? null : b.dataset.v; render(true); return; }
  if (act === 'qcancel') { S.quick = null; render(true); return; }
  if (act === 'qsave') { saveQuick(); render(true); return; }
  if (act === 'drop') { S.skip[b.dataset.ex] = 'drop'; keepSkip(); if (S.p && EX[S.p.i] && EX[S.p.i].id === b.dataset.ex) advance(); else render(true); return; }
  if (act === 'short') { S.short = b.dataset.v === '1'; LS.set('fb-short-' + S.date, S.short); render(true); return; }
  if (!S.p) return;
  if (act === 'close') { S.p = null; S.draft = null; S.quick = null; wake(false); render(true); return; }
  if (act === 'tplus') { T.end = Math.max(T.end, Date.now()) + 15000; T.total += 15; T.over = false; clearInterval(T.int); T.int = setInterval(tick, 250); render(true); return; }
  if (act === 'tstop') { stopTimer(); render(true); return; }
  const ex = EX[S.p.i]; if (!ex) return;
  if (act === 'cardiotimer') { unlockAudio(); startTimer(cardioMin(ex) * 60, 'klaar met ' + ex.name.toLowerCase()); render(true); }
  else if (act === 'holdtimer') { unlockAudio(); const d = getDraft(ex, target(ex, S.date)); startTimer(parseInt(d.reps, 10) || 30, 'set opslaan'); render(true); }
  else if (act === 'cardiodone') { if (!isDone(ex)) saveLog(ex, (l) => { l.cardio = true; l.done = true; }); stopTimer(); advance(); }
  else if (act === 'var') { S.vars[ex.id] = b.dataset.v; S.draft = null; render(true); }
  else if (act === 'step') {
    const t = target(ex, S.date), d = getDraft(ex, t), f = b.dataset.f, dir = +b.dataset.d;
    if (f === 'kg') { let k = Math.max(0, Math.round(((num(d.kg) || 0) + dir * (ex.step || 2.5)) * 100) / 100); if (ex.maxKg && k > ex.maxKg) k = ex.maxKg; d.kg = k; }
    else d.reps = Math.max(0, (parseInt(d.reps, 10) || 0) + dir * (ex.type === 'time' ? 5 : 1));
    render(true);
  }
  else if (act === 'set') {
    if (Date.now() - lastSet < 900) return;
    const d = getDraft(ex, target(ex, S.date)), kg = ex.type === 'time' ? 0 : num(d.kg), reps = parseInt(d.reps, 10);
    if (kg == null || isNaN(reps) || reps < 1) { status('Vul gewicht en herhalingen in.', true); return; }
    lastSet = Date.now(); unlockAudio(); stopTimer();
    const v = currentVariant(ex);
    if (S.p.edit != null) { const i = S.p.edit; saveLog(ex, (l) => { l.sets[i] = Object.assign({}, l.sets[i], { kg, reps }); }); S.p.edit = null; S.draft = null; }
    else if (S.p.rp) { saveLog(ex, (l) => { l.sets.push({ kg, reps, rp: true, t: Date.now() }); }); S.p.rp = false; S.draft = null; }
    else { saveLog(ex, (l) => { l.sets.push({ kg, reps, t: Date.now() }); if (v) l.variant = v; else delete l.variant; }); S.p.extra = false; S.draft = null; afterSet(ex); }
    render(true);
  }
  else if (act === 'edit') { S.p.edit = +b.dataset.i; S.p.rp = false; S.draft = null; render(true); }
  else if (act === 'canceledit') { S.p.edit = null; S.p.rp = false; S.p.extra = false; S.draft = null; render(true); }
  else if (act === 'delset') { saveLog(ex, (l) => { l.sets.pop(); if (workSets(l).length < ex.sets) l.feel = null; }); S.draft = null; stopTimer(); render(true); }
  else if (act === 'extra') { S.p.extra = true; S.p.rp = false; S.draft = null; render(true); }
  else if (act === 'rp') { S.p.rp = true; S.p.extra = false; S.draft = null; render(true); }
  else if (act === 'feel') { const v = b.dataset.v; saveLog(ex, (l) => { l.feel = l.feel === v ? null : v; }); render(true); }
  else if (act === 'toalt') { S.skip[ex.id] = 'later'; keepSkip(); stopTimer(); openPlayer(EX.indexOf(altOf(ex))); }
  else if (act === 'skip') { S.skip[ex.id] = ex.optional || S.p.back ? 'drop' : 'later'; keepSkip(); stopTimer(); advance(); }
  else if (act === 'next') { if (!logOf(ex).feel) { S.skip[ex.id] = 'later'; keepSkip(); } advance(); }
});
document.addEventListener('input', (e) => { const t = e.target; if (t.dataset && t.dataset.f && S.draft) S.draft[t.dataset.f] = t.value.trim(); if (t.id === 'q-in') S.qtext = t.value; });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'q-in') { e.preventDefault(); S.qtext = e.target.value; parseNow(S.qtext); e.target.blur(); render(true); } });
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  const f = e.target.files[0];
  try { doImport(JSON.parse(await f.text()), f.name); } catch (err) { S.moreMsg = 'Kon het bestand niet lezen: ' + err.message; render(true); }
  e.target.value = '';
});
$('#date').addEventListener('change', (e) => { if (e.target.value) { S.date = e.target.value; S.draft = null; S.vars = {}; loadSkip(); render(true); } });
function saveBody() {
  const date = $('#b-date').value || today(), cur = D().body[date] || {}, doc = Object.assign({}, cur, { date }); let any = false;
  METRICS.forEach(([k]) => { const el = $('#b-' + k); const v = el ? num(el.value) : null; if (v != null) { doc[k] = v; any = true; } });
  const note = $('#b-note').value.trim(); if (note) { doc.note = note; any = true; }
  if (!any) { S.bodyMsg = 'Vul minstens één waarde in.'; render(true); return; }
  S.bodyMsg = 'Meting van ' + dshort(date) + ' bewaard.';
  store.put('body', date, doc);
}
function saveExercise(id) {
  const box = document.querySelector('details.exedit[data-ex="' + id + '"]'), cur = D().exercises[id]; if (!box || !cur) return;
  const next = Object.assign({}, cur);
  box.querySelectorAll('[data-ef]').forEach((el) => {
    const k = el.dataset.ef;
    if (el.type === 'checkbox') { if (k === 'active') { if (el.checked) delete next.active; else next.active = false; } else if (el.checked) next[k] = true; else delete next[k]; return; }
    if (k === 'detail') { next.detail = el.value.trim(); return; }
    const v = num(el.value); if (v == null) delete next[k]; else next[k] = v;
  });
  store.put('exercises', id, next);
  S.moreMsg = (next.name || id) + ' bewaard.';
}

/* ---------- start ---------- */
EX = exercises();
render(true);
store.start().then(() => { EX = exercises(); render(); });
