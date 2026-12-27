// Waybill: a template for a delivery company. The city, the trucks and the customers are invented.
// Move the time and every truck moves with it. A closed bridge makes one late, unless you accept the detour.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, iso, reveal } = App;
  const root = $('fr');
  const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(Math.round(m % 60)).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`;
  const spell = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
  const NOW = 590;
  const DEPOT = [180, 600];

  /* ---------- the trucks ---------- */

  // A leg goes from one minute to another along its points. Between legs the truck stands still.
  const leg = (from, to, ...points) => ({ from, to, points });
  const FERN = [430, 556]; const CLINIC = [566, 300]; const SCHOOL = [652, 204]; const CAFE = [516, 112];
  const toFern = leg(540, 575, DEPOT, [300, 592], FERN);
  const after = (m) => [leg(m, m + 30, CLINIC, [600, 250], SCHOOL), leg(m + 45, m + 75, SCHOOL, [600, 140], CAFE)];
  const PLANS = {
    planned: [toFern, leg(595, 645, FERN, [553, 506], [553, 420], [560, 340], CLINIC), ...after(655)],
    closed: [toFern, leg(595, 612, FERN, [553, 506], [553, 470]), leg(720, 740, [553, 470], [553, 420], [560, 340], CLINIC), ...after(750)],
    detour: [toFern, leg(595, 670, FERN, [330, 548], [234, 526], [234, 455], [262, 366], [410, 330], CLINIC), ...after(680)],
  };
  const TRUCKS = [
    { id: '12', driver: 'Rosa Lind', face: 'f5', room: 6000, stops: [
      { name: 'Fern Market', goods: 'Dry groceries', boxes: 9, kg: 1080, place: FERN }, { name: 'Eastgate Clinic', goods: 'Cold medicine', boxes: 6, kg: 240, place: CLINIC, by: 720 },
      { name: 'Harbour School', goods: 'Desks, heavy', boxes: 12, kg: 1900, place: SCHOOL, left: true }, { name: 'Pine Street Café', goods: 'Glasses, fragile', boxes: 5, kg: 310, place: CAFE }] },
    { id: '07', driver: 'Tomas Reyes', face: 'f2', room: 4000, legs: [leg(530, 585, DEPOT, [234, 526], [234, 455], [160, 380], [112, 322]), leg(600, 640, [112, 322], [80, 250], [118, 168]), leg(655, 690, [118, 168], [230, 130], [330, 172])], stops: [
      { name: 'Oakridge Gym', goods: 'Mats', boxes: 8, kg: 420, place: [112, 322] }, { name: 'Hilltop Library', goods: 'Books', boxes: 11, kg: 1310, place: [118, 168] }, { name: 'North Bakery', goods: 'Flour', boxes: 7, kg: 700, place: [330, 172] }] },
    { id: '21', driver: 'Ines Okafor', face: 'f4', room: 6000, legs: [leg(550, 604, DEPOT, [360, 640], [540, 618], [632, 598]), leg(622, 660, [632, 598], [700, 640], [806, 648]), leg(675, 705, [806, 648], [760, 540], [708, 482])], stops: [
      { name: 'Quay Kitchens', goods: 'Worktops', boxes: 10, kg: 2350, place: [632, 598] }, { name: 'Ferry Terminal', goods: 'Signs', boxes: 4, kg: 180, place: [806, 648] }, { name: 'Dockside Print', goods: 'Paper', boxes: 12, kg: 1640, place: [708, 482] }] },
  ];
  // The minute the truck reaches each stop: the end of the leg that ends there.
  const legsOf = (truck, plan) => (truck.id === '12' ? PLANS[plan || route] : truck.legs);
  const arrival = (truck, stop, plan) => legsOf(truck, plan).find((l) => String(l.points.at(-1)) === String(stop.place)).to;
  const planned = (truck, stop) => arrival(truck, stop, 'planned');
  const lateBy = (truck, stop) => arrival(truck, stop) - planned(truck, stop);
  const weight = (truck) => truck.stops.reduce((sum, stop) => sum + stop.kg, 0);

  let view = 'map';
  let route = 'closed';
  let time = NOW;
  let truck = TRUCKS[0];
  let loadOpen = false;
  let stopAt = -1; // -1 shows the whole load
  let told = new Set();
  let decided = false;

  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function along(points, share) {
    const lengths = points.slice(1).map((p, i) => distance(points[i], p));
    let left = lengths.reduce((a, b) => a + b, 0) * share;
    const done = [points[0]];
    for (let i = 0; i < lengths.length; i += 1) {
      if (left <= lengths[i]) {
        const t = lengths[i] ? left / lengths[i] : 0;
        const p = [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t];
        return { p, done: [...done, p] };
      }
      left -= lengths[i];
      done.push(points[i + 1]);
    }
    return { p: points.at(-1), done };
  }
  // Where a truck is at a given minute, and the road already behind it.
  function position(t, minute) {
    let behind = [];
    let p = legsOf(t)[0].points[0];
    for (const l of legsOf(t)) {
      if (minute <= l.from) break;
      const now = along(l.points, Math.min(1, (minute - l.from) / (l.to - l.from)));
      behind = [...behind, ...now.done];
      p = now.p;
    }
    return { p, behind };
  }
  const nextStop = (t, minute = time) => t.stops.find((stop) => arrival(t, stop) > minute);
  const stuck = (t) => t.id === '12' && route === 'closed' && time >= 612 && time < 720;
  const lateStops = () => TRUCKS.flatMap((t) => t.stops.filter((stop) => lateBy(t, stop) > 10).map((stop) => ({ t, stop, late: lateBy(t, stop) })));

  /* ---------- the map ---------- */

  const line = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const label = (x, y, text, className = '') => { const t = svg('text', { x, y, class: `m-label ${className}` }); t.textContent = text; return t; };
  const ROADS = ['M0 640L180 600L420 560L640 596L860 660', 'M234 700L234 526L234 455L262 366L330 172L360 0', 'M553 700V420L560 340L566 300L652 204L690 0', 'M0 330L112 322L262 366L410 330L566 300L720 310', 'M80 250L118 168L330 172L516 112L640 60', 'M430 556L553 506L708 482'];
  function land() {
    const g = svg('g', {});
    const tile = svg('pattern', { id: 'fr-blocks', width: 46, height: 34, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-14)' }, svg('rect', { x: 3, y: 3, width: 40, height: 28, rx: 3, class: 'm-block' }));
    g.append(svg('defs', {}, tile), svg('rect', { width: 1000, height: 700, class: 'm-land' }), svg('rect', { width: 1000, height: 700, fill: 'url(#fr-blocks)' }),
      ...['M300 210C360 180 470 190 480 250S400 320 340 300 260 240 300 210Z', 'M20 520c50-30 130-20 140 20s-60 60-110 50-70-50-30-70Z', 'M590 40c40-20 90 0 88 40s-60 50-92 30-30-55 4-70Z'].map((d) => svg('path', { d, class: 'm-park' })),
      svg('path', { d: 'M720 0C690 90 760 160 735 250S800 360 790 440 860 560 850 700H1000V0Z', class: 'm-water' }),
      svg('path', { d: 'M790 392C640 360 560 450 430 430S180 500-10 480', class: 'm-river' }),
      ...ROADS.map((d) => svg('path', { d, class: 'm-road-edge' })), ...ROADS.map((d) => svg('path', { d, class: 'm-road' })),
      label(360, 256, 'City Park', 'green'), label(874, 300, 'The Bay', 'blue'), label(330, 476, 'Mill River', 'blue'), label(120, 236, 'Hilltop'), label(622, 262, 'Eastgate'), label(610, 660, 'Old Quay'), label(420, 66, 'Northside'));
    return g;
  }
  const LAND = land();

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
    const all = legsOf(truck).flatMap((l) => l.points);
    TRUCKS.filter((t) => t !== truck).forEach((t) => picture.append(svg('polyline', { points: line(legsOf(t).flatMap((l) => l.points)), class: 'm-other' })));
    picture.append(svg('polyline', { points: line(all), class: 'm-ahead' }), svg('polyline', { points: line(position(truck, time).behind.length ? position(truck, time).behind : [DEPOT, DEPOT]), class: 'm-behind' }));
    const bridge = svg('g', { class: `m-bridge${route === 'detour' ? ' calm' : ''}`, transform: 'translate(553 420)' }, svg('circle', { r: 15 }), svg('path', { d: 'M-6-6L6 6M6-6L-6 6' }));
    if (time < 720) picture.append(bridge);
    picture.append(svg('rect', { x: DEPOT[0] - 9, y: DEPOT[1] - 9, width: 18, height: 18, rx: 4, class: 'm-depot' }));
    truck.stops.forEach((stop, i) => {
      const on = stopAt === i;
      const done = arrival(truck, stop) <= time;
      const late = !done && lateBy(truck, stop) > 10;
      const g = svg('g', { class: `m-stop${done ? ' done' : ''}${late ? ' late' : ''}${on ? ' on' : ''}`, transform: `translate(${stop.place[0]} ${stop.place[1]})` }, svg('circle', { r: on ? 15 : 11 }));
      const n = svg('text', { y: 5 }); n.textContent = String(i + 1); g.append(n);
      picture.append(g, label(stop.place[0] + (stop.left ? -20 : 28), stop.place[1] + 5, stop.name, `stop${stop.left ? ' left' : ''}`));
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
  function loadPicture(t, small) {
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
      if (arrival(t, stop) <= time) return;
      for (let n = 0; n < stop.boxes; n += 1) boxes.push({ x: .15 + slot * 1.34, y: .08 + (n % 4) * .77, z: Math.floor(n / 4) * .7, i });
    });
    boxes.sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z).forEach((b) => g.append(k.box(b.x, b.y, b.z, bw, bd, bt, stopAt === -1 ? 'crate' : b.i === stopAt ? 'crate on' : 'crate off')));
    g.append(k.line('l-shell front', [0, 3.2, 2.7], [length, 3.2, 2.7], [length, 0, 2.7]), k.line('l-shell front', [length, 3.2, 0], [length, 3.2, 2.7]), wheel(-.95), wheel(length - 1.7), wheel(length - .75));
    const right = (length * .866 + 1) * 30;
    return svg('svg', { viewBox: `-150 -100 ${(150 + right).toFixed(0)} ${(length * 15 + 175).toFixed(0)}`, class: `l-truck${small ? ' small' : ''}`, 'aria-hidden': 'true' }, g);
  }

  function truckCard() {
    const total = weight(truck);
    const left = truck.stops.filter((stop) => arrival(truck, stop) > time);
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
      const b = key(button(String(i + 1), () => { stopAt = i; update(`stop-${i}`, `${x.name}: ${count(x.boxes, 'box', 'boxes')}, ${x.goods.toLowerCase()}`); }, arrival(truck, x) <= time ? 'done' : ''), `stop-${i}`);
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
    if (route === 'detour') return h('section', 'fr-card fr-alert done', h('p', 'fr-flag', icon('check'), 'Rerouted by West Bridge'), el('p', '', `The medicine arrives at ${clock(arrival(TRUCKS[0], clinic))}, before it warms up. Three customers have the new times.`),
      key(button('Undo', () => { route = 'closed'; decided = false; told = new Set(); update('accept', 'Back to the closed bridge.'); }, 'link'), 'undo'));
    const waits = arrival(TRUCKS[0], clinic, 'closed');
    const around = arrival(TRUCKS[0], clinic, 'detour');
    if (decided) return h('section', 'fr-card fr-alert', h('p', 'fr-flag bad', icon('alert'), 'Truck 12 will wait'), el('p', '', `Cold medicine reaches the clinic at ${clock(waits)}, ${spell(waits - clinic.by)} too late.`), key(button('Go around after all', () => decide(true)), 'again'));
    const row = (name, minute, bad) => h('div', bad ? 'bad' : '', el('span', '', name), el('strong', '', clock(minute)));
    return h('section', 'fr-card fr-alert', h('p', 'fr-flag bad', icon('alert'), 'Mill Bridge is closed until noon'), el('p', '', 'Truck 12 has cold medicine for Eastgate Clinic. It has to be there by noon.'),
      h('div', 'fr-compare', row('Wait', waits, true), row('Go around', around)), h('div', 'fr-actions', key(button('Go around, tell 3 customers', () => decide(true)), 'accept'), key(button('Wait', () => decide(false), 'btn quiet'), 'wait')));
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
    $('fr-right')?.replaceChildren(alertCard());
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
      const state = at <= time ? el('span', 'tag good', 'Delivered') : by > 10 ? el('span', `tag ${stop.by && at > stop.by ? 'bad' : 'warn'}`, `${spell(by)} late`) : el('span', 'tag', 'On time');
      b.append(el('time', '', clock(at)), h('span', 'fr-name', el('strong', '', stop.name), el('small', '', `${stop.boxes} boxes, ${stop.goods.toLowerCase()}`)), h('span', 'fr-by', el('i', `face ${t.face}`, t.driver[0]), `Truck ${t.id}`), state, el('span', 'fr-told', told.has(stop.name) ? 'Customer told' : ''));
      return h('li', '', b);
    }));
    return h('div', 'app-view', h('div', 'row-top', h('div', '', el('h2', '', late.length ? `${count(late.length, 'delivery', 'deliveries')} running late` : 'Everything is on time'), el('p', 'calm', `${rows.filter((r) => r.at <= time).length} of ${rows.length} delivered at ${clock(time)}`)), waiting.length ? tell : null), h('section', 'tile-in fr-list', table));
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

  /* ---------- all of it ---------- */

  function render() {
    const late = lateStops().filter((x) => x.stop.by && arrival(x.t, x.stop) > x.stop.by).length;
    nav($('fr-nav'), [{ id: 'map', label: 'Map', icon: 'map', badge: route === 'closed' && !decided ? 1 : 0, hot: true }, { id: 'stops', label: 'Deliveries', icon: 'orders', badge: late, hot: true }, { id: 'yard', label: 'Yard', icon: 'yard' }], view, (id) => { view = id; update(); });
    root.dataset.view = view;
    if (view === 'map') {
      $('fr-view').replaceChildren(h('div', 'fr-map', Object.assign(el('div', 'fr-canvas'), { id: 'fr-map' }), Object.assign(el('div', 'fr-left'), { id: 'fr-left' }), Object.assign(el('div', 'fr-right'), { id: 'fr-right' }), scrubber()));
      map(); cards();
    } else $('fr-view').replaceChildren(view === 'stops' ? stops() : yardView());
  }
  const update = updater(root, render);
  let width = 0;
  new ResizeObserver(() => { if (view === 'map' && root.clientWidth !== width) { width = root.clientWidth; map(); } }).observe(root);
  render();
})();
