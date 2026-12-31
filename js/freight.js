// Route Planner: a template for a delivery company. The city, the trucks and the customers are invented.
// Move the time and every truck moves with it. A closed bridge makes one late, unless you accept the detour.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, iso, reveal, recall } = App;
  const root = $('fr');
  const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(Math.round(m % 60)).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`;
  const spell = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
  const NOW = 590;

  /* ---------- places and routes ---------- */

  const PLACES = [['depot', 'Northline depot', 180, 600], ['fern', 'Fern Market', 430, 556], ['clinic', 'Eastgate Clinic', 566, 300], ['school', 'Harbour School', 652, 204], ['cafe', 'Pine Street Café', 516, 112], ['gym', 'Oakridge Gym', 112, 322], ['library', 'Hilltop Library', 118, 168], ['bakery', 'North Bakery', 330, 172], ['quay', 'Quay Kitchens', 632, 598], ['ferry', 'Ferry Terminal', 806, 648], ['print', 'Dockside Print', 708, 482]]
    .map(([id, name, x, y]) => ({ id, name, node: City.nearest([x, y]) }));
  const spot = (id) => PLACES.find((p) => p.id === id).node;
  const MILL = City.bridge('Mill Bridge');
  const OPENS = 720; // the bridge opens again at noon
  const way = (from, to, closed) => City.route(spot(from), spot(to), closed);

  // A leg is a stretch of a route between two moments. Between legs the truck stands still.
  function day(start, stops, closed) {
    const legs = [];
    let from = 'depot'; let at = start;
    stops.forEach(({ id, stay }) => {
      const r = way(from, id, closed);
      legs.push({ from: at, to: at + r.minutes, r, a: 0, b: 1, stop: id });
      at += r.minutes + stay; from = id;
    });
    return legs;
  }
  const ROSA = [{ id: 'fern', stay: 27 }, { id: 'clinic', stay: 10 }, { id: 'school', stay: 15 }, { id: 'cafe', stay: 0 }];
  const PLANS = { planned: day(555, ROSA), detour: day(555, ROSA, new Set([MILL.id])) };
  // Waiting: drive to the bridge, stand there until noon, then carry on. Everything after it moves by the same delay.
  PLANS.closed = (() => {
    const [first, second, ...rest] = PLANS.planned;
    const share = second.r.marks[second.r.path.findIndex((e) => e.id === MILL.id)] / second.r.length;
    const reach = second.from + Math.round(second.r.minutes * share);
    const end = OPENS + Math.round(second.r.minutes * (1 - share));
    return [first, { ...second, to: reach, b: share, stop: null }, { ...second, from: OPENS, to: end, a: share }, ...rest.map((l) => ({ ...l, from: l.from + end - second.to, to: l.to + end - second.to }))];
  })();
  const TRUCKS = [
    { id: '12', driver: 'Rosa Lind', face: 'f5', room: 6000, stops: [
      { id: 'fern', goods: 'Dry groceries', boxes: 9, kg: 1080 }, { id: 'clinic', goods: 'Cold medicine', boxes: 6, kg: 240, by: 720 }, { id: 'school', goods: 'Desks, heavy', boxes: 12, kg: 1900 }, { id: 'cafe', goods: 'Glasses, fragile', boxes: 5, kg: 310 }] },
    { id: '07', driver: 'Tomas Reyes', face: 'f2', room: 4000, legs: day(555, [{ id: 'gym', stay: 15 }, { id: 'library', stay: 15 }, { id: 'bakery', stay: 0 }]), stops: [
      { id: 'gym', goods: 'Mats', boxes: 8, kg: 420 }, { id: 'library', goods: 'Books', boxes: 11, kg: 1310 }, { id: 'bakery', goods: 'Flour', boxes: 7, kg: 700 }] },
    { id: '21', driver: 'Ines Okafor', face: 'f4', room: 6000, legs: day(566, [{ id: 'quay', stay: 18 }, { id: 'ferry', stay: 15 }, { id: 'print', stay: 0 }]), stops: [
      { id: 'quay', goods: 'Worktops', boxes: 10, kg: 2350 }, { id: 'ferry', goods: 'Signs', boxes: 4, kg: 180 }, { id: 'print', goods: 'Paper', boxes: 12, kg: 1640 }] },
  ];
  TRUCKS.forEach((t) => t.stops.forEach((stop) => { const p = PLACES.find((x) => x.id === stop.id); stop.name = p.name; stop.node = p.node; }));
  // The minute the truck reaches each stop: the end of the leg that ends there.
  const legsOf = (truck, plan) => (truck.id === '12' ? PLANS[plan || route] : truck.legs);
  const arrival = (truck, stop, plan) => legsOf(truck, plan).find((l) => l.stop === stop.id).to;
  const planned = (truck, stop) => arrival(truck, stop, 'planned');
  const lateBy = (truck, stop) => arrival(truck, stop) - planned(truck, stop);
  const weight = (truck) => truck.stops.reduce((sum, stop) => sum + stop.kg, 0);
  const signed = {}; // what the driver handed over, by stop
  const isDone = (t, stop, minute = time) => Boolean(signed[stop.id]) || arrival(t, stop) <= minute;

  let view = recall('view', ['map', 'driver', 'stops', 'yard'], 'map');
  let route = 'closed';
  let time = NOW;
  let truck = TRUCKS[0];
  let loadOpen = false;
  let stopAt = -1; // -1 shows the whole load
  let told = new Set();
  let decided = false;

  // Where a truck is at a given minute, and the road already behind it.
  function position(t, minute) {
    const legs = legsOf(t);
    let p = [legs[0].r.points[0][0], legs[0].r.points[0][1]];
    const behind = [p];
    for (const l of legs) {
      if (minute <= l.from) break;
      const share = l.a + (l.b - l.a) * Math.min(1, (minute - l.from) / (l.to - l.from));
      const now = City.along(l.r, l.r.length * share);
      p = [now.x, now.y];
      behind.push(...l.r.points.filter((_, k) => l.r.marks[k] >= l.r.length * l.a && l.r.marks[k] < l.r.length * share), p);
    }
    return { p, behind };
  }
  const nextStop = (t, minute = time) => t.stops.find((stop) => !isDone(t, stop, minute));
  const stuck = (t) => t.id === '12' && route === 'closed' && time >= PLANS.closed[1].to && time < OPENS;
  const reported = new Map(); // roads the driver reported closed
  const closedNow = () => new Set([...(time < OPENS ? [MILL.id] : []), ...reported.keys()]);
  const lateStops = () => TRUCKS.flatMap((t) => t.stops.filter((stop) => !signed[stop.id] && lateBy(t, stop) > 10).map((stop) => ({ t, stop, late: lateBy(t, stop) })));

  /* ---------- the map ---------- */

  const line = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const label = (x, y, text, className = '') => { const t = svg('text', { x, y, class: `m-label ${className}` }); t.textContent = text; return t; };
  const LAND = City.flat();
  LAND.append(label(372, 266, 'City Park', 'green'), label(872, 300, 'The Bay', 'blue'), label(300, 446, 'Mill River', 'blue'));

  function map() {
    const width = $('fr-map').clientWidth || 1000;
    const height = $('fr-map').clientHeight || 700;
    const focus = position(truck, time).p;
    // A small screen follows the chosen truck. A large one shows the whole city.
    const w = width < 640 ? 470 : 1000;
    const hh = (w * height) / width;
    const x = Math.max(0, Math.min(1000 - w, focus[0] - w / 2));
    const y = Math.max(0, Math.min(Math.max(0, 700 - hh), focus[1] - hh / 2));
    const picture = svg('svg', { viewBox: `${x.toFixed(0)} ${y.toFixed(0)} ${w} ${hh.toFixed(0)}`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, LAND);
    const all = legsOf(truck).filter((l) => !l.a).flatMap((l) => l.r.points);
    TRUCKS.filter((t) => t !== truck).forEach((t) => picture.append(svg('polyline', { points: line(legsOf(t).filter((l) => !l.a).flatMap((l) => l.r.points)), class: 'm-other' })));
    picture.append(svg('polyline', { points: line(all), class: 'm-ahead' }), svg('polyline', { points: line(position(truck, time).behind), class: 'm-behind' }));
    City.edges.filter((e) => closedNow().has(e.id)).forEach((e) => picture.append(svg('g', { class: `m-bridge${route === 'detour' && e === MILL ? ' calm' : ''}`, transform: `translate(${(e.a.x + e.b.x) / 2} ${(e.a.y + e.b.y) / 2})` }, svg('circle', { r: 13 }), svg('path', { d: 'M-6 0H6' }))));
    picture.append(svg('rect', { x: spot('depot').x - 9, y: spot('depot').y - 9, width: 18, height: 18, rx: 4, class: 'm-depot' }));
    truck.stops.forEach((stop, i) => {
      const on = stopAt === i;
      const done = isDone(truck, stop);
      const late = !done && lateBy(truck, stop) > 10;
      const g = svg('g', { class: `m-stop${done ? ' done' : ''}${late ? ' late' : ''}${on ? ' on' : ''}`, transform: `translate(${stop.node.x} ${stop.node.y})` }, svg('circle', { r: on ? 15 : 11 }));
      const n = svg('text', { y: 5 }); n.textContent = String(i + 1); g.append(n);
      const flip = w > 640 && stop.node.x > 600; // the card on the right covers names that run that way
      picture.append(g, label(stop.node.x + (flip ? -22 : 22), stop.node.y + 5, stop.name, `stop${flip ? ' flip' : ''}`));
    });
    TRUCKS.forEach((t) => {
      const { p } = position(t, time);
      const g = svg('g', { class: `m-truck${t === truck ? ' on' : ''}${stuck(t) ? ' stuck' : ''}`, transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` }, svg('circle', { r: t === truck ? 24 : 17, class: 'halo' }), svg('rect', { x: -17, y: -12, width: 34, height: 24, rx: 8 }));
      const n = svg('text', { y: 5 }); n.textContent = t.id; g.append(n);
      g.addEventListener('click', () => pick(t));
      picture.append(g);
    });
    $('fr-map').replaceChildren(picture);
  }

  function pick(t) { truck = t; stopAt = -1; update(`t-${t.id}`, `Truck ${t.id}, ${t.driver}. ${status(t)}`); }
  function status(t) {
    const stop = nextStop(t);
    if (!stop) return 'All delivered';
    if (stuck(t)) return 'Waiting at Mill Bridge';
    return `${stop.name}, ${clock(arrival(t, stop))}`;
  }

  /* ---------- the load, drawn ---------- */

  // First stop nearest the doors, last stop against the cab, so nobody unloads twice.
  function loadPicture(t, one = stopAt, keep = false) {
    const k = iso(30);
    const [bw, bd, bt] = [1.18, .74, .68];
    const length = t.stops.length * 1.34 + .2;
    const g = svg('g', {});
    const wheel = (x) => { const [cx, cy] = k.at(x, 3.2, -.25); return svg('ellipse', { cx, cy, rx: 11, ry: 14, class: 'l-wheel', transform: `rotate(-16 ${cx} ${cy})` }); };
    g.append(k.box(-1.75, .15, -.2, 1.55, 2.9, 1.95, 'cab'), k.face('l-glass', [-1.6, 3.06, .85], [-.75, 3.06, .85], [-.75, 3.06, 1.55], [-1.45, 3.06, 1.55]), k.box(-.1, 0, -.22, length + .1, 3.2, .2, 'bed'));
    g.append(k.line('l-shell', [0, 3.2, 0], [0, 3.2, 2.7], [0, 0, 2.7], [length, 0, 2.7]), k.line('l-shell', [0, 0, 0], [0, 0, 2.7]), k.line('l-shell', [length, 0, 0], [length, 0, 2.7]));
    const boxes = [];
    [...t.stops].reverse().forEach((stop, slot) => {
      const i = t.stops.indexOf(stop);
      if (isDone(t, stop) && !(keep && i === one)) return;
      for (let n = 0; n < stop.boxes; n += 1) boxes.push({ x: .15 + slot * 1.34, y: .08 + (n % 4) * .77, z: Math.floor(n / 4) * .7, i });
    });
    boxes.sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z).forEach((b) => g.append(k.box(b.x, b.y, b.z, bw, bd, bt, one === -1 ? 'crate' : b.i === one ? 'crate on' : 'crate off')));
    g.append(k.line('l-shell front', [0, 3.2, 2.7], [length, 3.2, 2.7], [length, 0, 2.7]), k.line('l-shell front', [length, 3.2, 0], [length, 3.2, 2.7]), wheel(-.95), wheel(length - 1.7), wheel(length - .75));
    const right = (length * .866 + 1) * 30;
    return svg('svg', { viewBox: `-150 -100 ${(150 + right).toFixed(0)} ${(length * 15 + 175).toFixed(0)}`, class: 'l-truck', 'aria-hidden': 'true' }, g);
  }

  function truckCard() {
    const total = weight(truck);
    const left = truck.stops.filter((stop) => !isDone(truck, stop));
    const list = h('div', 'fr-trucks', ...TRUCKS.map((t) => { const b = key(button(t.id, () => pick(t), ''), `t-${t.id}`); b.setAttribute('aria-pressed', String(t === truck)); b.setAttribute('aria-label', `Truck ${t.id}`); return b; }));
    list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Trucks');
    const head = h('div', 'fr-who', el('i', `face ${truck.face}`, truck.driver[0]), h('p', '', el('strong', '', truck.driver), el('span', stuck(truck) ? 'late' : 'calm', status(truck))));
    if (!loadOpen) {
      const now = left.reduce((sum, stop) => sum + stop.kg, 0);
      const ticks = h('div', 'fr-ticks', ...Array.from({ length: 40 }, (_, i) => el('i', i < Math.round((now / truck.room) * 40) ? 'on' : '')));
      ticks.setAttribute('aria-hidden', 'true');
      const open = key(button('See the load', () => { loadOpen = true; stopAt = -1; update('stop-all', `${count(left.length, 'stop')} left on truck ${truck.id}.`); }, 'btn wide'), 'load');
      return h('section', 'fr-card', list, head, h('div', 'fr-kg', h('p', '', el('strong', '', now.toLocaleString('en-CA')), ' kg on board'), el('span', 'calm', `${(truck.room - now).toLocaleString('en-CA')} free`)), ticks, open);
    }
    const stop = truck.stops[stopAt];
    const steps = h('div', 'fr-steps', key(button('All', () => { stopAt = -1; update('stop-all', 'The whole load'); }, ''), 'stop-all'), ...truck.stops.map((x, i) => {
      const b = key(button(String(i + 1), () => { stopAt = i; update(`stop-${i}`, `${x.name}: ${count(x.boxes, 'box', 'boxes')}, ${x.goods.toLowerCase()}`); }, isDone(truck, x) ? 'done' : ''), `stop-${i}`);
      b.setAttribute('aria-label', `Stop ${i + 1}, ${x.name}`);
      return b;
    }));
    [...steps.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i - 1 === stopAt)));
    const order = left.indexOf(stop);
    const where = !stop ? '' : order < 0 ? 'Delivered' : order === 0 ? 'By the doors' : order === left.length - 1 ? 'Against the cab' : `Behind ${left[order - 1].name}`;
    const facts = stop ? [['Arrives', clock(arrival(truck, stop))], ['Goods', `${stop.boxes} boxes, ${stop.goods.toLowerCase()}`], ['Where', where]] : [['Stops left', String(left.length)], ['Boxes', String(left.reduce((n, x) => n + x.boxes, 0))], ['Weight', `${left.reduce((n, x) => n + x.kg, 0).toLocaleString('en-CA')} of ${total.toLocaleString('en-CA')} kg`]];
    const shut = key(button('', () => { loadOpen = false; stopAt = -1; update('load', 'Load closed'); }, 'fr-shut'), 'shut');
    shut.append(icon('close')); shut.setAttribute('aria-label', 'Close the load');
    return h('section', 'fr-card', list, h('div', 'fr-load-top', el('h3', '', stop ? stop.name : `Truck ${truck.id}`), shut), loadPicture(truck), steps, h('dl', 'fr-facts', ...facts.map(([a, b]) => h('div', '', el('dt', '', a), el('dd', '', b)))));
  }

  function decide(yes) {
    decided = true;
    if (yes) { route = 'detour'; ['Eastgate Clinic', 'Harbour School', 'Pine Street Café'].forEach((name) => told.add(name)); }
    truck = TRUCKS[0]; stopAt = -1;
    update(yes ? 'undo' : 'again', yes ? 'Truck 12 goes around by West Bridge. Three customers were told the new time.' : 'Truck 12 keeps its route and waits at the bridge.');
  }
  function alertCard() {
    const clinic = TRUCKS[0].stops[1];
    if (route === 'detour') return h('section', 'fr-card fr-alert done', h('p', 'fr-flag', icon('check'), 'Rerouted by West Bridge'), el('p', '', signed.clinic ? `${signed.clinic.by} took the medicine at ${clock(signed.clinic.at)}.` : `The medicine arrives at ${clock(arrival(TRUCKS[0], clinic))}. Three customers have the new times.`),
      signed.clinic ? null : key(button('Follow Rosa', () => { driver.go('fern', 'clinic'); view = 'driver'; update('start'); }), 'follow'), signed.clinic ? null : key(button('Undo', () => { route = 'closed'; decided = false; told = new Set(); update('accept', 'Back to the closed bridge.'); }, 'link'), 'undo'));
    const waits = arrival(TRUCKS[0], clinic, 'closed');
    const around = arrival(TRUCKS[0], clinic, 'detour');
    if (decided) return h('section', 'fr-card fr-alert', h('p', 'fr-flag bad', icon('alert'), 'Truck 12 will wait'), el('p', '', `Cold medicine reaches the clinic at ${clock(waits)}, ${spell(waits - clinic.by)} too late.`), key(button('Go around by West Bridge', () => decide(true)), 'again'));
    const row = (name, minute, bad) => h('div', bad ? 'bad' : '', el('span', '', name), el('strong', '', clock(minute)));
    return h('section', 'fr-card fr-alert', h('p', 'fr-flag bad', icon('alert'), 'Mill Bridge is closed until noon'), el('p', '', 'Truck 12 has medicine for Eastgate Clinic, due by noon.'),
      h('div', 'fr-compare', row('Wait', waits, true), row('Go around', around)), h('div', 'fr-actions', key(button('Go around and tell 3 customers', () => decide(true)), 'accept'), key(button('Wait for the bridge', () => decide(false), 'btn quiet'), 'wait')));
  }

  function scrubber() {
    const input = el('input');
    Object.assign(input, { type: 'range', min: 540, max: 820, step: 5, value: time, id: 'fr-time' });
    const out = el('strong', '', clock(time));
    const set = () => input.setAttribute('aria-valuetext', clock(time));
    set();
    input.addEventListener('input', () => { time = Number(input.value); out.textContent = clock(time); set(); map(); cards(); });
    const name = el('label', '', 'Time');
    name.htmlFor = 'fr-time';
    const play = key(button('', () => run(), 'fr-play'), 'play');
    play.append(icon(timer ? 'pause' : 'play')); play.setAttribute('aria-label', timer ? 'Pause' : 'Play the day');
    return h('div', 'fr-time', play, name, input, out);
  }
  let timer = null;
  function run() {
    if (timer) { clearInterval(timer); timer = null; update('play', 'Paused'); return; }
    if (time >= 820) time = 540;
    timer = setInterval(() => {
      time = Math.min(820, time + 1);
      if (time >= 820 || view !== 'map') { clearInterval(timer); timer = null; if (view === 'map') update('play', 'The day is over.'); return; }
      const input = $('fr-time');
      input.value = time;
      input.parentElement.querySelector('strong').textContent = clock(time);
      map();
      if (time % 5 === 0) cards();
    }, 60);
    update('play', 'Playing the day');
  }
  function cards() {
    const held = document.activeElement?.dataset?.key;
    $('fr-left')?.replaceChildren(truckCard());
    $('fr-right')?.replaceChildren(alertCard(), ...(reported.size ? [h('section', 'fr-card', h('p', 'fr-flag', icon('alert'), `Rosa reported ${[...reported.values()].at(-1).street} closed`), key(button('Open the road again', () => { reported.clear(); update('accept', 'The road is open again.'); }, 'btn quiet'), 'reopen'))] : []));
    if (held && held !== document.activeElement?.dataset?.key) root.querySelector(`[data-key="${held}"]`)?.focus({ preventScroll: true });
  }

  /* ---------- every stop today ---------- */

  function stops() {
    const rows = TRUCKS.flatMap((t) => t.stops.map((stop) => ({ t, stop, at: arrival(t, stop), late: lateBy(t, stop) }))).sort((a, b) => a.at - b.at);
    const late = lateStops();
    const waiting = late.filter((x) => !told.has(x.stop.name));
    const tell = key(button(`Tell ${count(waiting.length, 'customer')}`, () => { waiting.forEach((x) => told.add(x.stop.name)); update('row-Eastgate Clinic', `${count(waiting.length, 'customer')} told the new time.`); }), 'tell');
    const table = h('ul', 'fr-table', ...rows.map(({ t, stop, at, late: by }) => {
      const b = key(button('', () => { truck = t; loadOpen = true; stopAt = t.stops.indexOf(stop); view = 'map'; update('shut', `${stop.name} on the map`); reveal('#fr-left'); }, ''), `row-${stop.name}`);
      const got = signed[stop.id];
      const state = got?.boxes < stop.boxes ? el('span', 'tag bad', `${count(stop.boxes - got.boxes, 'box', 'boxes')} missing`) : isDone(t, stop) ? el('span', 'fr-ok', 'Delivered') : by > 10 ? el('span', `tag ${stop.by && at > stop.by ? 'bad' : 'warn'}`, `${spell(by)} late`) : el('span', 'fr-ok', 'On time');
      b.append(el('time', '', clock(at)), h('span', 'fr-name', el('strong', '', stop.name), el('small', '', `${stop.boxes} boxes, ${stop.goods.toLowerCase()}`)), h('span', 'fr-by', el('i', `face ${t.face}`, t.driver[0]), `Truck ${t.id}`), state, el('span', 'fr-told', got ? `Signed by ${got.by}` : told.has(stop.name) ? 'Customer told' : ''), icon('next'));
      return h('li', '', b);
    }));
    return h('div', 'app-view', h('div', 'row-top', h('div', '', el('h2', '', late.length ? `${count(late.length, 'delivery', 'deliveries')} running late` : 'Everything is on time'), el('p', 'calm', `${rows.filter((r) => isDone(r.t, r.stop)).length} of ${rows.length} delivered at ${clock(time)}`)), waiting.length ? tell : null), h('section', 'tile-in fr-list', table));
  }

  /* ---------- the yard ---------- */

  // Containers stand in stacks. To take one out, whatever is on top has to move first, and the app counts it.
  const OWNERS = { a: 'Quay Kitchens', b: 'Lumen Press', c: 'Atlas Gym', d: 'Harbour School' };
  let yard; let chosen; let out; let moves;
  function fillYard() {
    let n = 100;
    yard = [['a', 'b', 'c'], ['b', 'd'], ['c', 'a', 'd'], ['d'], ['b', 'c'], ['a', 'c', 'b'], ['d', 'a'], ['c'], ['b', 'a', 'd'], ['c', 'b'], [], ['a', 'd']]
      .map((stack) => stack.map((owner) => { n += 7; return { id: `NL ${n}`, owner, late: n === 156 || n === 114 }; }));
    chosen = yard[2][0]; out = []; moves = 0;
  }
  fillYard();
  const stackOf = (c) => yard.find((stack) => stack.includes(c));
  const above = (c) => { const stack = stackOf(c); return stack ? stack.slice(stack.indexOf(c) + 1) : []; };

  function liftOne() {
    const over = above(chosen);
    if (over.length) {
      const top = over.at(-1);
      const from = stackOf(top);
      from.pop();
      const to = yard.filter((s) => s !== from && s.length < 3).sort((a, b) => a.length - b.length)[0];
      to.push(top); moves += 1;
      update('lift', `${top.id} moved. ${above(chosen).length ? `${above(chosen).length} still on top.` : `${chosen.id} is free.`}`);
    } else {
      stackOf(chosen).pop(); out.push(chosen); moves += 1;
      update('yard-next', `${chosen.id} is on the train.`);
    }
  }
  function yardView() {
    const k = iso(25);
    const g = svg('g', {});
    const [cw, cd, ct] = [2.7, 1.12, 1.12];
    g.append(k.face('y-floor', [-.6, -.7, 0], [12.7, -.7, 0], [12.7, 5.5, 0], [-.6, 5.5, 0]));
    const paint = (c, x, y, z, extra = '') => {
      const box = k.box(x, y, z, cw, cd, ct, `can ${c === chosen ? 'on' : c.late ? 'hot' : `o-${c.owner}`} ${extra}`);
      for (let i = 1; i < 9; i += 1) box.append(k.line('rib', [x + (cw * i) / 9, y + cd, z + .1], [x + (cw * i) / 9, y + cd, z + ct - .1]));
      box.addEventListener('click', () => { if (out.includes(c)) return; chosen = c; update('lift', `${c.id}, ${OWNERS[c.owner]}. ${above(c).length} on top.`); });
      return box;
    };
    const cans = yard.flatMap((stack, i) => stack.map((c, z) => ({ c, x: (i % 4) * 3.1, y: Math.floor(i / 4) * 1.7, z: z * ct })));
    cans.sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z).forEach((o) => g.append(paint(o.c, o.x, o.y, o.z)));
    // The train in front, and what's on it.
    g.append(k.line('y-rail', [-.6, 6.5, 0], [12.7, 6.5, 0]), k.line('y-rail', [-.6, 7.4, 0], [12.7, 7.4, 0]));
    for (let i = 0; i < 4; i += 1) { g.append(k.box(i * 3.1, 6.35, .15, 2.85, 1.2, .16, 'wagon')); if (out[i]) g.append(paint(out[i], i * 3.1 + .06, 6.4, .31, 'fresh-can')); }
    const picture = svg('svg', { viewBox: '-190 -100 480 372', class: 'y-map', 'aria-hidden': 'true' }, g);
    const over = above(chosen);
    const gone = out.includes(chosen);
    const cans2 = yard.flat();
    const find = el('select');
    find.id = 'fr-find';
    [...(gone ? [chosen] : []), ...cans2].forEach((c) => { const o = el('option', '', `${c.id}, ${OWNERS[c.owner]}`); o.value = c.id; find.append(o); });
    find.value = chosen.id;
    key(find, 'find');
    find.addEventListener('change', () => { chosen = cans2.find((c) => c.id === find.value) || chosen; update('find', `${chosen.id}. ${above(chosen).length} on top.`); });
    const name = el('label', '', 'Find a container');
    name.htmlFor = 'fr-find';
    const stack = stackOf(chosen) || [chosen];
    const pile = h('div', 'y-pile', ...[...stack].reverse().map((c) => el('span', c === chosen ? 'on' : over.includes(c) ? 'over' : '', c.id)));
    const act = gone ? key(button(out.length >= 4 ? 'Send the train' : 'Pick the next one', () => {
      if (out.length >= 4) { fillYard(); update('lift', 'The train left. The yard is full again.'); return; }
      chosen = yard.flat().find((c) => c.late) || yard.flat()[0]; update('lift', `${chosen.id}. ${above(chosen).length} on top.`);
    }), 'yard-next') : key(button(over.length ? `Move ${over.at(-1).id} first` : 'Put it on the train', liftOne), 'lift');
    const side = h('section', 'tile-in y-side', name, find, h('div', '', el('h3', '', gone ? 'On the train' : over.length ? `${count(over.length, 'container')} on top` : 'Nothing on top'), el('p', 'calm', gone ? `It took ${count(moves, 'move')} so far today.` : chosen.late ? 'It leaves today, so it goes first.' : `For ${OWNERS[chosen.owner]}.`)), gone ? null : pile, act);
    const key2 = h('ul', 'y-key', h('li', '', el('i', 'on'), 'Chosen'), h('li', '', el('i', 'hot'), 'Leaves today'), h('li', '', el('i', ''), 'Can wait'));
    return h('div', 'app-view', h('div', 'row-top', h('div', '', el('h2', '', 'The yard'), el('p', 'calm', `${cans2.length} containers, ${out.length} on the train`)), key2), h('div', 'y-body', h('section', 'tile-in y-stage', picture), side));
  }

  /* ---------- the driver ---------- */

  const rosa = TRUCKS[0];
  const driver = Driver({
    places: PLACES, clock, closed: closedNow,
    leaves: (from, to) => Math.max(time, PLANS.detour.find((l, k) => l.stop === to && (k ? PLANS.detour[k - 1].stop : 'depot') === from)?.from || 0),
    start: (from, to) => { if (to === 'clinic' && route === 'closed') { route = 'detour'; decided = true; } },
    stopAt: (id) => (signed[id] ? null : rosa.stops.find((stop) => stop.id === id)),
    signed: (id) => signed[id],
    picture: (stop) => loadPicture(rosa, rosa.stops.indexOf(stop), true),
    report: (edge) => reported.set(edge.id, edge),
    deliver: (id, by, boxes, at) => { signed[id] = { by, boxes, of: rosa.stops.find((stop) => stop.id === id).boxes, at }; time = Math.min(820, Math.max(time, at)); },
    nextAfter: (id) => { const k = rosa.stops.findIndex((stop) => stop.id === id); return k < 0 ? null : rosa.stops.slice(k + 1).find((stop) => !signed[stop.id]) || null; },
  });

  /* ---------- all of it ---------- */

  function render() {
    const late = lateStops().filter((x) => x.stop.by && arrival(x.t, x.stop) > x.stop.by).length;
    nav($('fr-nav'), [{ id: 'map', label: 'Map', icon: 'map', badge: route === 'closed' && !decided ? 1 : 0, hot: true }, { id: 'driver', label: 'Driver', icon: 'truck' }, { id: 'stops', label: 'Deliveries', icon: 'orders', badge: late, hot: true }, { id: 'yard', label: 'Yard', icon: 'yard' }], view, (id) => { view = id; update(); });
    root.dataset.view = view;
    if (view !== 'driver') driver.stop();
    if (view === 'map') {
      $('fr-view').replaceChildren(h('div', 'fr-map', Object.assign(el('div', 'fr-canvas'), { id: 'fr-map' }), Object.assign(el('div', 'fr-left'), { id: 'fr-left' }), Object.assign(el('div', 'fr-right'), { id: 'fr-right' }), scrubber()));
      map(); cards();
    } else if (view === 'driver') driver.mount($('fr-view'));
    else $('fr-view').replaceChildren(view === 'stops' ? stops() : yardView());
  }
  const update = updater(root, render);
  let width = 0;
  new ResizeObserver(() => { if (view === 'map' && root.clientWidth !== width) { width = root.clientWidth; map(); } }).observe(root);
  render();
})();
