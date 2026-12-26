// Regole del Pietrogochi: tutto il gioco in minuti, senza grafica (così si può verificare da solo).
export const WAKE = 8;
export const STAGES = {
  egg: { n: 'Uovo', len: 5 },
  baby: { n: 'Cucciolino', len: 65, hr: 9, hp: 11, min: 2, poop: 28, empty: 240 },
  child: { n: 'Cucciolo', len: 3 * 1440, hr: 50, hp: 60, min: 8, poop: 180, bed: 21, empty: 600 },
  teen: { n: 'Adolescente', len: 3 * 1440, hr: 65, hp: 75, min: 16, poop: 200, bed: 22, empty: 720 },
  adult: { n: 'Adulto', hr: 80, hp: 90, min: 24, poop: 220, bed: 23, empty: 840 },
  senior: { n: 'Anziano', len: 2 * 1440, hr: 65, hp: 80, min: 22, poop: 190, bed: 21, empty: 720 },
};
export const FORMS = {
  uovo: { n: 'Uovo', d: 'Qualcuno, lì dentro, russa già.', stage: 'egg' },
  cucciolino: { n: 'Pietrino', d: 'Appena nato: fame, sonno, fame.', stage: 'baby', scale: .42, head: 1.36, fat: 1.05, wear: [] },
  cucciolo: { n: 'Pietro cucciolo', d: 'Tre giorni per scoprire il mondo.', stage: 'child', scale: .60, head: 1.22, fat: 1, wear: [] },
  bravo: { n: 'Pietro bravo', d: 'Adolescente curato con attenzione.', stage: 'teen', scale: .82, head: 1.08, fat: .97, wear: [] },
  ribelle: { n: 'Pietro ribelle', d: 'Adolescente con qualche chiamata ignorata.', stage: 'teen', scale: .82, head: 1.08, fat: .95, wear: ['occhiali_sole'] },
  re: { n: 'Re Pietro', d: 'Cure quasi perfette e disciplina piena.', stage: 'adult', scale: 1, head: 1, fat: 1, wear: ['corona'] },
  campione: { n: 'Pietro campione', d: 'Ben curato e forte nei giochi.', stage: 'adult', scale: 1, head: 1, fat: .97, wear: ['medaglia'] },
  rubacuori: { n: 'Pietro rubacuori', d: 'Tante cure, poca disciplina.', stage: 'adult', scale: 1, head: 1, fat: .98, wear: ['occhiali_sole'] },
  pancione: { n: 'Pietro pancione', d: 'Troppi biscotti, nessun rimpianto.', stage: 'adult', scale: 1, head: .97, fat: 1.22, wear: ['cappello_cuoco'] },
  pigrone: { n: 'Pietro pigrone', d: 'Cure così così: dorme e sospira.', stage: 'adult', scale: .98, head: 1, fat: 1.1, wear: ['berretto_notte'] },
  teppista: { n: 'Pietro teppista', d: 'Troppi errori e nessuna regola.', stage: 'adult', scale: 1, head: 1, fat: 1, wear: ['collare_borchie'] },
  super: { n: 'Super Pietro', d: 'Forma segreta: zero errori, disciplina piena e 10 partite vinte.', stage: 'adult', scale: 1.04, head: 1, fat: .97, wear: ['mantello'], secret: 1 },
  nonno: { n: 'Nonno Pietro', d: 'Gli ultimi due giorni, con gli occhiali.', stage: 'senior', scale: .97, head: 1, fat: 1.05, wear: ['occhiali_nonno'] },
};
const rnd = (a, b) => a + Math.random() * (b - a) | 0;
export function fresh(now = Date.now(), old = {}) {
  return { v: 1, stage: 'egg', form: 'uovo', gen: (old.gen || 0) + 1, clock: now, real: now, act: now, stageMin: 0, total: 0, age: 0, weight: 2, hunger: 1, happy: 1, disc: 0, poop: 0, poopAge: 0, poopT: 0, sick: false, doses: 0, sickT: 0, sickAt: 0, wasSick: false, sleep: false, light: true, lightT: 0, lightMiss: false, ht: 0, hpt: 0, emptyT: 0, call: null, called: false, fakeT: 0, fakeAt: 90, mistakes: 0, snack: 0, wins: 0, played: 0, life: 0, paused: false, cause: null,
    speed: old.speed || 1, away: old.away || 'live', sound: old.sound ?? true, lcd: old.lcd || false, seen: old.seen || { uovo: 1 }, past: old.past || [], log: [] };
}
export function log(s, t) { s.log.unshift({ t: s.clock, m: t }); s.log.length > 30 && (s.log.length = 30); }
const night = (s, st) => { const h = new Date(s.clock).getHours(); return st.bed && (h >= st.bed || h < WAKE); };
export const alive = s => s.stage !== 'egg' && s.stage !== 'dead';
function become(s, stage, form) {
  s.stage = stage; s.form = form; s.stageMin = 0; s.seen[form] = (s.seen[form] || 0) + 1; const st = STAGES[stage];
  s.weight = Math.max(s.weight, st.min); s.sickAt = st.len ? rnd(st.len * .3, st.len * .7) : rnd(1440, 3 * 1440); if (stage === 'baby') s.sickAt = 40; s.wasSick = false; s.fakeAt = rnd(240, 420); s.fakeT = 0;
}
export function die(s, cause) {
  const f = s.form; s.past.unshift({ gen: s.gen, form: f, age: s.age, weight: s.weight, cause, end: s.clock }); s.past.length > 40 && (s.past.length = 40);
  s.lastForm = f; s.stage = 'dead'; s.cause = cause; s.sleep = false; s.light = true; s.call = null; log(s, 'Pietro è diventato un angioletto a ' + s.age + (s.age === 1 ? ' anno.' : ' anni.'));
}
function evolve(s) {
  const m = s.mistakes, d = s.disc;
  if (s.stage === 'baby') { become(s, 'child', 'cucciolo'); s.hunger = Math.max(s.hunger, 2); s.happy = Math.max(s.happy, 2); }
  else if (s.stage === 'child') become(s, 'teen', m <= 3 ? 'bravo' : 'ribelle');
  else if (s.stage === 'teen') {
    const f = m === 0 && d >= 100 && s.wins >= 10 ? 'super' : s.weight >= 34 ? 'pancione' : m <= 2 && d >= 100 ? 're' : m <= 4 && s.wins >= 8 ? 'campione' : m <= 4 ? 'rubacuori' : m <= 8 || d >= 75 ? 'pigrone' : 'teppista';
    become(s, 'adult', f); s.life = Math.max(3, 14 - m) * 1440;
  } else if (s.stage === 'adult') become(s, 'senior', 'nonno');
  log(s, 'È cresciuto: ora è ' + FORMS[s.form].n + '.');
}
export function sicken(s, why) { if (s.sick) return; s.sick = true; s.sickT = 0; s.doses = Math.random() < .5 ? 1 : 2; log(s, 'Si è ammalato' + (why ? ': ' + why : '') + '.'); }
// un minuto di vita. Ritorna un evento o null
export function minute(s) {
  if (s.paused || s.stage === 'dead') return null;
  s.clock += 60000; s.stageMin++; s.total++; const st = STAGES[s.stage]; let ev = null;
  if (s.stage === 'egg') { if (s.stageMin >= st.len) { become(s, 'baby', 'cucciolino'); log(s, 'L’uovo si è schiuso. Ciao, Pietrino!'); return 'hatch'; } return null; }
  const nt = night(s, st);
  if (nt && !s.sleep) { s.sleep = true; s.lightT = 0; s.lightMiss = false; s.call = null; log(s, 'Si è addormentato.'); ev = 'sleep'; }
  if (!nt && s.sleep) { s.sleep = false; s.light = true; s.age++; s.call = null; log(s, 'Buongiorno! Ora ha ' + s.age + (s.age === 1 ? ' anno.' : ' anni.')); ev = 'wake'; }
  if (s.sick) { if (!s.sleep) s.sickT++; if (s.sickT >= 1080) { die(s, 'malattia non curata'); return 'dead'; } }
  if (s.poop) { s.poopAge++; if (s.poopAge >= 360 && !s.sick && !s.sleep) { sicken(s, 'troppi bisognini in giro'); s.poopAge = 0; ev = 'sick'; } }
  if (s.sleep) { if (s.light) { s.lightT++; if (!s.call) { s.call = { k: 'luce', t: 0 }; ev = 'call'; } if (s.lightT >= 60 && !s.lightMiss) { s.lightMiss = true; s.mistakes++; log(s, 'Ha dormito con la luce accesa.'); } } else if (s.call) s.call = null; return ev; }
  if (++s.ht >= st.hr) { s.ht = 0; if (s.hunger > 0) s.hunger--; }
  if (++s.hpt >= st.hp) { s.hpt = 0; if (s.happy > 0) s.happy--; }
  if (s.total % 60 === 0 && s.snack > 0) s.snack--;
  if (s.hunger === 0) { if (++s.emptyT >= st.empty) { die(s, 'troppa fame'); return 'dead'; } } else s.emptyT = 0;
  const need = s.hunger === 0 ? 'fame' : s.happy === 0 ? 'gioia' : null;
  if (!need) { s.called = false; if (s.call && s.call.k !== 'capriccio') s.call = null; }
  else if (!s.called) { s.called = true; s.call = { k: need, t: 0 }; ev = 'call'; }
  if (s.call) { if (++s.call.t > 15) { if (s.call.k !== 'capriccio') { s.mistakes++; log(s, s.call.k === 'fame' ? 'Aveva fame e nessuno è arrivato.' : 'Si annoiava e nessuno è arrivato.'); } s.call = null; } }
  else if (s.disc < 100 && !s.sick && !need && ++s.fakeT >= s.fakeAt) { s.fakeT = 0; s.fakeAt = rnd(240, 420); s.call = { k: 'capriccio', t: 0 }; ev = 'call'; }
  if (++s.poopT >= st.poop) { s.poopT = 0; if (!s.poop) s.poopAge = 0; s.poop = Math.min(4, s.poop + 1); if (s.poop === 4 && !s.sick) sicken(s, 'troppi bisognini in giro'); ev = 'poop'; }
  if (!s.wasSick && s.stageMin >= s.sickAt) { s.wasSick = true; sicken(s); ev = 'sick'; }
  const end = s.stage === 'adult' ? s.life : st.len;
  if (s.stage === 'baby' && s.stageMin >= end) { s.sick = false; s.sickT = 0; }
  if (s.stageMin >= end && !s.sick) { if (s.stage === 'senior') { die(s, 'una vita lunga e felice'); return 'dead'; } evolve(s); return 'evolve'; }
  return ev;
}
// recupera il tempo passato a pagina chiusa
export function catchUp(s, now) {
  const m = Math.floor((now - s.real) / 60000); s.real = now;
  if (m <= 0 || s.stage === 'dead') return 0; if (s.paused) return 0;
  if (s.away === 'wait') { s.clock = now; return 0; }
  for (let i = 0; i < Math.min(m, 60 * 1440); i++) if (minute(s) === 'dead') break;
  if (s.speed === 1) s.clock = now; return m;
}
// azioni: ritornano {a: animazione, m: messaggio, ok}
const no = m => ({ a: 'dice_no', m, ok: false });
export const act = {
  warm(s) { s.stageMin++; return { ok: true, m: 'Uovo al calduccio' }; },
  meal(s) { if (s.hunger >= 4) return no('È sazio'); return act._eat(s, () => { s.hunger++; s.weight++; s.ht = 0; }, 'Gnam, crocchette'); },
  snack(s) { return act._eat(s, () => { s.happy = Math.min(4, s.happy + 1); s.weight += 2; s.snack++; s.hpt = 0; if (s.snack >= 6) { sicken(s, 'troppi biscotti'); s.snack = 0; } }, 'Biscotto!'); },
  _eat(s, f, m) { if (s.sleep) return { ok: false, m: 'Sta dormendo' }; if (s.sick) return no('Sta male, non mangia'); if (s.hunger > 0 && s.disc < 100 && Math.random() < .14 * (1 - s.disc / 100)) { s.call = { k: 'capriccio', t: 0 }; return no('Fa i capricci!'); } f(); act._sat(s); return { ok: true, a: 'mangia', m }; },
  _sat(s) { if (s.call && ((s.call.k === 'fame' && s.hunger > 0) || (s.call.k === 'gioia' && s.happy > 0))) s.call = null; if (s.hunger > 0 && s.happy > 0) s.called = false; },
  light(s, on) { s.light = on; if (!on && s.call?.k === 'luce') s.call = null; return { ok: true, m: on ? 'Luce accesa' : s.sleep ? 'Buonanotte, Pietro' : 'Luce spenta' }; },
  canPlay(s) { return s.sleep ? { ok: false, m: 'Sta dormendo' } : s.sick ? no('Sta male, non gioca') : { ok: true }; },
  played(s, wins) { s.played++; s.weight = Math.max(STAGES[s.stage].min, s.weight - 1); const w = wins >= 3; if (w) { s.happy = Math.min(4, s.happy + 1); s.wins++; s.hpt = 0; act._sat(s); } return { ok: w, a: w ? 'balla' : 'triste', m: wins + ' su 5: ' + (w ? 'evviva!' : 'riprova') }; },
  medicine(s) { if (!s.sick) return no('Non è malato'); if (--s.doses > 0) return { ok: true, a: 'dice_no', m: 'Serve un’altra dose' }; s.sick = false; s.sickT = 0; log(s, 'È guarito.'); return { ok: true, a: 'si_scrolla', m: 'È guarito!' }; },
  clean(s) { const n = s.poop; s.poop = 0; s.poopAge = 0; if (n) log(s, 'Pulizia fatta.'); return { ok: true, a: s.sleep || s.sick ? null : 'si_scrolla', m: n ? 'Tutto pulito!' : 'Una sciacquata' }; },
  scold(s) { if (s.sleep) return { ok: false, m: 'Sta dormendo' }; if (s.call?.k === 'capriccio') { s.call = null; s.disc = Math.min(100, s.disc + 25); return { ok: true, a: 'sgridato', m: 'Ha capito. Disciplina +25' }; } s.happy = Math.max(0, s.happy - 1); return { ok: false, a: 'sgridato', m: 'Non aveva fatto nulla!' }; },
};
