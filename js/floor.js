// A home drawn from above, in metres. Put your own furniture in it and see if it fits: walls, doors, other pieces,
// and whether it gets through the front door at all.
const Floor = (() => {
  const { el, button } = Kit;
  const { h, svg, key } = App;
  const U = 60; // one metre
  // rooms are [name, x, y, width, depth]; doors are [x, y, direction of the wall, width]. The last door is the front door.
  const PLANS = {
    linden: { w: 9, d: 7.4, rooms: [['Living room', 0, 0, 5.2, 4.4], ['Kitchen', 5.2, 0, 3.8, 4.4], ['Hall', 0, 4.4, 3, 3], ['Bedroom', 3, 4.4, 3.4, 3], ['Bath', 6.4, 4.4, 2.6, 3]], doors: [[1, 4.4, 'h', .9], [5.2, 1.6, 'v', .9], [3.6, 4.4, 'h', .8], [7, 4.4, 'h', .8], [0, 5.4, 'v', .95]] },
    ferry: { w: 8.4, d: 6.6, rooms: [['Living room', 0, 0, 4.4, 3.8], ['Kitchen', 4.4, 0, 4, 2.8], ['Bedroom', 4.4, 2.8, 4, 3.8], ['Hall', 0, 3.8, 2.6, 2.8], ['Bath', 2.6, 3.8, 1.8, 2.8]], doors: [[.8, 3.8, 'h', .9], [4.4, .9, 'v', .9], [4.4, 2.92, 'v', .8], [2.6, 4.8, 'v', .8], [0, 5, 'v', .9]] },
    mason: { w: 10, d: 5, rooms: [['Living room', 0, 0, 4.4, 5], ['Kitchen', 4.4, 0, 3, 2.6], ['Bath', 4.4, 2.6, 1.6, 2.4], ['Hall', 6, 2.6, 1.4, 2.4], ['Bedroom', 7.4, 0, 2.6, 5]], doors: [[4.4, .8, 'v', .85], [6.2, 2.6, 'h', .85], [7.4, 3.2, 'v', .8], [6, 3.2, 'v', .75], [6.25, 5, 'h', .9]] },
    quay: { w: 9.6, d: 6, rooms: [['Living room', 0, 0, 5, 6], ['Kitchen', 5, 0, 4.6, 2.2], ['Hall', 5, 2.2, 1.4, 3.8], ['Bath', 6.4, 2.2, 3.2, 1.4], ['Bedroom', 6.4, 3.6, 3.2, 2.4]], doors: [[5, .6, 'v', .9], [5, 3, 'v', .9], [6.4, 2.45, 'v', .8], [6.4, 4.2, 'v', .8], [5.2, 6, 'h', .9]] },
    orchard: { w: 11, d: 7, rooms: [['Living room', 0, 0, 6.4, 4.6], ['Kitchen', 6.4, 0, 4.6, 3.4], ['Bedroom', 6.4, 3.4, 4.6, 3.6], ['Hall', 0, 4.6, 4, 2.4], ['Bath', 4, 4.6, 2.4, 2.4]], doors: [[6.4, 1, 'v', 1], [1.4, 4.6, 'h', 1], [4, 5.2, 'v', .8], [6.4, 3.55, 'v', .9], [0, 5.3, 'v', 1]] },
    chapel: { w: 9, d: 5.4, rooms: [['Living room', 0, 0, 4, 5.4], ['Kitchen', 4, 0, 2.6, 2.6], ['Hall', 4, 2.6, 1.2, 2.8], ['Bath', 5.2, 2.6, 1.4, 2.8], ['Bedroom', 6.6, 0, 2.4, 5.4]], doors: [[4, .8, 'v', .8], [4, 3.4, 'v', .8], [5.2, 3.4, 'v', .7], [6.6, .9, 'v', .8], [4.12, 5.4, 'h', .9]] },
  };
  // width, depth, height
  const THINGS = { sofa: ['Sofa', 2.4, .95, .85], bed: ['Bed', 1.6, 2, .45], table: ['Table', 1.8, .9, .75], desk: ['Desk', 1.4, .7, .74], shelf: ['Bookshelf', 1.2, .4, 1.9], dog: ['Dog bed', 1, .8, .2] };
  const placed = Object.fromEntries(Object.keys(PLANS).map((id) => [id, [{ kind: 'sofa', x: .3, y: PLANS[id].rooms[0][4] - 1.05, turn: false, w: 2.4 }]]));
  const metres = (n) => (n < 1 ? `${Math.round(n * 100)} cm` : `${n.toFixed(1)} m`);
  const size = (t) => { const d = THINGS[t.kind][2]; return t.turn ? { w: d, d: t.w } : { w: t.w, d }; };
  const box = (t) => { const s = size(t); return { x: t.x, y: t.y, r: t.x + s.w, b: t.y + s.d }; };
  const hit = (a, b) => a.x < b.r - .01 && b.x < a.r - .01 && a.y < b.b - .01 && b.y < a.b - .01;

  function check(id, t) {
    const plan = PLANS[id]; const me = box(t); const name = THINGS[t.kind][0].toLowerCase();
    const room = plan.rooms.find(([, x, y, w, d]) => me.x >= x + .04 && me.y >= y + .04 && me.r <= x + w - .04 && me.b <= y + d - .04);
    if (!room) return { ok: false, text: `The ${name} goes through a wall here.` };
    const other = placed[id].find((o) => o !== t && hit(me, box(o)));
    if (other) return { ok: false, text: `The ${name} is on top of the ${THINGS[other.kind][0].toLowerCase()}.` };
    const door = plan.doors.find(([x, y, way, w]) => hit(me, way === 'h' ? { x, y: y - .6, r: x + w, b: y + .6 } : { x: x - .6, y, r: x + .6, b: y + w }));
    if (door) return { ok: false, text: `The ${name} blocks a door.` };
    // It's carried on its side, so the smaller of depth and height has to pass every door on the way.
    const [, x, y, w, d] = room; const thin = Math.min(THINGS[t.kind][2], THINGS[t.kind][3]);
    const ways = plan.doors.filter(([a, b, way]) => (way === 'h' ? (Math.abs(b - y) < .01 || Math.abs(b - y - d) < .01) && a >= x && a <= x + w : (Math.abs(a - x) < .01 || Math.abs(a - x - w) < .01) && b >= y && b <= y + d));
    const widest = Math.min(plan.doors.at(-1)[3], Math.max(...ways.map((o) => o[3])));
    if (thin > widest - .02) return { ok: false, text: `It fits the ${room[0].toLowerCase()}, but not through the ${metres(widest)} door.` };
    const free = Math.max(me.x - x, x + w - me.r, me.y - y, y + d - me.b);
    return { ok: true, text: `It fits, with ${metres(free)} free beside it, and it goes through the ${metres(widest)} door.` };
  }

  // Draws the plan and everything around it. `say` is called with the result when a piece has moved.
  function view(id, redraw) {
    const plan = PLANS[id]; const things = placed[id];
    view.on = things.includes(view.on) ? view.on : things[0] || null;
    const g = svg('g', {});
    plan.rooms.forEach(([name, x, y, w, d]) => { const t = svg('text', { x: (x + w / 2) * U, y: (y + .42) * U }); t.textContent = name; g.append(svg('rect', { x: x * U, y: y * U, width: w * U, height: d * U, class: 'fl-room' }), t); });
    plan.doors.forEach(([x, y, way, w], i) => { const [dx, dy] = way === 'h' ? [w, 0] : [0, w]; g.append(svg('line', { x1: x * U, y1: y * U, x2: (x + dx) * U, y2: (y + dy) * U, class: `fl-door${i === plan.doors.length - 1 ? ' front' : ''}` })); });
    const result = el('p', 'fl-result'); result.setAttribute('aria-live', 'polite');
    const show = () => { if (!view.on) { result.textContent = 'Add a piece of furniture.'; result.className = 'fl-result'; return; } const c = check(id, view.on); result.textContent = c.text; result.className = `fl-result ${c.ok ? 'ok' : 'bad'}`; };
    const nodes = things.map((t, i) => {
      const s = size(t); const node = key(svg('g', { class: 'fl-thing', tabindex: '0', role: 'button', 'aria-label': `${THINGS[t.kind][0]}, ${metres(t.w)} wide. Arrow keys move it, R turns it.` }), `th-${i}`);
      const label = svg('text', { x: (s.w / 2) * U, y: (s.d / 2) * U + 5 }); label.textContent = THINGS[t.kind][0];
      if (t.turn && s.w < 1.1) label.setAttribute('transform', `rotate(-90 ${(s.w / 2) * U} ${(s.d / 2) * U})`);
      node.append(svg('rect', { width: s.w * U, height: s.d * U, rx: 7 }), label);
      const move = (x, y) => { t.x = Math.max(-.2, Math.min(plan.w - s.w + .2, Math.round(x * 20) / 20)); t.y = Math.max(-.2, Math.min(plan.d - s.d + .2, Math.round(y * 20) / 20)); paint(); };
      const paint = () => { node.setAttribute('transform', `translate(${t.x * U} ${t.y * U})`); nodes.forEach((n, k) => { n.classList.toggle('bad', !check(id, things[k]).ok); n.classList.toggle('on', things[k] === view.on); }); show(); };
      node.paint = paint;
      node.addEventListener('pointerdown', (event) => {
        const map = node.ownerSVGElement.getScreenCTM().inverse(); const at = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(map);
        const from = at(event); const start = [t.x, t.y]; const fresh = view.on !== t; view.on = t; node.setPointerCapture(event.pointerId); node.classList.add('held'); paint();
        const drag = (e) => { const p = at(e); move(start[0] + (p.x - from.x) / U, start[1] + (p.y - from.y) / U); };
        const drop = () => { node.classList.remove('held'); node.removeEventListener('pointermove', drag); if (fresh) redraw(`th-${i}`); };
        node.addEventListener('pointermove', drag); node.addEventListener('pointerup', drop, { once: true }); node.addEventListener('pointercancel', drop, { once: true });
      });
      node.addEventListener('focus', () => { if (view.on !== t && node.matches(':focus-visible')) { view.on = t; redraw(`th-${i}`); } });
      node.addEventListener('keydown', (event) => {
        const by = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[event.key];
        if (by) { event.preventDefault(); move(t.x + by[0], t.y + by[1]); }
        if (event.key === 'r' || event.key === 'R') { t.turn = !t.turn; redraw(`th-${i}`, check(id, t).text); }
      });
      return node;
    });
    g.append(...nodes);
    const picture = svg('svg', { viewBox: `-12 -12 ${plan.w * U + 24} ${plan.d * U + 24}`, class: 'fl-plan', role: 'group', 'aria-label': 'Floor plan' }, g);
    nodes.forEach((n) => n.paint()); show();
    const add = h('div', 'fl-add', ...Object.entries(THINGS).map(([kind, [name, w]]) => key(button(name, () => {
      const t = { kind, x: plan.rooms[0][3] / 2 - w / 2, y: .7, turn: false, w }; things.push(t); view.on = t; redraw(`th-${things.length - 1}`, `${name} added. ${check(id, t).text}`);
    }, ''), `add-${kind}`)));
    add.setAttribute('role', 'group'); add.setAttribute('aria-label', 'Add furniture');
    const on = view.on; let tools = null;
    if (on) {
      const range = key(el('input'), 'fl-wide'); Object.assign(range, { type: 'range', min: 80, max: 320, step: 5, value: Math.round(on.w * 100), id: 'fl-wide' });
      const name = el('label', '', `${THINGS[on.kind][0]}, ${metres(on.w)} wide`); name.htmlFor = 'fl-wide';
      range.addEventListener('input', () => { on.w = range.value / 100; redraw('fl-wide'); });
      tools = h('div', 'fl-tools', name, range, h('div', '', key(button('Turn it', () => { on.turn = !on.turn; redraw('fl-turn', check(id, on).text); }, 'btn quiet'), 'fl-turn'), key(button('Remove it', () => { things.splice(things.indexOf(on), 1); view.on = null; redraw('add-sofa', 'Removed'); }, 'btn quiet'), 'fl-out')));
    }
    return { picture, result, add, tools };
  }
  return { view, check, placed, PLANS };
})();
