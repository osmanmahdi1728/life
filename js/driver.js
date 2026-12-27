// The driver's screen: pick two places, follow the turns, report a closed road, hand over the boxes.
// It finds its own routes on the shared city map, so the dispatcher sees the same distance and arrival time.
function Driver(api) {
  const { el, button } = Kit;
  const { h, svg, icon, count, key, updater, still } = App;
  const { places } = api; // { id, name, node }
  const ARROWS = { left: 'M17 21V12a4 4 0 0 0-4-4H4M9 3L4 8l5 5', right: 'M7 21V12a4 4 0 0 1 4-4h9M15 3l5 5-5 5', straight: 'M12 21V4M6 10l6-6 6 6', start: 'M12 21V4M6 10l6-6 6 6', arrive: 'M12 21c5-5.5 7-8.5 7-11.5a7 7 0 1 0-14 0c0 3 2 6 7 11.5zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' };
  const place = (id) => places.find((p) => p.id === id);
  const far = (units) => { const m = units * City.KM * 1000; return m >= 950 ? `${(m / 1000).toFixed(1)} km` : m < 40 ? 'Now' : `${Math.max(50, Math.round(m / 50) * 50)} m`; };

  let from = 'fern';
  let to = 'clinic';
  let mode = 'plan'; // plan, drive, deliver, done
  let trip = null;
  let gone = 0; // distance driven, in map units
  let playing = false;
  let voice = false;
  let allSteps = false;
  let leaves = 0;
  let boxes = 0;
  let taker = '';
  let host; let stage; let canvas; let scene; let panel; let frame = 0; let last = 0; let tween = 0; let spoken = -1;

  const plan = () => { trip = from === to ? null : City.route(place(from).node, place(to).node, api.closed()); gone = 0; spoken = -1; leaves = api.leaves(from, to); };
  const next = () => trip.steps.find((s) => s.at > gone + .5) || trip.steps.at(-1);
  const minutesLeft = () => Math.max(1, Math.round(trip.minutes * (1 - gone / trip.length)));
  const words = (s) => ({ start: `Start on ${s.street}`, left: `Turn left on ${s.street}`, right: `Turn right on ${s.street}`, straight: `Cross ${s.street}`, arrive: `Arrive at ${place(to)?.name}` })[s.turn];
  const arrow = (turn, className = '') => svg('svg', { viewBox: '0 0 24 24', class: `dr-arrow ${className}`, 'aria-hidden': 'true' }, svg('path', { d: ARROWS[turn] }));
  function speak(text) { if (!voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-CA'; speechSynthesis.speak(u); }

  /* ---------- the picture ---------- */

  const mix = (a, b, t) => a + (b - a) * t;
  function camera() {
    const truck = truckAt();
    const pts = trip ? trip.points : [[place(from).node.x, place(from).node.y], [place(to).node.x, place(to).node.y]];
    const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
    const box = canvas.getBoundingClientRect();
    // On a wide screen the card covers the left side, so the route sits in the space that is left.
    const cover = box.width > 700 ? 390 : 0;
    const S = box.height * 1.1;
    const high = Math.max((Math.max(...ys) - Math.min(...ys) + 40) * (S / (box.height - 130)), (Math.max(...xs) - Math.min(...xs) + 50) * (S / (box.width - cover - 60)), 190);
    const flat = { x: (Math.max(...xs) + Math.min(...xs)) / 2 - (cover / 2) * (high / S), y: (Math.max(...ys) + Math.min(...ys)) / 2, turn: 0, tilt: Math.PI / 2, high, back: 0 };
    if (!tween) return { view: flat, truck };
    const t = tween * tween * (3 - 2 * tween);
    const side = box.width > 700 ? 4 : 0;
    const drive = { x: truck.x - Math.cos(truck.turn) * side, y: truck.y - Math.sin(truck.turn) * side, turn: truck.turn, tilt: .64, high: 25, back: 27 };
    const turn = Math.atan2(Math.sin(drive.turn), Math.cos(drive.turn));
    return { view: { x: mix(flat.x, drive.x, t), y: mix(flat.y, drive.y, t), turn: turn * t, tilt: mix(flat.tilt, drive.tilt, t), high: Math.exp(mix(Math.log(flat.high), Math.log(drive.high), t)), back: drive.back * t }, truck };
  }
  function truckAt() {
    if (!trip) return { x: place(from).node.x, y: place(from).node.y, turn: 0 };
    const p = City.along(trip, gone); const a = City.along(trip, gone - 3); const b = City.along(trip, gone + 4);
    return { x: p.x, y: p.y, turn: Math.atan2(b.x - a.x, -(b.y - a.y)) };
  }
  function paint() {
    if (!canvas?.isConnected) return;
    const { view, truck } = camera();
    const ends = [from, to];
    const pins = places.map((p) => ({ id: p.id, name: p.name, x: p.node.x, y: p.node.y, big: p.id === to, quiet: !ends.includes(p.id) && canvas.clientWidth < 620 }));
    scene.draw(view, { route: trip, done: gone, closed: api.closed(), pins, truck, flatness: 1 - tween });
    canvas.pins = pins;
  }
  function tick(now) {
    if (!canvas?.isConnected) { frame = 0; playing = false; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const goal = mode === 'drive' || mode === 'deliver' ? 1 : 0;
    if (tween !== goal) tween = still.matches ? goal : Math.max(0, Math.min(1, tween + Math.sign(goal - tween) * dt * 1.1));
    if (playing && mode === 'drive' && tween > .6) {
      const step = next();
      const slow = Math.max(.4, Math.min(1, (step.at - gone) / 14, (gone + 6) / 14));
      gone = Math.min(trip.length, gone + 14 * slow * dt);
      if (gone >= trip.length) arrive(); else banner();
    }
    paint();
    frame = playing || tween !== goal ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  /* ---------- driving ---------- */

  function start() {
    mode = 'drive'; gone = 0; playing = !still.matches; spoken = -1; api.start(from, to);
    update('pause', `Driving to ${place(to).name}. ${words(trip.steps[1])} in ${far(trip.steps[1].at)}.`); wake(); speak(`${words(trip.steps[0])}. ${words(trip.steps[1])} in ${far(trip.steps[1].at)}`);
  }
  function skip() {
    const s = next(); gone = Math.min(trip.length, s.at + .6);
    if (gone >= trip.length - .5) { arrive(); return; }
    update('skip', `${words(next())} in ${far(next().at - gone)}`); wake(); paint();
  }
  function arrive() {
    gone = trip.length; playing = false;
    const stop = api.stopAt(to);
    mode = stop ? 'deliver' : 'done'; boxes = stop ? stop.boxes : 0;
    speak(`You have arrived at ${place(to).name}`);
    update(stop ? 'by' : 'again', `You’ve arrived at ${place(to).name}.`); wake();
  }
  // Closes the next road and finds a way around it from the corner before.
  function report() {
    const k = City.along(trip, gone).k;
    const ahead = trip.path[k] || trip.path[k - 1];
    const now = trip.path[k - 1];
    const closed = new Set([...api.closed(), ahead.id]);
    const rest = City.route(now.b, place(to).node, closed, now.way);
    if (!rest || ahead === now) { Kit.say('There is no other road from here.'); return; }
    const before = leaves + trip.minutes;
    const path = [...trip.path.slice(0, k), ...rest.path];
    api.report(ahead);
    trip = City.join(trip.from, path);
    const late = Math.round(leaves + trip.minutes - before);
    update('report', `${ahead.street} is reported closed. New route, ${late > 0 ? `${late} min later` : 'same arrival'}.`); wake(); paint();
    speak('New route');
  }

  /* ---------- the cards ---------- */

  function picker(id, label, value, set) {
    const select = key(el('select'), id); select.id = `dr-${id}`;
    places.forEach((p) => { const o = el('option', '', p.name); o.value = p.id; select.append(o); });
    select.value = value;
    select.addEventListener('change', () => { set(select.value); plan(); update(id, trip ? `${trip.minutes} min, ${trip.km.toFixed(1)} km` : 'Pick two different places'); wake(); paint(); });
    const name = el('label', '', label); name.htmlFor = select.id;
    return h('div', 'dr-field', name, select);
  }
  function planCard() {
    const swap = key(button('', () => { [from, to] = [to, from]; plan(); update('swap', `${place(from).name} to ${place(to).name}`); paint(); }, 'dr-icon'), 'swap');
    swap.append(svg('svg', { viewBox: '0 0 24 24', class: 'ico', 'aria-hidden': 'true' }, svg('path', { d: 'M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4' }))); swap.setAttribute('aria-label', 'Swap the two places');
    const card = h('section', 'fr-card dr-plan', h('div', 'dr-pick', h('div', 'dr-fields', picker('from', 'From', from, (v) => { from = v; }), picker('to', 'To', to, (v) => { to = v; })), swap));
    if (!trip) { card.append(el('p', 'calm', from === to ? 'Pick two different places.' : 'No open road goes there.')); return card; }
    const direct = City.route(place(from).node, place(to).node);
    const shut = direct && direct.path.find((e) => api.closed().has(e.id));
    const steps = trip.steps; const shown = allSteps ? steps : steps.slice(0, 3);
    card.append(h('div', 'dr-sum', el('strong', '', `${trip.minutes} min`), el('span', '', `${trip.km.toFixed(1)} km`), el('span', '', `Arrives ${api.clock(leaves + trip.minutes)}`)),
      shut ? h('p', 'dr-shut', icon('alert'), `${shut.bridge || shut.street} is closed, so this goes around.`) : null,
      h('ol', 'dr-steps', ...shown.map((s, i) => h('li', '', arrow(s.turn), el('span', '', words(s)), i < steps.length - 1 ? el('small', '', far(steps[i + 1].at - s.at)) : ''))),
      steps.length > 3 ? key(button(allSteps ? 'Show fewer turns' : `Show all ${steps.length - 1} turns`, () => { allSteps = !allSteps; update('more'); }, 'link'), 'more') : null,
      key(button('Start driving', start), 'start'));
    return card;
  }
  let bannerNodes = null;
  function driveCards() {
    const big = arrow('straight', 'big'); const dist = el('strong', ''); const street = el('span', ''); const then = el('p', 'dr-then');
    const top = h('section', 'dr-turn', big, h('div', '', dist, street), then);
    const eta = el('strong', ''); const left = el('span', ''); const km = el('span', '');
    const pause = key(button(playing ? 'Pause' : 'Drive', () => { playing = !playing; if (still.matches) { skip(); playing = false; return; } update('pause', playing ? 'Driving' : 'Paused'); wake(); }, 'btn'), 'pause');
    const sound = key(button(voice ? 'Turn voice off' : 'Turn voice on', () => { voice = !voice; if (!voice) window.speechSynthesis?.cancel(); update('voice', voice ? 'Turns are read out loud' : 'Voice is off'); if (voice) speak(`${words(next())} in ${far(next().at - gone)}`); }, 'btn quiet'), 'voice');
    const bar = h('section', 'fr-card dr-bar', h('div', 'dr-eta', eta, left, km), h('div', 'dr-acts', pause, key(button('Skip to next turn', skip, 'btn quiet'), 'skip'), key(button('Report road closed', report, 'btn quiet'), 'report'), sound), key(button('End trip', () => { mode = 'plan'; playing = false; plan(); update('start', 'Trip ended'); wake(); }, 'link'), 'end'));
    bannerNodes = { big, dist, street, then, eta, left, km };
    return [top, bar];
  }
  function banner() {
    if (!bannerNodes) return;
    const s = next(); const n = trip.steps[trip.steps.indexOf(s) + 1]; const b = bannerNodes;
    b.big.firstChild.setAttribute('d', ARROWS[s.turn]);
    b.dist.textContent = far(s.at - gone); b.street.textContent = s.turn === 'arrive' ? place(to).name : s.street;
    b.then.hidden = !n || n.at - s.at > 40;
    if (n) b.then.replaceChildren('Then', arrow(n.turn));
    b.eta.textContent = api.clock(leaves + trip.minutes); b.left.textContent = `${minutesLeft()} min`; b.km.textContent = `${((trip.length - gone) * City.KM).toFixed(1)} km`;
    const k = trip.steps.indexOf(s);
    if (k !== spoken && (s.at - gone) < 26) { spoken = k; const text = s.turn === 'arrive' ? words(s) : `${words(s)} in ${far(s.at - gone)}`; Kit.say(text); speak(text); }
  }
  function deliverCard() {
    const stop = api.stopAt(to);
    const less = key(button('−', () => { boxes = Math.max(0, boxes - 1); update('less', `${boxes} of ${stop.boxes} boxes`); }, 'dr-icon'), 'less'); less.setAttribute('aria-label', 'One box fewer');
    const more = key(button('+', () => { boxes = Math.min(stop.boxes, boxes + 1); update('more-box', `${boxes} of ${stop.boxes} boxes`); }, 'dr-icon'), 'more-box'); more.setAttribute('aria-label', 'One box more');
    const input = key(el('input'), 'by'); Object.assign(input, { type: 'text', id: 'dr-by', autocomplete: 'off', maxLength: 40, value: taker });
    input.addEventListener('input', () => { taker = input.value; });
    const name = el('label', '', 'Received by'); name.htmlFor = 'dr-by';
    const error = el('p', 'dr-error'); error.id = 'dr-error'; error.hidden = true;
    const send = h('form', 'dr-form', h('div', 'dr-boxes', less, h('p', '', el('strong', '', `${boxes} of ${stop.boxes}`), ' boxes'), more), h('div', 'dr-field', name, input, error), (() => { const b = key(button('Finish delivery', () => {}), 'finish'); b.type = 'submit'; return b; })());
    send.noValidate = true;
    send.addEventListener('submit', (event) => {
      event.preventDefault();
      if (input.value.trim().length < 2) { error.textContent = 'Enter the name of the person who took it.'; error.hidden = false; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'dr-error'); input.focus(); return; }
      api.deliver(to, input.value.trim(), boxes, Math.round(leaves + trip.minutes)); taker = ''; mode = 'done'; update('again', `Delivered to ${place(to).name}.`); wake();
    });
    return h('section', 'fr-card dr-plan', el('h2', '', stop.name), api.picture(stop), el('p', 'calm', stop.goods), send);
  }
  function doneCard() {
    const got = api.signed(to); const onward = api.nextAfter(to);
    const again = onward ? key(button(`Drive to ${onward.name}`, () => { from = to; to = onward.id; mode = 'plan'; plan(); start(); }), 'again') : key(button('Plan another trip', () => { from = to; to = places.find((p) => p.id !== from).id; mode = 'plan'; plan(); update('to', 'Pick where to go'); wake(); }), 'again');
    return h('section', 'fr-card dr-plan', h('p', 'fr-flag', icon('check'), got ? `Delivered to ${place(to).name}` : `You’re at ${place(to).name}`), got ? h('dl', 'fr-facts', ...[['Time', api.clock(got.at)], ['Received by', got.by], ['Boxes', got.boxes < got.of ? `${got.boxes} of ${got.of}, ${count(got.of - got.boxes, 'box', 'boxes')} missing` : `All ${got.of}`]].map(([a, b]) => h('div', '', el('dt', '', a), el('dd', '', b)))) : null, again, onward ? button('Plan another trip', () => { from = to; to = onward.id; mode = 'plan'; plan(); update('to'); wake(); }, 'btn quiet') : null);
  }
  function render() {
    stage.dataset.mode = mode; bannerNodes = null;
    panel.replaceChildren(...(mode === 'drive' ? driveCards() : [{ plan: planCard, deliver: deliverCard, done: doneCard }[mode]()]));
    if (mode === 'drive') banner();
  }
  const update = (focus, message) => updater(host, render)(focus, message);

  function mount(node) {
    host = node; playing = false; tween = mode === 'drive' || mode === 'deliver' ? 1 : 0; frame = 0;
    canvas = el('canvas', 'dr-canvas'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Map of the route. The same directions are written beside it.');
    panel = el('div', 'dr-panel'); stage = h('div', 'dr', canvas, panel);
    host.replaceChildren(stage); scene = City.scene(canvas);
    if (mode === 'plan' || !trip) plan();
    render();
    canvas.addEventListener('click', (event) => {
      if (mode !== 'plan') return;
      const box = canvas.getBoundingClientRect(); const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      const hit = (canvas.pins || []).map((p) => ({ p, d: Math.hypot(p.sx - x, p.sy - y) })).sort((a, b) => a.d - b.d)[0];
      if (hit && hit.d < 30 && hit.p.id !== from) { to = hit.p.id; plan(); update('to', `To ${place(to).name}, ${trip?.minutes} min`); paint(); }
    });
    new ResizeObserver(() => { if (canvas.isConnected) { scene.size(); paint(); } }).observe(canvas);
    document.fonts?.ready.then(paint);
  }
  return { mount, go(a, b) { from = a; to = b; mode = 'plan'; playing = false; tween = 0; plan(); }, stop() { playing = false; window.speechSynthesis?.cancel(); }, get driving() { return mode === 'drive'; } };
}
