/* KapiPasta - Unreal Engine: katalog węzłów Blueprint, kompilator i świat gry (działa w przeglądarce i w node) */
(function (root) {
'use strict';
const WW = 1600, WH = 1000, SC = 2.5; // świat w cm, 1 px podglądu = 2,5 cm

/* ---------- typy pinów (kolory jak w UE) ---------- */
const PT = {
  exec: { c: '#ffffff', n: 'Exec' }, bool: { c: '#c21b1b', n: 'Boolean' }, int: { c: '#1fe0a7', n: 'Integer' },
  float: { c: '#9df24c', n: 'Float' }, string: { c: '#ff4fd8', n: 'String' }, vector: { c: '#ffc61e', n: 'Vector' },
  object: { c: '#33aaff', n: 'Object Reference' }, objarr: { c: '#33aaff', n: 'Array of Object References' },
};
const VTYPES = ['bool', 'int', 'float', 'string', 'vector', 'object'];
const zero = (t) => t === 'bool' ? false : t === 'int' || t === 'float' ? 0 : t === 'string' ? '' : t === 'vector' ? { x: 0, y: 0, z: 0 } : t === 'objarr' ? [] : null;
const vec = (x, y, z) => ({ x: +x || 0, y: +y || 0, z: +z || 0 });
const toVec = (v) => Array.isArray(v) ? vec(v[0], v[1], v[2]) : v && typeof v === 'object' && 'x' in v ? vec(v.x, v.y, v.z) : vec(0, 0, 0);
const f6 = (n) => (Math.round(n * 1e6) / 1e6).toFixed(6);
function objName(o) { return !o ? 'None' : o.save ? o.cls : o.name; }
function toStr(v, t) {
  if (t === 'string') return String(v);
  if (t === 'float') return f6(+v);
  if (t === 'int') return String(Math.trunc(+v));
  if (t === 'bool') return v ? 'true' : 'false';
  if (t === 'vector') { const q = toVec(v); return 'X=' + q.x.toFixed(3) + ' Y=' + q.y.toFixed(3) + ' Z=' + q.z.toFixed(3); }
  if (t === 'object') return objName(v);
  return String(v);
}
function canConv(a, b) {
  if (a === b) return true;
  if (a === 'exec' || b === 'exec') return false;
  if (b === 'string') return a !== 'objarr';
  if ((a === 'int' && b === 'float') || (a === 'float' && b === 'int')) return true;
  if (a === 'int' && b === 'bool') return false;
  return false;
}
function conv(v, a, b) {
  if (a === b || !a) {
    if (b === 'vector') return toVec(v);
    if (b === 'int') return Math.trunc(+v || 0);
    if (b === 'float') return +v || 0;
    if (b === 'bool') return !!v && v !== 'false';
    return v;
  }
  if (b === 'string') return toStr(v, a);
  if (b === 'float') return +v || 0;
  if (b === 'int') return Math.trunc(+v || 0);
  return v;
}

/* ---------- katalog węzłów ---------- */
const N = {};
const IN = ['in', 'exec', ''], THEN = ['then', 'exec', ''];
const TGT = ['tgt', 'object', 'Target', 'self'];
const P = (id, t, l, def) => [id, t, l, def];
function def(id, o) { o.id = id; N[id] = o; }
const KEYS = ['W', 'A', 'S', 'D', 'E', 'F', 'R', 'Q', 'SpaceBar', 'LeftShift', 'Up', 'Down', 'Left', 'Right'];
const KEYN = { SpaceBar: 'Space Bar', LeftShift: 'Left Shift', Up: 'Up', Down: 'Down', Left: 'Left', Right: 'Right' };
const AXES = ['MoveRight', 'MoveForward'];

// zdarzenia
def('BeginPlay', { kind: 'event', title: 'Event BeginPlay', cat: 'Zdarzenia', outs: [THEN], doc: 'Uruchamia się raz, gdy aktor pojawia się w świecie (start gry albo Spawn).' });
def('Tick', { kind: 'event', title: 'Event Tick', cat: 'Zdarzenia', outs: [THEN, P('dt', 'float', 'Delta Seconds')], doc: 'Uruchamia się w każdej klatce. Delta Seconds to czas od poprzedniej klatki w sekundach.' });
def('Overlap', { kind: 'event', title: 'Event ActorBeginOverlap', cat: 'Zdarzenia', outs: [THEN, P('other', 'object', 'Other Actor')], doc: 'Uruchamia się, gdy inny aktor zaczyna na nas nachodzić. Other Actor to ten drugi aktor.' });
def('EndOverlap', { kind: 'event', title: 'Event ActorEndOverlap', cat: 'Zdarzenia', outs: [THEN, P('other', 'object', 'Other Actor')], doc: 'Uruchamia się, gdy inny aktor przestaje na nas nachodzić.' });
def('AnyDamage', { kind: 'event', title: 'Event AnyDamage', cat: 'Zdarzenia', outs: [THEN, P('dmg', 'float', 'Damage')], doc: 'Uruchamia się, gdy ktoś zada temu aktorowi obrażenia węzłem Apply Damage.' });
def('Key', { kind: 'event', title: (n) => KEYN[n.key] || n.key || '?', sub: 'Zdarzenie klawisza', cat: 'Wejście', prop: 'key', outs: [P('pr', 'exec', 'Pressed'), P('rel', 'exec', 'Released')], doc: 'Pressed uruchamia się raz w chwili wciśnięcia klawisza, Released w chwili puszczenia.' });
def('Axis', { kind: 'event', title: (n) => 'InputAxis ' + (n.axis || '?'), cat: 'Wejście', prop: 'axis', outs: [THEN, P('val', 'float', 'Axis Value')], doc: 'Oś wejścia działa w każdej klatce. MoveRight: D = 1, A = −1. MoveForward: W = 1, S = −1. Nic nie wciśnięte = 0.' });
def('Custom', { kind: 'event', title: (n) => n.name || 'CustomEvent', sub: 'Custom Event', cat: 'Zdarzenia', prop: 'name', outs: [THEN], doc: 'Własne zdarzenie. Uruchamiasz je węzłem wywołania albo timerem (Set Timer by Function Name).' });
// przepływ
def('Branch', { kind: 'flow', title: 'Branch', cat: 'Przepływ', ins: [IN, P('c', 'bool', 'Condition', true)], outs: [P('T', 'exec', 'True'), P('F', 'exec', 'False')], doc: 'Jeśli warunek jest prawdziwy, idzie wyjściem True, w przeciwnym razie False.', run: (c) => c.in('c') ? 'T' : 'F' });
def('Sequence', { kind: 'flow', title: 'Sequence', cat: 'Przepływ', ins: [IN], outs: [P('t0', 'exec', 'Then 0'), P('t1', 'exec', 'Then 1'), P('t2', 'exec', 'Then 2')], doc: 'Uruchamia po kolei Then 0, potem Then 1, potem Then 2.', run: (c) => { c.fire('t0'); c.fire('t1'); c.fire('t2'); } });
def('ForLoop', { kind: 'flow', title: 'For Loop', cat: 'Przepływ', ins: [IN, P('a', 'int', 'First Index', 0), P('b', 'int', 'Last Index', 4)], outs: [P('body', 'exec', 'Loop Body'), P('i', 'int', 'Index'), P('done', 'exec', 'Completed')], doc: 'Powtarza Loop Body dla każdego Index od First Index do Last Index włącznie. Potem uruchamia Completed.',
  run: (c) => { const a = c.in('a'), b = c.in('b'); for (let i = a; i <= b; i++) { c.set('i', i); c.fire('body'); } return 'done'; } });
def('ForEach', { kind: 'flow', title: 'For Each Loop', cat: 'Przepływ', ins: [IN, P('arr', 'objarr', 'Array')], req: ['arr'], outs: [P('body', 'exec', 'Loop Body'), P('el', 'object', 'Array Element'), P('i', 'int', 'Array Index'), P('done', 'exec', 'Completed')], doc: 'Powtarza Loop Body dla każdego elementu tablicy.',
  run: (c) => { const a = (c.in('arr') || []).slice(); a.forEach((e, i) => { c.set('el', e); c.set('i', i); c.fire('body'); }); return 'done'; } });
def('While', { kind: 'flow', title: 'While Loop', cat: 'Przepływ', ins: [IN, P('c', 'bool', 'Condition', false)], outs: [P('body', 'exec', 'Loop Body'), P('done', 'exec', 'Completed')], doc: 'Powtarza Loop Body, dopóki warunek jest prawdziwy. Uwaga na nieskończoną pętlę!',
  run: (c) => { while (c.in('c')) c.fire('body'); return 'done'; } });
def('DoOnce', { kind: 'flow', title: 'DoOnce', cat: 'Przepływ', ins: [IN, P('reset', 'exec', 'Reset')], outs: [P('then', 'exec', 'Completed')], doc: 'Przepuszcza tylko pierwszy raz. Wejście Reset otwiera go znowu.',
  run: (c) => { const s = c.state(); if (c.pin === 'reset') { s.done = false; return null; } if (s.done) return null; s.done = true; return 'then'; } });
def('FlipFlop', { kind: 'flow', title: 'FlipFlop', cat: 'Przepływ', ins: [IN], outs: [P('A', 'exec', 'A'), P('B', 'exec', 'B'), P('isA', 'bool', 'Is A')], doc: 'Na zmianę: za pierwszym razem A, za drugim B, potem znowu A…',
  run: (c) => { const s = c.state(); s.b = !s.b; c.set('isA', s.b); return s.b ? 'A' : 'B'; } });
def('Delay', { kind: 'flow', latent: true, title: 'Delay', cat: 'Przepływ', ins: [IN, P('d', 'float', 'Duration', 0.2)], outs: [P('then', 'exec', 'Completed')], doc: 'Czeka podaną liczbę sekund i dopiero wtedy idzie dalej. Gdy już czeka, kolejne wejścia są ignorowane.',
  run: (c) => { c.later(c.in('d')); return null; } });
def('SetTimer', { kind: 'func', title: 'Set Timer by Function Name', cat: 'Przepływ', ins: [IN, P('fn', 'string', 'Function Name', ''), P('t', 'float', 'Time', 1), P('loop', 'bool', 'Looping', false)], outs: [THEN], doc: 'Po czasie Time uruchamia własne zdarzenie o podanej nazwie. Z Looping powtarza co Time sekund.',
  run: (c) => { c.W.setTimer(c.a, c.in('fn'), c.in('t'), c.in('loop'), c); } });
def('ClearTimer', { kind: 'func', title: 'Clear Timer by Function Name', cat: 'Przepływ', ins: [IN, P('fn', 'string', 'Function Name', '')], outs: [THEN], doc: 'Zatrzymuje timer o podanej nazwie.', run: (c) => { c.a.timers = c.a.timers.filter(t => t.fn !== c.in('fn')); } });
def('Call', { kind: 'func', title: (n) => n.name || '?', sub: 'Wywołaj własne zdarzenie', cat: 'Zdarzenia', prop: 'callname', ins: [IN], outs: [THEN], doc: 'Uruchamia własne zdarzenie (Custom Event) o tej nazwie.',
  run: (c) => { c.W.callCustom(c.a, c.n.name, c); } });
// narzędzia i aktor
def('Print', { kind: 'func', title: 'Print String', cat: 'Narzędzia', ins: [IN, P('s', 'string', 'In String', 'Hello')], outs: [THEN], doc: 'Wypisuje tekst w lewym górnym rogu gry i w Output Log.', run: (c) => { c.W.print(c.in('s')); } });
def('SetLoc', { kind: 'func', title: 'Set Actor Location', cat: 'Aktor', ins: [IN, TGT, P('loc', 'vector', 'New Location', [0, 0, 0])], outs: [THEN], doc: 'Przenosi aktora od razu w podane miejsce (teleport).', run: (c) => { c.W.setLoc(c.obj('tgt'), c.in('loc')); } });
def('AddOffset', { kind: 'func', title: 'Add Actor World Offset', cat: 'Aktor', ins: [IN, TGT, P('d', 'vector', 'Delta Location', [0, 0, 0])], outs: [THEN], doc: 'Przesuwa aktora o podany wektor. Nie sprawdza ścian (Sweep wyłączony).', run: (c) => { const a = c.obj('tgt'), d = c.in('d'), l = c.W.getLoc(a); c.W.setLoc(a, vec(l.x + d.x, l.y + d.y, l.z + d.z)); a.moving = true; } });
def('Destroy', { kind: 'func', title: 'Destroy Actor', cat: 'Aktor', ins: [IN, TGT], outs: [THEN], doc: 'Usuwa aktora ze świata.', run: (c) => { c.W.destroy(c.obj('tgt')); } });
def('SetHidden', { kind: 'func', title: 'Set Actor Hidden In Game', cat: 'Aktor', ins: [IN, TGT, P('h', 'bool', 'New Hidden', true)], outs: [THEN], doc: 'Ukrywa (true) albo pokazuje (false) aktora. Ukryty aktor dalej działa i koliduje.', run: (c) => { c.obj('tgt').hidden = c.in('h'); } });
def('Spawn', { kind: 'func', title: (n) => 'SpawnActor ' + (n.cls || '?'), cat: 'Aktor', prop: 'cls', ins: [IN, P('loc', 'vector', 'Spawn Location', [0, 0, 0])], outs: [THEN, P('rv', 'object', 'Return Value')], doc: 'Tworzy nowego aktora wybranej klasy w podanym miejscu. Zmienne z „Expose on Spawn” dostają własne piny.',
  run: (c) => { const ex = {}; (c.spawnVars || []).forEach(v => { ex[v.name] = c.in('v_' + v.name); }); c.set('rv', c.W.spawn(c.n.cls, c.in('loc'), ex)); } });
def('GetAll', { kind: 'func', title: (n) => 'Get All Actors Of Class', sub: (n) => n.cls || '?', cat: 'Aktor', prop: 'cls', ins: [IN], outs: [THEN, P('arr', 'objarr', 'Out Actors')], doc: 'Zwraca tablicę wszystkich aktorów wybranej klasy, którzy są w świecie.',
  run: (c) => { c.set('arr', c.W.actors.filter(a => !a.dead && a.cls === c.n.cls)); } });
def('Cast', { kind: 'cast', title: (n) => 'Cast To ' + (n.cls || '?'), cat: 'Aktor', prop: 'cls', ins: [IN, P('obj', 'object', 'Object')], req: ['obj'], outs: [THEN, P('fail', 'exec', 'Cast Failed'), P('as', 'object', (n) => 'As ' + (n.cls || '?'))], doc: 'Sprawdza, czy obiekt jest danej klasy. Jeśli tak, idzie wyjściem górnym i daje dostęp do jego zmiennych. Jeśli nie, idzie Cast Failed.',
  run: (c) => { const o = c.in('obj'); if (o && o.cls === c.n.cls && !o.dead) { c.set('as', o); return 'then'; } c.set('as', null); return 'fail'; } });
def('Damage', { kind: 'func', title: 'Apply Damage', cat: 'Aktor', ins: [IN, P('tgt', 'object', 'Damaged Actor'), P('dmg', 'float', 'Base Damage', 1)], req: ['tgt'], outs: [THEN, P('rv', 'float', 'Return Value')], doc: 'Zadaje obrażenia innemu aktorowi. U niego uruchamia się Event AnyDamage.',
  run: (c) => { const t = c.in('tgt'), d = c.in('dmg'); if (!t) c.none('Damaged Actor'); c.set('rv', d); if (d !== 0) c.W.fire(t, 'AnyDamage', { dmg: d }); } });
def('Trace', { kind: 'func', title: 'LineTraceByChannel', cat: 'Aktor', ins: [IN, P('s', 'vector', 'Start', [0, 0, 0]), P('e', 'vector', 'End', [0, 0, 0])], outs: [THEN, P('hit', 'bool', 'Return Value'), P('ha', 'object', 'Hit Actor')], doc: 'Wypuszcza niewidzialny promień od Start do End. Return Value = true, jeśli trafił w coś blokującego. Hit Actor to trafiony aktor.',
  run: (c) => { const h = c.W.trace(c.a, c.in('s'), c.in('e')); c.set('hit', !!h); c.set('ha', h); } });
// ruch postaci
def('MoveInput', { kind: 'func', title: 'Add Movement Input', cat: 'Ruch postaci', ins: [IN, TGT, P('dir', 'vector', 'World Direction', [1, 0, 0]), P('sc', 'float', 'Scale Value', 1)], outs: [THEN], doc: 'Mówi komponentowi Character Movement, w którą stronę iść w tej klatce. Prędkość bierze z Max Walk Speed.',
  run: (c) => { const a = c.obj('tgt'); if (!a.mv) c.fail('Aktor ' + a.name + ' nie ma komponentu Character Movement.'); const d = c.in('dir'), s = c.in('sc'); a.mv.ix += d.x * s; a.mv.iy += (c.W.side ? -d.z : d.y) * s; } });
def('Jump', { kind: 'func', title: 'Jump', cat: 'Ruch postaci', ins: [IN, TGT], outs: [THEN], doc: 'Postać skacze, jeśli stoi na ziemi.', run: (c) => { const a = c.obj('tgt'); if (a.mv && !a.mv.falling) { a.mv.vy = -a.mv.jumpZ; a.mv.falling = true; c.W.ev('jump', a); } } });
def('Launch', { kind: 'func', title: 'Launch Character', cat: 'Ruch postaci', ins: [IN, TGT, P('v', 'vector', 'Launch Velocity', [0, 0, 0])], outs: [THEN], doc: 'Wystrzeliwuje postać z podaną prędkością, np. zryw albo unik.',
  run: (c) => { const a = c.obj('tgt'), v = c.in('v'); if (!a.mv) c.fail('Aktor ' + a.name + ' nie ma komponentu Character Movement.'); a.mv.lx = v.x; a.mv.ly = c.W.side ? 0 : v.y; if (c.W.side && v.z) { a.mv.vy = -v.z; a.mv.falling = true; } c.W.ev('dash', a); } });
def('SetSpeed', { kind: 'func', title: 'Set Max Walk Speed', cat: 'Ruch postaci', ins: [IN, TGT, P('s', 'float', 'Max Walk Speed', 600)], outs: [THEN], doc: 'Zmienia maksymalną prędkość chodu postaci (cm/s).', run: (c) => { const a = c.obj('tgt'); if (a.mv) a.mv.speed = c.in('s'); } });
def('IsFalling', { kind: 'pure', title: 'Is Falling', cat: 'Ruch postaci', ins: [TGT], outs: [P('rv', 'bool', 'Return Value')], doc: 'Czy postać jest w powietrzu.', ev: (c) => ({ rv: !!(c.obj('tgt').mv || {}).falling }) });
// interfejs, poziom, zapis
def('SetText', { kind: 'func', title: (n) => 'SetText (' + (n.w || '?') + ')', sub: 'Text Block', cat: 'Interfejs', prop: 'w', ins: [IN, P('txt', 'string', 'In Text', '')], outs: [THEN], doc: 'Zmienia napis w widżecie HUD.', run: (c) => { c.W.setHud(c.n.w, c.in('txt')); } });
def('OpenLevel', { kind: 'func', title: 'Open Level (by Name)', cat: 'Gra', ins: [IN, P('lvl', 'string', 'Level Name', 'Mapa')], outs: [THEN], doc: 'Wczytuje poziom od nowa. Aktorzy wracają na start; Game Instance i zapisy zostają.', run: (c) => { c.W.reload = true; } });
def('CreateSave', { kind: 'func', title: 'Create Save Game Object', sub: (n) => n.cls || '?', cat: 'Zapis gry', prop: 'save', ins: [IN], outs: [THEN, P('rv', 'object', 'Return Value')], doc: 'Tworzy pusty obiekt zapisu wybranej klasy.', run: (c) => { c.set('rv', c.W.newSave(c.n.cls)); } });
def('SaveSlot', { kind: 'func', title: 'Save Game to Slot', cat: 'Zapis gry', ins: [IN, P('obj', 'object', 'Save Game Object'), P('slot', 'string', 'Slot Name', 'Slot1')], req: ['obj'], outs: [THEN, P('ok', 'bool', 'Return Value')], doc: 'Zapisuje obiekt zapisu pod nazwą slotu. Zapis przetrwa restart gry.',
  run: (c) => { const o = c.in('obj'); if (!o) c.none('Save Game Object'); c.W.store['slot:' + c.in('slot')] = JSON.stringify({ cls: o.cls, vars: o.vars }); c.set('ok', true); c.W.ev('save', c.a); } });
def('LoadSlot', { kind: 'func', title: 'Load Game from Slot', cat: 'Zapis gry', ins: [IN, P('slot', 'string', 'Slot Name', 'Slot1')], outs: [THEN, P('rv', 'object', 'Return Value')], doc: 'Wczytuje zapis ze slotu. Jeśli go nie ma, Return Value = None.',
  run: (c) => { const j = c.W.store['slot:' + c.in('slot')]; let o = null; if (j) { const d = JSON.parse(j); o = c.W.newSave(d.cls); Object.assign(o.vars, d.vars); } c.set('rv', o); } });
def('SaveExists', { kind: 'pure', title: 'Does Save Game Exist', cat: 'Zapis gry', ins: [P('slot', 'string', 'Slot Name', 'Slot1')], outs: [P('rv', 'bool', 'Return Value')], doc: 'Czy w slocie jest zapis.', ev: (c) => ({ rv: !!c.W.store['slot:' + c.in('slot')] }) });
// zmienne
def('VarGet', { kind: 'get', title: (n) => n.v || '?', cat: 'Zmienne', prop: 'var', doc: 'Odczytuje wartość zmiennej.' });
def('VarSet', { kind: 'func', title: (n) => 'SET ' + (n.v || '?'), cat: 'Zmienne', prop: 'var', doc: 'Ustawia nową wartość zmiennej.' });
// czyste: aktor i świat
def('Self', { kind: 'pure', compact: 'self', title: 'Self', cat: 'Aktor', outs: [P('rv', 'object', '')], doc: 'Odwołanie do tego aktora.', ev: (c) => ({ rv: c.a }) });
def('GetLoc', { kind: 'pure', title: 'Get Actor Location', cat: 'Aktor', ins: [TGT], outs: [P('rv', 'vector', 'Return Value')], doc: 'Pozycja aktora (X, Y, Z) w cm.', ev: (c) => ({ rv: c.W.getLoc(c.obj('tgt')) }) });
def('Dist', { kind: 'pure', title: 'Get Distance To', cat: 'Aktor', ins: [TGT, P('oth', 'object', 'Other Actor')], req: ['oth'], outs: [P('rv', 'float', 'Return Value')], doc: 'Odległość do innego aktora w cm.',
  ev: (c) => { const o = c.in('oth'); if (!o) c.none('Other Actor'); const a = c.W.getLoc(c.obj('tgt')), b = c.W.getLoc(o); return { rv: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) }; } });
def('Player', { kind: 'pure', title: 'Get Player Pawn', cat: 'Aktor', ins: [], outs: [P('rv', 'object', 'Return Value')], doc: 'Postać sterowana przez gracza (kapibara).', ev: (c) => ({ rv: c.W.actors.find(a => a.player && !a.dead) || null }) });
def('HasTag', { kind: 'pure', title: 'Actor Has Tag', cat: 'Aktor', ins: [TGT, P('tag', 'string', 'Tag', '')], outs: [P('rv', 'bool', 'Return Value')], doc: 'Czy aktor ma podany tag.', ev: (c) => { const a = c.obj('tgt'); return { rv: (a.tags || []).includes(c.in('tag')) }; } });
def('IsValid', { kind: 'pure', title: 'Is Valid', cat: 'Aktor', ins: [P('obj', 'object', 'Input Object')], outs: [P('rv', 'bool', 'Return Value')], doc: 'Czy odwołanie wskazuje na istniejący obiekt (nie None i nie zniszczony).', ev: (c) => { const o = c.in('obj'); return { rv: !!o && !o.dead }; } });
def('KeyDown', { kind: 'pure', title: (n) => 'Is Input Key Down (' + (KEYN[n.key] || n.key || '?') + ')', cat: 'Wejście', prop: 'key', outs: [P('rv', 'bool', 'Return Value')], doc: 'Czy klawisz jest teraz wciśnięty.', ev: (c) => ({ rv: !!c.W.keys[c.n.key] }) });
def('Delta', { kind: 'pure', title: 'Get World Delta Seconds', cat: 'Narzędzia', outs: [P('rv', 'float', 'Return Value')], doc: 'Czas trwania ostatniej klatki w sekundach.', ev: (c) => ({ rv: c.W.dt }) });
def('Time', { kind: 'pure', title: 'Get Game Time in Seconds', cat: 'Narzędzia', outs: [P('rv', 'float', 'Return Value')], doc: 'Ile sekund trwa gra.', ev: (c) => ({ rv: c.W.t }) });
def('Len', { kind: 'pure', compact: 'LENGTH', title: 'Length', cat: 'Tablice', ins: [P('arr', 'objarr', '')], req: ['arr'], outs: [P('rv', 'int', '')], doc: 'Liczba elementów tablicy.', ev: (c) => ({ rv: (c.in('arr') || []).length }) });
def('Get', { kind: 'pure', compact: 'GET', title: 'Get (a copy)', cat: 'Tablice', ins: [P('arr', 'objarr', ''), P('i', 'int', '', 0)], req: ['arr'], outs: [P('rv', 'object', '')], doc: 'Element tablicy o podanym indeksie (od 0).',
  ev: (c) => { const a = c.in('arr') || [], i = c.in('i'); if (i < 0 || i >= a.length) c.W.warn('Indeks ' + i + ' poza tablicą (długość ' + a.length + ').', c); return { rv: a[i] || null }; } });
def('Nearest', { kind: 'pure', title: 'Find Nearest Actor', cat: 'Tablice', ins: [P('org', 'vector', 'Origin', [0, 0, 0]), P('arr', 'objarr', 'Actors to Check')], req: ['arr'], outs: [P('rv', 'object', 'Return Value'), P('dist', 'float', 'Distance from Nearest Actor')], doc: 'Najbliższy aktor z tablicy względem punktu Origin.',
  ev: (c) => { const o = c.in('org'); let best = null, bd = 0; (c.in('arr') || []).forEach(a => { if (a.dead) return; const l = c.W.getLoc(a), d = Math.hypot(l.x - o.x, l.y - o.y, l.z - o.z); if (!best || d < bd) { best = a; bd = d; } }); return { rv: best, dist: bd }; } });
// matematyka
const num = (id, sym, t, f, doc, l) => def(id, { kind: 'pure', compact: sym, title: l || sym, cat: 'Matematyka', ins: [P('a', t, '', 0), P('b', t, '', t === 'float' ? 0 : 0)], outs: [P('rv', t, '')], doc, ev: (c) => ({ rv: f(c.in('a'), c.in('b'), c) }) });
num('AddF', '+', 'float', (a, b) => a + b, 'Dodawanie liczb (Float).', 'Add (float)');
num('SubF', '−', 'float', (a, b) => a - b, 'Odejmowanie liczb (Float).', 'Subtract (float)');
num('MulF', '×', 'float', (a, b) => a * b, 'Mnożenie liczb (Float).', 'Multiply (float)');
num('DivF', '÷', 'float', (a, b, c) => { if (b === 0) { c.W.warn('Dzielenie przez zero — wynik 0.', c); return 0; } return a / b; }, 'Dzielenie liczb (Float).', 'Divide (float)');
num('AddI', '+', 'int', (a, b) => a + b, 'Dodawanie liczb całkowitych (Integer).', 'Add (integer)');
num('SubI', '−', 'int', (a, b) => a - b, 'Odejmowanie liczb całkowitych (Integer).', 'Subtract (integer)');
num('MulI', '×', 'int', (a, b) => a * b, 'Mnożenie liczb całkowitych (Integer).', 'Multiply (integer)');
num('DivI', '÷', 'int', (a, b, c) => { if (b === 0) { c.W.warn('Dzielenie przez zero — wynik 0.', c); return 0; } return Math.trunc(a / b); }, 'Dzielenie całkowite (Integer): 7 ÷ 2 = 3.', 'Divide (integer)');
const cmp = (id, sym, f, l) => def(id, { kind: 'pure', compact: sym, title: l, cat: 'Matematyka', ins: [P('a', 'float', '', 0), P('b', 'float', '', 0)], outs: [P('rv', 'bool', '')], doc: 'Porównanie liczb. Wynik to Boolean.', ev: (c) => ({ rv: f(c.in('a'), c.in('b')) }) });
cmp('Gt', '>', (a, b) => a > b, 'Greater (>)'); cmp('Lt', '<', (a, b) => a < b, 'Less (<)'); cmp('Ge', '>=', (a, b) => a >= b, 'Greater Equal (>=)'); cmp('Le', '<=', (a, b) => a <= b, 'Less Equal (<=)');
cmp('Eq', '==', (a, b) => Math.abs(a - b) < 1e-4, 'Equal (==)'); cmp('Ne', '!=', (a, b) => Math.abs(a - b) >= 1e-4, 'Not Equal (!=)');
def('And', { kind: 'pure', compact: 'AND', title: 'AND Boolean', cat: 'Logika', ins: [P('a', 'bool', '', false), P('b', 'bool', '', false)], outs: [P('rv', 'bool', '')], doc: 'Prawda, gdy oba wejścia są prawdziwe.', ev: (c) => ({ rv: c.in('a') && c.in('b') }) });
def('Or', { kind: 'pure', compact: 'OR', title: 'OR Boolean', cat: 'Logika', ins: [P('a', 'bool', '', false), P('b', 'bool', '', false)], outs: [P('rv', 'bool', '')], doc: 'Prawda, gdy choć jedno wejście jest prawdziwe.', ev: (c) => ({ rv: c.in('a') || c.in('b') }) });
def('Not', { kind: 'pure', compact: 'NOT', title: 'NOT Boolean', cat: 'Logika', ins: [P('a', 'bool', '', false)], outs: [P('rv', 'bool', '')], doc: 'Odwraca: true ↔ false.', ev: (c) => ({ rv: !c.in('a') }) });
def('RandF', { kind: 'pure', title: 'Random Float in Range', cat: 'Matematyka', ins: [P('a', 'float', 'Min', 0), P('b', 'float', 'Max', 1)], outs: [P('rv', 'float', 'Return Value')], doc: 'Losowa liczba z zakresu. Uwaga: czysty węzeł losuje od nowa przy każdym odczycie!', ev: (c) => { const a = c.in('a'), b = c.in('b'); return { rv: a + c.W.rand() * (b - a) }; } });
def('RandI', { kind: 'pure', title: 'Random Integer in Range', cat: 'Matematyka', ins: [P('a', 'int', 'Min', 0), P('b', 'int', 'Max', 10)], outs: [P('rv', 'int', 'Return Value')], doc: 'Losowa liczba całkowita od Min do Max włącznie.', ev: (c) => { const a = c.in('a'), b = c.in('b'); return { rv: a + Math.floor(c.W.rand() * (b - a + 1)) }; } });
def('RandB', { kind: 'pure', title: 'Random Bool with Weight', cat: 'Matematyka', ins: [P('w', 'float', 'Weight', 0.5)], outs: [P('rv', 'bool', 'Return Value')], doc: 'True z prawdopodobieństwem Weight (0,1 = 10%).', ev: (c) => ({ rv: c.W.rand() < c.in('w') }) });
def('Clamp', { kind: 'pure', title: 'Clamp (float)', cat: 'Matematyka', ins: [P('v', 'float', 'Value', 0), P('a', 'float', 'Min', 0), P('b', 'float', 'Max', 1)], outs: [P('rv', 'float', 'Return Value')], doc: 'Przycina wartość do zakresu Min–Max.', ev: (c) => ({ rv: Math.min(c.in('b'), Math.max(c.in('a'), c.in('v'))) }) });
def('Min', { kind: 'pure', compact: 'MIN', title: 'Min (float)', cat: 'Matematyka', ins: [P('a', 'float', '', 0), P('b', 'float', '', 0)], outs: [P('rv', 'float', '')], doc: 'Mniejsza z dwóch liczb.', ev: (c) => ({ rv: Math.min(c.in('a'), c.in('b')) }) });
def('Max', { kind: 'pure', compact: 'MAX', title: 'Max (float)', cat: 'Matematyka', ins: [P('a', 'float', '', 0), P('b', 'float', '', 0)], outs: [P('rv', 'float', '')], doc: 'Większa z dwóch liczb.', ev: (c) => ({ rv: Math.max(c.in('a'), c.in('b')) }) });
def('Abs', { kind: 'pure', compact: 'ABS', title: 'Absolute (float)', cat: 'Matematyka', ins: [P('a', 'float', '', 0)], outs: [P('rv', 'float', '')], doc: 'Wartość bezwzględna (bez minusa).', ev: (c) => ({ rv: Math.abs(c.in('a')) }) });
def('SinD', { kind: 'pure', compact: 'SINd', title: 'Sin (Degrees)', cat: 'Matematyka', ins: [P('a', 'float', '', 0)], outs: [P('rv', 'float', '')], doc: 'Sinus kąta w stopniach.', ev: (c) => ({ rv: Math.sin(c.in('a') * Math.PI / 180) }) });
def('CosD', { kind: 'pure', compact: 'COSd', title: 'Cos (Degrees)', cat: 'Matematyka', ins: [P('a', 'float', '', 0)], outs: [P('rv', 'float', '')], doc: 'Cosinus kąta w stopniach.', ev: (c) => ({ rv: Math.cos(c.in('a') * Math.PI / 180) }) });
def('MakeVec', { kind: 'pure', title: 'Make Vector', cat: 'Wektory', ins: [P('x', 'float', 'X', 0), P('y', 'float', 'Y', 0), P('z', 'float', 'Z', 0)], outs: [P('rv', 'vector', 'Return Value')], doc: 'Składa wektor z trzech liczb.', ev: (c) => ({ rv: vec(c.in('x'), c.in('y'), c.in('z')) }) });
def('BreakVec', { kind: 'pure', title: 'Break Vector', cat: 'Wektory', ins: [P('v', 'vector', 'In Vec', [0, 0, 0])], outs: [P('x', 'float', 'X'), P('y', 'float', 'Y'), P('z', 'float', 'Z')], doc: 'Rozkłada wektor na X, Y i Z.', ev: (c) => { const v = c.in('v'); return { x: v.x, y: v.y, z: v.z }; } });
const vop = (id, sym, l, t2, f, doc) => def(id, { kind: 'pure', compact: sym, title: l, cat: 'Wektory', ins: [P('a', 'vector', '', [0, 0, 0]), P('b', t2, '', t2 === 'float' ? 1 : [0, 0, 0])], outs: [P('rv', 'vector', '')], doc, ev: (c) => ({ rv: f(c.in('a'), c.in('b')) }) });
vop('AddV', '+', 'Add (vector)', 'vector', (a, b) => vec(a.x + b.x, a.y + b.y, a.z + b.z), 'Dodaje wektory.');
vop('SubV', '−', 'Subtract (vector)', 'vector', (a, b) => vec(a.x - b.x, a.y - b.y, a.z - b.z), 'Odejmuje wektory: B → A.');
vop('MulVF', '×', 'Multiply (vector * float)', 'float', (a, b) => vec(a.x * b, a.y * b, a.z * b), 'Mnoży wektor przez liczbę (wydłuża go).');
def('VLen', { kind: 'pure', compact: 'VECTOR LENGTH', title: 'Vector Length', cat: 'Wektory', ins: [P('a', 'vector', '', [0, 0, 0])], outs: [P('rv', 'float', '')], doc: 'Długość wektora.', ev: (c) => { const v = c.in('a'); return { rv: Math.hypot(v.x, v.y, v.z) }; } });
def('Norm', { kind: 'pure', title: 'Normalize', cat: 'Wektory', ins: [P('a', 'vector', 'A', [0, 0, 0])], outs: [P('rv', 'vector', 'Return Value')], doc: 'Wektor o tym samym kierunku i długości 1.', ev: (c) => { const v = c.in('a'), l = Math.hypot(v.x, v.y, v.z); return { rv: l ? vec(v.x / l, v.y / l, v.z / l) : vec(0, 0, 0) }; } });
def('Dir', { kind: 'pure', title: 'Get Unit Direction (Vector)', cat: 'Wektory', ins: [P('from', 'vector', 'From', [0, 0, 0]), P('to', 'vector', 'To', [0, 0, 0])], outs: [P('rv', 'vector', 'Return Value')], doc: 'Kierunek od From do To jako wektor o długości 1.',
  ev: (c) => { const a = c.in('from'), b = c.in('to'), v = vec(b.x - a.x, b.y - a.y, b.z - a.z), l = Math.hypot(v.x, v.y, v.z); return { rv: l ? vec(v.x / l, v.y / l, v.z / l) : vec(0, 0, 0) }; } });
def('Append', { kind: 'pure', title: 'Append', cat: 'Tekst', ins: [P('a', 'string', 'A', ''), P('b', 'string', 'B', '')], outs: [P('rv', 'string', 'Return Value')], doc: 'Skleja dwa teksty w jeden. Liczby same zamieniają się na tekst.', ev: (c) => ({ rv: c.in('a') + c.in('b') }) });

/* ---------- piny konkretnego węzła ---------- */
function mkPins(list) { return (list || []).map(([id, t, l, d]) => ({ id, t, l, def: d })); }
function classVars(P, cls) {
  if (!cls) return [];
  if (P.saveCls && P.saveCls[cls]) return P.saveCls[cls].vars || [];
  const g = P.graphs[cls]; return g ? g.vars || [] : ((P.classes[cls] || {}).vars || []);
}
function varInfo(P, owner, n) {
  if (n.gi) return (P.gi || []).find(v => v.name === n.v);
  return classVars(P, n.cls || owner).find(v => v.name === n.v);
}
function pinsOf(P, owner, n) {
  const D = N[n.t]; if (!D) return { ins: [], outs: [] };
  if (n.t === 'VarGet' || n.t === 'VarSet') {
    const vi = varInfo(P, owner, n), t = vi ? vi.type : 'float';
    const tg = n.cls && !n.gi ? [{ id: 'tgt', t: 'object', l: 'Target', req: true }] : [];
    if (n.t === 'VarGet') return { ins: tg, outs: [{ id: 'rv', t, l: n.cls && !n.gi ? n.v : '' }] };
    return { ins: [{ id: 'in', t: 'exec', l: '' }].concat(tg, [{ id: 'val', t, l: n.v }]), outs: [{ id: 'then', t: 'exec', l: '' }, { id: 'out', t, l: '' }] };
  }
  let ins = mkPins(D.ins), outs = mkPins(D.outs);
  outs.forEach(o => { if (typeof o.l === 'function') o.l = o.l(n); });
  if (n.t === 'Spawn') classVars(P, n.cls).filter(v => v.spawn).forEach(v => ins.push({ id: 'v_' + v.name, t: v.type, l: v.name, def: v.def }));
  (D.req || []).forEach(r => { const p = ins.find(x => x.id === r); if (p) p.req = true; });
  return { ins, outs };
}
function title(n) { const D = N[n.t]; if (!D) return n.t; return typeof D.title === 'function' ? D.title(n) : D.title; }
function sub(n) { const D = N[n.t]; if (!D || !D.sub) return ''; return typeof D.sub === 'function' ? D.sub(n) : D.sub; }

/* ---------- kompilacja ---------- */
function compileBP(P, cls) {
  const g = P.graphs[cls] || { nodes: [], links: [], vars: [] }, errs = [];
  const cb = { cls, nodes: {}, pins: {}, inL: {}, outL: {}, ev: { Key: {}, Axis: {}, Custom: {} } };
  const E = (n, msg, warn) => errs.push({ cls, node: n ? n.id : null, msg, warn: !!warn });
  (g.nodes || []).forEach(n => {
    cb.nodes[n.id] = n;
    if (!N[n.t]) { E(n, 'Nieznany węzeł „' + n.t + '”.'); return; }
    const p = pinsOf(P, cls, n), m = { in: {}, out: {} }; p.ins.forEach(x => { m.in[x.id] = x; }); p.outs.forEach(x => { m.out[x.id] = x; }); cb.pins[n.id] = m;
  });
  (g.links || []).forEach(L => {
    const A = cb.pins[L.a], B = cb.pins[L.b]; if (!A || !B) return;
    const pa = A.out[L.ap], pb = B.in[L.bp]; if (!pa || !pb) { E(cb.nodes[L.b], 'Połączenie do pinu, którego już nie ma — usuń je.'); return; }
    if (!canConv(pa.t, pb.t)) { E(cb.nodes[L.b], 'Typy nie pasują: ' + PT[pa.t].n + ' nie da się podłączyć do ' + PT[pb.t].n + ' („' + (pb.l || pb.id) + '”).'); return; }
    if (pb.t === 'exec') (cb.outL[L.a + '.' + L.ap] = cb.outL[L.a + '.' + L.ap] || []).push(L);
    else { cb.inL[L.b + '.' + L.bp] = L; (cb.outL[L.a + '.' + L.ap] = cb.outL[L.a + '.' + L.ap] || []).push(L); }
  });
  const once = (k, n, label) => { if (cb.ev[k]) E(n, 'Zdarzenie ' + label + ' jest w grafie dwa razy. Każde zdarzenie może być tylko raz — połącz wszystko do jednego.'); else cb.ev[k] = n; };
  const customs = new Set((g.nodes || []).filter(n => n.t === 'Custom').map(n => n.name));
  (g.nodes || []).forEach(n => {
    const D = N[n.t]; if (!D) return;
    if (n.t === 'BeginPlay' || n.t === 'Tick' || n.t === 'Overlap' || n.t === 'EndOverlap' || n.t === 'AnyDamage') once(n.t, n, title(n));
    if (n.t === 'Key') { if (!KEYS.includes(n.key)) E(n, 'Wybierz klawisz w panelu Szczegóły.'); else if (cb.ev.Key[n.key]) E(n, 'Zdarzenie klawisza ' + title(n) + ' jest dwa razy.'); else cb.ev.Key[n.key] = n; }
    if (n.t === 'Axis') { if (cb.ev.Axis[n.axis]) E(n, 'Oś ' + n.axis + ' jest dwa razy.'); else cb.ev.Axis[n.axis] = n; }
    if (n.t === 'Custom') { if (!n.name || !/^[A-Za-z_ĄĆĘŁŃÓŚŹŻąćęłńóśźż][\wĄĆĘŁŃÓŚŹŻąćęłńóśźż]*$/.test(n.name)) E(n, 'Nazwa własnego zdarzenia może mieć litery, cyfry i _, bez spacji.'); else if (cb.ev.Custom[n.name]) E(n, 'Dwa własne zdarzenia nazywają się „' + n.name + '”.'); else cb.ev.Custom[n.name] = n; }
    if (n.t === 'Call' && !customs.has(n.name)) E(n, 'Nie ma własnego zdarzenia „' + (n.name || '') + '”. Dodaj Custom Event o tej nazwie.');
    if (n.t === 'SetTimer' && !cb.inL[n.id + '.fn']) { const fn = (n.p || {}).fn || ''; if (!customs.has(fn)) E(n, fn ? 'Timer uruchomi „' + fn + '”, ale nie ma takiego Custom Event. Sprawdź pisownię — wielkość liter ma znaczenie.' : 'Wpisz w Function Name nazwę własnego zdarzenia.', true); }
    if ((n.t === 'VarGet' || n.t === 'VarSet') && !varInfo(P, cls, n)) E(n, 'Zmienna „' + n.v + '” nie istnieje' + (n.cls ? ' w ' + n.cls : '') + '. Dodaj ją w panelu My Blueprint albo usuń węzeł.');
    if (['Spawn', 'GetAll', 'Cast'].includes(n.t) && !(P.classes[n.cls] || (n.t === 'Cast' && P.saveCls && P.saveCls[n.cls]))) E(n, 'Wybierz klasę w panelu Szczegóły.');
    if (n.t === 'SetText' && !(P.hud || []).some(h => h.w === n.w)) E(n, 'Wybierz widżet tekstu w panelu Szczegóły.');
    const pm = cb.pins[n.id]; if (pm) Object.values(pm.in).forEach(p => { if (p.req && !cb.inL[n.id + '.' + p.id]) E(n, 'Pin „' + p.l + '” węzła ' + title(n) + ' musi być podłączony.'); });
  });
  // osiągalność z zdarzeń
  const reach = new Set(), q = [];
  (g.nodes || []).forEach(n => { if (N[n.t] && N[n.t].kind === 'event') { reach.add(n.id); q.push(n.id); } });
  while (q.length) { const id = q.shift(); Object.keys(cb.outL).forEach(k => { if (k.startsWith(id + '.')) cb.outL[k].forEach(L => { if (cb.pins[L.b] && cb.pins[L.b].in[L.bp] && cb.pins[L.b].in[L.bp].t === 'exec' && !reach.has(L.b)) { reach.add(L.b); q.push(L.b); } }); }); }
  (g.nodes || []).forEach(n => { const D = N[n.t]; if (!D) return; const pm = cb.pins[n.id]; if (pm && pm.in.in && !reach.has(n.id)) E(n, 'Węzeł „' + title(n) + '” nie jest połączony z żadnym zdarzeniem — nigdy się nie wykona.', true); });
  return { cb, errs };
}
function compile(P) {
  const out = { bps: {}, errs: [] };
  Object.keys(P.classes).forEach(cls => { const r = compileBP(P, cls); out.bps[cls] = r.cb; out.errs.push(...r.errs); });
  return out;
}

/* ---------- świat ---------- */
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
class RtErr extends Error { constructor(msg, cls, node) { super(msg); this.cls = cls; this.node = node; } }

class World {
  constructor(P, opt) {
    opt = opt || {};
    this.P = P; this.side = P.view === 'side'; this.store = opt.store || {}; this.rand = rng(opt.seed == null ? (Math.random() * 1e9) | 0 : opt.seed);
    this.gi = {}; (P.gi || []).forEach(v => { this.gi[v.name] = conv(v.def, v.type, v.type); });
    this.logs = []; this.prints = []; this.events = []; this.t = 0; this.dt = 1 / 60; this.frame = 0; this.restarts = 0; this.err = null; this.keys = {}; this.prev = {};
    const C = compile(P); this.C = C; this.cerrs = C.errs.filter(e => !e.warn);
    if (this.cerrs.length) { this.err = { msg: this.cerrs[0].msg, cls: this.cerrs[0].cls, node: this.cerrs[0].node, compile: true }; return; }
    this.load();
  }
  log(t, k) { this.logs.push({ t: this.t, msg: t, k: k || 'i' }); if (this.logs.length > 400) this.logs.shift(); }
  warn(msg, c) { this.log('Uwaga (' + c.cb.cls + '): ' + msg, 'w'); }
  ev(k, a, x) { this.events.push({ k, id: a ? a.id : 0, x: a ? a.x : 0, y: a ? a.y : 0, t: this.t, data: x }); if (this.events.length > 200) this.events.shift(); }
  print(s) { s = String(s); this.prints.push({ s, t: this.t }); if (this.prints.length > 50) this.prints.shift(); this.log(s, 'p'); }
  setHud(w, s) { this.hud[w] = String(s); }
  load() {
    const P = this.P; this.actors = []; this.nid = 1; this.pairs = new Set(); this.hud = {}; this.reload = false;
    (P.hud || []).forEach(h => { this.hud[h.w] = h.text || ''; });
    const made = (P.level || []).map(L => this.make(L.c, L.x, L.y, L));
    made.forEach(a => this.fire(a, 'BeginPlay'));
  }
  make(cls, x, y, L) {
    const K = this.P.classes[cls]; if (!K) throw new RtErr('Nie ma klasy ' + cls + '.', cls, null);
    const cnt = this.actors.filter(a => a.cls === cls).length;
    const a = { id: this.nid++, cls, name: cls + '_' + (cnt + 1), x, y, w: (L && L.w) || K.w || 80, h: (L && L.h) || K.h || 80, look: K.look, coll: K.coll || 'none', tags: K.tags || [], player: !!K.player,
      vars: {}, outs: {}, ns: {}, timers: [], delays: [], hidden: false, dead: false, flip: !!(L && L.flip), moving: false, born: this.t };
    classVars(this.P, cls).forEach(v => { a.vars[v.name] = conv(v.def, v.type, v.type); });
    if (L && L.vars) Object.assign(a.vars, L.vars);
    if (K.move) a.mv = { kind: K.move, speed: K.speed || 600, jumpZ: K.jumpZ || 760, g: K.gravity || 1960, ix: 0, iy: 0, vx: 0, vy: 0, lx: 0, ly: 0, falling: K.move === 'side' };
    this.actors.push(a); return a;
  }
  spawn(cls, loc, ex) {
    const p = this.fromLoc(loc), a = this.make(cls, p.x, p.y);
    Object.keys(ex || {}).forEach(k => { a.vars[k] = ex[k]; });
    this.ev('spawn', a); this.fire(a, 'BeginPlay'); return a;
  }
  destroy(a) { if (!a || a.dead) return; a.dead = true; a.timers = []; a.delays = []; this.ev('destroy', a, a.look); }
  newSave(cls) { const o = { save: true, cls, vars: {} }; classVars(this.P, cls).forEach(v => { o.vars[v.name] = conv(v.def, v.type, v.type); }); return o; }
  getLoc(a) { if (!a) return vec(0, 0, 0); return this.side ? vec(a.x, 0, WH - a.y) : vec(a.x, a.y, 0); }
  fromLoc(v) { v = toVec(v); return this.side ? { x: v.x, y: WH - v.z } : { x: v.x, y: v.y }; }
  setLoc(a, v) { const p = this.fromLoc(v); a.x = p.x; a.y = p.y; if (a.mv && this.side) { a.mv.vy = Math.min(a.mv.vy, 0); } }
  /* --- wykonanie grafów --- */
  ctx(a, cb, n, pin) {
    const W = this, self = this;
    const c = {
      W, a, cb, n, pin,
      in: (pid) => self.inVal(a, cb, n, pid),
      obj: (pid) => { const o = self.inVal(a, cb, n, pid); if (!o) c.none(cb.pins[n.id].in[pid].l); return o; },
      set: (pid, v) => { (a.outs[n.id] = a.outs[n.id] || {})[pid] = v; },
      fire: (pid) => self.follow(a, cb, n.id, pid),
      state: () => (a.ns[n.id] = a.ns[n.id] || {}),
      later: (d) => { if (a.delays.some(x => x.node === n.id)) return; a.delays.push({ node: n.id, left: Math.max(0, d), cb }); },
      none: (pl) => { throw new RtErr('Accessed None: pin „' + pl + '” węzła ' + title(n) + ' nie wskazuje żadnego aktora (None).', cb.cls, n.id); },
      fail: (m) => { throw new RtErr(m, cb.cls, n.id); },
    };
    if (n.t === 'Spawn') c.spawnVars = classVars(this.P, n.cls).filter(v => v.spawn);
    return c;
  }
  inVal(a, cb, n, pid, depth) {
    const pd = cb.pins[n.id].in[pid]; if (!pd) return undefined;
    const L = cb.inL[n.id + '.' + pid];
    if (L) {
      const src = cb.nodes[L.a], sp = cb.pins[L.a].out[L.ap]; let v;
      const D = N[src.t];
      if (D.kind === 'pure' || D.kind === 'get') v = this.evalPure(a, cb, src, depth || 0)[L.ap];
      else v = (a.outs[src.id] || {})[L.ap];
      if (v === undefined) v = zero(sp.t);
      return conv(v, sp.t, pd.t);
    }
    let v = n.p && pid in n.p ? n.p[pid] : pd.def;
    if (pd.t === 'object') return v === 'self' ? a : null;
    if (v === undefined) v = zero(pd.t);
    return conv(v, pd.t, pd.t);
  }
  evalPure(a, cb, n, depth) {
    if (depth > 60) throw new RtErr('Węzły czyste tworzą pętlę (wynik zależy sam od siebie).', cb.cls, n.id);
    if (++this.steps > 60000) throw new RtErr('Za dużo obliczeń w jednej klatce — prawdopodobnie nieskończona pętla.', cb.cls, n.id);
    if (n.t === 'VarGet') {
      if (n.gi) return { rv: this.gi[n.v] };
      if (n.cls) { const o = this.inVal(a, cb, n, 'tgt', depth + 1); if (!o) throw new RtErr('Accessed None: próba odczytu „' + n.v + '” z Target = None.', cb.cls, n.id); return { rv: o.vars[n.v] }; }
      return { rv: a.vars[n.v] };
    }
    const c = this.ctx(a, cb, n); c.in = (pid) => this.inVal(a, cb, n, pid, depth + 1);
    c.obj = (pid) => { const o = c.in(pid); if (!o) c.none(cb.pins[n.id].in[pid].l); return o; };
    return N[n.t].ev(c) || {};
  }
  follow(a, cb, nid, pid) { const ls = cb.outL[nid + '.' + pid]; if (!ls) return; ls.forEach(L => this.run(a, cb, L.b, L.bp)); }
  run(a, cb, nid, pin) {
    if (++this.steps > 60000) throw new RtErr('Wykryto nieskończoną pętlę: ten sam łańcuch wykonał się za dużo razy w jednej klatce.', cb.cls, nid);
    const n = cb.nodes[nid];
    if (this.hook) this.hook(cb.cls, 'n', nid);
    if (n.t === 'VarSet') {
      const v = this.inVal(a, cb, n, 'val');
      if (n.gi) this.gi[n.v] = v;
      else if (n.cls) { const o = this.inVal(a, cb, n, 'tgt'); if (!o) throw new RtErr('Accessed None: próba zapisu „' + n.v + '” do Target = None.', cb.cls, n.id); o.vars[n.v] = v; }
      else a.vars[n.v] = v;
      (a.outs[n.id] = a.outs[n.id] || {}).out = v;
      this.follow(a, cb, nid, 'then'); return;
    }
    const D = N[n.t], c = this.ctx(a, cb, n, pin);
    const nx = D.run ? D.run(c) : null;
    const next = nx === undefined ? 'then' : nx;
    if (next) this.follow(a, cb, nid, next);
  }
  fire(a, kind, data, key) {
    if (!a || this.err) return;
    if (a.dead && kind !== 'Custom') return;
    const cb = this.C.bps[a.cls]; if (!cb) return;
    const n = kind === 'Key' || kind === 'Axis' || kind === 'Custom' ? cb.ev[kind][key] : cb.ev[kind]; if (!n) return false;
    try {
      const o = a.outs[n.id] = a.outs[n.id] || {}; Object.assign(o, data || {});
      if (this.hook && kind !== 'Tick' && kind !== 'Axis') this.hook(cb.cls, 'n', n.id);
      if (kind === 'Key') this.follow(a, cb, n.id, data.pr ? 'pr' : 'rel');
      else this.follow(a, cb, n.id, 'then');
    } catch (e) { this.fail(e); }
    return true;
  }
  callCustom(a, name, c) { if (!this.fire(a, 'Custom', null, name)) this.warn('Brak zdarzenia ' + name + '.', c); }
  setTimer(a, fn, t, loop, c) {
    a.timers = a.timers.filter(x => x.fn !== fn);
    const cb = this.C.bps[a.cls]; if (!cb.ev.Custom[fn]) { this.warn('Timer nie znalazł zdarzenia „' + fn + '” — nic się nie stanie.', c); return; }
    if (t <= 0) return; a.timers.push({ fn, t, left: t, loop });
  }
  fail(e) {
    if (this.err) return;
    if (e instanceof RtErr) { this.err = { msg: e.message, cls: e.cls, node: e.node }; this.log('Błąd: ' + e.message, 'e'); }
    else { this.err = { msg: 'Błąd wewnętrzny: ' + e.message }; this.log(this.err.msg, 'e'); }
  }
  trace(self, s, e) {
    let best = null, bt = 2;
    const A = this.fromLoc(s), B = this.fromLoc(e);
    this.actors.forEach(o => {
      if (o.dead || o === self || o.coll !== 'block') return;
      const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y - o.h / 2, y1 = o.y + o.h / 2;
      let t0 = 0, t1 = 1; const dx = B.x - A.x, dy = B.y - A.y;
      const clip = (p, q) => { if (p === 0) return q >= 0; const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
      if (clip(-dx, A.x - x0) && clip(dx, x1 - A.x) && clip(-dy, A.y - y0) && clip(dy, y1 - A.y) && t0 < bt) { bt = t0; best = o; }
    });
    this.ev('trace', self, { a: A, b: B, hit: !!best });
    return best;
  }
  /* --- krok symulacji --- */
  setKeys(k) { this.prev = this.keys; this.keys = Object.assign({}, k || {}); }
  step(dt) {
    if (this.err) return;
    this.dt = dt; this.steps = 0; this.frame++;
    const live = () => this.actors.filter(a => !a.dead);
    try {
      KEYS.forEach(k => { const d = !!this.keys[k], p = !!this.prev[k]; if (d !== p) live().forEach(a => this.fire(a, 'Key', { pr: d }, k)); });
      this.prev = Object.assign({}, this.keys);
      const ax = { MoveRight: (this.keys.D || this.keys.Right ? 1 : 0) - (this.keys.A || this.keys.Left ? 1 : 0), MoveForward: (this.keys.W || this.keys.Up ? 1 : 0) - (this.keys.S || this.keys.Down ? 1 : 0) };
      live().forEach(a => AXES.forEach(k => this.fire(a, 'Axis', { val: ax[k] }, k)));
      live().forEach(a => { a.moving = false; this.fire(a, 'Tick', { dt }); });
      live().forEach(a => {
        a.delays.slice().forEach(d => { d.left -= dt; if (d.left <= 1e-9) { a.delays.splice(a.delays.indexOf(d), 1); try { this.follow(a, d.cb, d.node, 'then'); } catch (e) { this.fail(e); } } });
        a.timers.slice().forEach(tm => { tm.left -= dt; let guard = 0; while (tm.left <= 1e-9 && guard++ < 20 && a.timers.includes(tm)) { if (tm.loop) tm.left += tm.t; else a.timers.splice(a.timers.indexOf(tm), 1); this.fire(a, 'Custom', null, tm.fn); } });
      });
      live().forEach(a => { if (a.mv) this.move(a, dt); });
      this.overlaps();
      if (this.side) live().forEach(a => { if (a.y > WH + 400) { this.log(a.name + ' spadł poniżej Kill Z i został zniszczony.', 'w'); this.destroy(a); } });
    } catch (e) { this.fail(e); }
    this.t += dt;
    this.actors = this.actors.filter(a => !a.dead || this.t - (a.deadT || (a.deadT = this.t)) < 0);
    if (this.reload && !this.err) { this.restarts++; this.log('Open Level: poziom wczytany od nowa.', 'm'); this.ev('reload'); this.load(); }
  }
  move(a, dt) {
    const m = a.mv, blocks = this.actors.filter(o => !o.dead && o.coll === 'block' && o !== a);
    const hit = (x, y) => blocks.find(o => Math.abs(x - o.x) < (a.w * 0.8 + o.w) / 2 && Math.abs(y - o.y) < (a.h * 0.85 + o.h) / 2);
    let il = Math.hypot(m.ix, m.iy); if (il > 1) { m.ix /= il; m.iy /= il; }
    const k = Math.exp(-dt * 7);
    if (m.kind === 'side') {
      m.vx = m.ix * m.speed + m.lx; m.lx *= m.falling ? Math.exp(-dt * 2) : k; if (Math.abs(m.lx) < 1) m.lx = 0;
      m.vy += m.g * dt;
      let nx = a.x + m.vx * dt; const hx = hit(nx, a.y); if (hx) { nx = a.x; m.lx = 0; } a.x = Math.max(a.w / 2, Math.min(WW - a.w / 2, nx));
      let ny = a.y + m.vy * dt; const hy = hit(a.x, ny);
      if (hy) { if (m.vy > 0) { ny = hy.y - (hy.h + a.h * 0.85) / 2; if (m.falling) this.ev('land', a); m.falling = false; } else ny = hy.y + (hy.h + a.h * 0.85) / 2 + 0.01; m.vy = 0; }
      else m.falling = true;
      a.y = ny;
    } else {
      m.vx = m.ix * m.speed + m.lx; m.vy = m.iy * m.speed + m.ly; m.lx *= k; m.ly *= k; if (Math.hypot(m.lx, m.ly) < 2) { m.lx = 0; m.ly = 0; }
      let nx = a.x + m.vx * dt; if (hit(nx, a.y)) { nx = a.x; m.lx = 0; } a.x = Math.max(a.w / 2, Math.min(WW - a.w / 2, nx));
      let ny = a.y + m.vy * dt; if (hit(a.x, ny)) { ny = a.y; m.ly = 0; } a.y = Math.max(a.h / 2, Math.min(WH - a.h / 2, ny));
    }
    if (Math.abs(m.vx) > 5) a.flip = m.vx < 0;
    if (Math.hypot(m.ix, m.iy) > 0.01 || Math.hypot(m.lx, m.ly) > 20) a.moving = true;
    m.ix = 0; m.iy = 0;
  }
  overlaps() {
    const L = this.actors.filter(a => !a.dead && (a.coll === 'overlap' || a.coll === 'pawn'));
    const now = new Set(), news = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j];
      if (Math.abs(a.x - b.x) < (a.w + b.w) * 0.4 && Math.abs(a.y - b.y) < (a.h + b.h) * 0.4) { const k = a.id + ':' + b.id; now.add(k); if (!this.pairs.has(k)) news.push([a, b]); }
    }
    const ends = [...this.pairs].filter(k => !now.has(k)); this.pairs = now;
    news.forEach(([a, b]) => { if (!a.dead && !b.dead) this.fire(a, 'Overlap', { other: b }); if (!a.dead && !b.dead) this.fire(b, 'Overlap', { other: a }); });
    ends.forEach(k => { const [x, y] = k.split(':').map(Number), a = this.actors.find(q => q.id === x), b = this.actors.find(q => q.id === y); if (a && b) { this.fire(a, 'EndOverlap', { other: b }); this.fire(b, 'EndOverlap', { other: a }); } });
  }
}

/* ---------- uruchomienie bez okna (testy) ---------- */
function run(P, o) {
  o = o || {};
  const W = new World(P, o); if (W.err) return W;
  const fps = o.fps || 60, dt = 1 / fps, n = Math.round((o.maxT || 3) * fps);
  for (let i = 0; i < n && !W.err; i++) { W.setKeys(o.keys ? o.keys(W.t, W) : {}); W.step(dt); if (o.each) o.each(W); if (o.until && o.until(W)) break; }
  return W;
}

const BP = { N, PT, VTYPES, KEYS, KEYN, AXES, WW, WH, SC, pinsOf, title, sub, compile, World, run, canConv, toStr, vec, toVec, zero, classVars, varInfo };
if (typeof module !== 'undefined' && module.exports) module.exports = BP; else root.BP = BP;
})(typeof window !== 'undefined' ? window : globalThis);
