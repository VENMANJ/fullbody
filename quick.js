// Snelinvoer: zet korte berichten zoals "chest press 55 12,12,8 zwaar" om in sets.
// Elke regel (of stuk gescheiden door ;) is één oefening.

const FEELS = [
  ['zwaar', /\b(zwaar+|pittig|moeilijk|zwaarder|loodzwaar|heavy|hard)\b/],
  ['makkelijk', /\b(makkelijk|makkie|licht|easy|simpel|eitje)\b/],
  ['goed', /\b(goed|prima|lekker+|oke|oké|ok|top|net goed|redelijk)\b/],
];
const num = (s) => parseFloat(String(s).replace(',', '.'));

function aliasList(exercises) {
  const out = [];
  exercises.forEach((ex) => {
    const names = new Set([ex.name.toLowerCase(), ex.id.toLowerCase(), ...(ex.aliases || []).map((a) => a.toLowerCase())]);
    names.forEach((a) => out.push([a, ex]));
  });
  return out.sort((a, b) => b[0].length - a[0].length);
}

export function parseLine(line, exercises, ctxEx, guessKg) {
  let s = ' ' + line.toLowerCase().replace(/[×]/g, 'x').replace(/\s+/g, ' ').trim() + ' ';
  const r = { raw: line.trim(), ex: null, sets: [], feel: null, skip: false, assumedKg: false, problems: [] };

  for (const [a, ex] of aliasList(exercises)) {
    const re = new RegExp('(^|[^a-z])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[^a-z]|$)');
    if (re.test(s)) { r.ex = ex; s = s.replace(re, '$1 '); break; }
  }
  if (!r.ex) r.ex = ctxEx || null;

  if (/\bbezet\b/.test(s)) { r.skip = true; return r; }
  for (const [f, re] of FEELS) { if (re.test(s)) { r.feel = f; s = s.replace(re, ' '); break; } }

  const isTime = r.ex && r.ex.type === 'time';
  let kg = null, reps = [], rp = [];

  // rest-pause: "+4", "rp 4", "4 rp", "rest-pause 4"
  s = s.replace(/(?:\+\s*|\brp\s*|\brest[- ]?pause\s*)(\d+)\b|\b(\d+)\s*rp\b/g, (_, a, b) => { rp.push(+(a || b)); return ' '; });
  // gewicht met eenheid
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*(kg|kilo)\b/g, (_, v) => { kg = num(v); return ' '; });
  // "met 55" / "@55" / "op 55"
  s = s.replace(/(?:\bmet\b|@|\bop\b)\s*(\d+(?:[.,]\d+)?)/g, (_, v) => { if (kg == null) kg = num(v); return ' '; });
  // seconden bij plank: "30s", "45 sec"
  s = s.replace(/(\d+)\s*(s|sec|seconden)\b/g, (_, v) => { reps.push(+v); return ' '; });
  // sets x herhalingen: "3x12"
  s = s.replace(/\b(\d+)\s*x\s*(\d+)\b/g, (_, a, b) => { for (let i = 0; i < Math.min(+a, 10); i++) reps.push(+b); return ' '; });
  // lijst "12,12,8" / "12-12-8" / "12/12/8"; "17,5" (2 items, tweede 5/25/75) is een decimaal gewicht
  s = s.replace(/\b\d+(?:\s*[,/\-]\s*\d+)+\b/g, (m) => {
    const parts = m.split(/\s*[,/\-]\s*/);
    if (parts.length === 2 && m.includes(',') && /^(5|25|75)$/.test(parts[1]) && kg == null) { kg = num(parts.join('.')); return ' '; }
    parts.forEach((p) => reps.push(+p));
    return ' ';
  });
  // losse getallen
  const loose = (s.match(/\d+(?:[.,]\d+)?/g) || []).map(num);
  if (loose.length) {
    if (isTime) reps.push(...loose);
    else if (reps.length) { if (kg == null) kg = loose[0]; }
    else {
      const g = guessKg != null ? guessKg : null;
      const kgish = (v) => v % 1 !== 0 || v > 30 || (g != null && Math.abs(v - g) <= Math.max(2, g * 0.25));
      const idx = kg == null ? loose.findIndex(kgish) : -1;
      if (idx >= 0) { kg = loose[idx]; loose.splice(idx, 1); }
      reps.push(...loose);
    }
  }
  if (isTime) kg = 0;
  if (!reps.length && !rp.length && !r.feel) r.problems.push('Geen herhalingen gevonden.');
  if (kg == null && (reps.length || rp.length)) {
    if (guessKg != null) { kg = guessKg; r.assumedKg = true; } else r.problems.push('Geen gewicht gevonden.');
  }
  if (!r.ex) r.problems.push('Welke oefening? Begin met de naam, bijvoorbeeld "chest press".');
  reps.forEach((n) => r.sets.push({ kg, reps: n }));
  rp.forEach((n) => r.sets.push({ kg, reps: n, rp: true }));
  return r;
}

export function parseQuick(text, exercises, ctxEx, guessFor) {
  return String(text || '').split(/\n|;/).map((l) => l.trim()).filter(Boolean)
    .map((l) => {
      const first = parseLine(l, exercises, ctxEx, null);
      return first.ex ? parseLine(l, exercises, ctxEx, guessFor(first.ex)) : first;
    });
}
