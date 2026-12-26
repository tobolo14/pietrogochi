import * as G from './game.js';
const $ = i => document.getElementById(i), KEY = 'pietrogochi1', MODEL_BYTES = 5298740;
const P = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = [
  ['cibo', 'Cibo', P('<path d="M3 12h18l-2 7H5z"/><path d="M7 9a5 4 0 0 1 10 0"/>')], ['luce', 'Luce', P('<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0l-.5 3h-6z"/>')],
  ['gioco', 'Gioco', P('<circle cx="12" cy="12" r="9"/><path d="M5 6c4 3 4 9 0 12M19 6c-4 3-4 9 0 12"/>')], ['medicina', 'Medicina', P('<path d="m14 3 7 7M17.5 6.5l-9 9-4 .5.5-4 9-9M9 9l3 3M4.500 19.500 2.500 21.500"/>')],
  ['bagno', 'Bagno', P('<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2.500 2.500 0 0 1 5 0M7 19v2M17 19v2"/>')], ['stato', 'Stato', P('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>')],
  ['disciplina', 'Disciplina', P('<path d="M4 10v4h4l7 5V5L8 10zM19 9v6"/>')], ['chiama', 'Attenzione', P('<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>')]];
$('top').innerHTML = ICONS.slice(0, 4).map((x, i) => `<button data-i="${i}" aria-label="${x[1]}" title="${x[1]}">${x[2]}</button>`).join('');
$('bot').innerHTML = ICONS.slice(4).map((x, i) => `<button data-i="${i + 4}" aria-label="${x[1]}" title="${x[1]}">${x[2]}</button>`).join('');
{ // stelle sul guscio
  const star = (x, y, r) => `<path fill="#fff" opacity=".9" d="M${Array.from({ length: 10 }, (_, k) => { const q = k % 2 ? r * .42 : r; return (x + Math.sin(k * Math.PI / 5) * q).toFixed(1) + ' ' + (y - Math.cos(k * Math.PI / 5) * q).toFixed(1); }).join('L')}z"/>`;
  document.querySelector('svg.st').innerHTML = [[105, 62, 9], [325, 62, 9], [72, 112, 7], [358, 112, 7], [38, 190, 9], [392, 190, 9], [30, 262, 6], [401, 262, 6], [36, 332, 9], [394, 332, 9], [66, 392, 8], [364, 392, 8], [104, 436, 7], [326, 436, 7], [160, 474, 7], [270, 474, 7]].map(a => star(...a)).join('');
}
// ---------- salvataggio ----------
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { } } };
const valid = x => x && x.v === 1 && (G.STAGES[x.stage] || x.stage === 'dead') && G.FORMS[x.form] && Number.isFinite(x.clock) && Number.isFinite(x.real);
const adopt = x => Object.assign(G.fresh(), structuredClone(x), { gen: x.gen || 1 });
let S = store.get(); S = valid(S) ? adopt(S) : G.fresh();
let remote = null, remoteReady = false, writing = false, dirty = false;
async function push() { if (!remoteReady) return; if (writing) { dirty = true; return; } writing = true; try { await remote.set(JSON.parse(JSON.stringify(S))); } catch { } writing = false; if (dirty) { dirty = false; push(); } }
function save(user) { S.real = Date.now(); if (user) S.act = Date.now(); store.set(S); if (user) push(); }
async function pull() { if (!remote) return; try { const n = await remote.get(); if (n.metadata?.fromCache && !n.exists) return; const d = n.exists ? n.data() : null; if (valid(d) && (d.act > S.act || (S.gen === 1 && S.stage === 'egg' && d.stage !== 'egg'))) { S = adopt(d); G.catchUp(S, Date.now()); closeMenu(); sync(true); draw(); } if (!n.metadata?.fromCache) { const first = !remoteReady; remoteReady = true; if (first) push(); } } catch { } }
(async () => { try { const db = await window.claude?.use?.('db'), u = await window.claude?.use?.('user'); const id = db && u && await u.id(); if (!id) return; remote = db.doc('data/users/' + id + '/salvataggio'); await pull(); } catch { } })();
// ---------- suoni ----------
let ac; const tone = (f, t = 0, d = .08, type = 'square', v = .05, to) => { if (!S.sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d); };
const snd = { tap: () => tone(1250, 0, .05), ok: () => { tone(880); tone(1320, .08); }, no: () => { tone(260, 0, .12); tone(190, .12, .16); }, call: () => [0, .16, .32, .6, .76, .92].forEach(t => tone(2100, t, .09)), win: () => [660, 880, 990, 1320].forEach((f, i) => tone(f, i * .1, .12)), grow: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .13, .18)), sad: () => [440, 392, 349, 262].forEach((f, i) => tone(f, i * .28, .34, 'triangle', .09)), bark: () => { for (const t of [0, .38]) { tone(260, t, .16, 'sawtooth', .16, 90); tone(520, t, .1, 'square', .04, 140); } }, snort: () => { for (let i = 0; i < 5; i++) tone(95 + i * 6, i * .06, .05, 'sawtooth', .11); } };
addEventListener('pointerdown', () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.state === 'suspended' && ac.resume(); } catch { } }, true);
// ---------- scena ----------
let T = null, view = 'gioca', studioForm = null; const bio = f => ({ scale: 1, head: 1, fat: 1, wear: [], ...G.FORMS[f] });
function sync(now) {
  if (!T || view === 'studio') return; const s = S, egg = s.stage === 'egg', dead = s.stage === 'dead', f = dead ? s.lastForm || 'nonno' : s.form;
  T.egg.visible = egg; T.dog.visible = !egg; const b = bio(egg ? 'cucciolino' : f); const over = G.alive(s) ? Math.max(0, (s.weight - G.STAGES[s.stage].min - 5) / 40) : 0;
  T.look({ ...b, fat: b.fat + Math.min(.22, over), now }); T.poops.forEach((p, i) => p.visible = i < s.poop && !egg && !dead); T.dark = !s.light; T.zz = s.sleep; T.float = dead; T.lcd = s.lcd; T.alert = !!s.call && !menu;
  const mood = dead ? 'riposo_eterno' : s.sleep ? 'dorme' : s.sick ? 'malato' : s.hunger === 0 || s.happy === 0 ? 'triste' : 'fermo'; const walk = mood === 'fermo' && !s.paused && !menu;
  if (T.rest !== mood || !walk) { T.rest = mood; if (!walk || T.goal == null) T.loop(mood); } T.wander(walk); T.home = !walk; T.face = menu?.k === 'g1' || menu?.k === 'g2' ? 0 : dead ? .5 : .42; if (s.paused) T.speed = 0; else T.speed = 1;
}
let sayT; function say(m) { const e = $('say'); e.textContent = m; e.hidden = !m; clearTimeout(sayT); sayT = setTimeout(() => e.hidden = true, 2600); }
function react(r, then) { if (r.m) say(r.m); r.ok === false ? snd.no() : snd.ok(); if (r.a && T) T.play(r.a, then); else then && then(); sync(); draw(); save(true); }
// ---------- menu sullo schermo ----------
let sel = -1, menu = null; const M = $('menu'), HEART = on => `<svg viewBox="0 0 24 24" fill="${on ? '#1f2616' : 'none'}" stroke="#1f2616" stroke-width="2.4"><path d="M12 20S3.500 14.500 3.500 8.700A4.600 4.600 0 0 1 12 6.300a4.600 4.600 0 0 1 8.500 2.400C20.500 14.500 12 20 12 20z"/></svg>`;
const hearts = (t, n) => `<span>${t}</span><div class="hb">${[0, 1, 2, 3].map(i => HEART(i < n)).join('')}</div>`;
function closeMenu() { clearTimeout(menu?.tm); menu = null; M.hidden = true; M.className = 'menu'; sync(); }
function list(items, title) { menu = { k: 'list', items, cur: 0, title }; paint(); }
function paint() {
  M.hidden = false; $('say').hidden = true; M.className = 'menu'; const m = menu;
  if (m.k === 'list') M.innerHTML = `<span>${m.title}</span>` + m.items.map((x, i) => `<button data-m="${i}" class="${i === m.cur ? 'cur' : ''}">${x[0]}</button>`).join('');
  else if (m.k === 'stat') { const s = S, f = G.FORMS[s.form]; M.innerHTML = [`<span>${f.n}</span><b>${s.age} ${s.age === 1 ? 'anno' : 'anni'}</b><b>${s.weight} kg</b><small>Generazione ${s.gen}</small>`, hearts('Fame', s.hunger) + hearts('Felicità', s.happy), `<span>Disciplina</span><div class="bar"><i style="width:${s.disc}%"></i></div><b>${s.disc}%</b>`, `<span>Partite vinte</span><b>${s.wins} su ${s.played}</b><small>Errori di cura: ${s.mistakes}</small>`][m.cur] + '<small>A avanti, C esci</small>'; }
  else if (m.k === 'clock') M.innerHTML = `<b>${hm(S.clock)}</b><small>Ora di Pietro</small>`;
  else if (m.k === 'g1' || m.k === 'g2') { M.className = 'menu bare'; M.innerHTML = `<div class="q">${m.html}</div>`; }
  if (T) sync();
}
const hm = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
function choose(i) {
  sel = i; const s = S; if (menu) closeMenu(); draw();
  if (s.paused) { say('È in pausa'); return snd.no(); }
  if (s.stage === 'egg' && i !== 5) { say('È ancora nell’uovo'); return snd.no(); } if (s.stage === 'dead') return say('Premi B per un nuovo uovo');
  const g = () => { const c = G.act.canPlay(s); return c.ok ? null : c; };
  [() => list([['Pappa', () => eat('meal')], ['Biscotto', () => eat('snack')]], 'Cosa mangia?'), () => list([['Accesa', () => react(G.act.light(s, true))], ['Spenta', () => react(G.act.light(s, false))]], 'Luce'),
  () => { const c = g(); c ? react(c) : list([['Destra o sinistra', () => game('g1')], ['Più alto o più basso', () => game('g2')]], 'A cosa giochiamo?'); },
  () => react(G.act.medicine(s)), () => react(G.act.clean(s)), () => { menu = { k: 'stat', cur: 0 }; snd.tap(); paint(); }, () => { const r = G.act.scold(s); react(r); }, () => { say(why()); snd.tap(); }][i]();
}
const why = () => { const c = S.call; return !c ? S.sick ? 'Sta male: medicina!' : S.poop ? 'C’è da pulire' : 'Tutto a posto' : { fame: 'Ha fame!', gioia: 'Vuole giocare!', luce: 'Spegni la luce!', capriccio: 'Ti chiama: ma cosa vuole?' }[c.k]; };
function eat(k) { const r = G.act[k](S); if (r.ok && T) { T.wander(false); if (k === 'meal') { const z = T.scale; T.home = true; T.face = .42; T.bowl.visible = true; T.bowl.scale.setScalar(z); T.bowl.position.set(Math.sin(.42) * .93 * z + T.x * 0, 0, Math.cos(.42) * .93 * z); T.x = 0; } else T.biscuit.visible = true; T.biscuit.scale.setScalar(Math.max(.6, T.scale)); setTimeout(snd.snort, 500); } react(r, () => { if (T) T.bowl.visible = T.biscuit.visible = false; sync(); }); }
// ---------- giochi ----------
function game(k) { menu = { k, round: 0, wins: 0, wait: false, n: 1 + Math.random() * 9 | 0 }; ask(); }
function ask() { const m = menu; if (m.round === 5) { const r = G.act.played(S, m.wins); closeMenu(); r.ok ? snd.win() : 0; if (r.ok && T) T.love(); return react(r); } m.wait = false; m.html = m.k === 'g1' ? `Giro ${m.round + 1} di 5<br>A sinistra, C destra` : `Giro ${m.round + 1} di 5: ora è <b>${m.n}</b><br>A più alto, C più basso`; paint(); }
function guess(a) {
  const m = menu; if (m.wait) return; m.wait = true; let win, end; const next = () => { m.tm = setTimeout(() => menu === m && ask(), 900); };
  if (m.k === 'g1') { const left = Math.random() < .5; win = left === a; T?.play(left ? 'guarda_destra' : 'guarda_sinistra'); end = left ? 'Sinistra' : 'Destra'; m.html = 'Pietro si gira…'; paint(); m.tm = setTimeout(() => { if (menu !== m) return; done(); }, 700); }
  else { let n; do n = 1 + Math.random() * 9 | 0; while (n === m.n); win = (n > m.n) === a; end = `È <b>${n}</b>`; m.n = n; T?.play(win ? 'abbaia' : 'dice_no'); done(); }
  function done() { m.round++; if (win) { m.wins++; snd.ok(); } else snd.no(); m.html = `${end}: ${win ? 'indovinato!' : 'sbagliato'}`; paint(); next(); }
}
// ---------- tasti ----------
function A() { snd.tap(); if (S.stage === 'dead') return; if (menu?.k === 'list') { menu.cur = (menu.cur + 1) % menu.items.length; return paint(); } if (menu?.k === 'stat') { menu.cur = (menu.cur + 1) % 4; return paint(); } if (menu?.round != null) return guess(true); if (menu) closeMenu(); sel = (sel + 1) % 8; if (ICONS[sel]) say(ICONS[sel][1]); draw(); }
function B() { if (S.stage === 'dead') return restart(); if (menu?.k === 'list') { const f = menu.items[menu.cur][1]; closeMenu(); return f(); } if (menu?.k === 'stat') return A(); if (menu?.round != null) return; if (menu) { snd.tap(); return closeMenu(); } if (sel < 0) { snd.tap(); menu = { k: 'clock' }; return paint(); } choose(sel); }
function C() { snd.tap(); if (menu?.round != null) return guess(false); if (menu) return closeMenu(); sel = -1; draw(); }
const down = new Set(); function press(k) { down.add(k); if (down.has('A') && down.has('C')) { down.clear(); return toggleSound(); } setTimeout(() => { if (down.delete(k)) ({ A, B, C })[k](); }, k === 'B' ? 0 : 70); }
for (const k of 'ABC') $('b' + k).addEventListener('click', () => press(k));
addEventListener('keydown', e => { if (view !== 'gioca' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = e.key.toUpperCase(); if ('ABC'.includes(k) && k.length === 1) press(k); });
document.querySelectorAll('.ic').forEach(d => d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { if (sel === +b.dataset.i && menu) { snd.tap(); closeMenu(); sel = -1; draw(); } else choose(+b.dataset.i); } }));
M.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { menu.cur = +b.dataset.m; B(); } else if (menu?.k === 'stat') A(); else if (menu?.k === 'clock') closeMenu(); });
let petAt = 0; $('view').addEventListener('click', e => {
  if (view !== 'gioca' || menu || e.target.id !== 'cv' || S.paused || !T) return; if (S.stage === 'dead') return;
  if (S.stage === 'egg') { G.act.warm(S); T.shake = Math.min(1.4, T.shake + .7); snd.tap(); say(`Si schiude tra ${Math.max(0, 5 - S.stageMin)} min`); return; }
  if (S.sleep) return say('Shhh, dorme'); if (S.sick) return say('Sta male…'); if (T.once) return; const n = Date.now(); T.play('coccole'); T.love(); snd.snort(); if (n - petAt > 60000) { petAt = n; S.hpt = Math.max(0, S.hpt - 15); save(true); }
});
// ---------- pannello ----------
const bar = (t, v, max, x) => `<span>${t}</span><div><i class="${v / max <= .25 ? 'low' : ''}" style="width:${v / max * 100}%"></i></div><b>${x}</b>`;
function draw() {
  const s = S, f = G.FORMS[s.stage === 'dead' ? s.lastForm || 'nonno' : s.form]; document.querySelectorAll('.ic button').forEach((b, i) => { b.classList.toggle('on', i === sel); b.classList.toggle('lit', i === 7 && !!s.call); });
  $('nm').textContent = s.stage === 'dead' ? 'Ciao, Pietro' : f.n; $('ds').textContent = s.stage === 'dead' ? `È diventato un angioletto a ${s.age} ${s.age === 1 ? 'anno' : 'anni'}: ${s.cause}. Premi B per un nuovo uovo.` : s.stage === 'egg' ? `${f.d} Si schiude tra ${Math.max(0, 5 - s.stageMin)} minuti; toccalo per scaldarlo.` : `${f.d} ${s.age} ${s.age === 1 ? 'anno' : 'anni'}, ${s.weight} kg, ore ${hm(s.clock)}.`;
  $('mt').hidden = !G.alive(s); $('mt').innerHTML = bar('Fame', s.hunger, 4, s.hunger + '/4') + bar('Felicità', s.happy, 4, s.happy + '/4') + bar('Disciplina', s.disc, 100, s.disc + '%');
  $('speed').value = s.speed; $('away').value = s.away; $('snd').textContent = s.sound ? 'Suono acceso' : 'Suono spento'; $('lcdb').textContent = s.lcd ? 'Schermo 3D' : 'Schermo a pixel'; $('pau').textContent = s.paused ? 'Riprendi' : 'Pausa'; $('pau').classList.toggle('on', s.paused);
  $('log').replaceChildren(...(s.log.length ? s.log : [{ t: s.clock, m: 'Un uovo nuovo sul pavimento di casa.' }]).map(l => { const li = document.createElement('li'), t = document.createElement('time'); t.textContent = hm(l.t); li.append(t, l.m); return li; }));
}
function toggleSound() { S.sound = !S.sound; say(S.sound ? 'Suono acceso' : 'Suono spento'); draw(); save(true); }
$('snd').onclick = toggleSound; $('lcdb').onclick = () => { S.lcd = !S.lcd; sync(); draw(); save(true); }; $('pau').onclick = () => { S.paused = !S.paused; if (S.speed === 1) S.clock = Date.now(); if (menu) closeMenu(); say(S.paused ? 'In pausa' : 'Eccoci!'); sync(); draw(); save(true); };
$('speed').onchange = e => { S.speed = +e.target.value; if (S.speed === 1) S.clock = Date.now(); acc = 0; draw(); save(true); }; $('away').onchange = e => { S.away = e.target.value; save(true); };
function restart() { if (G.alive(S)) S.past.unshift({ gen: S.gen, form: S.form, age: S.age, weight: S.weight, cause: 'nuovo uovo', end: S.clock }); S = G.fresh(Date.now(), S); sel = -1; if (menu) closeMenu(); if (T) { T.stopOnce(); T.x = 0; } sync(true); snd.grow(); say('Un nuovo uovo!'); draw(); save(true); }
$('rst').onclick = () => $('dlg').showModal(); $('dn').onclick = () => $('dlg').close(); $('dy').onclick = () => { $('dlg').close(); restart(); };
// ---------- tempo ----------
let acc = 0, last = performance.now();
function event(ev) {
  if (!ev) return; if (ev === 'hatch') { closeMenu(); T?.burst(); snd.grow(); sync(true); T?.play('salta_felice'); say('È nato!'); } else if (ev === 'evolve') { closeMenu(); T?.burst(); snd.grow(); sync(); T?.play('balla'); say('È cresciuto!'); } else if (ev === 'dead') { closeMenu(); T?.stopOnce(); snd.sad(); sync(); say('Ciao, Pietro…'); }
  else { if (ev === 'call') { snd.call(); setTimeout(() => S.call && !S.sleep && !menu && (snd.bark(), T?.play('abbaia')), 1100); } if (ev === 'poop' && !menu) T?.play('bisognino', () => sync()); else sync(); if (ev === 'sick') { T?.stopOnce(); snd.sad(); say('Non sta bene…'); } if (ev === 'wake') { snd.grow(); say('Buongiorno!'); } if (menu && (ev === 'sleep' || ev === 'sick')) closeMenu(); } draw(); save();
}
setInterval(() => { const n = performance.now(), dt = n - last; last = n; if (document.hidden || S.paused || S.stage === 'dead') { if (S.paused) S.real = Date.now(); return; } if (dt > 5000) return resume(); acc += dt * S.speed; let k = 0, ch = false; while (acc >= 60000 && k++ < 90) { acc -= 60000; const e = G.minute(S); ch = true; if (e) event(e); if (S.stage === 'dead') break; } if (S.stage === 'egg' && S.stageMin >= 5) event(G.minute(S)); if (ch) { sync(); draw(); if (menu?.k === 'stat' || menu?.k === 'clock') paint(); save(); } }, 250);
function resume() { last = performance.now(); acc = 0; const f = S.form, d = S.stage; const m = G.catchUp(S, Date.now()); if (m > 20 && G.alive(S)) say(S.form !== f ? 'È cresciuto mentre eri via!' : 'Bentornato!'); if (d !== S.stage && S.stage === 'dead') snd.sad(); store.set(S); sync(true); draw(); }
addEventListener('pagehide', () => save());
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); push(); } else { resume(); pull(); } });
// ---------- sezioni ----------
const VIEWS = ['gioca', 'studio', 'album', 'regole'];
function go(v) { if (!VIEWS.includes(v)) v = 'gioca'; view = v; VIEWS.forEach(x => $(x).hidden = x !== v); document.querySelectorAll('nav button').forEach(b => b.dataset.go === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (T) { const st = v === 'studio'; if (st) { closeMenu(); T.stopOnce(); $('stage').append($('cv')); T.setMode('studio'); T.egg.visible = false; T.dog.visible = true; T.poops.forEach(p => p.visible = false); T.bowl.visible = T.biscuit.visible = T.zz = T.float = T.alert = false; T.dark = false; T.speed = +$('spd').value; $('frm').value = studioForm || 're'; form(); anim('fermo'); } else { $('view').prepend($('cv')); T.setMode('game'); T.offsets = {}; T.skeleton(false); $('skb').textContent = 'Mostra scheletro'; T.orbit.autoRotate = false; T.rest = null; sync(true); } } if (v === 'album') album(); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { location.hash = b.dataset.go; go(b.dataset.go); }); addEventListener('hashchange', () => go(location.hash.slice(1)));
const nice = s => s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()).replace('da la', 'dà la').replace('Da la', 'Dà la'); function anim(n) { T.loop(n); document.querySelectorAll('#an button').forEach(b => b.classList.toggle('on', b.dataset.n === n)); } function form() { studioForm = $('frm').value; T.look({ ...bio(studioForm), now: true }); }
$('frm').innerHTML = Object.entries(G.FORMS).slice(1).map(([k, f]) => `<option value="${k}">${f.n}</option>`).join(''); $('frm').onchange = form; $('spd').oninput = e => T && (T.speed = +e.target.value);
const BN = { testa: 'Testa', collo: 'Collo', mandibola: 'Bocca', orecchioS: 'Orecchio sinistro', orecchioD: 'Orecchio destro', petto: 'Petto', schiena: 'Schiena', bacino: 'Bacino', coda: 'Coda', spallaS: 'Zampa davanti sinistra', gomitoS: 'Gomito sinistro', spallaD: 'Zampa davanti destra', gomitoD: 'Gomito destro', ancaS: 'Zampa dietro sinistra', ginocchioS: 'Ginocchio sinistro', ancaD: 'Zampa dietro destra', ginocchioD: 'Ginocchio destro', occhioS: 'Occhio sinistro', occhioD: 'Occhio destro' };
$('bn').innerHTML = Object.entries(BN).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); const RS = ['rx', 'ry', 'rz']; $('bn').onchange = () => { const o = T?.offsets[$('bn').value] || [0, 0, 0]; RS.forEach((r, i) => $(r).value = o[i]); }; RS.forEach(r => $(r).oninput = () => T && (T.offsets[$('bn').value] = RS.map(q => +$(q).value))); $('zero').onclick = () => { if (T) T.offsets = {}; RS.forEach(r => $(r).value = 0); };
$('skb').onclick = () => { const on = !T.skel; T.skeleton(on); $('skb').textContent = on ? 'Nascondi scheletro' : 'Mostra scheletro'; }; $('spin').onclick = () => { T.orbit.autoRotate = !T.orbit.autoRotate; $('spin').textContent = T.orbit.autoRotate ? 'Ferma' : 'Fai girare'; };
(async () => { try { const d = await window.claude?.use?.('downloads'); $('dl').hidden = false; if (!d) { $('dl').onclick = () => { if (!T) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([T.glb], { type: 'model/gltf-binary' })); a.download = 'pietro.glb'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }; return; } $('dl').onclick = async () => { try { await d.save({ filename: 'pietro.glb', data: new Blob([T.glb], { type: 'model/gltf-binary' }) }); } catch { } }; } catch { } })();
// ---------- album: ritratti dal modello vero ----------
const shots = {}; function album() {
  const F = Object.entries(G.FORMS).slice(1), have = F.filter(([k]) => S.seen[k]).length; $('alh').textContent = `Album: ${have} forme su ${F.length}`;
  if (T) { const w = T.w, h = T.h, l = T.lcd; T.setMode('studio'); T.dog.visible = true; T.egg.visible = false; T.lcd = false; T.alert = T.zz = T.float = false; const pr = T.r.getPixelRatio(); T.r.setPixelRatio(1); T.r.setSize(300, 300, false); T.cam.aspect = 1; T.cam.updateProjectionMatrix(); const cur = T.base; T.stopOnce(); T.mix.stopAllAction(); T.cur = null; T.loop('seduto'); for (const [k] of F) if (S.seen[k] && !shots[k]) { const b = bio(k); T.look({ ...b, now: true }); T.w = T.canvas.parentElement.clientWidth; T.h = T.canvas.parentElement.clientHeight; const z = .35 + b.scale * .65; T.cam.position.set(1.0 * z, 1.25 * z, 3.45 * z); T.orbit.target.set(0, .80 * b.scale + (b.wear.some(w => /co|be/.test(w)) ? .06 : 0), .12); T.mix.update(1.3); T.frame(); shots[k] = T.canvas.toDataURL('image/jpeg', .85); } T.w = 0; T.lcd = l; T.setMode('game'); T.rest = null; T.loop(cur || 'fermo'); sync(true); }
  $('gal').innerHTML = F.map(([k, f]) => S.seen[k] ? `<div>${shots[k] ? `<img alt="${f.n}" src="${shots[k]}">` : '<span>P</span>'}<h3>${f.n}</h3><p>${f.d}</p></div>` : `<div class="no"><span>?</span><h3>${f.secret ? 'Forma segreta' : 'Da scoprire'}</h3><p>${G.STAGES[f.stage].n}</p></div>`).join('');
  $('past').replaceChildren(); if (S.past.length) { const h = document.createElement('h2'); h.textContent = 'Generazioni passate'; h.style.marginTop = '28px'; const u = document.createElement('ul'); u.className = 'log'; u.style.maxHeight = 'none'; S.past.forEach(p => { const li = document.createElement('li'); li.textContent = `${p.gen}ª: ${G.FORMS[p.form]?.n || 'Pietro'}, ${p.age} ${p.age === 1 ? 'anno' : 'anni'}, ${p.weight} kg. ${p.cause}.`; u.append(li); }); $('past').append(h, u); }
}
// ---------- avvio ----------
G.catchUp(S, Date.now()); draw(); go(location.hash.slice(1));
(async () => {
  try {
    const m = await import('./pietro3d.js'); { const c = m.terrazzo(700, 1100, 9); document.body.style.background = `#6f4745 url(${c.toDataURL('image/jpeg', .8)}) 0 0/520px`; }
    const t = new m.Stage($('cv')); await t.load('pietro.glb', MODEL_BYTES, p => { $('loadt').textContent = `Pietro sta arrivando… ${Math.round(p * 100)}%`; document.querySelector('#load i').style.width = p * 100 + '%'; });
    T = t; $('load').remove(); for (const n of T.names) { const b = document.createElement('button'); b.dataset.n = n; b.textContent = nice(n); b.onclick = () => anim(n); $('an').append(b); }
    T.setMode('game'); sync(true); go(view); if (new URLSearchParams(location.search).has('test')) { T.setFur(4); T.lockFur = 1; window.PG = { T, G, get S() { return S; }, set S(v) { S = v; sync(true); draw(); }, event, sync, draw, get menu() { return menu; } }; }
    const loop = () => { requestAnimationFrame(loop); if (!document.hidden && (view === 'gioca' || view === 'studio')) { try { T.frame(); } catch (e) { console.error(e); } } }; loop();
  } catch (e) { console.error(e); const l = $('load'); if (l) l.textContent = 'Il 3D non parte su questo browser: serve WebGL. Riapri la pagina o prova un altro browser.'; }
})();
