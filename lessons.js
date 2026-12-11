/* KapiPasta - Unreal Engine: lekcje, sceny, grafy startowe i rozwiązania, testy zachowania */
(function (root) {
'use strict';
const BP = root.BP || (typeof require !== 'undefined' ? require('./bp.js') : null);

/* ---------- DSL grafów ---------- */
function g(vars, nodes, links) {
  return {
    vars: (vars || []).map(([name, type, def, o]) => Object.assign({ name, type, def }, o || {})),
    nodes: (nodes || []).map(([id, t, x, y, e]) => Object.assign({ id, t, x, y }, e || {})),
    links: (links || []).map(L),
  };
}
function L(s) { const [A, B] = s.split('>'); const [a, ap] = A.split('.'); const [b, bp] = B.split('.'); return { a, ap, b, bp }; }
function add(base, more, drop) {
  const r = JSON.parse(JSON.stringify(base)), m = g(more[0], more[1], more[2]);
  if (drop) drop.forEach(s => { const q = L(s); r.links = r.links.filter(x => !(x.a === q.a && x.ap === q.ap && x.b === q.b && x.bp === q.bp)); });
  r.vars = r.vars.concat(m.vars.filter(v => !r.vars.some(w => w.name === v.name)));
  m.nodes.forEach(n => { if (r.nodes.some(x => x.id === n.id)) throw new Error('Powtórzony id węzła: ' + n.id); r.nodes.push(n); });
  r.links = r.links.concat(m.links); return r;
}
const MOVE = () => g([], [
  ['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }],
  ['ay', 'Axis', 0, 200, { axis: 'MoveForward' }], ['my', 'MoveInput', 300, 200, { p: { dir: [0, -1, 0] } }],
], ['ax.then>mx.in', 'ax.val>mx.sc', 'ay.then>my.in', 'ay.val>my.sc']);
const MOVE_SIDE = () => g([], [
  ['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }],
  ['kj', 'Key', 0, 200, { key: 'SpaceBar' }], ['jp', 'Jump', 300, 200],
], ['ax.then>mx.in', 'ax.val>mx.sc', 'kj.pr>jp.in']);

/* ---------- klasy aktorów ---------- */
const LOOK = { capy: [110, 75], knight: [120, 85], leaf: [65, 55], rock: [100, 85], pond: [320, 220], caiman: [165, 60], melon: [70, 60], flag: [50, 95], bush: [110, 80],
  ground: [400, 60], spikes: [120, 40], coin: [40, 40], bullet: [30, 30], gem: [40, 40], wall: [100, 100], door: [100, 100], key: [60, 30], fire: [90, 90], bat: [75, 50], orb: [35, 35], chest: [90, 70], block: [100, 100], boss: [150, 110] };
function C(look, o) { return Object.assign({ look, w: LOOK[look][0], h: LOOK[look][1], coll: 'overlap' }, o || {}); }
const KAPI = (o) => C('capy', Object.assign({ coll: 'pawn', player: true }, o || {}));
const KAPI_MOVE = (o) => KAPI(Object.assign({ move: 'top', speed: 500 }, o || {}));
const WALL = () => C('wall', { coll: 'block' });
const BLOCK = () => C('block', { coll: 'block' });

const CATS = [
  ['start', 'Pierwsze kroki'], ['zmienne', 'Zmienne i typy'], ['ruch', 'Wejście i ruch'], ['kolizje', 'Kolizje i komunikacja'],
  ['czas', 'Spawn, pętle i czas'], ['ui', 'HUD, poziomy i zapis'], ['mech', 'Mechaniki gier'], ['plat', 'Prototyp: platformówka'],
  ['bh', 'Prototyp: bullet hell'], ['bv', 'Prototyp: bullet heaven'], ['dc', 'Prototyp: dungeon crawler'], ['sl', 'Prototyp: soulslike 3D'],
];

/* ---------- pomocniki testów ---------- */
function project(L0, graphs) {
  const sc = L0.scene, P = { view: sc.view, classes: {}, graphs: {}, level: sc.level, hud: sc.hud || [], gi: sc.gi || [], saveCls: sc.saveCls || null };
  Object.entries(sc.classes).forEach(([k, c]) => { P.classes[k] = c; if (c.graph) P.graphs[k] = c.graph; });
  Object.entries(graphs || {}).forEach(([k, gr]) => { P.graphs[k] = gr; });
  return P;
}
const run = (P, o) => BP.run(P, Object.assign({ seed: 7 }, o || {}));
const bad = (W) => W.err ? { ok: false, msg: (W.err.compile ? 'Blueprint się nie kompiluje: ' : 'Błąd w trakcie gry: ') + W.err.msg, node: W.err.node, cls: W.err.cls } : null;
const ok = (msg) => ({ ok: true, msg });
const no = (msg) => ({ ok: false, msg });
const one = (W, cls) => W.actors.find(a => a.cls === cls && !a.dead);
const all = (W, cls) => W.actors.filter(a => a.cls === cls && !a.dead);
const hold = (map) => (t) => { const k = {}; map.forEach(([a, b, key]) => { if (t >= a && t < b) k[key] = true; }); return k; };
const taps = (list) => (t) => { const k = {}; list.forEach(([at, key]) => { if (t >= at && t < at + 0.08) k[key] = true; }); return k; };
const near = (a, b, e) => Math.abs(a - b) <= e;
const r0 = (n) => Math.round(n);

/* ---------- lekcje ---------- */
const lessons = [];
function lesson(o) { lessons.push(o); }

/* ===== 1. Pierwsze kroki ===== */
lesson({
  id: 'witaj', cat: 'start', title: 'Pierwszy Blueprint',
  goal: 'Połącz białym przewodem <b>Event BeginPlay</b> z węzłem <b>Print String</b> i wpisz w nim „Cześć, tu kapibara!”. Potem kliknij Play.',
  concepts: [['Blueprint', 'wizualny skrypt aktora: zamiast pisać kod, łączysz węzły przewodami.'], ['Event BeginPlay', 'czerwony węzeł zdarzenia: uruchamia się raz na starcie gry.'], ['Biały przewód (exec)', 'mówi, w jakiej kolejności wykonują się węzły. Bez niego węzeł nigdy nie ruszy.']],
  examples: [
    { cap: 'Najprostszy Blueprint: start gry → napis.', g: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 260, 0, { p: { s: 'Hello' } }]], ['b.then>p.in']) },
    { cap: 'Dwa napisy jeden po drugim — przewód biegnie dalej z wyjścia „then”.', g: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 240, 0, { p: { s: 'Raz' } }], ['q', 'Print', 500, 0, { p: { s: 'Dwa' } }]], ['b.then>p.in', 'p.then>q.in']) },
  ],
  tasks: ['Dodaj drugi Print String z innym tekstem i podłącz go za pierwszym.', 'Odłącz przewód (Alt + klik na pinie) i zobacz, co pokazuje kompilator.', 'Znajdź Print String w menu akcji, wpisując „print” w wyszukiwarce.'],
  hints: ['Przeciągnij od białego trójkąta po prawej stronie BeginPlay do trójkąta po lewej stronie Print String.', 'Tekst wpisujesz w polu „In String” bezpośrednio na węźle.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 320, 80, { p: { s: 'Hello' } }]], []) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 320, 80, { p: { s: 'Cześć, tu kapibara!' } }]], ['b.then>p.in']) },
  check(P) {
    const W = run(P, { maxT: 0.5 }); const e = bad(W); if (e) return e;
    if (!W.prints.length) return no('Nic się nie wypisało. Czy BeginPlay jest połączony białym przewodem z Print String?');
    if (W.prints.every(p => p.s.trim() === 'Hello' || !p.s.trim())) return no('Działa! Teraz zmień tekst „Hello” na „Cześć, tu kapibara!”.');
    return ok('Kapibara się przywitała: „' + W.prints[0].s + '”.');
  },
});
lesson({
  id: 'tick', cat: 'start', title: 'Event Tick i Delta Seconds',
  goal: 'Kapibara ma iść w prawo <b>150 cm na sekundę</b> — tak samo przy 30 i przy 144 klatkach na sekundę. Pomnóż wektor (150, 0, 0) przez <b>Delta Seconds</b>.',
  concepts: [['Event Tick', 'uruchamia się w każdej klatce, np. 60 razy na sekundę.'], ['Delta Seconds', 'czas jednej klatki. Przy 60 FPS to około 0,0167 s.'], ['Dlaczego mnożyć?', 'prędkość × czas = droga. Bez mnożenia szybszy komputer = szybsza kapibara.']],
  input: '',
  examples: [
    { cap: 'Ruch zależny od FPS — źle: co klatkę o 5 cm.', g: g([], [['t', 'Tick', 0, 0], ['o', 'AddOffset', 300, 0, { p: { d: [5, 0, 0] } }]], ['t.then>o.in']) },
    { cap: 'Ruch niezależny od FPS — dobrze: 150 cm/s × Delta Seconds.', g: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 260, 130, { p: { a: [150, 0, 0] } }], ['o', 'AddOffset', 480, 0]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  ],
  tasks: ['Zmień prędkość na 300 cm/s.', 'Zrób tak, żeby kapibara szła w dół ekranu (oś Y).', 'Policz: ile centymetrów przejdzie w 4 sekundy przy 150 cm/s?'],
  hints: ['Wyszukaj węzeł „Multiply (vector * float)” — ma symbol ×. Górne wejście to wektor (150, 0, 0), dolne to Delta Seconds z Event Tick.', 'Wynik mnożenia (żółty pin) podłącz do „Delta Location” w Add Actor World Offset.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 200, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['t', 'Tick', 0, 0], ['o', 'AddOffset', 420, 0, { p: { d: [5, 0, 0] } }]], ['t.then>o.in']) },
  solution: { BP_Kapibara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 220, 140, { p: { a: [150, 0, 0] } }], ['o', 'AddOffset', 420, 0]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  check(P) {
    const res = [30, 144].map(fps => { const W = run(P, { maxT: 2, fps }); return W; });
    for (const W of res) { const e = bad(W); if (e) return e; }
    const d = res.map(W => one(W, 'BP_Kapibara').x - 200);
    if (Math.abs(d[0] - d[1]) > 15) return no('Przy 30 FPS kapibara przeszła ' + r0(d[0]) + ' cm, a przy 144 FPS ' + r0(d[1]) + ' cm. Ruch zależy od liczby klatek — pomnóż przez Delta Seconds.');
    if (!near(d[1], 300, 15)) return no('Po 2 sekundach kapibara przeszła ' + r0(d[1]) + ' cm, a powinna około 300 cm (150 cm/s).');
    return ok('Przy 30 i 144 FPS kapibara przeszła tyle samo: ' + r0(d[1]) + ' cm w 2 s.');
  },
});
lesson({
  id: 'lokacja', cat: 'start', title: 'Wektory i Set Actor Location',
  goal: 'Na starcie przenieś kapibarę na środek stawu: <b>X = 1250, Y = 500</b>. Widok jest z góry: X rośnie w prawo, Y rośnie w dół.',
  concepts: [['Vector', 'trzy liczby X, Y, Z — pozycja albo kierunek. Żółty pin.'], ['Jednostki', 'w Unreal Engine 1 jednostka = 1 cm. Mapa ma 1600 × 1000 cm.'], ['Set Actor Location', 'teleportuje aktora w podane miejsce.']],
  examples: [
    { cap: 'Teleport na start gry.', g: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 260, 0, { p: { loc: [400, 300, 0] } }]], ['b.then>s.in']) },
    { cap: 'Wypisanie pozycji aktora.', g: g([], [['b', 'BeginPlay', 0, 0], ['l', 'GetLoc', 20, 130], ['p', 'Print', 300, 0]], ['b.then>p.in', 'l.rv>p.s']) },
  ],
  tasks: ['Przenieś kapibarę do lewego górnego rogu (X = 100, Y = 100).', 'Wypisz pozycję kapibary Print Stringiem po teleporcie.', 'Co się stanie, gdy podasz X = 3000? Sprawdź.'],
  hints: ['W węźle Set Actor Location kliknij pola X, Y, Z przy „New Location”.', 'Środek stawu: X = 1250, Y = 500, Z = 0.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Staw: C('pond', { coll: 'none' }) }, level: [{ c: 'BP_Staw', x: 1250, y: 500 }, { c: 'BP_Kapibara', x: 250, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 300, 0, { p: { loc: [0, 0, 0] } }]], ['b.then>s.in']) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 300, 0, { p: { loc: [1250, 500, 0] } }]], ['b.then>s.in']) },
  check(P) {
    const W = run(P, { maxT: 0.3 }); const e = bad(W); if (e) return e;
    const a = one(W, 'BP_Kapibara'); if (!a) return no('Kapibary nie ma w świecie.');
    if (Math.hypot(a.x - 1250, a.y - 500) > 40) return no('Kapibara stoi w X = ' + r0(a.x) + ', Y = ' + r0(a.y) + '. Staw ma środek w X = 1250, Y = 500.');
    return ok('Kapibara pluska się na środku stawu.');
  },
});

/* ===== 2. Zmienne i typy ===== */
lesson({
  id: 'zmienne', cat: 'zmienne', title: 'Zmienne i Append',
  goal: 'Wypisz <b>„Zdrowie: 3”</b>. Użyj zmiennej <b>Zdrowie</b> (Integer) i węzła <b>Append</b>, który skleja tekst.',
  concepts: [['Zmienna', 'pudełko na wartość, które należy do aktora. Lista jest w panelu My Blueprint.'], ['Integer', 'liczba całkowita — pin turkusowy.'], ['Konwersja', 'gdy podłączysz Integer do pinu String, Unreal sam zamieni liczbę na tekst.']],
  examples: [
    { cap: 'Odczyt zmiennej (węzeł Get) podłączony do tekstu.', g: g([['Punkty', 'int', 7]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 30, 130, { v: 'Punkty' }], ['p', 'Print', 280, 0]], ['b.then>p.in', 'v.rv>p.s']) },
    { cap: 'Append skleja „Punkty: ” z liczbą.', g: g([['Punkty', 'int', 7]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 170, { v: 'Punkty' }], ['a', 'Append', 170, 110, { p: { a: 'Punkty: ' } }], ['p', 'Print', 420, 0]], ['b.then>p.in', 'v.rv>a.b', 'a.rv>p.s']) },
  ],
  tasks: ['Zmień wartość domyślną Zdrowia na 5 w panelu Szczegóły.', 'Dodaj zmienną Imie (String) i wypisz „Cześć, (imię)!”.', 'Sprawdź, co wypisze Print String, gdy podłączysz do niego zmienną typu Float.'],
  hints: ['Zmienną Zdrowie podłącz do pinu B węzła Append, a wynik Append do In String.', 'Pin A w Append ma już tekst „Zdrowie: ” (ze spacją na końcu).'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([['Zdrowie', 'int', 3]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 200, { v: 'Zdrowie' }], ['a', 'Append', 200, 120, { p: { a: 'Zdrowie: ' } }], ['p', 'Print', 470, 0, { p: { s: 'Zdrowie: ' } }]], ['b.then>p.in']) },
  solution: { BP_Kapibara: g([['Zdrowie', 'int', 3]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 200, { v: 'Zdrowie' }], ['a', 'Append', 200, 120, { p: { a: 'Zdrowie: ' } }], ['p', 'Print', 470, 0]], ['b.then>p.in', 'v.rv>a.b', 'a.rv>p.s']) },
  check(P) {
    const W = run(P, { maxT: 0.3 }); const e = bad(W); if (e) return e;
    const k = W.actors.find(a => a.cls === 'BP_Kapibara'), z = k ? k.vars.Zdrowie : 3;
    if (!W.prints.length) return no('Nic się nie wypisało.');
    const want = 'Zdrowie: ' + z;
    if (!W.prints.some(p => p.s.trim() === want)) return no('Wypisało się „' + W.prints[0].s + '”, a powinno „' + want + '”. Podłącz zmienną do Append.');
    return ok('Wypisało się „' + want + '” — liczba sama zamieniła się na tekst.');
  },
});
lesson({
  id: 'float', cat: 'zmienne', title: 'Float i wartość domyślna',
  goal: 'Ruch kapibary korzysta ze zmiennej <b>Predkosc</b>. Zmień jej <b>wartość domyślną</b> na <b>250</b> i podłącz zmienną zamiast stałej liczby 100.',
  concepts: [['Float', 'liczba z przecinkiem — pin jasnozielony.'], ['Wartość domyślna', 'z nią zmienna startuje. Ustawiasz ją w panelu Szczegóły po kliknięciu zmiennej.'], ['Make Vector', 'składa wektor z trzech liczb X, Y, Z.']],
  examples: [
    { cap: 'Prędkość ze zmiennej, kierunek w prawo.', g: g([['Predkosc', 'float', 250]], [['v', 'VarGet', 0, 0, { v: 'Predkosc' }], ['m', 'MakeVec', 200, 0]], ['v.rv>m.x']) },
    { cap: 'Mnożenie liczb Float.', g: g([['Predkosc', 'float', 250]], [['v', 'VarGet', 0, 0, { v: 'Predkosc' }], ['m', 'MulF', 200, 0, { p: { b: 2 } }]], ['v.rv>m.a']) },
  ],
  tasks: ['Ustaw Predkosc na −250. W którą stronę pójdzie kapibara?', 'Dodaj zmienną PredkoscY i użyj jej w pinie Y węzła Make Vector.', 'Zmień typ zmiennej na Integer i sprawdź, czy dalej działa.'],
  hints: ['Kliknij zmienną Predkosc w My Blueprint — w Szczegółach zobaczysz Default Value.', 'Zmienną Predkosc przeciągnij do pinu X w Make Vector (na miejsce liczby 100).'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 200, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([['Predkosc', 'float', 100]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 300, { v: 'Predkosc' }], ['m', 'MakeVec', 170, 150, { p: { x: 100 } }], ['x', 'MulVF', 380, 120], ['o', 'AddOffset', 560, 0]], ['t.then>o.in', 'm.rv>x.a', 't.dt>x.b', 'x.rv>o.d']) },
  solution: { BP_Kapibara: g([['Predkosc', 'float', 250]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 300, { v: 'Predkosc' }], ['m', 'MakeVec', 170, 150, { p: { x: 100 } }], ['x', 'MulVF', 380, 120], ['o', 'AddOffset', 560, 0]], ['t.then>o.in', 'v.rv>m.x', 'm.rv>x.a', 't.dt>x.b', 'x.rv>o.d']) },
  check(P) {
    const W = run(P, { maxT: 2 }); const e = bad(W); if (e) return e;
    const vi = (P.graphs.BP_Kapibara.vars || []).find(v => v.name === 'Predkosc');
    if (!vi) return no('Nie ma zmiennej Predkosc.');
    const d = one(W, 'BP_Kapibara').x - 200;
    if (near(d, 200, 20)) return no('Kapibara idzie 100 cm/s — ruch dalej używa stałej liczby 100. Podłącz zmienną do X w Make Vector.');
    if (!near(d, 500, 25)) return no('Kapibara przeszła ' + r0(d) + ' cm w 2 s, a przy 250 cm/s powinna około 500 cm. Sprawdź wartość domyślną.');
    return ok('Kapibara idzie 250 cm/s — prędkość pochodzi ze zmiennej.');
  },
});
lesson({
  id: 'branch', cat: 'zmienne', title: 'Boolean i Branch',
  goal: 'Po wciśnięciu <b>E</b>: jeśli <b>CzySpi</b> jest prawdą, wypisz „Zzz…” i ustaw CzySpi na false. W przeciwnym razie wypisz „Hej!”.',
  input: 'E — szturchnij kapibarę',
  concepts: [['Boolean', 'prawda albo fałsz (true / false). Czerwony pin.'], ['Branch', 'rozwidlenie: True albo False, zależnie od warunku. To „if” z kodu.'], ['SET', 'węzeł ustawiający zmienną — ma białe piny, więc trzeba go podłączyć do przewodu exec.']],
  examples: [
    { cap: 'Branch sprawdza zmienną Boolean.', g: g([['Glodna', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 20, 150, { v: 'Glodna' }], ['b', 'Branch', 220, 0], ['p', 'Print', 440, -40, { p: { s: 'Daj liścia!' } }], ['q', 'Print', 440, 90, { p: { s: 'Najedzona' } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'b.F>q.in']) },
    { cap: 'Ustawienie zmiennej na false.', g: g([['Glodna', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['s', 'VarSet', 220, 0, { v: 'Glodna', p: { val: false } }]], ['k.pr>s.in']) },
  ],
  tasks: ['Dodaj klawisz R, który znowu usypia kapibarę (CzySpi = true).', 'Zamiast SET false użyj NOT CzySpi, żeby E przełączało w kółko.', 'Wypisz „Zzz…” trzy razy (węzeł Sequence).'],
  hints: ['Zmienną CzySpi podłącz do Condition w Branch. Wyjście True → Print „Zzz…” → SET CzySpi (pole odznaczone = false).', 'Wyjście False → Print „Hej!”.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([['CzySpi', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 30, 170, { v: 'CzySpi' }], ['b', 'Branch', 260, 0], ['q', 'Print', 520, 120, { p: { s: 'Hej!' } }]], ['k.pr>q.in']) },
  solution: { BP_Kapibara: g([['CzySpi', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 30, 170, { v: 'CzySpi' }], ['b', 'Branch', 260, 0], ['p', 'Print', 520, -60, { p: { s: 'Zzz…' } }], ['s', 'VarSet', 780, -60, { v: 'CzySpi', p: { val: false } }], ['q', 'Print', 520, 120, { p: { s: 'Hej!' } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'p.then>s.in', 'b.F>q.in']) },
  check(P) {
    const W = run(P, { maxT: 1.2, keys: taps([[0.2, 'E'], [0.6, 'E']]) }); const e = bad(W); if (e) return e;
    const s = W.prints.map(p => p.s.toLowerCase());
    if (s.length < 2) return no('Po dwóch wciśnięciach E wypisało się ' + s.length + ' napisów, a powinny dwa.');
    if (!s[0].includes('zz')) return no('Pierwsze E powinno wypisać „Zzz…” (kapibara śpi), a wypisało „' + W.prints[0].s + '”.');
    if (!s[1].includes('hej')) return no('Drugie E powinno wypisać „Hej!”, bo kapibara już się obudziła. Wypisało „' + W.prints[1].s + '”. Czy ustawiasz CzySpi na false?');
    return ok('Najpierw „Zzz…”, potem „Hej!” — Branch i zmienna działają.');
  },
});
lesson({
  id: 'porownania', cat: 'zmienne', title: 'Porównania liczb',
  goal: 'Kapibara idzie w prawo. Gdy jej <b>X</b> będzie <b>większe niż 1500</b>, przenieś ją na <b>X = 100</b> (ta sama wysokość Y = 500). Niech chodzi w kółko.',
  concepts: [['Porównanie', 'węzły >, <, ==, >= dają Boolean — świetny warunek dla Branch.'], ['Break Vector', 'rozkłada wektor na X, Y i Z.'], ['Zawijanie', 'znika z jednej strony ekranu, wraca z drugiej — jak w starych grach.']],
  examples: [
    { cap: 'Sprawdzenie, czy X > 1500.', g: g([], [['l', 'GetLoc', 0, 0], ['k', 'BreakVec', 200, 0], ['c', 'Gt', 400, 0, { p: { b: 1500 } }]], ['l.rv>k.v', 'k.x>c.a']) },
    { cap: 'Teleport, gdy warunek jest prawdziwy.', g: g([], [['t', 'Tick', 0, 0], ['b', 'Branch', 240, 0], ['s', 'SetLoc', 460, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>b.in', 'b.T>s.in']) },
  ],
  tasks: ['Zawijaj też w drugą stronę, gdy X < 100.', 'Wypisz „Runda!” przy każdym zawinięciu.', 'Licz okrążenia w zmiennej Integer.'],
  hints: ['Za Add Actor World Offset dodaj Branch. Warunek: Get Actor Location → Break Vector → X > 1500.', 'Z True poprowadź przewód do Set Actor Location z New Location (100, 500, 0).'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 300, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 200, 160, { p: { a: [600, 0, 0] } }], ['o', 'AddOffset', 400, 0], ['l', 'GetLoc', 420, 220], ['k', 'BreakVec', 620, 220], ['c', 'Gt', 820, 220, { p: { b: 1500 } }], ['b', 'Branch', 700, 0], ['s', 'SetLoc', 940, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  solution: { BP_Kapibara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 200, 160, { p: { a: [600, 0, 0] } }], ['o', 'AddOffset', 400, 0], ['l', 'GetLoc', 420, 220], ['k', 'BreakVec', 620, 220], ['c', 'Gt', 820, 220, { p: { b: 1500 } }], ['b', 'Branch', 700, 0], ['s', 'SetLoc', 940, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d', 'o.then>b.in', 'l.rv>k.v', 'k.x>c.a', 'c.rv>b.c', 'b.T>s.in']) },
  check(P) {
    let wraps = 0, maxX = 0, last = null;
    const W = run(P, { maxT: 5, each: (w) => { const a = one(w, 'BP_Kapibara'); if (!a) return; maxX = Math.max(maxX, a.x); if (last != null && last - a.x > 800) wraps++; last = a.x; } }); const e = bad(W); if (e) return e;
    if (!wraps) return no('Kapibara doszła do X = ' + r0(maxX) + ' i nie wróciła na lewą stronę.');
    if (maxX > 1530) return no('Kapibara doszła aż do X = ' + r0(maxX) + '. Ma wracać, gdy X > 1500.');
    return ok('Kapibara przeszła ' + wraps + ' okrążenia i za każdym razem wróciła na X = 100.');
  },
});

/* ===== 3. Wejście i ruch ===== */
lesson({
  id: 'osie', cat: 'ruch', title: 'Osie wejścia i Add Movement Input',
  goal: 'Ruch w poziomie już działa (oś <b>MoveRight</b>). Dodaj oś <b>MoveForward</b>: W ma iść w górę ekranu, S w dół. Do góry to kierunek <b>(0, −1, 0)</b>.',
  input: 'WASD albo strzałki',
  concepts: [['InputAxis', 'zdarzenie osi działa w każdej klatce. Axis Value to 1, −1 albo 0.'], ['Character Movement', 'komponent kapibary, który sam liczy prędkość i kolizje.'], ['Add Movement Input', 'mówi, w którą stronę iść. Scale Value mnoży kierunek.']],
  examples: [
    { cap: 'Oś MoveRight: D = 1, A = −1.', g: g([], [['a', 'Axis', 0, 0, { axis: 'MoveRight' }], ['m', 'MoveInput', 280, 0, { p: { dir: [1, 0, 0] } }]], ['a.then>m.in', 'a.val>m.sc']) },
    { cap: 'Kierunek „do góry” w widoku z góry to minus Y.', g: g([], [['a', 'Axis', 0, 0, { axis: 'MoveForward' }], ['m', 'MoveInput', 280, 0, { p: { dir: [0, -1, 0] } }]], ['a.then>m.in', 'a.val>m.sc']) },
  ],
  tasks: ['Zamień kierunek na (0, 1, 0) — co się stanie z W i S?', 'Ustaw Scale Value na 0,5 dla chodzenia w pionie.', 'Sprawdź, czy po skosie kapibara jest szybsza (Character Movement to wyrównuje).'],
  hints: ['Dodaj zdarzenie InputAxis MoveForward (menu: Wejście). Jego then połącz z nowym Add Movement Input.', 'W Add Movement Input ustaw World Direction (0, −1, 0), a Axis Value podłącz do Scale Value.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI_MOVE() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }]], ['ax.then>mx.in', 'ax.val>mx.sc']) },
  solution: { BP_Kapibara: MOVE() },
  check(P) {
    const test = (key) => { const W = run(P, { maxT: 0.6, keys: hold([[0, 0.5, key]]) }); const a = one(W, 'BP_Kapibara'); return { W, dx: a.x - 800, dy: a.y - 500 }; };
    const w = test('W'), s = test('S'), d = test('D');
    for (const r of [w, s, d]) { const e = bad(r.W); if (e) return e; }
    if (d.dx < 150) return no('Klawisz D nie przesuwa kapibary w prawo — nie psuj osi MoveRight.');
    if (w.dy > -150) return no(w.dy > 150 ? 'Z W kapibara idzie w dół. Kierunek „do góry” to (0, −1, 0).' : 'Z W kapibara nie idzie w górę. Dodaj InputAxis MoveForward.');
    if (s.dy < 150) return no('Z S kapibara nie idzie w dół.');
    return ok('WASD działa we wszystkich czterech kierunkach.');
  },
});
lesson({
  id: 'sprint', cat: 'ruch', title: 'Is Input Key Down — sprint',
  goal: 'Gdy trzymasz <b>Left Shift</b>, kapibara biega z prędkością <b>1000</b>. Bez Shifta chodzi <b>500</b>. Sprawdzaj to w Event Tick.',
  input: 'WASD + Left Shift',
  concepts: [['Is Input Key Down', 'czysty węzeł: daje true, dopóki klawisz jest wciśnięty.'], ['Węzeł czysty', 'zielony, bez białych pinów. Liczy się dopiero wtedy, gdy ktoś odczyta jego wynik.'], ['Max Walk Speed', 'najwyższa prędkość chodu w cm/s.']],
  examples: [
    { cap: 'Wybór prędkości przez Branch.', g: g([], [['t', 'Tick', 0, 0], ['k', 'KeyDown', 20, 150, { key: 'LeftShift' }], ['b', 'Branch', 260, 0], ['f', 'SetSpeed', 480, -60, { p: { s: 1000 } }], ['w', 'SetSpeed', 480, 110, { p: { s: 500 } }]], ['t.then>b.in', 'k.rv>b.c', 'b.T>f.in', 'b.F>w.in']) },
  ],
  tasks: ['Dodaj skradanie: klawisz Q zmniejsza prędkość do 200.', 'Wypisz „Sprint!” tylko w chwili wciśnięcia Shifta (zdarzenie klawisza zamiast Tick).', 'Zrób zmienną Sprint (Float) zamiast liczby 1000.'],
  hints: ['W Event Tick dodaj Branch z warunkiem Is Input Key Down (Left Shift) — klawisz wybierasz w Szczegółach.', 'True → Set Max Walk Speed 1000, False → Set Max Walk Speed 500.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI_MOVE() }, level: [{ c: 'BP_Kapibara', x: 200, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[], [['t', 'Tick', 0, 420], ['k', 'KeyDown', 20, 560, { key: 'LeftShift' }]], []]) },
  solution: { BP_Kapibara: add(MOVE(), [[], [['t', 'Tick', 0, 420], ['k', 'KeyDown', 20, 560, { key: 'LeftShift' }], ['b', 'Branch', 300, 420], ['f', 'SetSpeed', 540, 360, { p: { s: 1000 } }], ['w', 'SetSpeed', 540, 520, { p: { s: 500 } }]], ['t.then>b.in', 'k.rv>b.c', 'b.T>f.in', 'b.F>w.in']]) },
  check(P) {
    const a = run(P, { maxT: 1, keys: hold([[0, 1, 'D']]) }), b = run(P, { maxT: 1, keys: hold([[0, 1, 'D'], [0, 1, 'LeftShift']]) });
    for (const W of [a, b]) { const e = bad(W); if (e) return e; }
    const da = one(a, 'BP_Kapibara').x - 200, db = one(b, 'BP_Kapibara').x - 200;
    if (!near(da, 500, 40)) return no('Bez Shifta kapibara przeszła ' + r0(da) + ' cm w 1 s, a powinna około 500.');
    if (!near(db, 1000, 60)) return no('Z Shiftem kapibara przeszła ' + r0(db) + ' cm w 1 s, a powinna około 1000.');
    return ok('Chód: ' + r0(da) + ' cm/s, sprint: ' + r0(db) + ' cm/s.');
  },
});
lesson({
  id: 'flipflop', cat: 'ruch', title: 'FlipFlop — przełącznik',
  goal: 'Klawisz <b>F</b> ma na zmianę chować i pokazywać kapibarę (<b>Set Actor Hidden In Game</b>). Użyj węzła <b>FlipFlop</b>.',
  input: 'F — schowaj / pokaż',
  concepts: [['FlipFlop', 'przełącznik: za pierwszym razem idzie wyjściem A, za drugim B, potem znowu A.'], ['Ukryty aktor', 'dalej istnieje, działa i koliduje — tylko go nie widać.']],
  examples: [
    { cap: 'FlipFlop z dwoma napisami.', g: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['f', 'FlipFlop', 220, 0], ['a', 'Print', 440, -50, { p: { s: 'Włączone' } }], ['b', 'Print', 440, 90, { p: { s: 'Wyłączone' } }]], ['k.pr>f.in', 'f.A>a.in', 'f.B>b.in']) },
  ],
  tasks: ['Dodaj napis „Gdzie jestem?”, gdy kapibara się chowa.', 'Zrób to samo bez FlipFlop: zmienna Boolean i NOT.', 'Schowaj kapibarę automatycznie po 3 sekundach (Delay).'],
  hints: ['Klawisz F → FlipFlop. A → Set Actor Hidden In Game (New Hidden zaznaczone). B → drugi taki węzeł z odznaczonym New Hidden.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['h', 'SetHidden', 480, -40, { p: { h: true } }]], ['k.pr>h.in']) },
  solution: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['f', 'FlipFlop', 240, 0], ['h', 'SetHidden', 480, -40, { p: { h: true } }], ['s', 'SetHidden', 480, 120, { p: { h: false } }]], ['k.pr>f.in', 'f.A>h.in', 'f.B>s.in']) },
  check(P) {
    const st = []; const W = run(P, { maxT: 1.4, keys: taps([[0.2, 'F'], [0.6, 'F'], [1.0, 'F']]), each: (w) => { const a = one(w, 'BP_Kapibara'); st.push([w.t, a.hidden]); } }); const e = bad(W); if (e) return e;
    const at = (t) => (st.find(x => x[0] >= t) || st[st.length - 1])[1];
    if (!at(0.4)) return no('Po pierwszym F kapibara powinna się schować.');
    if (at(0.8)) return no('Po drugim F kapibara powinna się znowu pokazać.');
    if (!at(1.2)) return no('Po trzecim F kapibara powinna się znowu schować.');
    return ok('F na zmianę chowa i pokazuje kapibarę.');
  },
});
lesson({
  id: 'doonce', cat: 'ruch', title: 'DoOnce — tylko raz',
  goal: 'Spacja wypisuje „Start!”, ale <b>tylko za pierwszym razem</b>. Klawisz <b>R</b> resetuje DoOnce, żeby można było wystartować znowu.',
  input: 'Spacja — start, R — reset',
  concepts: [['DoOnce', 'przepuszcza przewód tylko raz. Kolejne wejścia są blokowane.'], ['Reset', 'drugie białe wejście DoOnce — otwiera go znowu.']],
  examples: [
    { cap: 'Nagroda do odebrania jeden raz.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['d', 'DoOnce', 220, 0], ['p', 'Print', 440, 0, { p: { s: '+100 monet' } }]], ['k.pr>d.in', 'd.then>p.in']) },
  ],
  tasks: ['Zamiast R zresetuj DoOnce automatycznie po 2 s (Delay).', 'Policz w zmiennej, ile razy gracz próbował wcisnąć Spację.', 'Użyj DoOnce w Event Tick, żeby wypisać coś tylko w pierwszej klatce.'],
  hints: ['Spacja (Space Bar) Pressed → DoOnce → Print „Start!”.', 'R Pressed → pin Reset w DoOnce.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['p', 'Print', 480, 0, { p: { s: 'Start!' } }], ['r', 'Key', 0, 200, { key: 'R' }]], ['k.pr>p.in']) },
  solution: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['d', 'DoOnce', 240, 20], ['p', 'Print', 480, 0, { p: { s: 'Start!' } }], ['r', 'Key', 0, 200, { key: 'R' }]], ['k.pr>d.in', 'd.then>p.in', 'r.pr>d.reset']) },
  check(P) {
    const W = run(P, { maxT: 2, keys: taps([[0.1, 'SpaceBar'], [0.3, 'SpaceBar'], [0.5, 'SpaceBar'], [0.9, 'R'], [1.3, 'SpaceBar'], [1.6, 'SpaceBar']]) }); const e = bad(W); if (e) return e;
    const n1 = W.prints.filter(p => p.t < 0.8 && /start/i.test(p.s)).length, n2 = W.prints.filter(p => p.t > 1 && /start/i.test(p.s)).length;
    if (n1 > 1) return no('Trzy spacje wypisały „Start!” ' + n1 + ' razy, a powinien raz. Wstaw DoOnce.');
    if (n1 < 1) return no('Spacja nie wypisuje „Start!”.');
    if (n2 !== 1) return no('Po R spacja powinna znowu raz wypisać „Start!”, a wypisała ' + n2 + ' razy. Podłącz R do pinu Reset.');
    return ok('„Start!” tylko raz, a po R — znowu raz.');
  },
});

/* ===== 4. Kolizje i komunikacja ===== */
lesson({
  id: 'overlap', cat: 'kolizje', title: 'Overlap — zbieranie liści',
  goal: 'Otwórz Blueprint <b>BP_Lisc</b>. Gdy coś na niego wejdzie (<b>Event ActorBeginOverlap</b>), liść ma zniknąć: <b>Destroy Actor</b>.',
  input: 'WASD — kapibara chodzi',
  concepts: [['Overlap', 'nachodzenie: dwa aktory są w sobie, ale się nie blokują.'], ['Destroy Actor', 'usuwa aktora. Target „self” = ten aktor, w którego Blueprincie jesteś.'], ['Każdy aktor ma swój Blueprint', 'logika liścia jest w BP_Lisc, nie w kapibarze.']],
  examples: [
    { cap: 'Liść znika, gdy coś go dotknie.', g: g([], [['o', 'Overlap', 0, 0], ['d', 'Destroy', 300, 0]], ['o.then>d.in']) },
  ],
  tasks: ['Dodaj Print String „Mniam!” przed zniszczeniem.', 'Zrób tak, żeby liść znikał dopiero po 0,5 s (Delay).', 'Spraw, żeby liść tylko się chował, a po 3 s pojawiał znowu.'],
  hints: ['W zakładce BP_Lisc połącz Event ActorBeginOverlap z Destroy Actor. Target zostaw „self”.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI_MOVE({ graph: MOVE() }), BP_Lisc: C('leaf') }, level: [{ c: 'BP_Kapibara', x: 200, y: 500 }, { c: 'BP_Lisc', x: 550, y: 500 }, { c: 'BP_Lisc', x: 850, y: 500 }, { c: 'BP_Lisc', x: 1150, y: 500 }] },
  edit: ['BP_Lisc'],
  starter: { BP_Lisc: g([], [['o', 'Overlap', 0, 0], ['p', 'Print', 300, 0, { p: { s: 'Ktoś mnie dotknął' } }]], ['o.then>p.in']) },
  solution: { BP_Lisc: g([], [['o', 'Overlap', 0, 0], ['p', 'Print', 300, 0, { p: { s: 'Ktoś mnie dotknął' } }], ['d', 'Destroy', 560, 0]], ['o.then>p.in', 'p.then>d.in']) },
  check(P) {
    const W = run(P, { maxT: 2.6, keys: hold([[0, 2.6, 'D']]) }); const e = bad(W); if (e) return e;
    const n = all(W, 'BP_Lisc').length;
    if (n === 3) return no('Kapibara przeszła przez liście, ale żaden nie zniknął.');
    if (n) return no('Zostało ' + n + ' liści.');
    return ok('Wszystkie trzy liście zjedzone.');
  },
});
lesson({
  id: 'cast', cat: 'kolizje', title: 'Cast To — kto mnie dotknął?',
  goal: 'Kapibara zjada <b>tylko liście</b>: w Event ActorBeginOverlap użyj <b>Cast To BP_Lisc</b>. Kamień ma zostać. Za każdy liść dodaj 1 do <b>Punkty</b>.',
  input: 'WASD',
  concepts: [['Cast To', 'sprawdza klasę obiektu. Udało się → górne wyjście i pin „As BP_Lisc”. Nie → Cast Failed.'], ['Other Actor', 'kto na nas wszedł. To ogólne odwołanie — nie wiadomo, czy to liść, czy kamień.'], ['Licznik', 'SET Punkty = Punkty + 1.']],
  examples: [
    { cap: 'Cast sprawdza, czy to liść.', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 280, 0, { cls: 'BP_Lisc' }], ['d', 'Destroy', 560, 0]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) },
    { cap: 'Zwiększenie licznika o 1.', g: g([['Punkty', 'int', 0]], [['v', 'VarGet', 0, 100, { v: 'Punkty' }], ['a', 'AddI', 160, 100, { p: { b: 1 } }], ['s', 'VarSet', 320, 0, { v: 'Punkty' }]], ['v.rv>a.a', 'a.rv>s.val']) },
  ],
  tasks: ['Dodaj Cast Failed → Print „To nie jest jedzenie”.', 'Wypisz liczbę punktów po każdym liściu.', 'Dodaj klasę BP_Arbuz za 5 punktów (drugi Cast na Cast Failed).'],
  hints: ['Other Actor podłącz do Object w Cast To BP_Lisc. Destroy Actor dostaje Target z pinu „As BP_Lisc”, nie z Other Actor.', 'Za Destroy: SET Punkty, a do wartości podłącz Punkty + 1 (węzeł + dla Integer).'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI_MOVE(), BP_Lisc: C('leaf'), BP_Kamien: C('rock') }, level: [{ c: 'BP_Kapibara', x: 150, y: 500 }, { c: 'BP_Lisc', x: 450, y: 500 }, { c: 'BP_Kamien', x: 700, y: 500 }, { c: 'BP_Lisc', x: 950, y: 500 }, { c: 'BP_Lisc', x: 1200, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['d', 'Destroy', 600, 420]], ['o.then>d.in', 'o.other>d.tgt']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 280, 420, { cls: 'BP_Lisc' }], ['d', 'Destroy', 600, 420], ['v', 'VarGet', 620, 600, { v: 'Punkty' }], ['a', 'AddI', 780, 600, { p: { b: 1 } }], ['s', 'VarSet', 860, 420, { v: 'Punkty' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val']]) },
  check(P) {
    const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Kapibara');
    if (!one(W, 'BP_Kamien')) return no('Kamień zniknął! Kapibara zjada wszystko, co dotknie. Użyj Cast To BP_Lisc.');
    if (all(W, 'BP_Lisc').length) return no('Zostały liście: ' + all(W, 'BP_Lisc').length + '.');
    if (!k || k.vars.Punkty !== 3) return no('Punkty = ' + (k ? k.vars.Punkty : '?') + ', a powinno być 3.');
    return ok('Trzy liście zjedzone, kamień stoi, Punkty = 3.');
  },
});
lesson({
  id: 'damage', cat: 'kolizje', title: 'Apply Damage i Event AnyDamage',
  goal: 'Kajmany zadają kapibarze obrażenia węzłem Apply Damage. W <b>BP_Kapibara</b> obsłuż <b>Event AnyDamage</b>: odejmij Damage od <b>Zdrowie</b>, a gdy Zdrowie ≤ 0 — Destroy Actor.',
  input: 'WASD',
  concepts: [['Apply Damage', 'wbudowany system obrażeń UE: jeden aktor zadaje, drugi odbiera.'], ['Event AnyDamage', 'uruchamia się u ofiary. Pin Damage mówi, ile obrażeń.'], ['Komunikacja', 'kajman nie musi wiedzieć, jak działa zdrowie kapibary — tylko wysyła obrażenia.']],
  examples: [
    { cap: 'Tak kajman zadaje obrażenia (BP_Kajman).', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Kapibara' }], ['d', 'Damage', 540, 0, { p: { dmg: 1 } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) },
    { cap: 'Odejmowanie obrażeń od zdrowia.', g: g([['Zdrowie', 'float', 3]], [['e', 'AnyDamage', 0, 0], ['v', 'VarGet', 0, 140, { v: 'Zdrowie' }], ['m', 'SubF', 170, 120], ['s', 'VarSet', 330, 0, { v: 'Zdrowie' }]], ['e.then>s.in', 'v.rv>m.a', 'e.dmg>m.b', 'm.rv>s.val']) },
  ],
  tasks: ['Wypisz „Au! Zostało: (zdrowie)” po każdym ugryzieniu.', 'Dodaj Clamp, żeby Zdrowie nie spadło poniżej 0.', 'Po śmierci wypisz „Koniec gry” i zrestartuj poziom (Open Level).'],
  hints: ['Event AnyDamage → SET Zdrowie = Zdrowie − Damage (węzeł − dla Float).', 'Dalej Branch z warunkiem Zdrowie <= 0 → True → Destroy Actor (self).'],
  scene: { view: 'meadow', classes: {
    BP_Kapibara: KAPI_MOVE(),
    BP_Kajman: C('caiman', { graph: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Kapibara' }], ['d', 'Damage', 540, 0, { p: { dmg: 1 } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) }),
  }, level: [{ c: 'BP_Kapibara', x: 150, y: 500 }, { c: 'BP_Kajman', x: 450, y: 500 }, { c: 'BP_Kajman', x: 800, y: 500 }, { c: 'BP_Kajman', x: 1150, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Zdrowie', 'float', 3]], [['e', 'AnyDamage', 0, 420], ['p', 'Print', 300, 420, { p: { s: 'Au!' } }]], ['e.then>p.in']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Zdrowie', 'float', 3]], [['e', 'AnyDamage', 0, 420], ['p', 'Print', 300, 420, { p: { s: 'Au!' } }], ['v', 'VarGet', 300, 600, { v: 'Zdrowie' }], ['m', 'SubF', 480, 580], ['s', 'VarSet', 580, 420, { v: 'Zdrowie' }], ['c', 'Le', 820, 560, { p: { b: 0 } }], ['b', 'Branch', 840, 420], ['d', 'Destroy', 1080, 420]], ['e.then>p.in', 'p.then>s.in', 'v.rv>m.a', 'e.dmg>m.b', 'm.rv>s.val', 's.then>b.in', 's.out>c.a', 'c.rv>b.c', 'b.T>d.in']]) },
  check(P) {
    let after1 = null;
    const W = run(P, { maxT: 3.4, keys: hold([[0, 3.4, 'D']]), each: (w) => { const k = one(w, 'BP_Kapibara'); if (k && w.t > 0.8 && w.t < 0.85) after1 = k.vars.Zdrowie; } }); const e = bad(W); if (e) return e;
    if (after1 !== 2) return no('Po pierwszym kajmanie Zdrowie = ' + after1 + ', a powinno 2. Odejmij Damage od Zdrowia w Event AnyDamage.');
    if (one(W, 'BP_Kapibara')) return no('Po trzech ugryzieniach Zdrowie = ' + one(W, 'BP_Kapibara').vars.Zdrowie + ', ale kapibara dalej żyje. Dodaj Branch (Zdrowie <= 0) → Destroy Actor.');
    return ok('Zdrowie spadało 3 → 2 → 1 → 0, a potem kapibara zniknęła.');
  },
});
lesson({
  id: 'inny-aktor', cat: 'kolizje', title: 'Zmienne innego aktora',
  goal: 'Każda skrzynia ma zmienną <b>Monety</b> (5, 10, 20). Po Cast To BP_Skrzynia odczytaj <b>Monety z pinu As BP_Skrzynia</b> i dodaj do <b>Punkty</b> kapibary.',
  input: 'WASD',
  concepts: [['Instancja', 'każda skrzynia w świecie to osobna kopia klasy z własnymi wartościami zmiennych.'], ['Target', 'węzeł Get z pinem Target czyta zmienną innego aktora — tego, którego podłączysz.']],
  examples: [
    { cap: 'Odczyt zmiennej innego aktora przez Cast.', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Skrzynia' }], ['m', 'VarGet', 540, 140, { v: 'Monety', cls: 'BP_Skrzynia' }], ['p', 'Print', 620, 0]], ['o.then>c.in', 'o.other>c.obj', 'c.then>p.in', 'c.as>m.tgt', 'm.rv>p.s']) },
  ],
  tasks: ['Wypisz „+X monet” przy każdej skrzyni.', 'Zmień w skrzyni Monety na 0 i sprawdź, co się stanie.', 'Dodaj skrzynię-pułapkę z ujemną liczbą monet.'],
  hints: ['Zamiast stałej 1 w Add podłącz Get Monety. Jego Target to pin „As BP_Skrzynia” z Cast.', 'Get Monety znajdziesz, przeciągając przewód z pinu „As BP_Skrzynia” w puste miejsce.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI_MOVE(), BP_Skrzynia: C('chest', { vars: [{ name: 'Monety', type: 'int', def: 5 }] }) },
    level: [{ c: 'BP_Kapibara', x: 150, y: 500 }, { c: 'BP_Skrzynia', x: 500, y: 500, vars: { Monety: 5 } }, { c: 'BP_Skrzynia', x: 850, y: 500, vars: { Monety: 10 } }, { c: 'BP_Skrzynia', x: 1200, y: 500, vars: { Monety: 20 } }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Skrzynia' }], ['v', 'VarGet', 560, 620, { v: 'Punkty' }], ['a', 'AddI', 740, 600, { p: { b: 1 } }], ['s', 'VarSet', 560, 420, { v: 'Punkty' }], ['d', 'Destroy', 860, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Skrzynia' }], ['v', 'VarGet', 560, 620, { v: 'Punkty' }], ['m', 'VarGet', 540, 720, { v: 'Monety', cls: 'BP_Skrzynia' }], ['a', 'AddI', 740, 600, { p: { b: 1 } }], ['s', 'VarSet', 560, 420, { v: 'Punkty' }], ['d', 'Destroy', 860, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'c.as>m.tgt', 'm.rv>a.b', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  check(P) {
    const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Kapibara'), p = k ? k.vars.Punkty : 0;
    if (all(W, 'BP_Skrzynia').length) return no('Kapibara nie otworzyła wszystkich skrzyń.');
    if (p === 3) return no('Punkty = 3 — każda skrzynia dała 1. Odczytaj zmienną Monety ze skrzyni.');
    if (p !== 35) return no('Punkty = ' + p + ', a powinno być 5 + 10 + 20 = 35.');
    return ok('Punkty = 35 — każda skrzynia dała swoją liczbę monet.');
  },
});

/* ===== 5. Spawn, pętle i czas ===== */
lesson({
  id: 'spawn', cat: 'czas', title: 'SpawnActor i losowanie',
  goal: 'Na starcie stwórz liść (<b>SpawnActor BP_Lisc</b>) w <b>losowym miejscu</b>: X od 200 do 1400, Y od 200 do 800. Użyj <b>Random Float in Range</b>.',
  concepts: [['SpawnActor', 'tworzy nowego aktora z klasy — jak foremka do ciastek.'], ['Random Float in Range', 'losowa liczba między Min a Max.'], ['Pułapka czystych węzłów', 'każdy odczyt losuje od nowa. Dwa przewody z jednego Random = dwie różne liczby!']],
  examples: [
    { cap: 'Liść w stałym miejscu.', g: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 260, 0, { cls: 'BP_Lisc', p: { loc: [800, 500, 0] } }]], ['b.then>s.in']) },
    { cap: 'Losowa pozycja X.', g: g([], [['r', 'RandF', 0, 0, { p: { a: 200, b: 1400 } }], ['m', 'MakeVec', 260, 0, { p: { y: 500 } }]], ['r.rv>m.x']) },
  ],
  tasks: ['Stwórz trzy liście (trzy węzły Spawn albo pętla w następnej lekcji).', 'Losuj też, czy pojawi się liść, czy arbuz.', 'Wypisz pozycję nowego liścia (Return Value → Get Actor Location).'],
  hints: ['Do Spawn Location podłącz Make Vector. Do X podłącz Random Float in Range (200–1400), do Y drugi Random (200–800).', 'Klasę BP_Lisc wybierasz w Szczegółach węzła Spawn.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Lisc: C('leaf') }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 500, 0, { cls: 'BP_Lisc', p: { loc: [0, 0, 0] } }], ['m', 'MakeVec', 250, 160]], ['b.then>s.in']) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 500, 0, { cls: 'BP_Lisc', p: { loc: [0, 0, 0] } }], ['rx', 'RandF', 0, 140, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 0, 280, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 250, 160]], ['b.then>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  check(P) {
    const pos = [];
    for (let s = 1; s <= 4; s++) { const W = BP.run(P, { maxT: 0.2, seed: s * 97 }); const e = bad(W); if (e) return e; const l = all(W, 'BP_Lisc'); if (l.length !== 1) return no('Na starcie powinien powstać dokładnie jeden liść, a jest ' + l.length + '.'); pos.push(l[0]); }
    if (pos.some(p => p.x < 190 || p.x > 1410 || p.y < 190 || p.y > 810)) { const p = pos.find(q => q.x < 190 || q.x > 1410 || q.y < 190 || q.y > 810); return no('Liść pojawił się w X = ' + r0(p.x) + ', Y = ' + r0(p.y) + ' — poza polem 200–1400 × 200–800.'); }
    if (new Set(pos.map(p => r0(p.x) + ',' + r0(p.y))).size < 3) return no('Liść pojawia się zawsze w tym samym miejscu. Użyj Random Float in Range dla X i Y.');
    return ok('Za każdym razem liść ląduje gdzie indziej, zawsze na łące.');
  },
});
lesson({
  id: 'forloop', cat: 'czas', title: 'For Loop — rząd liści',
  goal: 'Użyj <b>For Loop</b> od 0 do 4, żeby stworzyć <b>5 liści w rzędzie</b>: X = 300 + Index × 250, Y = 300.',
  concepts: [['For Loop', 'powtarza Loop Body dla Index = First Index … Last Index (włącznie).'], ['Index', 'numer powtórzenia: 0, 1, 2, 3, 4.'], ['Completed', 'uruchamia się raz, po wszystkich powtórzeniach.']],
  examples: [
    { cap: 'Wypisz liczby 0–4.', g: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['p', 'Print', 480, 0]], ['b.then>f.in', 'f.body>p.in', 'f.i>p.s']) },
    { cap: 'Pozycja liczona z indeksu.', g: g([], [['f', 'ForLoop', 0, 0], ['m', 'MulF', 230, 90, { p: { b: 250 } }], ['a', 'AddF', 380, 90, { p: { b: 300 } }], ['v', 'MakeVec', 530, 60, { p: { y: 300 } }]], ['f.i>m.a', 'm.rv>a.a', 'a.rv>v.x']) },
  ],
  tasks: ['Zrób dwa rzędy liści (pętla w pętli albo dwa For Loop).', 'Wypisz „Gotowe!” po pętli (Completed).', 'Zmień odstęp na 200 i zrób 7 liści.'],
  hints: ['BeginPlay → For Loop (First 0, Last 4) → Loop Body → SpawnActor.', 'Index × 250 + 300 podłącz do X w Make Vector, a Y ustaw na 300.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Lisc: C('leaf') }, level: [{ c: 'BP_Kapibara', x: 800, y: 750 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['s', 'Spawn', 560, 0, { cls: 'BP_Lisc', p: { loc: [300, 300, 0] } }]], ['b.then>s.in']) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['m', 'MulF', 230, 220, { p: { b: 250 } }], ['a', 'AddF', 380, 220, { p: { b: 300 } }], ['v', 'MakeVec', 520, 200, { p: { y: 300 } }], ['s', 'Spawn', 560, 0, { cls: 'BP_Lisc', p: { loc: [300, 300, 0] } }]], ['b.then>f.in', 'f.body>s.in', 'f.i>m.a', 'm.rv>a.a', 'a.rv>v.x', 'v.rv>s.loc']) },
  check(P) {
    const W = run(P, { maxT: 0.2 }); const e = bad(W); if (e) return e;
    const l = all(W, 'BP_Lisc').sort((a, b) => a.x - b.x);
    if (l.length !== 5) return no('Powstało ' + l.length + ' liści, a powinno 5.');
    const xs = l.map(a => r0(a.x)), want = [300, 550, 800, 1050, 1300];
    if (xs.some((x, i) => Math.abs(x - want[i]) > 2) || l.some(a => Math.abs(a.y - 300) > 2)) return no('Liście stoją w X = ' + xs.join(', ') + '. Powinny w X = 300, 550, 800, 1050, 1300 i Y = 300.');
    return ok('Pięć liści w równym rzędzie co 250 cm.');
  },
});
lesson({
  id: 'delay', cat: 'czas', title: 'Delay — odliczanie',
  goal: 'Zrób odliczanie: <b>„3”</b>, po sekundzie <b>„2”</b>, po sekundzie <b>„1”</b>, po sekundzie <b>„Start!”</b>. Użyj węzła <b>Delay</b> (Duration 1).',
  concepts: [['Delay', 'węzeł z zegarem: zatrzymuje przewód na podany czas, a gra działa dalej.'], ['Latent', 'tak UE nazywa węzły, które kończą się później. Mają ikonę zegara.'], ['Pułapka', 'Delay w Event Tick: gdy już czeka, kolejne wejścia są ignorowane.']],
  examples: [
    { cap: 'Napis po 2 sekundach.', g: g([], [['b', 'BeginPlay', 0, 0], ['d', 'Delay', 230, 0, { p: { d: 2 } }], ['p', 'Print', 450, 0, { p: { s: 'Minęły 2 s' } }]], ['b.then>d.in', 'd.then>p.in']) },
  ],
  tasks: ['Skróć odliczanie do 0,5 s na liczbę.', 'Po „Start!” pozwól kapibarze się ruszać (zmienna MozeIsc).', 'Zrób odliczanie pętlą — dlaczego For Loop z Delay nie działa w UE?'],
  hints: ['Między każde dwa Print String wstaw Delay z Duration = 1.', 'Kolejność: Print 3 → Delay → Print 2 → Delay → Print 1 → Delay → Print Start!.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['p3', 'Print', 220, 0, { p: { s: '3' } }], ['p2', 'Print', 460, 0, { p: { s: '2' } }], ['p1', 'Print', 700, 0, { p: { s: '1' } }], ['ps', 'Print', 940, 0, { p: { s: 'Start!' } }], ['d1', 'Delay', 460, 160, { p: { d: 1 } }]], ['b.then>p3.in', 'p3.then>p2.in', 'p2.then>p1.in', 'p1.then>ps.in']) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['p3', 'Print', 220, 0, { p: { s: '3' } }], ['d1', 'Delay', 420, 160, { p: { d: 1 } }], ['p2', 'Print', 620, 0, { p: { s: '2' } }], ['d2', 'Delay', 820, 160, { p: { d: 1 } }], ['p1', 'Print', 1020, 0, { p: { s: '1' } }], ['d3', 'Delay', 1220, 160, { p: { d: 1 } }], ['ps', 'Print', 1420, 0, { p: { s: 'Start!' } }]], ['b.then>p3.in', 'p3.then>d1.in', 'd1.then>p2.in', 'p2.then>d2.in', 'd2.then>p1.in', 'p1.then>d3.in', 'd3.then>ps.in']) },
  check(P) {
    const W = run(P, { maxT: 3.6 }); const e = bad(W); if (e) return e;
    const want = ['3', '2', '1', 'start'], got = W.prints.map(p => p.s.trim().toLowerCase().replace('!', ''));
    if (got.length !== 4 || want.some((w, i) => got[i] !== w)) return no('Wypisało się: ' + (W.prints.map(p => '„' + p.s + '”').join(', ') || 'nic') + '. Powinno: 3, 2, 1, Start!');
    const ts = W.prints.map(p => p.t);
    for (let i = 1; i < 4; i++) if (!near(ts[i] - ts[i - 1], 1, 0.08)) return no('Między „' + W.prints[i - 1].s + '” a „' + W.prints[i].s + '” minęło ' + (ts[i] - ts[i - 1]).toFixed(2) + ' s, a powinna sekunda.');
    return ok('3… 2… 1… Start! — co sekundę.');
  },
});
lesson({
  id: 'timer', cat: 'czas', title: 'Timer i Custom Event',
  goal: 'Co <b>1 sekundę</b> twórz liść w losowym miejscu, ale <b>najwyżej 5</b> naraz. Użyj <b>Set Timer by Function Name</b> z Looping i warunku <b>Length &lt; 5</b>.',
  concepts: [['Custom Event', 'własne zdarzenie z nazwą. Możesz je uruchomić z innego miejsca albo timerem.'], ['Set Timer by Function Name', 'po czasie Time uruchamia zdarzenie o podanej nazwie; z Looping — w kółko.'], ['Limit', 'Get All Actors Of Class → Length mówi, ile liści już jest.']],
  examples: [
    { cap: 'Timer co 2 s uruchamia zdarzenie Ping.', g: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'Ping', t: 2, loop: true } }], ['c', 'Custom', 0, 200, { name: 'Ping' }], ['p', 'Print', 230, 200, { p: { s: 'Ping!' } }]], ['b.then>t.in', 'c.then>p.in']) },
    { cap: 'Ile jest liści?', g: g([], [['a', 'GetAll', 0, 0, { cls: 'BP_Lisc' }], ['l', 'Len', 270, 70], ['c', 'Lt', 400, 70, { p: { b: 5 } }]], ['a.arr>l.arr', 'l.rv>c.a']) },
  ],
  tasks: ['Zmień limit na 8 liści i czas na 0,5 s.', 'Po 10 s zatrzymaj timer (Clear Timer by Function Name).', 'Zbierz liście kapibarą — nowe pojawią się na ich miejsce.'],
  hints: ['W Set Timer zaznacz Looping. Function Name musi być dokładnie „NowyLisc”.', 'W NowyLisc: Get All Actors Of Class (BP_Lisc) → Branch z warunkiem LENGTH < 5 → True → SpawnActor.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Lisc: C('leaf') }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'NowyLisc', t: 1, loop: false } }], ['c', 'Custom', 0, 220, { name: 'NowyLisc' }], ['s', 'Spawn', 820, 220, { cls: 'BP_Lisc' }], ['rx', 'RandF', 300, 400, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 300, 530, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 560, 420]], ['b.then>t.in', 'c.then>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  solution: { BP_Kapibara: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'NowyLisc', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'NowyLisc' }], ['g', 'GetAll', 200, 220, { cls: 'BP_Lisc' }], ['l', 'Len', 420, 330], ['lt', 'Lt', 540, 330, { p: { b: 5 } }], ['br', 'Branch', 600, 220], ['s', 'Spawn', 820, 220, { cls: 'BP_Lisc' }], ['rx', 'RandF', 300, 400, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 300, 530, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 560, 420]], ['b.then>t.in', 'c.then>g.in', 'g.then>br.in', 'g.arr>l.arr', 'l.rv>lt.a', 'lt.rv>br.c', 'br.T>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  check(P) {
    let at35 = 0; const W = run(P, { maxT: 8.5, each: (w) => { if (w.t > 3.4 && w.t < 3.45) at35 = all(w, 'BP_Lisc').length; } }); const e = bad(W); if (e) return e;
    const n = all(W, 'BP_Lisc').length;
    if (at35 < 3) return no('Po 3,5 s są ' + at35 + ' liście, a powinny 3 (jeden co sekundę). Zaznacz Looping w timerze.');
    if (n > 5) return no('Po 8 s jest ' + n + ' liści. Limit to 5 — sprawdzaj Length < 5.');
    if (n < 5) return no('Po 8 s jest tylko ' + n + ' liści, a powinno 5.');
    return ok('Liść co sekundę, aż do limitu 5.');
  },
});
lesson({
  id: 'foreach', cat: 'czas', title: 'For Each Loop',
  goal: 'Po wciśnięciu <b>E</b> kapibara zjada tylko liście <b>bliżej niż 400 cm</b>. Przejdź po wszystkich liściach pętlą <b>For Each Loop</b> i sprawdź <b>Get Distance To</b>.',
  input: 'E — zjedz liście w pobliżu',
  concepts: [['Tablica (Array)', 'lista wielu odwołań. Get All Actors Of Class zwraca tablicę.'], ['For Each Loop', 'Loop Body uruchamia się dla każdego elementu. Array Element to bieżący liść.'], ['Get Distance To', 'odległość w cm między dwoma aktorami.']],
  examples: [
    { cap: 'Wypisz nazwę każdego liścia.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Lisc' }], ['f', 'ForEach', 470, 0], ['p', 'Print', 720, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>p.in', 'f.el>p.s']) },
  ],
  tasks: ['Wypisz, ile liści zjadła kapibara jednym E.', 'Zmień zasięg na zmienną Zasieg (Float).', 'Zamiast niszczyć, przyciągnij liście do kapibary (Set Actor Location).'],
  hints: ['W Loop Body dodaj Branch. Warunek: Get Distance To (Other Actor = Array Element) < 400.', 'True → Destroy Actor z Target = Array Element.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Lisc: C('leaf') }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }, { c: 'BP_Lisc', x: 600, y: 420 }, { c: 'BP_Lisc', x: 980, y: 620 }, { c: 'BP_Lisc', x: 800, y: 260 }, { c: 'BP_Lisc', x: 200, y: 200 }, { c: 'BP_Lisc', x: 1400, y: 850 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Lisc' }], ['f', 'ForEach', 470, 0], ['d', 'Destroy', 980, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>d.in', 'f.el>d.tgt']) },
  solution: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Lisc' }], ['f', 'ForEach', 470, 0], ['ds', 'Dist', 560, 220], ['lt', 'Lt', 780, 220, { p: { b: 400 } }], ['b', 'Branch', 740, 0], ['d', 'Destroy', 980, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>b.in', 'f.el>ds.oth', 'ds.rv>lt.a', 'lt.rv>b.c', 'b.T>d.in', 'f.el>d.tgt']) },
  check(P) {
    const W = run(P, { maxT: 0.6, keys: taps([[0.2, 'E']]) }); const e = bad(W); if (e) return e;
    const l = all(W, 'BP_Lisc');
    if (l.length === 0) return no('Zniknęły wszystkie liście, także te daleko. Sprawdzaj odległość < 400.');
    if (l.length !== 2) return no('Zostało ' + l.length + ' liści, a powinny 2 (te dalekie).');
    return ok('Trzy bliskie liście zjedzone, dwa dalekie zostały.');
  },
});

/* ===== 6. HUD, poziomy i zapis ===== */
lesson({
  id: 'hud', cat: 'ui', title: 'HUD — licznik punktów',
  goal: 'Po zjedzeniu liścia zmień napis w HUD: <b>SetText (TXT_Punkty)</b> na „Punkty: 3” itd. Użyj Append.',
  input: 'WASD',
  concepts: [['HUD', 'napisy na wierzchu gry. W UE robi się je w widżecie (UMG).'], ['Text Block', 'element widżetu z tekstem. SetText zmienia jego treść.'], ['Kiedy odświeżać?', 'tylko gdy wartość się zmienia — nie w każdej klatce.']],
  examples: [
    { cap: 'Napis „Punkty: X”.', g: g([['Punkty', 'int', 0]], [['v', 'VarGet', 0, 100, { v: 'Punkty' }], ['a', 'Append', 160, 60, { p: { a: 'Punkty: ' } }], ['s', 'SetText', 400, 0, { w: 'TXT_Punkty' }]], ['v.rv>a.b', 'a.rv>s.txt']) },
  ],
  tasks: ['Dodaj drugi napis z życiem kapibary.', 'Pokaż „Wygrana!”, gdy Punkty = 3.', 'Ustaw tekst w BeginPlay, żeby od początku było „Punkty: 0”.'],
  hints: ['Za SET Punkty dodaj SetText (TXT_Punkty).', 'In Text = Append(„Punkty: ”, Punkty). Możesz podłączyć pin wyjściowy SET zamiast nowego Get.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI_MOVE(), BP_Lisc: C('leaf') }, hud: [{ w: 'TXT_Punkty', x: 24, y: 18, text: 'Punkty: 0', size: 22 }],
    level: [{ c: 'BP_Kapibara', x: 150, y: 500 }, { c: 'BP_Lisc', x: 500, y: 500 }, { c: 'BP_Lisc', x: 850, y: 500 }, { c: 'BP_Lisc', x: 1200, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Lisc' }], ['d', 'Destroy', 560, 420], ['v', 'VarGet', 560, 600, { v: 'Punkty' }], ['a', 'AddI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Punkty' }], ['ap', 'Append', 1040, 560, { p: { a: 'Punkty: ' } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Punkty', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Lisc' }], ['d', 'Destroy', 560, 420], ['v', 'VarGet', 560, 600, { v: 'Punkty' }], ['a', 'AddI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Punkty' }], ['ap', 'Append', 1040, 560, { p: { a: 'Punkty: ' } }], ['t', 'SetText', 1080, 420, { w: 'TXT_Punkty' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt']]) },
  check(P) {
    let mid = ''; const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]), each: (w) => { if (w.t > 1.6 && w.t < 1.65) mid = w.hud.TXT_Punkty; } }); const e = bad(W); if (e) return e;
    if (W.hud.TXT_Punkty === 'Punkty: 0') return no('Napis cały czas pokazuje „Punkty: 0”. Dodaj SetText po zmianie punktów.');
    if (W.hud.TXT_Punkty.trim() !== 'Punkty: 3') return no('Na końcu HUD pokazuje „' + W.hud.TXT_Punkty + '”, a powinien „Punkty: 3”.');
    if (mid.trim() !== 'Punkty: 2') return no('W połowie drogi HUD pokazywał „' + mid + '” zamiast „Punkty: 2”.');
    return ok('HUD liczy: 1, 2, 3.');
  },
});
lesson({
  id: 'gi', cat: 'ui', title: 'Open Level i Game Instance',
  goal: 'Klawisz <b>R</b> wczytuje poziom od nowa (<b>Open Level</b>). Licznik prób ma przetrwać restart — przenieś go do <b>Game Instance</b> (zmienna <b>Proby</b> w BP_GameInstance).',
  input: 'R — restart poziomu',
  concepts: [['Open Level', 'niszczy wszystkich aktorów i tworzy poziom od nowa. Zmienne aktorów wracają do wartości domyślnych.'], ['Game Instance', 'obiekt, który żyje przez całą grę, niezależnie od poziomów. Dobre miejsce na liczniki i checkpointy.'], ['W prawdziwym UE', 'piszesz Get Game Instance → Cast To BP_GameInstance. Tu skrót: węzły z dopiskiem BP_GameInstance.']],
  examples: [
    { cap: 'Zmienna z Game Instance (przetrwa Open Level).', g: g([], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 130, { v: 'Proby', gi: true }], ['a', 'AddI', 170, 130, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Proby', gi: true }]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val']) },
  ],
  tasks: ['Pokaż w HUD „Rekord prób: …” z drugiej zmiennej Game Instance.', 'Restartuj poziom automatycznie po 5 s (Delay).', 'Sprawdź: co się stanie, gdy Proby będzie zwykłą zmienną kapibary?'],
  hints: ['Zamień węzły zmiennej Proby kapibary na Proby z BP_GameInstance (menu akcji: szukaj „Proby”).', 'BeginPlay: SET Proby (GI) = Proby (GI) + 1 → SetText „Próba: ” + Proby.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, gi: [{ name: 'Proby', type: 'int', def: 0 }], hud: [{ w: 'TXT_Proba', x: 24, y: 18, text: 'Próba: ?', size: 22 }], level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([['Proby', 'int', 0]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 160, { v: 'Proby' }], ['a', 'AddI', 170, 160, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Proby' }], ['ap', 'Append', 520, 150, { p: { a: 'Próba: ' } }], ['t', 'SetText', 560, 0, { w: 'TXT_Proba' }], ['r', 'Key', 0, 320, { key: 'R' }], ['o', 'OpenLevel', 240, 320]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt', 'r.pr>o.in']) },
  solution: { BP_Kapibara: g([['Proby', 'int', 0]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 160, { v: 'Proby', gi: true }], ['a', 'AddI', 170, 160, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Proby', gi: true }], ['ap', 'Append', 520, 150, { p: { a: 'Próba: ' } }], ['t', 'SetText', 560, 0, { w: 'TXT_Proba' }], ['r', 'Key', 0, 320, { key: 'R' }], ['o', 'OpenLevel', 240, 320]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt', 'r.pr>o.in']) },
  check(P) {
    const W = run(P, { maxT: 1.4, keys: taps([[0.3, 'R'], [0.8, 'R']]) }); const e = bad(W); if (e) return e;
    if (W.restarts < 2) return no('Klawisz R nie restartuje poziomu (Open Level).');
    const t = (W.hud.TXT_Proba || '').trim();
    if (t === 'Próba: 1') return no('Po dwóch restartach HUD pokazuje „Próba: 1”. Zmienna kapibary wraca do 0 przy każdym Open Level — użyj Proby z Game Instance.');
    if (t !== 'Próba: 3') return no('HUD pokazuje „' + t + '”, a po dwóch restartach powinien „Próba: 3”.');
    return ok('Po dwóch restartach: „Próba: 3”. Game Instance pamięta.');
  },
});
lesson({
  id: 'save', cat: 'ui', title: 'Save Game — zapis rekordu',
  goal: 'Klawisz <b>E</b> zapisuje rekord: <b>Create Save Game Object</b> (BP_Zapis) → SET <b>Rekord</b> w tym obiekcie = Punkty → <b>Save Game to Slot</b> „Rekord”. Wczytywanie na starcie już jest.',
  input: 'E — zapisz rekord',
  concepts: [['Save Game', 'obiekt z danymi do zapisu. Tworzysz go, wypełniasz, zapisujesz w slocie.'], ['Slot', 'nazwa pliku zapisu. Zapis przetrwa zamknięcie gry.'], ['Load Game from Slot', 'wczytuje zapis. Wynik trzeba zrzutować (Cast To) na swoją klasę zapisu.']],
  examples: [
    { cap: 'Wczytanie zapisu przy starcie (jest już w grafie).', g: g([], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 130, { p: { slot: 'Rekord' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'Rekord' } }]], ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in']) },
  ],
  tasks: ['Zapisuj tylko, gdy Punkty są większe niż poprzedni rekord.', 'Dodaj klawisz Q, który pokazuje „Brak zapisu”, jeśli slot jest pusty.', 'Zapisz też imię gracza (String) w BP_Zapis.'],
  hints: ['E → Create Save Game Object (klasa BP_Zapis) → SET Rekord z pinem Target = Return Value → Save Game to Slot.', 'Save Game Object w Save Game to Slot to też Return Value z Create. Slot Name: „Rekord”.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI() }, saveCls: { BP_Zapis: { vars: [{ name: 'Rekord', type: 'int', def: 0 }] } }, hud: [{ w: 'TXT_Rekord', x: 24, y: 18, text: 'Rekord: brak', size: 22 }], level: [{ c: 'BP_Kapibara', x: 800, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([['Punkty', 'int', 12]], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 160, { p: { slot: 'Rekord' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'Rekord' } }], ['c', 'Cast', 700, 0, { cls: 'BP_Zapis' }], ['r', 'VarGet', 760, 170, { v: 'Rekord', cls: 'BP_Zapis' }], ['ap', 'Append', 940, 150, { p: { a: 'Rekord: ' } }], ['t', 'SetText', 1000, 0, { w: 'TXT_Rekord' }], ['k', 'Key', 0, 360, { key: 'E' }], ['p', 'Print', 260, 360, { p: { s: 'Zapisano!' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in', 'l.then>c.in', 'l.rv>c.obj', 'c.then>t.in', 'c.as>r.tgt', 'r.rv>ap.b', 'ap.rv>t.txt', 'k.pr>p.in']) },
  solution: { BP_Kapibara: g([['Punkty', 'int', 12]], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 160, { p: { slot: 'Rekord' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'Rekord' } }], ['c', 'Cast', 700, 0, { cls: 'BP_Zapis' }], ['r', 'VarGet', 760, 170, { v: 'Rekord', cls: 'BP_Zapis' }], ['ap', 'Append', 940, 150, { p: { a: 'Rekord: ' } }], ['t', 'SetText', 1000, 0, { w: 'TXT_Rekord' }], ['k', 'Key', 0, 360, { key: 'E' }], ['cs', 'CreateSave', 200, 360, { cls: 'BP_Zapis' }], ['pv', 'VarGet', 260, 540, { v: 'Punkty' }], ['sr', 'VarSet', 460, 360, { v: 'Rekord', cls: 'BP_Zapis' }], ['sv', 'SaveSlot', 720, 360, { p: { slot: 'Rekord' } }], ['p', 'Print', 980, 360, { p: { s: 'Zapisano!' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in', 'l.then>c.in', 'l.rv>c.obj', 'c.then>t.in', 'c.as>r.tgt', 'r.rv>ap.b', 'ap.rv>t.txt', 'k.pr>cs.in', 'cs.then>sr.in', 'cs.rv>sr.tgt', 'pv.rv>sr.val', 'sr.then>sv.in', 'cs.rv>sv.obj', 'sv.then>p.in']) },
  check(P) {
    const store = {};
    const W1 = run(P, { maxT: 0.6, keys: taps([[0.2, 'E']]), store }); const e = bad(W1); if (e) return e;
    if (!store['slot:Rekord']) return no('Po wciśnięciu E nic nie zapisało się w slocie „Rekord”.');
    const W2 = run(P, { maxT: 0.3, store }); const e2 = bad(W2); if (e2) return e2;
    if ((W2.hud.TXT_Rekord || '').trim() !== 'Rekord: 12') return no('Po ponownym uruchomieniu HUD pokazuje „' + W2.hud.TXT_Rekord + '”, a powinien „Rekord: 12”. Czy ustawiasz Rekord w obiekcie zapisu?');
    return ok('Rekord zapisany i wczytany po restarcie gry: 12.');
  },
});

/* ===== 7. Mechaniki gier ===== */
lesson({
  id: 'leczenie', cat: 'mech', title: 'Leczenie z Clamp',
  goal: 'Arbuz leczy o 2, ale <b>Zdrowie nie może przekroczyć MaxZdrowie (5)</b>. Użyj <b>Clamp (float)</b>: Min 0, Max = MaxZdrowie.',
  input: 'WASD',
  concepts: [['Clamp', 'przycina wartość do zakresu. Clamp(7, 0, 5) = 5.'], ['Pasek życia', 'prawie każda gra pilnuje, żeby życie było między 0 a maksimum.']],
  examples: [
    { cap: 'Clamp przycina wynik do 0–5.', g: g([['Zdrowie', 'float', 4]], [['v', 'VarGet', 0, 0, { v: 'Zdrowie' }], ['a', 'AddF', 150, 0, { p: { b: 2 } }], ['c', 'Clamp', 300, 0, { p: { a: 0, b: 5 } }]], ['v.rv>a.a', 'a.rv>c.v']) },
  ],
  tasks: ['Wypisz zdrowie po każdym arbuzie.', 'Nie zjadaj arbuza, gdy zdrowie jest pełne (Branch przed Destroy).', 'Dodaj trujący grzyb, który odejmuje 3 — też z Clamp.'],
  hints: ['Między Add a SET wstaw Clamp (float). Value = Zdrowie + 2, Min = 0, Max = MaxZdrowie.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI_MOVE(), BP_Arbuz: C('melon') }, level: [{ c: 'BP_Kapibara', x: 150, y: 500 }, { c: 'BP_Arbuz', x: 550, y: 500 }, { c: 'BP_Arbuz', x: 950, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Zdrowie', 'float', 4], ['MaxZdrowie', 'float', 5]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Arbuz' }], ['v', 'VarGet', 520, 600, { v: 'Zdrowie' }], ['a', 'AddF', 680, 600, { p: { b: 2 } }], ['mz', 'VarGet', 700, 720, { v: 'MaxZdrowie' }], ['s', 'VarSet', 900, 420, { v: 'Zdrowie' }], ['d', 'Destroy', 1140, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Zdrowie', 'float', 4], ['MaxZdrowie', 'float', 5]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Arbuz' }], ['v', 'VarGet', 520, 600, { v: 'Zdrowie' }], ['a', 'AddF', 680, 600, { p: { b: 2 } }], ['mz', 'VarGet', 700, 720, { v: 'MaxZdrowie' }], ['cl', 'Clamp', 840, 600, { p: { a: 0 } }], ['s', 'VarSet', 900, 420, { v: 'Zdrowie' }], ['d', 'Destroy', 1140, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>cl.v', 'mz.rv>cl.b', 'cl.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  check(P) {
    const W = run(P, { maxT: 2.4, keys: hold([[0, 2.4, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Kapibara'), z = k ? k.vars.Zdrowie : 0;
    if (all(W, 'BP_Arbuz').length) return no('Kapibara nie zjadła obu arbuzów.');
    if (z > 5.001) return no('Zdrowie = ' + z + ' — więcej niż maksimum 5. Użyj Clamp.');
    if (!near(z, 5, 0.01)) return no('Zdrowie = ' + z + ', a powinno być 5.');
    return ok('Zdrowie 4 → 5 → 5: nie przekracza maksimum.');
  },
});
lesson({
  id: 'cooldown', cat: 'mech', title: 'Zryw z cooldownem',
  goal: 'Spacja robi zryw w prawo (<b>Launch Character</b>, 1500 cm/s), ale potem trzeba odczekać <b>1,5 s</b>. Użyj zmiennej <b>MozeZryw</b>, Branch i Delay.',
  input: 'WASD, Spacja — zryw',
  concepts: [['Cooldown', 'czas odnowienia: po użyciu umiejętność jest przez chwilę zablokowana.'], ['Launch Character', 'nadaje postaci prędkość. Character Movement potem ją wyhamuje.'], ['Wzór', 'Branch(Może?) → akcja → SET Może = false → Delay → SET Może = true.']],
  examples: [
    { cap: 'Strzał z przerwą 0,5 s.', g: g([['MozeStrzelac', 'bool', true]], [['k', 'Key', 0, 0, { key: 'F' }], ['v', 'VarGet', 0, 140, { v: 'MozeStrzelac' }], ['b', 'Branch', 200, 0], ['p', 'Print', 400, 0, { p: { s: 'Pif!' } }], ['s', 'VarSet', 620, 0, { v: 'MozeStrzelac', p: { val: false } }], ['d', 'Delay', 860, 0, { p: { d: 0.5 } }], ['s2', 'VarSet', 1060, 0, { v: 'MozeStrzelac', p: { val: true } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'p.then>s.in', 's.then>d.in', 'd.then>s2.in']) },
  ],
  tasks: ['Zryw w stronę, w którą kapibara patrzy (kierunek ruchu).', 'Pokaż w HUD „Zryw gotowy” / „Ładowanie…”.', 'Dodaj drugi, krótszy cooldown na skok.'],
  hints: ['Spacja → Branch(MozeZryw) → Launch Character (1500, 0, 0) → SET MozeZryw false.', 'Dalej Delay 1,5 → SET MozeZryw true.'],
  scene: { view: 'grid', classes: { BP_Kapibara: KAPI_MOVE() }, level: [{ c: 'BP_Kapibara', x: 150, y: 500 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['MozeZryw', 'bool', true]], [['k', 'Key', 0, 420, { key: 'SpaceBar' }], ['v', 'VarGet', 0, 580, { v: 'MozeZryw' }], ['l', 'Launch', 480, 420, { p: { v: [1500, 0, 0] } }]], ['k.pr>l.in']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['MozeZryw', 'bool', true]], [['k', 'Key', 0, 420, { key: 'SpaceBar' }], ['v', 'VarGet', 0, 580, { v: 'MozeZryw' }], ['b', 'Branch', 240, 420], ['l', 'Launch', 480, 420, { p: { v: [1500, 0, 0] } }], ['s', 'VarSet', 760, 420, { v: 'MozeZryw', p: { val: false } }], ['d', 'Delay', 1000, 420, { p: { d: 1.5 } }], ['s2', 'VarSet', 1220, 420, { v: 'MozeZryw', p: { val: true } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>l.in', 'l.then>s.in', 's.then>d.in', 'd.then>s2.in']]) },
  check(P) {
    const W = run(P, { maxT: 2.6, keys: taps([[0.1, 'SpaceBar'], [0.4, 'SpaceBar'], [0.7, 'SpaceBar'], [1.0, 'SpaceBar'], [1.9, 'SpaceBar']]) }); const e = bad(W); if (e) return e;
    const d = W.events.filter(x => x.k === 'dash');
    if (!d.length) return no('Spacja nie robi zrywu.');
    const early = d.filter(x => x.t < 1.5).length;
    if (early > 1) return no('W pierwszej sekundzie było ' + early + ' zrywów, a powinien jeden — dodaj cooldown.');
    if (!d.some(x => x.t > 1.8)) return no('Po 1,5 s zryw powinien znowu działać. Czy po Delay ustawiasz MozeZryw na true?');
    return ok('Jeden zryw, przerwa, potem znowu zryw.');
  },
});
lesson({
  id: 'poscig', cat: 'mech', title: 'Pościg — proste AI',
  goal: 'W <b>BP_Kajman</b>: jeśli kapibara jest <b>bliżej niż 500 cm</b>, kajman idzie w jej stronę z prędkością 200 cm/s. Dalej — stoi.',
  concepts: [['Get Player Pawn', 'odwołanie do postaci gracza.'], ['Get Unit Direction', 'kierunek od jednego punktu do drugiego jako wektor długości 1.'], ['Zasięg wzroku', 'warunek odległości to podstawa prawie każdego AI.']],
  examples: [
    { cap: 'Kierunek do gracza.', g: g([], [['a', 'GetLoc', 0, 0], ['p', 'Player', 0, 120], ['b', 'GetLoc', 160, 120], ['d', 'Dir', 340, 30]], ['a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to']) },
  ],
  tasks: ['Kajman ucieka, gdy kapibara jest bliżej niż 200 (odwrócony kierunek).', 'Zmień prędkość na zmienną i przyspieszaj kajmana z czasem.', 'Dodaj drugi zasięg: z bliska kajman zadaje obrażenia.'],
  hints: ['Za Event Tick wstaw Branch z warunkiem: Get Distance To (Other Actor = Get Player Pawn) < 500.', 'True → istniejący Add Actor World Offset.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Kajman: C('caiman') }, level: [{ c: 'BP_Kapibara', x: 800, y: 500 }, { c: 'BP_Kajman', x: 1150, y: 500 }, { c: 'BP_Kajman', x: 150, y: 150 }] },
  edit: ['BP_Kajman'],
  starter: { BP_Kajman: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 160], ['p', 'Player', 0, 300], ['b', 'GetLoc', 170, 300], ['d', 'Dir', 340, 180], ['m', 'MulVF', 560, 160, { p: { b: 200 } }], ['m2', 'MulVF', 720, 160], ['o', 'AddOffset', 900, 0]], ['t.then>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) },
  solution: { BP_Kajman: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 160], ['p', 'Player', 0, 300], ['b', 'GetLoc', 170, 300], ['d', 'Dir', 340, 180], ['m', 'MulVF', 560, 160, { p: { b: 200 } }], ['m2', 'MulVF', 720, 160], ['ds', 'Dist', 300, 420], ['lt', 'Lt', 500, 420, { p: { b: 500 } }], ['br', 'Branch', 640, 0], ['o', 'AddOffset', 900, 0]], ['t.then>br.in', 'p.rv>ds.oth', 'ds.rv>lt.a', 'lt.rv>br.c', 'br.T>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) },
  check(P) {
    const W = run(P, { maxT: 1 }); const e = bad(W); if (e) return e;
    const k = all(W, 'BP_Kajman'), nearK = k.find(a => a.x > 700), farK = k.find(a => a.x < 700);
    if (!nearK || nearK.x > 1100) return no('Bliski kajman (350 cm od kapibary) się nie ruszył. Powinien gonić.');
    if (!farK || Math.hypot(farK.x - 150, farK.y - 150) > 5) return no('Daleki kajman (ok. 730 cm) też idzie do kapibary. Ma gonić tylko z odległości poniżej 500.');
    return ok('Bliski kajman goni, daleki stoi.');
  },
});
lesson({
  id: 'losowanie', cat: 'mech', title: 'Losowanie łupów',
  goal: 'Klawisz <b>E</b> otwiera skrzynię: z szansą <b>10%</b> wypada klejnot (BP_Klejnot), w pozostałych przypadkach moneta (BP_Moneta). Użyj <b>Random Bool with Weight</b>.',
  input: 'E — otwórz skrzynię',
  concepts: [['Random Bool with Weight', 'zwraca true z podanym prawdopodobieństwem: 0,1 = 10%.'], ['Tabela łupów', 'rzadkie rzeczy mają małą szansę — tak działa większość gier z nagrodami.']],
  examples: [
    { cap: 'Rzut monetą: 50%.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 140, { p: { w: 0.5 } }], ['b', 'Branch', 220, 0], ['o', 'Print', 440, -40, { p: { s: 'Orzeł' } }], ['x', 'Print', 440, 90, { p: { s: 'Reszka' } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>o.in', 'b.F>x.in']) },
  ],
  tasks: ['Dodaj trzeci, legendarny łup z szansą 1%.', 'Licz w zmiennych, ile wypadło klejnotów i monet.', 'Zrób „gwarancję”: po 10 monetach z rzędu zawsze klejnot.'],
  hints: ['W Branch ustaw warunek Random Bool with Weight z Weight = 0,1.', 'True → Spawn BP_Klejnot, False → Spawn BP_Moneta.'],
  scene: { view: 'meadow', classes: { BP_Kapibara: KAPI(), BP_Klejnot: C('gem', { coll: 'none' }), BP_Moneta: C('coin', { coll: 'none' }) }, level: [{ c: 'BP_Kapibara', x: 800, y: 600 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 160, { p: { w: 0.5 } }], ['b', 'Branch', 240, 0], ['g', 'Spawn', 480, -60, { cls: 'BP_Klejnot', p: { loc: [760, 400, 0] } }], ['m', 'Spawn', 480, 120, { cls: 'BP_Moneta', p: { loc: [840, 400, 0] } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>g.in', 'b.F>m.in']) },
  solution: { BP_Kapibara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 160, { p: { w: 0.1 } }], ['b', 'Branch', 240, 0], ['g', 'Spawn', 480, -60, { cls: 'BP_Klejnot', p: { loc: [760, 400, 0] } }], ['m', 'Spawn', 480, 120, { cls: 'BP_Moneta', p: { loc: [840, 400, 0] } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>g.in', 'b.F>m.in']) },
  check(P) {
    const W = run(P, { maxT: 40, keys: (t) => ({ E: Math.floor(t * 10) % 2 === 0 }), seed: 11 }); const e = bad(W); if (e) return e;
    const sp = W.events.filter(x => x.k === 'spawn'), gem = sp.filter(x => W.actors.find(a => a.id === x.id && a.cls === 'BP_Klejnot')).length, n = sp.length;
    if (n < 100) return no('Skrzynia otworzyła się tylko ' + n + ' razy — czy E tworzy łup?');
    const pct = gem / n * 100;
    if (pct < 4 || pct > 18) return no('Na ' + n + ' otwarć klejnot wypadł ' + gem + ' razy (' + pct.toFixed(0) + '%). Powinno około 10%.');
    return ok('Na ' + n + ' otwarć klejnot wypadł ' + gem + ' razy (' + pct.toFixed(0) + '%).');
  },
});

/* ===== 8. Prototyp: platformówka ===== */
const PF_LEVEL = [
  { c: 'BP_Ziemia', x: 300, y: 950, w: 600, h: 100 }, { c: 'BP_Ziemia', x: 1250, y: 950, w: 700, h: 100 },
  { c: 'BP_Ziemia', x: 760, y: 800, w: 240, h: 40 },
];
lesson({
  id: 'pf-ruch', cat: 'plat', title: 'Platformówka: ruch i skok',
  goal: 'Widok z boku: oś <b>Z</b> to góra. Chodzenie A/D już działa. Dodaj skok: <b>Space Bar → Jump</b>. Character Movement sam doda grawitację.',
  input: 'A/D — chodzenie, Spacja — skok',
  concepts: [['Widok z boku', 'w platformówce postać chodzi po X, a skacze po Z (w górę).'], ['Jump', 'węzeł postaci: skacze tylko, gdy stoi na ziemi — nie trzeba tego sprawdzać.'], ['Is Falling', 'czy postać jest w powietrzu — przydaje się do animacji i podwójnego skoku.']],
  examples: [
    { cap: 'Skok po wciśnięciu spacji.', g: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['j', 'Jump', 240, 0]], ['k.pr>j.in']) },
    { cap: 'Komunikat w powietrzu.', g: g([], [['t', 'Tick', 0, 0], ['f', 'IsFalling', 0, 130], ['b', 'Branch', 220, 0]], ['t.then>b.in', 'f.rv>b.c']) },
  ],
  tasks: ['Przeskocz przez dziurę na prawą stronę mapy.', 'Dodaj klawisz Shift — wyższy skok przez Launch Character.', 'Wypisz „Lądowanie!”, gdy Is Falling zmieni się z true na false.'],
  hints: ['Dodaj zdarzenie klawisza Space Bar (Pressed) i połącz z węzłem Jump.'],
  scene: { view: 'side', classes: { BP_Kapibara: KAPI({ move: 'side', speed: 450, jumpZ: 820 }), BP_Ziemia: C('ground', { coll: 'block' }), BP_Flaga: C('flag') }, level: PF_LEVEL.concat([{ c: 'BP_Kapibara', x: 150, y: 850 }, { c: 'BP_Flaga', x: 1450, y: 852 }]) },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: g([], [['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }]], ['ax.then>mx.in', 'ax.val>mx.sc']) },
  solution: { BP_Kapibara: MOVE_SIDE() },
  check(P) {
    let maxUp = 0, base = null;
    const W = run(P, { maxT: 1.6, keys: taps([[0.5, 'SpaceBar']]), each: (w) => { const a = one(w, 'BP_Kapibara'); if (!a) return; if (w.t < 0.45) base = a.y; else if (base != null) maxUp = Math.max(maxUp, base - a.y); } }); const e = bad(W); if (e) return e;
    if (maxUp < 80) return no('Po spacji kapibara podskoczyła tylko ' + r0(maxUp) + ' cm. Dodaj Space Bar → Jump.');
    const a = one(W, 'BP_Kapibara'); if (!a || a.mv.falling) return no('Kapibara po skoku nie wylądowała.');
    const W2 = run(P, { maxT: 3.2, keys: (t) => ({ D: true, SpaceBar: (t > 0.6 && t < 0.68) || (t > 1.5 && t < 1.58) }) }); const e2 = bad(W2); if (e2) return e2;
    const b = one(W2, 'BP_Kapibara'); if (!b || b.x < 1100) return no('Skok działa (' + r0(maxUp) + ' cm), ale kapibara nie przeskoczyła dziury.');
    return ok('Skok na ' + r0(maxUp) + ' cm, lądowanie i przejście przez dziurę.');
  },
});
lesson({
  id: 'pf-checkpoint', cat: 'plat', title: 'Platformówka: checkpoint',
  goal: 'Dotknięcie flagi zapisuje checkpoint w <b>Game Instance</b> (MaCheckpoint = true, Checkpoint = pozycja flagi). Kolce restartują poziom. W <b>BeginPlay</b>: jeśli MaCheckpoint — przenieś kapibarę na Checkpoint.',
  input: 'A/D, Spacja',
  concepts: [['Checkpoint', 'punkt, od którego zaczynasz po porażce.'], ['Dlaczego Game Instance?', 'Open Level kasuje zmienne aktorów, a Game Instance zostaje.'], ['Cast Failed', 'jeśli to nie flaga, sprawdzamy kolejną klasę (kolce).']],
  examples: [
    { cap: 'Zapis pozycji flagi w Game Instance.', g: g([], [['c', 'Cast', 0, 0, { cls: 'BP_Flaga' }], ['l', 'GetLoc', 0, 150], ['s', 'VarSet', 300, 0, { v: 'Checkpoint', gi: true }]], ['c.then>s.in', 'c.as>l.tgt', 'l.rv>s.val']) },
  ],
  tasks: ['Pokaż w HUD „Checkpoint!” na 2 sekundy.', 'Dodaj licznik śmierci w Game Instance.', 'Zrób drugą flagę dalej na mapie.'],
  hints: ['Za Cast To BP_Flaga: SET MaCheckpoint (true) → SET Checkpoint = Get Actor Location(As BP_Flaga).', 'BeginPlay → Branch(MaCheckpoint) → True → Set Actor Location(Checkpoint).'],
  scene: { view: 'side', gi: [{ name: 'MaCheckpoint', type: 'bool', def: false }, { name: 'Checkpoint', type: 'vector', def: [0, 0, 0] }],
    classes: { BP_Kapibara: KAPI({ move: 'side', speed: 450, jumpZ: 820 }), BP_Ziemia: C('ground', { coll: 'block' }), BP_Flaga: C('flag'), BP_Kolce: C('spikes') },
    level: [{ c: 'BP_Ziemia', x: 800, y: 950, w: 1600, h: 100 }, { c: 'BP_Flaga', x: 600, y: 852 }, { c: 'BP_Kolce', x: 1100, y: 880 }, { c: 'BP_Kapibara', x: 150, y: 850 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE_SIDE(), [[], [['o', 'Overlap', 0, 380], ['cf', 'Cast', 260, 380, { cls: 'BP_Flaga' }], ['ck', 'Cast', 560, 520, { cls: 'BP_Kolce' }], ['ol', 'OpenLevel', 860, 520], ['b', 'BeginPlay', 0, 760]], ['o.then>cf.in', 'o.other>cf.obj', 'cf.fail>ck.in', 'o.other>ck.obj', 'ck.then>ol.in']]) },
  solution: { BP_Kapibara: add(MOVE_SIDE(), [[], [['o', 'Overlap', 0, 380], ['cf', 'Cast', 260, 380, { cls: 'BP_Flaga' }], ['s1', 'VarSet', 560, 300, { v: 'MaCheckpoint', gi: true, p: { val: true } }], ['fl', 'GetLoc', 600, 420], ['s2', 'VarSet', 820, 300, { v: 'Checkpoint', gi: true }], ['ck', 'Cast', 560, 520, { cls: 'BP_Kolce' }], ['ol', 'OpenLevel', 860, 520], ['b', 'BeginPlay', 0, 760], ['m', 'VarGet', 0, 880, { v: 'MaCheckpoint', gi: true }], ['br', 'Branch', 240, 760], ['cp', 'VarGet', 260, 900, { v: 'Checkpoint', gi: true }], ['sl', 'SetLoc', 480, 760]],
    ['o.then>cf.in', 'o.other>cf.obj', 'cf.then>s1.in', 's1.then>s2.in', 'cf.as>fl.tgt', 'fl.rv>s2.val', 'cf.fail>ck.in', 'o.other>ck.obj', 'ck.then>ol.in', 'b.then>br.in', 'm.rv>br.c', 'br.T>sl.in', 'cp.rv>sl.loc']]) },
  check(P) {
    let restartX = null;
    const W = run(P, { maxT: 3.6, keys: (t) => ({ D: t < 2.6 }), each: (w) => { if (w.restarts === 1 && restartX == null) { const a = one(w, 'BP_Kapibara'); if (a) restartX = a.x; } } }); const e = bad(W); if (e) return e;
    if (!W.restarts) return no('Kapibara weszła na kolce, ale poziom się nie zrestartował.');
    if (!W.gi.MaCheckpoint) return no('Po dotknięciu flagi MaCheckpoint w Game Instance dalej jest false.');
    if (restartX == null || Math.abs(restartX - 600) > 40) return no('Po restarcie kapibara pojawiła się w X = ' + r0(restartX || 150) + ', a powinna przy fladze (X = 600). Dodaj Set Actor Location w BeginPlay.');
    return ok('Po kolcach kapibara wraca do flagi w X = ' + r0(restartX) + '.');
  },
});

/* ===== 9. Prototyp: bullet hell ===== */
const POCISK = () => C('bullet', { vars: [{ name: 'Kierunek', type: 'vector', def: [1, 0, 0], spawn: true }],
  graph: g([['Kierunek', 'vector', [1, 0, 0], { spawn: true }]], [['t', 'Tick', 0, 0], ['k', 'VarGet', 0, 150, { v: 'Kierunek' }], ['m', 'MulVF', 180, 150, { p: { b: 320 } }], ['m2', 'MulVF', 340, 120], ['o', 'AddOffset', 520, 0], ['b', 'BeginPlay', 0, 300], ['d', 'Delay', 220, 300, { p: { d: 4 } }], ['x', 'Destroy', 440, 300]],
    ['t.then>o.in', 'k.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d', 'b.then>d.in', 'd.then>x.in']) });
lesson({
  id: 'bh-wzor', cat: 'bh', title: 'Bullet hell: pierścień pocisków',
  goal: 'Boss co sekundę wystrzeliwuje <b>12 pocisków w koło</b>. W pętli For Loop (0–11) ustaw pinowi <b>Kierunek</b> wektor (cos(Index × 30°), sin(Index × 30°), 0).',
  concepts: [['Expose on Spawn', 'zmienna klasy pokazuje się jako pin w SpawnActor — można ją ustawić przy tworzeniu.'], ['Sin i Cos', 'zamieniają kąt na kierunek. 360° / 12 pocisków = 30° odstępu.'], ['Wzór pocisków', 'serce gatunku bullet hell: pętla + kąt.']],
  examples: [
    { cap: 'Kierunek z kąta (w stopniach).', g: g([], [['f', 'ForLoop', 0, 0, { p: { a: 0, b: 11 } }], ['m', 'MulF', 240, 100, { p: { b: 30 } }], ['c', 'CosD', 380, 60], ['s', 'SinD', 380, 140], ['v', 'MakeVec', 500, 80]], ['f.i>m.a', 'm.rv>c.a', 'm.rv>s.a', 'c.rv>v.x', 's.rv>v.y']) },
  ],
  tasks: ['Zrób 24 pociski co 15°.', 'Obracaj pierścień: dodaj do kąta Get Game Time × 40.', 'Strzelaj na zmianę pierścieniem i spiralą (FlipFlop).'],
  hints: ['Index × 30 podłącz do Cos (Degrees) i Sin (Degrees). Wyniki do X i Y w Make Vector.', 'Make Vector podłącz do pinu Kierunek w SpawnActor BP_Pocisk.'],
  scene: { view: 'arena', classes: { BP_Boss: C('boss', { coll: 'none' }), BP_Pocisk: POCISK() }, level: [{ c: 'BP_Boss', x: 800, y: 500 }] },
  edit: ['BP_Boss'],
  starter: { BP_Boss: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 220, 0, { p: { fn: 'Salwa', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'Salwa' }], ['f', 'ForLoop', 220, 220, { p: { a: 0, b: 11 } }], ['l', 'GetLoc', 300, 420], ['s', 'Spawn', 720, 220, { cls: 'BP_Pocisk' }]], ['b.then>t.in', 'c.then>f.in', 'f.body>s.in', 'l.rv>s.loc']) },
  solution: { BP_Boss: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 220, 0, { p: { fn: 'Salwa', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'Salwa' }], ['f', 'ForLoop', 220, 220, { p: { a: 0, b: 11 } }], ['l', 'GetLoc', 300, 420], ['m', 'MulF', 300, 520, { p: { b: 30 } }], ['co', 'CosD', 440, 500], ['si', 'SinD', 440, 570], ['v', 'MakeVec', 540, 480], ['s', 'Spawn', 720, 220, { cls: 'BP_Pocisk' }]], ['b.then>t.in', 'c.then>f.in', 'f.body>s.in', 'l.rv>s.loc', 'f.i>m.a', 'm.rv>co.a', 'm.rv>si.a', 'co.rv>v.x', 'si.rv>v.y', 'v.rv>s.v_Kierunek']) },
  check(P) {
    const W = run(P, { maxT: 1.5 }); const e = bad(W); if (e) return e;
    const b = all(W, 'BP_Pocisk');
    if (b.length < 12) return no('Po 1,5 s jest ' + b.length + ' pocisków, a powinno co najmniej 12.');
    const ang = new Set(b.map(a => Math.round(Math.atan2(a.vars.Kierunek.y, a.vars.Kierunek.x) * 180 / Math.PI / 5) * 5));
    if (ang.size < 10) return no('Pociski lecą tylko w ' + ang.size + ' kierunkach. Każdy z 12 powinien lecieć pod innym kątem (co 30°).');
    return ok('12 pocisków rozlatuje się w ' + ang.size + ' kierunkach — pełny pierścień.');
  },
});
lesson({
  id: 'bh-unik', cat: 'bh', title: 'Bullet hell: nietykalność po trafieniu',
  goal: 'Po trafieniu kapibara traci 1 <b>Zycie</b> i przez <b>1 sekundę</b> jest nietykalna (<b>Niezniszczalny</b> = true), więc kolejne pociski nie zabierają życia.',
  input: 'WASD',
  concepts: [['Klatki nietykalności', 'po trafieniu gracz ma chwilę ochrony — bez tego trzy pociski naraz zabiłyby go od razu.'], ['NOT', 'odwraca Boolean: „jeśli NIE jest niezniszczalny”.']],
  examples: [
    { cap: 'Miganie podczas nietykalności.', g: g([], [['t', 'Tick', 0, 0], ['f', 'FlipFlop', 220, 0], ['a', 'SetHidden', 420, -50, { p: { h: true } }], ['b', 'SetHidden', 420, 110, { p: { h: false } }]], ['t.then>f.in', 'f.A>a.in', 'f.B>b.in']) },
  ],
  tasks: ['Kapibara miga, gdy jest nietykalna.', 'Pokaż życie w HUD jako serduszka.', 'Po utracie całego życia zrestartuj poziom.'],
  hints: ['Za Cast To BP_Pocisk wstaw Branch z warunkiem NOT Niezniszczalny.', 'True → SET Zycie − 1 → SET Niezniszczalny true → Destroy pocisk → Delay 1 → SET Niezniszczalny false.'],
  scene: { view: 'arena', classes: { BP_Kapibara: KAPI_MOVE(), BP_Pocisk: POCISK() },
    level: [{ c: 'BP_Kapibara', x: 800, y: 500 }, { c: 'BP_Pocisk', x: 790, y: 495 }, { c: 'BP_Pocisk', x: 810, y: 510 }, { c: 'BP_Pocisk', x: 800, y: 490 }, { c: 'BP_Pocisk', x: 300, y: 500, vars: { Kierunek: { x: 1, y: 0, z: 0 } } }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[['Zycie', 'int', 3], ['Niezniszczalny', 'bool', false]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Pocisk' }], ['v', 'VarGet', 560, 600, { v: 'Zycie' }], ['m', 'SubI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Zycie' }], ['d', 'Destroy', 1040, 420], ['n', 'VarGet', 300, 620, { v: 'Niezniszczalny' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>m.a', 'm.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Kapibara: add(MOVE(), [[['Zycie', 'int', 3], ['Niezniszczalny', 'bool', false]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Pocisk' }], ['n', 'VarGet', 300, 620, { v: 'Niezniszczalny' }], ['no', 'Not', 460, 620], ['br', 'Branch', 560, 420], ['v', 'VarGet', 560, 700, { v: 'Zycie' }], ['m', 'SubI', 720, 700, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Zycie' }], ['s1', 'VarSet', 1040, 420, { v: 'Niezniszczalny', p: { val: true } }], ['d', 'Destroy', 1280, 420], ['dl', 'Delay', 1500, 420, { p: { d: 1 } }], ['s2', 'VarSet', 1700, 420, { v: 'Niezniszczalny', p: { val: false } }]],
    ['o.then>c.in', 'o.other>c.obj', 'c.then>br.in', 'n.rv>no.a', 'no.rv>br.c', 'br.T>s.in', 'v.rv>m.a', 'm.rv>s.val', 's.then>s1.in', 's1.then>d.in', 'c.as>d.tgt', 'd.then>dl.in', 'dl.then>s2.in']]) },
  check(P) {
    let z1 = null; const W = run(P, { maxT: 2.5, each: (w) => { const k = one(w, 'BP_Kapibara'); if (k && w.t > 0.3 && z1 == null) z1 = k.vars.Zycie; } }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Kapibara'), z = k ? k.vars.Zycie : -9;
    if (z1 !== 2) return no('Trzy pociski naraz zabrały ' + (3 - z1) + ' życia. Po trafieniu kapibara ma być nietykalna przez 1 s — zabierz tylko 1.');
    if (z !== 1) return no('Pocisk, który doleciał po 1,6 s, powinien znowu zabrać życie (Zycie = 1), a jest ' + z + '. Czy po Delay wyłączasz nietykalność?');
    return ok('Salwa zabrała 1 życie, a późniejszy pocisk — kolejne. Zycie = 1.');
  },
});

/* ===== 10. Prototyp: bullet heaven ===== */
const NIETOPERZ = () => C('bat', { graph: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 150], ['p', 'Player', 0, 280], ['b', 'GetLoc', 160, 280], ['d', 'Dir', 320, 170], ['m', 'MulVF', 520, 150, { p: { b: 60 } }], ['m2', 'MulVF', 680, 150], ['o', 'AddOffset', 860, 0]], ['t.then>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) });
const STRZALA = () => C('orb', { vars: [{ name: 'Kierunek', type: 'vector', def: [1, 0, 0], spawn: true }],
  graph: g([['Kierunek', 'vector', [1, 0, 0], { spawn: true }]], [['t', 'Tick', 0, 0], ['k', 'VarGet', 0, 150, { v: 'Kierunek' }], ['m', 'MulVF', 180, 150, { p: { b: 900 } }], ['m2', 'MulVF', 340, 120], ['o', 'AddOffset', 520, 0], ['ov', 'Overlap', 0, 300], ['c', 'Cast', 260, 300, { cls: 'BP_Nietoperz' }], ['x', 'Destroy', 540, 300], ['y', 'Destroy', 780, 300], ['b', 'BeginPlay', 0, 480], ['d', 'Delay', 220, 480, { p: { d: 2 } }], ['z', 'Destroy', 440, 480]],
    ['t.then>o.in', 'k.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d', 'ov.then>c.in', 'ov.other>c.obj', 'c.then>x.in', 'c.as>x.tgt', 'x.then>y.in', 'b.then>d.in', 'd.then>z.in']) });
lesson({
  id: 'bv-auto', cat: 'bv', title: 'Bullet heaven: automatyczny strzał',
  goal: 'Kapibara strzela sama co 0,4 s w <b>najbliższego nietoperza</b>: Get All Actors Of Class → <b>Find Nearest Actor</b> → kierunek <b>Get Unit Direction</b>. Strzelaj tylko, gdy cel <b>Is Valid</b>.',
  input: 'WASD — unikaj',
  concepts: [['Bullet heaven', 'gatunek, w którym postać strzela sama, a gracz tylko się rusza (jak survivor-like).'], ['Find Nearest Actor', 'z tablicy aktorów wybiera najbliższego punktu Origin.'], ['Is Valid', 'chroni przed błędem Accessed None, gdy nietoperzy już nie ma.']],
  examples: [
    { cap: 'Najbliższy nietoperz.', g: g([], [['a', 'GetAll', 0, 0, { cls: 'BP_Nietoperz' }], ['l', 'GetLoc', 0, 160], ['n', 'Nearest', 260, 100]], ['l.rv>n.org', 'a.arr>n.arr']) },
  ],
  tasks: ['Strzelaj co 0,2 s, gdy zebrano 10 kryształów.', 'Strzelaj dwoma pociskami naraz (lekko obrócony drugi).', 'Strzelaj tylko do celów bliżej niż 600 cm.'],
  hints: ['Get All Actors Of Class (BP_Nietoperz) → Find Nearest Actor (Origin = Get Actor Location, Actors to Check = Out Actors).', 'Branch(Is Valid(Return Value)) → SpawnActor BP_Strzala, Kierunek = Get Unit Direction(od kapibary do celu).'],
  scene: { view: 'arena', classes: { BP_Kapibara: KAPI_MOVE(), BP_Nietoperz: NIETOPERZ(), BP_Strzala: STRZALA() },
    level: [{ c: 'BP_Kapibara', x: 800, y: 500 }, { c: 'BP_Nietoperz', x: 1300, y: 500 }, { c: 'BP_Nietoperz', x: 300, y: 480 }, { c: 'BP_Nietoperz', x: 820, y: 120 }, { c: 'BP_Nietoperz', x: 760, y: 900 }, { c: 'BP_Nietoperz', x: 300, y: 150 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['t', 'SetTimer', 220, 420, { p: { fn: 'Strzal', t: 0.4, loop: true } }], ['c', 'Custom', 0, 640, { name: 'Strzal' }], ['l', 'GetLoc', 400, 840], ['s', 'Spawn', 760, 640, { cls: 'BP_Strzala', p: { v_Kierunek: [1, 0, 0] } }]], ['b.then>t.in', 'c.then>s.in', 'l.rv>s.loc']]) },
  solution: { BP_Kapibara: add(MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['t', 'SetTimer', 220, 420, { p: { fn: 'Strzal', t: 0.4, loop: true } }], ['c', 'Custom', 0, 640, { name: 'Strzal' }], ['a', 'GetAll', 200, 640, { cls: 'BP_Nietoperz' }], ['l', 'GetLoc', 0, 860], ['n', 'Nearest', 200, 920], ['iv', 'IsValid', 470, 790], ['br', 'Branch', 520, 640], ['nl', 'GetLoc', 470, 1010], ['d', 'Dir', 650, 930], ['s', 'Spawn', 760, 640, { cls: 'BP_Strzala', p: { v_Kierunek: [1, 0, 0] } }]],
    ['b.then>t.in', 'c.then>a.in', 'a.then>br.in', 'l.rv>n.org', 'a.arr>n.arr', 'n.rv>iv.obj', 'iv.rv>br.c', 'br.T>s.in', 'l.rv>s.loc', 'n.rv>nl.tgt', 'l.rv>d.from', 'nl.rv>d.to', 'd.rv>s.v_Kierunek']]) },
  check(P) {
    const W = run(P, { maxT: 6 }); const e = bad(W); if (e) return e;
    const left = all(W, 'BP_Nietoperz').length;
    if (left >= 4) return no('Po 6 s zostało ' + left + ' z 5 nietoperzy. Kapibara strzela tylko w jedną stronę — celuj w najbliższego.');
    if (left > 0) return no('Zostało jeszcze ' + left + ' nietoperzy.');
    return ok('Wszystkie 5 nietoperzy trafionych z każdej strony — i bez błędu Accessed None, gdy ich zabrakło.');
  },
});
lesson({
  id: 'bv-magnes', cat: 'bv', title: 'Bullet heaven: magnes kryształów',
  goal: 'W <b>BP_Krysztal</b>: gdy kapibara jest <b>bliżej niż 350 cm</b>, kryształ leci do niej z prędkością <b>500 cm/s</b>. Zbieranie (XP + 1) już działa.',
  concepts: [['Magnes', 'przedmioty same lecą do gracza — dzięki temu zbieranie jest przyjemne.'], ['Zmienna innego aktora', 'kryształ dodaje XP do kapibary przez SET XP z Target.']],
  examples: [
    { cap: 'Ruch w stronę gracza z prędkością 500.', g: g([], [['a', 'GetLoc', 0, 0], ['p', 'Player', 0, 120], ['b', 'GetLoc', 160, 120], ['d', 'Dir', 330, 30], ['m', 'MulVF', 520, 30, { p: { b: 500 } }]], ['a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a']) },
  ],
  tasks: ['Zwiększaj zasięg magnesu wraz z poziomem postaci.', 'Przyspieszaj kryształ, im jest bliżej.', 'Co 5 XP wypisz „Nowy poziom!”.'],
  hints: ['Event Tick → Branch(Get Distance To(Get Player Pawn) < 350) → Add Actor World Offset.', 'Delta Location = Get Unit Direction(kryształ → gracz) × 500 × Delta Seconds.'],
  scene: { view: 'arena', classes: { BP_Kapibara: KAPI_MOVE({ vars: [{ name: 'XP', type: 'int', def: 0 }], graph: add(MOVE(), [[['XP', 'int', 0]], [], []]) }), BP_Krysztal: C('gem') },
    level: [{ c: 'BP_Kapibara', x: 800, y: 500 }, { c: 'BP_Krysztal', x: 1050, y: 500 }, { c: 'BP_Krysztal', x: 800, y: 260 }, { c: 'BP_Krysztal', x: 600, y: 700 }, { c: 'BP_Krysztal', x: 200, y: 150 }, { c: 'BP_Krysztal', x: 1450, y: 880 }] },
  edit: ['BP_Krysztal'],
  starter: { BP_Krysztal: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Kapibara' }], ['x', 'VarGet', 520, 160, { v: 'XP', cls: 'BP_Kapibara' }], ['a', 'AddI', 700, 160, { p: { b: 1 } }], ['s', 'VarSet', 760, 0, { v: 'XP', cls: 'BP_Kapibara' }], ['d', 'Destroy', 1020, 0], ['t', 'Tick', 0, 320]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'c.as>x.tgt', 'x.rv>a.a', 'a.rv>s.val', 'c.as>s.tgt', 's.then>d.in']) },
  solution: { BP_Krysztal: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Kapibara' }], ['x', 'VarGet', 520, 160, { v: 'XP', cls: 'BP_Kapibara' }], ['a', 'AddI', 700, 160, { p: { b: 1 } }], ['s', 'VarSet', 760, 0, { v: 'XP', cls: 'BP_Kapibara' }], ['d', 'Destroy', 1020, 0], ['t', 'Tick', 0, 320], ['p', 'Player', 0, 480], ['ds', 'Dist', 180, 480], ['lt', 'Lt', 380, 480, { p: { b: 350 } }], ['br', 'Branch', 260, 320], ['la', 'GetLoc', 420, 600], ['lb', 'GetLoc', 420, 700], ['dr', 'Dir', 600, 620], ['m', 'MulVF', 780, 620, { p: { b: 500 } }], ['m2', 'MulVF', 940, 600], ['ao', 'AddOffset', 1000, 320]],
    ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'c.as>x.tgt', 'x.rv>a.a', 'a.rv>s.val', 'c.as>s.tgt', 's.then>d.in', 't.then>br.in', 'p.rv>ds.oth', 'ds.rv>lt.a', 'lt.rv>br.c', 'br.T>ao.in', 'p.rv>lb.tgt', 'la.rv>dr.from', 'lb.rv>dr.to', 'dr.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>ao.d']) },
  check(P) {
    const W = run(P, { maxT: 2 }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Kapibara'), xp = k ? k.vars.XP : 0, left = all(W, 'BP_Krysztal').length;
    if (xp === 0) return no('Kapibara stoi i nie zebrała żadnego kryształu — bliskie kryształy powinny do niej przylecieć.');
    if (left < 2) return no('Przyleciały też kryształy z drugiego końca areny. Magnes ma działać tylko do 350 cm.');
    if (xp !== 3) return no('XP = ' + xp + ', a powinno 3 (trzy kryształy w zasięgu).');
    return ok('Trzy bliskie kryształy przyleciały (XP = 3), dwa dalekie czekają.');
  },
});

/* ===== 11. Prototyp: dungeon crawler ===== */
const DC_WALLS = [[450, 500], [450, 400], [450, 600], [150, 300], [250, 200], [350, 300]].map(([x, y]) => ({ c: 'BP_Sciana', x, y }));
const DC_KEYS = () => g([['Kierunek', 'vector', [0, 0, 0]]], [
  ['kw', 'Key', 0, 0, { key: 'W' }], ['sw', 'VarSet', 220, 0, { v: 'Kierunek', p: { val: [0, -100, 0] } }], ['cw', 'Call', 470, 0, { name: 'Krok' }],
  ['ks', 'Key', 0, 130, { key: 'S' }], ['ss', 'VarSet', 220, 130, { v: 'Kierunek', p: { val: [0, 100, 0] } }], ['cs', 'Call', 470, 130, { name: 'Krok' }],
  ['ka', 'Key', 0, 260, { key: 'A' }], ['sa', 'VarSet', 220, 260, { v: 'Kierunek', p: { val: [-100, 0, 0] } }], ['ca', 'Call', 470, 260, { name: 'Krok' }],
  ['kd', 'Key', 0, 390, { key: 'D' }], ['sd', 'VarSet', 220, 390, { v: 'Kierunek', p: { val: [100, 0, 0] } }], ['cd', 'Call', 470, 390, { name: 'Krok' }],
  ['kr', 'Custom', 0, 560, { name: 'Krok' }], ['l', 'GetLoc', 0, 700], ['k', 'VarGet', 0, 820, { v: 'Kierunek' }], ['a', 'AddV', 200, 740], ['sl', 'SetLoc', 760, 560],
], ['kw.pr>sw.in', 'sw.then>cw.in', 'ks.pr>ss.in', 'ss.then>cs.in', 'ka.pr>sa.in', 'sa.then>ca.in', 'kd.pr>sd.in', 'sd.then>cd.in', 'l.rv>a.a', 'k.rv>a.b', 'a.rv>sl.loc']);
const DC_SOL = () => add(DC_KEYS(), [[], [['tr', 'Trace', 260, 560], ['br', 'Branch', 520, 560]], ['kr.then>tr.in', 'l.rv>tr.s', 'a.rv>tr.e', 'tr.then>br.in', 'tr.hit>br.c', 'br.F>sl.in']]);
lesson({
  id: 'dc-siatka', cat: 'dc', title: 'Dungeon: ruch po kratkach',
  goal: 'Klawisze WASD ustawiają <b>Kierunek</b> i wywołują zdarzenie <b>Krok</b>, które przesuwa kapibarę o 100 cm. Teraz przechodzi przez ściany! Przed ruchem wypuść promień <b>LineTraceByChannel</b> i idź tylko, gdy <b>nic nie trafił</b>.',
  input: 'WASD — krok o jedną kratkę',
  concepts: [['Ruch po siatce', 'jedno wciśnięcie = jedna kratka (100 cm). Klasyka dungeon crawlerów i roguelike.'], ['Line Trace', 'niewidzialny promień: sprawdza, czy po drodze jest coś blokującego.'], ['Custom Event', 'wspólna logika „Krok” dla czterech klawiszy — nie powtarzasz węzłów 4 razy.']],
  examples: [
    { cap: 'Promień 100 cm w prawo.', g: g([], [['l', 'GetLoc', 0, 60], ['a', 'AddV', 200, 100, { p: { b: [100, 0, 0] } }], ['t', 'Trace', 360, 0]], ['l.rv>t.s', 'l.rv>a.a', 'a.rv>t.e']) },
  ],
  tasks: ['Wypisz „Bum!”, gdy kapibara wejdzie w ścianę.', 'Dodaj licznik kroków w HUD.', 'Zrób kratkę 50 cm i sprawdź, co się zmienia.'],
  hints: ['W Krok: najpierw LineTraceByChannel (Start = Get Actor Location, End = Location + Kierunek).', 'Dalej Branch(Return Value): False → Set Actor Location. True → nic (ściana).'],
  scene: { view: 'dungeon', classes: { BP_Kapibara: KAPI({ w: 90, h: 62 }), BP_Sciana: WALL() }, level: DC_WALLS.concat([{ c: 'BP_Kapibara', x: 250, y: 500 }]) },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(DC_KEYS(), [[], [], ['kr.then>sl.in']]) },
  solution: { BP_Kapibara: DC_SOL() },
  check(P) {
    const W = run(P, { maxT: 1.6, keys: taps([[0.1, 'D'], [0.3, 'D'], [0.5, 'D'], [0.8, 'W'], [1.1, 'S'], [1.3, 'S']]) }); const e = bad(W); if (e) return e;
    const a = one(W, 'BP_Kapibara');
    if (a.x >= 440) return no('Kapibara przeszła przez ścianę (X = ' + r0(a.x) + '). Sprawdź LineTrace przed ruchem.');
    if (r0(a.x) !== 350) return no('Po trzech D kapibara powinna stać tuż przed ścianą (X = 350), a stoi w X = ' + r0(a.x) + '.');
    if (r0(a.y) !== 600) return no('Kapibara powinna dojść do Y = 600 (W, potem dwa razy S), a jest w Y = ' + r0(a.y) + '.');
    return ok('Kapibara chodzi po kratkach i zatrzymuje się przed ścianą.');
  },
});
lesson({
  id: 'dc-klucz', cat: 'dc', title: 'Dungeon: klucz i drzwi',
  goal: 'Gdy promień trafi w <b>drzwi</b> (Cast To BP_Drzwi na <b>Hit Actor</b>) i kapibara <b>MaKlucz</b>, drzwi znikają. Bez klucza drzwi zostają. Podnoszenie klucza już działa.',
  input: 'WASD',
  concepts: [['Hit Actor', 'aktor, w którego trafił promień — można go zrzutować i sprawdzić, czym jest.'], ['Stan gry', 'zmienna MaKlucz pamięta, co gracz już zrobił.']],
  examples: [
    { cap: 'Co trafił promień?', g: g([], [['t', 'Trace', 0, 0], ['c', 'Cast', 300, 0, { cls: 'BP_Drzwi' }], ['p', 'Print', 600, 0, { p: { s: 'To drzwi!' } }]], ['t.then>c.in', 't.ha>c.obj', 'c.then>p.in']) },
  ],
  tasks: ['Wypisz „Zamknięte. Potrzebny klucz”, gdy nie masz klucza.', 'Klucz znika z ekwipunku po otwarciu drzwi (MaKlucz = false).', 'Dodaj drugie drzwi i dwa klucze (zmienna Integer zamiast Boolean).'],
  hints: ['Na wyjściu True z Branch (promień coś trafił) dodaj Cast To BP_Drzwi z Object = Hit Actor.', 'Dalej Branch(MaKlucz) → True → Destroy Actor (Target = As BP_Drzwi).'],
  scene: { view: 'dungeon', classes: { BP_Kapibara: KAPI({ w: 90, h: 62 }), BP_Sciana: WALL(), BP_Drzwi: C('door', { coll: 'block' }), BP_Klucz: C('key') },
    level: [[450, 400], [450, 600], [450, 300], [450, 700]].map(([x, y]) => ({ c: 'BP_Sciana', x, y })).concat([{ c: 'BP_Drzwi', x: 450, y: 500 }, { c: 'BP_Klucz', x: 250, y: 300 }, { c: 'BP_Kapibara', x: 250, y: 500 }]) },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(DC_SOL(), [[['MaKlucz', 'bool', false]], [['o', 'Overlap', 0, 960], ['ck', 'Cast', 260, 960, { cls: 'BP_Klucz' }], ['mk', 'VarSet', 560, 960, { v: 'MaKlucz', p: { val: true } }], ['dk', 'Destroy', 820, 960]], ['o.then>ck.in', 'o.other>ck.obj', 'ck.then>mk.in', 'mk.then>dk.in', 'ck.as>dk.tgt']]) },
  solution: { BP_Kapibara: add(DC_SOL(), [[['MaKlucz', 'bool', false]], [['o', 'Overlap', 0, 960], ['ck', 'Cast', 260, 960, { cls: 'BP_Klucz' }], ['mk', 'VarSet', 560, 960, { v: 'MaKlucz', p: { val: true } }], ['dk', 'Destroy', 820, 960], ['cdr', 'Cast', 760, 420, { cls: 'BP_Drzwi' }], ['hk', 'VarGet', 800, 300, { v: 'MaKlucz' }], ['b2', 'Branch', 1040, 420], ['dd', 'Destroy', 1260, 420]], ['o.then>ck.in', 'o.other>ck.obj', 'ck.then>mk.in', 'mk.then>dk.in', 'ck.as>dk.tgt', 'br.T>cdr.in', 'tr.ha>cdr.obj', 'cdr.then>b2.in', 'hk.rv>b2.c', 'b2.T>dd.in', 'cdr.as>dd.tgt']]) },
  check(P) {
    const A = run(P, { maxT: 0.8, keys: taps([[0.1, 'D'], [0.3, 'D'], [0.5, 'D']]) }); const e = bad(A); if (e) return e;
    if (!one(A, 'BP_Drzwi')) return no('Drzwi otworzyły się bez klucza! Sprawdzaj MaKlucz.');
    if (one(A, 'BP_Kapibara').x > 400) return no('Bez klucza kapibara przeszła przez drzwi.');
    const B = run(P, { maxT: 2.4, keys: taps([[0.1, 'W'], [0.3, 'W'], [0.5, 'S'], [0.7, 'S'], [0.9, 'D'], [1.1, 'D'], [1.3, 'D'], [1.5, 'D']]) }); const e2 = bad(B); if (e2) return e2;
    if (one(B, 'BP_Klucz')) return no('Kapibara nie podniosła klucza — nie psuj zbierania.');
    if (one(B, 'BP_Drzwi')) return no('Z kluczem drzwi powinny zniknąć po wejściu w nie, a dalej stoją.');
    if (one(B, 'BP_Kapibara').x < 440) return no('Drzwi zniknęły, ale kapibara nie przeszła dalej.');
    return ok('Bez klucza — zamknięte. Z kluczem — drzwi znikają i można iść dalej.');
  },
});

/* ===== 12. Prototyp: soulslike 3D ===== */
const SL_MOVE = () => MOVE();
lesson({
  id: 'sl-stamina', cat: 'sl', title: 'Soulslike: stamina i unik',
  goal: 'Stamina odnawia się o <b>25 na sekundę</b>, ale <b>najwyżej do 100</b> (Min). Unik (Spacja) kosztuje <b>30</b> i działa tylko, gdy Stamina ≥ 30.',
  input: 'WASD, Spacja — unik',
  concepts: [['Stamina', 'zasób na akcje: unik i atak ją zużywają. To serce walki w grach souls.'], ['Min', 'Min(100, x) — nie więcej niż 100.'], ['Unik', 'Launch Character w stronę horyzontu (−Y).']],
  examples: [
    { cap: 'Odnawianie z górnym limitem.', g: g([['Stamina', 'float', 100]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 140, { v: 'Stamina' }], ['m', 'MulF', 160, 200, { p: { a: 25 } }], ['a', 'AddF', 300, 140], ['n', 'Min', 420, 140, { p: { a: 100 } }], ['s', 'VarSet', 560, 0, { v: 'Stamina' }]], ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>n.b', 'n.rv>s.val']) },
  ],
  tasks: ['Pokaż staminę w HUD jako liczbę bez ułamków.', 'Wstrzymaj odnawianie na 1 s po uniku.', 'Dodaj atak (F), który kosztuje 20 staminy.'],
  hints: ['W Tick: Stamina + 25 × Delta Seconds podłącz do Min (drugie wejście = 100), a wynik do SET Stamina.', 'Spacja → Branch(Stamina >= 30) → SET Stamina − 30 → Launch Character.'],
  scene: { view: 'persp', classes: { BP_Kapibara: C('knight', { coll: 'pawn', player: true, move: 'top', speed: 420 }), BP_Ognisko: C('fire') }, level: [{ c: 'BP_Ognisko', x: 400, y: 380 }, { c: 'BP_Kapibara', x: 800, y: 760 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(SL_MOVE(), [[['Stamina', 'float', 100]], [['t', 'Tick', 0, 420], ['v', 'VarGet', 0, 560, { v: 'Stamina' }], ['m', 'MulF', 160, 620, { p: { a: 25 } }], ['a', 'AddF', 320, 560], ['s', 'VarSet', 560, 420, { v: 'Stamina' }], ['k', 'Key', 0, 760, { key: 'SpaceBar' }], ['v2', 'VarGet', 200, 900, { v: 'Stamina' }], ['sb', 'SubF', 380, 900, { p: { b: 30 } }], ['s2', 'VarSet', 520, 760, { v: 'Stamina' }], ['l', 'Launch', 780, 760, { p: { v: [0, -1400, 0] } }]],
    ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>s.val', 'k.pr>s2.in', 'v2.rv>sb.a', 'sb.rv>s2.val', 's2.then>l.in']]) },
  solution: { BP_Kapibara: add(SL_MOVE(), [[['Stamina', 'float', 100]], [['t', 'Tick', 0, 420], ['v', 'VarGet', 0, 560, { v: 'Stamina' }], ['m', 'MulF', 160, 620, { p: { a: 25 } }], ['a', 'AddF', 320, 560], ['n', 'Min', 440, 560, { p: { a: 100 } }], ['s', 'VarSet', 560, 420, { v: 'Stamina' }], ['k', 'Key', 0, 760, { key: 'SpaceBar' }], ['v2', 'VarGet', 200, 900, { v: 'Stamina' }], ['ge', 'Ge', 360, 980, { p: { b: 30 } }], ['br', 'Branch', 240, 760], ['sb', 'SubF', 380, 900, { p: { b: 30 } }], ['s2', 'VarSet', 520, 760, { v: 'Stamina' }], ['l', 'Launch', 780, 760, { p: { v: [0, -1400, 0] } }]],
    ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>n.b', 'n.rv>s.val', 'k.pr>br.in', 'v2.rv>ge.a', 'ge.rv>br.c', 'br.T>s2.in', 'v2.rv>sb.a', 'sb.rv>s2.val', 's2.then>l.in']]) },
  check(P) {
    let mx = 0, mn = 999;
    const A = run(P, { maxT: 1.5, each: (w) => { const k = one(w, 'BP_Kapibara'); mx = Math.max(mx, k.vars.Stamina); } }); const e = bad(A); if (e) return e;
    if (mx > 100.01) return no('Stamina rośnie ponad 100 (doszła do ' + r0(mx) + '). Użyj Min(100, …).');
    const B = run(P, { maxT: 0.8, keys: taps([[0.05, 'SpaceBar'], [0.15, 'SpaceBar'], [0.25, 'SpaceBar'], [0.35, 'SpaceBar'], [0.45, 'SpaceBar']]), each: (w) => { const k = one(w, 'BP_Kapibara'); mn = Math.min(mn, k.vars.Stamina); } }); const e2 = bad(B); if (e2) return e2;
    const d = B.events.filter(x => x.k === 'dash').length;
    if (mn < -0.01) return no('Stamina spadła poniżej zera (' + r0(mn) + '). Unik może być tylko, gdy Stamina >= 30.');
    if (d !== 3) return no('Pięć szybkich spacji dało ' + d + ' uników, a przy 100 staminy powinny 3.');
    return ok('Stamina nie przekracza 100, a ze 100 punktów wychodzą dokładnie 3 uniki.');
  },
});
lesson({
  id: 'sl-ognisko', cat: 'sl', title: 'Soulslike: ognisko i zapis gry',
  goal: 'Dotknięcie <b>ogniska</b> zapisuje grę: Create Save Game Object (BP_ZapisGry) → SET <b>Pozycja</b> = pozycja ogniska → <b>Save Game to Slot</b> „Ognisko”. Wczytywanie w BeginPlay już działa.',
  input: 'WASD',
  concepts: [['Ognisko', 'w grach souls to checkpoint i punkt zapisu — po śmierci wracasz do ostatniego.'], ['Save Game a Game Instance', 'Game Instance znika po zamknięciu gry, Save Game zostaje na dysku.']],
  examples: [
    { cap: 'Zapis pozycji do obiektu zapisu.', g: g([], [['c', 'CreateSave', 0, 0, { cls: 'BP_ZapisGry' }], ['l', 'GetLoc', 0, 160], ['s', 'VarSet', 280, 0, { v: 'Pozycja', cls: 'BP_ZapisGry' }], ['v', 'SaveSlot', 560, 0, { p: { slot: 'Ognisko' } }]], ['c.then>s.in', 'c.rv>s.tgt', 'l.rv>s.val', 's.then>v.in', 'c.rv>v.obj']) },
  ],
  tasks: ['Zapisuj też staminę i liczbę dusz.', 'Pokaż „Ognisko rozpalone” w HUD przez 2 s.', 'Klawisz Q kasuje zapis — zapisz pusty obiekt albo użyj innej nazwy slotu.'],
  hints: ['Za Cast To BP_Ognisko: Create Save Game Object (BP_ZapisGry) → SET Pozycja (Target = Return Value, wartość = Get Actor Location z As BP_Ognisko).', 'Potem Save Game to Slot: Save Game Object = Return Value z Create, Slot Name = „Ognisko”.'],
  scene: { view: 'persp', saveCls: { BP_ZapisGry: { vars: [{ name: 'Pozycja', type: 'vector', def: [0, 0, 0] }] } }, classes: { BP_Kapibara: C('knight', { coll: 'pawn', player: true, move: 'top', speed: 420 }), BP_Ognisko: C('fire') }, level: [{ c: 'BP_Ognisko', x: 800, y: 420 }, { c: 'BP_Kapibara', x: 800, y: 820 }] },
  edit: ['BP_Kapibara'],
  starter: { BP_Kapibara: add(SL_MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['e', 'SaveExists', 0, 560, { p: { slot: 'Ognisko' } }], ['br', 'Branch', 220, 420], ['ld', 'LoadSlot', 440, 420, { p: { slot: 'Ognisko' } }], ['cz', 'Cast', 700, 420, { cls: 'BP_ZapisGry' }], ['pz', 'VarGet', 760, 580, { v: 'Pozycja', cls: 'BP_ZapisGry' }], ['sl', 'SetLoc', 1000, 420], ['o', 'Overlap', 0, 760], ['co', 'Cast', 260, 760, { cls: 'BP_Ognisko' }], ['p', 'Print', 560, 760, { p: { s: 'Ognisko rozpalone' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>ld.in', 'ld.then>cz.in', 'ld.rv>cz.obj', 'cz.then>sl.in', 'cz.as>pz.tgt', 'pz.rv>sl.loc', 'o.then>co.in', 'o.other>co.obj', 'co.then>p.in']]) },
  solution: { BP_Kapibara: add(SL_MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['e', 'SaveExists', 0, 560, { p: { slot: 'Ognisko' } }], ['br', 'Branch', 220, 420], ['ld', 'LoadSlot', 440, 420, { p: { slot: 'Ognisko' } }], ['cz', 'Cast', 700, 420, { cls: 'BP_ZapisGry' }], ['pz', 'VarGet', 760, 580, { v: 'Pozycja', cls: 'BP_ZapisGry' }], ['sl', 'SetLoc', 1000, 420], ['o', 'Overlap', 0, 760], ['co', 'Cast', 260, 760, { cls: 'BP_Ognisko' }], ['p', 'Print', 560, 760, { p: { s: 'Ognisko rozpalone' } }], ['cs', 'CreateSave', 820, 760, { cls: 'BP_ZapisGry' }], ['lo', 'GetLoc', 820, 920], ['sp', 'VarSet', 1060, 760, { v: 'Pozycja', cls: 'BP_ZapisGry' }], ['sv', 'SaveSlot', 1320, 760, { p: { slot: 'Ognisko' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>ld.in', 'ld.then>cz.in', 'ld.rv>cz.obj', 'cz.then>sl.in', 'cz.as>pz.tgt', 'pz.rv>sl.loc', 'o.then>co.in', 'o.other>co.obj', 'co.then>p.in', 'p.then>cs.in', 'cs.then>sp.in', 'cs.rv>sp.tgt', 'co.as>lo.tgt', 'lo.rv>sp.val', 'sp.then>sv.in', 'cs.rv>sv.obj']]) },
  check(P) {
    const store = {};
    const A = run(P, { maxT: 1.6, keys: hold([[0, 1.6, 'W']]), store }); const e = bad(A); if (e) return e;
    if (!store['slot:Ognisko']) return no('Kapibara doszła do ogniska, ale w slocie „Ognisko” nic się nie zapisało.');
    const B = run(P, { maxT: 0.2, store }); const e2 = bad(B); if (e2) return e2;
    const k = one(B, 'BP_Kapibara');
    if (Math.hypot(k.x - 800, k.y - 420) > 30) return no('Po ponownym uruchomieniu gry kapibara stoi w X = ' + r0(k.x) + ', Y = ' + r0(k.y) + ', a powinna przy ognisku (800, 420). Czy zapisujesz pozycję ogniska?');
    return ok('Gra zapisana przy ognisku — po restarcie gry kapibara zaczyna właśnie tam.');
  },
});

function initState(L0, which) { const src = which === 'solution' ? L0.solution : L0.starter; const st = { graphs: JSON.parse(JSON.stringify(src)) }; Object.values(st.graphs).forEach(gr => gr.nodes.forEach(n => { n.x = Math.round(n.x * 1.3); n.y = Math.round(n.y * 1.1); })); return st; }
const KPU = { lessons, CATS, project, initState, g, LOOK };
if (typeof module !== 'undefined' && module.exports) module.exports = KPU; else root.KPU = KPU;
})(typeof window !== 'undefined' ? window : globalThis);
