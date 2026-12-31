// An invented city with a real street network: 500 corners, named streets, one river and two bridges.
// The dispatcher's map and the driver's screen both use it, so a route, a distance and a time always agree.
const City = (() => {
  const { svg } = App;
  const STEP = 31;
  const COLS = 27;
  const ROWS = 22;
  const KM = 0.025; // one unit of the map
  const FAST = 34; // km per hour on a main road
  const SLOW = 22;
  const TURN = 0.3; // minutes lost at a turn

  const AVENUES = ['Alder', 'Birch', 'Cedar', 'Garrison', 'Dover', 'Elm', 'Foundry', 'West Bridge', 'Granary', 'Hazel', 'Iris', 'Juniper', 'Station', 'Kiln', 'Laurel', 'Maple', 'Nettle', 'Mill Bridge', 'Orchard', 'Pepper', 'Quarry', 'Eastgate', 'Rowan', 'Sailmaker', 'Tannery', 'Union', 'Pier'].map((n) => `${n} Avenue`);
  const STREETS = ['Aspen', 'Baker', 'Cooper', 'Pine', 'Drummond', 'Easton', 'Fuller', 'Hilltop', 'Glover', 'Hooper', 'Market', 'Ivory', 'Jasper', 'Keel', 'Lantern', 'Mason', 'Harbour', 'North Quay', 'Fern', 'Dock', 'Oak', 'Potter'].map((n) => `${n} Street`);
  const MAIN_COLS = [3, 7, 12, 17, 21];
  const MAIN_ROWS = [3, 7, 10, 16, 19];
  const BRIDGES = { 7: 'West Bridge', 17: 'Mill Bridge' };

  // A soft curve through a list of [position, value].
  const curve = (points) => (at) => {
    if (at <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i += 1) {
      const [a, va] = points[i - 1]; const [b, vb] = points[i];
      if (at <= b) { const t = (at - a) / (b - a); return va + (vb - va) * t * t * (3 - 2 * t); }
    }
    return points.at(-1)[1];
  };
  const river = curve([[-20, 480], [90, 488], [200, 470], [320, 438], [440, 428], [560, 426], [680, 404], [800, 392]]);
  const coast = curve([[-20, 722], [120, 742], [260, 738], [370, 780], [470, 800], [580, 842], [720, 852]]);
  const PARKS = [{ x: 372, y: 262, rx: 88, ry: 50, name: 'City Park' }, { x: 78, y: 548, rx: 52, ry: 32 }, { x: 632, y: 52, rx: 42, ry: 34 }];
  const inPark = (x, y, grow = 0) => PARKS.some((p) => ((x - p.x) / (p.rx + grow)) ** 2 + ((y - p.y) / (p.ry + grow)) ** 2 < 1);

  /* ---------- corners and roads ---------- */

  const nodes = [];
  for (let j = 0; j < ROWS; j += 1) {
    for (let i = 0; i < COLS; i += 1) {
      const bx = 18 + i * STEP; const by = 14 + j * STEP;
      const x = bx + 7 * Math.sin(by / 95) + 3 * Math.sin(bx / 60);
      let y = by + 7 * Math.sin(bx / 120);
      const side = y < river(x) ? -1 : 1;
      if (Math.abs(y - river(x)) < 19) y = river(x) + side * 19;
      nodes.push({ id: j * COLS + i, i, j, x, y, side, on: x < coast(y) - 9 && !inPark(x, y) });
    }
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= COLS || j >= ROWS ? null : nodes[j * COLS + i]);
  const MOVES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // north, east, south, west
  const edgeId = (a, b) => (a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`);
  const edges = [];
  const roads = new Map(nodes.map((n) => [n.id, []]));
  nodes.filter((n) => n.on).forEach((a) => {
    MOVES.forEach(([di, dj], way) => {
      const b = at(a.i + di, a.j + dj);
      if (!b || !b.on) return;
      const crossing = a.side !== b.side;
      const bridge = crossing && di === 0 ? BRIDGES[a.i] : null;
      if (crossing && !bridge) return;
      const main = di === 0 ? MAIN_COLS.includes(a.i) : MAIN_ROWS.includes(a.j);
      const edge = { id: edgeId(a, b), a, b, way, bridge, main, length: Math.hypot(a.x - b.x, a.y - b.y), street: di === 0 ? AVENUES[a.i] : STREETS[a.j] };
      roads.get(a.id).push(edge);
      if (way === 1 || way === 2) edges.push(edge);
    });
  });
  const minutes = (edge) => ((edge.length * KM) / (edge.main ? FAST : SLOW)) * 60;
  const nearest = ([x, y]) => nodes.filter((n) => n.on && roads.get(n.id).length > 1).reduce((best, n) => (Math.hypot(n.x - x, n.y - y) < Math.hypot(best.x - x, best.y - y) ? n : best));
  const bridge = (name) => edges.find((e) => e.bridge === name);

  /* ---------- the route finder ---------- */

  // The quickest way between two corners. A turn costs a little time, so it prefers fewer turns.
  // `closed` holds the ids of roads nobody can use. Returns null when there is no way through.
  function route(from, to, closed = new Set(), startWay = -1) {
    const best = new Map([[`${from.id}/${startWay}`, 0]]);
    const back = new Map();
    const open = [{ n: from, way: startWay, cost: 0 }];
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i += 1) if (open[i].cost < open[k].cost) k = i;
      const [now] = open.splice(k, 1);
      const here = `${now.n.id}/${now.way}`;
      if (now.cost > best.get(here)) continue;
      if (now.n === to) {
        const path = [];
        for (let key = here; back.has(key); key = back.get(key).key) path.unshift(back.get(key).edge);
        return describe(from, path, now.cost);
      }
      roads.get(now.n.id).forEach((edge) => {
        if (closed.has(edge.id) || (now.way !== -1 && edge.way === (now.way + 2) % 4)) return;
        const cost = now.cost + minutes(edge) + (now.way !== -1 && now.way !== edge.way ? TURN : 0);
        const key = `${edge.b.id}/${edge.way}`;
        if (cost >= (best.get(key) ?? Infinity)) return;
        best.set(key, cost); back.set(key, { key: here, edge });
        open.push({ n: edge.b, way: edge.way, cost });
      });
    }
    return null;
  }
  // Points, distances and turns for a list of roads.
  function describe(from, path, cost) {
    const points = [[from.x, from.y], ...path.map((e) => [e.b.x, e.b.y])];
    const marks = [0];
    path.forEach((e) => marks.push(marks.at(-1) + e.length));
    const steps = [];
    path.forEach((e, k) => {
      const before = path[k - 1];
      if (!before) steps.push({ at: 0, turn: 'start', street: e.street });
      else if (before.way !== e.way) steps.push({ at: marks[k], turn: (e.way - before.way + 4) % 4 === 1 ? 'right' : 'left', street: e.street });
      if (e.bridge) steps.push({ at: marks[k], turn: 'straight', street: e.bridge, bridge: true });
    });
    steps.push({ at: marks.at(-1), turn: 'arrive', street: '' });
    // A turn right onto a bridge is one instruction, so the bridge gives way to the turn.
    const clean = steps.filter((s, k) => !(s.bridge && steps[k - 1] && s.at - steps[k - 1].at < 1));
    return { from, to: path.at(-1)?.b || from, path, points, marks, steps: clean, length: marks.at(-1), km: marks.at(-1) * KM, minutes: Math.max(1, Math.round(cost)) };
  }
  // Puts a list of roads together again, after a change of route halfway.
  function join(from, path) {
    const cost = path.reduce((sum, e, k) => sum + minutes(e) + (k && path[k - 1].way !== e.way ? TURN : 0), 0);
    return describe(from, path, cost);
  }
  // The point a given distance along a route.
  function along(r, distance) {
    const d = Math.max(0, Math.min(r.length, distance));
    let k = r.marks.findIndex((m) => m >= d);
    if (k < 1) k = 1;
    if (r.points.length < 2) return { x: r.points[0][0], y: r.points[0][1], k: 0 };
    const t = (d - r.marks[k - 1]) / (r.marks[k] - r.marks[k - 1] || 1);
    const [a, b] = [r.points[k - 1], r.points[k]];
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, k };
  }

  /* ---------- the flat map ---------- */

  const samples = (fn, from, to, gap) => Array.from({ length: Math.floor((to - from) / gap) + 1 }, (_, k) => [from + k * gap, fn(from + k * gap)]);
  const RIVER = [...samples((x) => river(x) - 11, -20, 800, 10), ...samples((x) => river(x) + 11, -20, 800, 10).reverse()];
  const BAY = [...samples(coast, -20, 720, 10).map(([y, x]) => [x, y]), [1200, 720], [1200, -20]];
  const shape = (points) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
  const lines = (list) => list.map((e) => `M${e.a.x.toFixed(1)} ${e.a.y.toFixed(1)}L${e.b.x.toFixed(1)} ${e.b.y.toFixed(1)}`).join('');
  function flat() {
    const main = lines(edges.filter((e) => e.main)); const small = lines(edges.filter((e) => !e.main));
    return svg('g', {}, svg('rect', { x: -100, y: -100, width: 1300, height: 900, class: 'm-land' }),
      ...PARKS.map((p) => svg('ellipse', { cx: p.x, cy: p.y, rx: p.rx, ry: p.ry, class: 'm-park' })), svg('path', { d: shape(RIVER), class: 'm-water' }), svg('path', { d: shape(BAY), class: 'm-water' }),
      svg('path', { d: small, class: 'm-small' }), svg('path', { d: main, class: 'm-edge' }), svg('path', { d: main, class: 'm-main' }));
  }

  /* ---------- buildings, for the driver's view ---------- */

  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const buildings = [];
  for (let j = 0; j < ROWS - 1; j += 1) {
    for (let i = 0; i < COLS - 1; i += 1) {
      const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      if (!c.every((n) => n.on) || c.some((n) => n.side !== c[0].side)) continue;
      const mix = (u, v) => [0, 1].map((k) => { const p = (n) => (k ? n.y : n.x); return (p(c[0]) * (1 - u) + p(c[1]) * u) * (1 - v) + (p(c[3]) * (1 - u) + p(c[2]) * u) * v; });
      [[.11, .35], [.39, .62], [.66, .89]].forEach(([u0, u1]) => [[.11, .46], [.54, .89]].forEach(([v0, v1]) => {
        const r = random(); const cut = random() * .06;
        if (r < .14) return;
        const base = [mix(u0 + cut, v0), mix(u1, v0 + cut), mix(u1, v1), mix(u0 + cut, v1)];
        buildings.push({ base, x: (base[0][0] + base[2][0]) / 2, y: (base[0][1] + base[2][1]) / 2, z: 1 + random() * 3.2 });
      }));
    }
  }

  /* ---------- the driver's view, drawn on a canvas ---------- */

  const COLORS = { land: '#eceae3', park: '#cfe3c1', water: '#a9d1e6', small: '#ffffff', main: '#ffffff', edge: '#cfccc2', route: '#1f5fd6', past: '#9fb4d6', wall: '#d6d3c9', side: '#c7c4b8', roof: '#e4e1d8', ink: '#121211', bad: '#b3360b', truck: '#d3ec58', truckSide: '#a9c22f' };
  // view: { x, y, turn, tilt, high, back } where turn is the heading and tilt is how far the camera looks down.
  function scene(canvas) {
    const g = canvas.getContext('2d');
    let W = 0; let H = 0; let view = null; let S = 1; let low = .5;
    function size() {
      const box = canvas.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = box.width; H = box.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const NEAR = 3;
    // A point of the city, seen from the camera: right, up, and how far away.
    function eye(x, y, z = 0) {
      const dx = x - view.x; const dy = y - view.y;
      const ahead = dx * view.sin - dy * view.cos + view.back; const up = z - view.high;
      return [dx * view.cos + dy * view.sin, ahead * view.ts + up * view.tc, ahead * view.tc - up * view.ts];
    }
    const spot = ([r, u, d]) => [W / 2 + (r * S) / d, H * low - (u * S) / d];
    // Cuts off whatever is behind the camera, then draws the rest.
    function trace(points, close = true) {
      const out = [];
      points.forEach((p, k) => {
        const q = points[(k + 1) % points.length];
        if (p[2] >= NEAR) out.push(p);
        if ((close || k < points.length - 1) && (p[2] >= NEAR) !== (q[2] >= NEAR)) { const t = (NEAR - p[2]) / (q[2] - p[2]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, NEAR]); }
      });
      if (out.length < 2) return false;
      g.beginPath();
      out.forEach((p, k) => { const [x, y] = spot(p); if (k) g.lineTo(x, y); else g.moveTo(x, y); });
      if (close) g.closePath();
      return true;
    }
    const fill = (points, color, z = 0) => { if (trace(points.map(([x, y]) => eye(x, y, z)))) { g.fillStyle = color; g.fill(); if (color === COLORS.water) { g.lineWidth = 1; g.strokeStyle = color; g.stroke(); } } };
    // A road is a flat strip on the ground, so it gets thinner with distance.
    function strip(a, b, width, color, over = 0) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; const w = width / 2;
      const [p, q] = [[a[0] - ux * over, a[1] - uy * over], [b[0] + ux * over, b[1] + uy * over]];
      fill([[p[0] - uy * w, p[1] + ux * w], [q[0] - uy * w, q[1] + ux * w], [q[0] + uy * w, q[1] - ux * w], [p[0] + uy * w, p[1] - ux * w]], color);
    }
    const near = (x, y, far) => Math.abs(x - view.x) < far && Math.abs(y - view.y) < far;
    function words(text, x, y, options = {}) {
      g.font = `${options.bold ? 600 : 500} ${options.size || 14}px "Bricolage Grotesque", system-ui, sans-serif`;
      g.textAlign = options.align || 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.fillStyle = options.color || COLORS.ink;
      g.strokeText(text, x, y); g.fillText(text, x, y);
    }
    function box(cx, cy, turn, w, l, z0, z1, top, side) {
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const p = [[-w, l], [w, l], [w, -l], [-w, -l]].map(([r, f]) => [cx + (r * c + f * s) / 2, cy + (r * s - f * c) / 2]);
      const faces = p.map((a, k) => { const b = p[(k + 1) % 4]; return { far: eye((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z0)[2], pts: [eye(...a, z0), eye(...b, z0), eye(...b, z1), eye(...a, z1)] }; }).sort((a, b) => b.far - a.far);
      faces.slice(2).forEach((f) => { if (trace(f.pts)) { g.fillStyle = side; g.fill(); } });
      if (trace(p.map((q) => eye(...q, z1)))) { g.fillStyle = top; g.fill(); }
    }
    // Draws one frame.
    function draw(next, { route: r = null, done = 0, closed = new Set(), pins = [], truck = null, flatness = 0 }) {
      if (!W) size();
      view = { ...next, sin: Math.sin(next.turn), cos: Math.cos(next.turn), ts: Math.sin(next.tilt), tc: Math.cos(next.tilt) };
      S = H * 1.1; low = .5 + .1 * (1 - flatness);
      const far = flatness > .5 ? 2000 : 150;
      const wide = 1 + flatness * 1.4;
      g.fillStyle = COLORS.land; g.fillRect(0, 0, W, H);
      PARKS.forEach((p) => fill(Array.from({ length: 36 }, (_, k) => [p.x + p.rx * Math.cos((k / 18) * Math.PI), p.y + p.ry * Math.sin((k / 18) * Math.PI)]), COLORS.park));
      // Water is cut into short pieces, so a long shape never folds over the camera.
      for (let k = 0; k < 82; k += 1) fill([RIVER[k], RIVER[k + 1], RIVER[RIVER.length - 2 - k], RIVER[RIVER.length - 1 - k]], COLORS.water);
      for (let k = 0; k < 74; k += 1) fill([BAY[k], BAY[k + 1], [BAY[k + 1][0] + 400, BAY[k + 1][1]], [BAY[k][0] + 400, BAY[k][1]]], COLORS.water);
      const seen = edges.filter((e) => near(e.a.x, e.a.y, far));
      seen.forEach((e) => strip([e.a.x, e.a.y], [e.b.x, e.b.y], (e.main ? 3.5 : 2.2) * wide, COLORS.edge, .8));
      seen.forEach((e) => strip([e.a.x, e.a.y], [e.b.x, e.b.y], (e.main ? 2.9 : 1.7) * wide, COLORS.main, .8));
      if (r) {
        r.path.forEach((e, k) => {
          if (flatness < .5 && !near(e.a.x, e.a.y, far)) return;
          const [from, to] = [r.marks[k], r.marks[k + 1]]; const width = 1.5 * (1 + flatness * 2.6);
          const cut = Math.max(from, Math.min(to, done)); const p = along(r, cut);
          if (cut > from) strip([e.a.x, e.a.y], [p.x, p.y], width, COLORS.past, .4);
          if (cut < to) strip([p.x, p.y], [e.b.x, e.b.y], width, COLORS.route, width / 2);
        });
      }
      if (flatness < .5) {
        buildings.filter((b) => near(b.x, b.y, 95)).map((b) => ({ b, d: eye(b.x, b.y)[2] })).filter((o) => o.d > 6).sort((m, n) => n.d - m.d).forEach(({ b }) => {
          const z = b.z * (1 - flatness * 2);
          b.base.map((p, k) => [p, b.base[(k + 1) % 4], k]).map(([p, q, k]) => ({ p, q, k, d: eye((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)[2] })).sort((m, n) => n.d - m.d).slice(2).forEach(({ p, q, k }) => { if (trace([eye(...p), eye(...q), eye(...q, z), eye(...p, z)])) { g.fillStyle = k % 2 ? COLORS.side : COLORS.wall; g.fill(); } });
          fill(b.base, COLORS.roof, z);
        });
      }
      edges.filter((e) => closed.has(e.id) && near(e.a.x, e.a.y, far)).forEach((e) => {
        const p = eye((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, flatness > .5 ? 0 : 1.4);
        if (p[2] < NEAR) return;
        const [x, y] = spot(p); const s = Math.max(9, Math.min(20, S / p[2] / 1.6));
        g.beginPath(); g.arc(x, y, s, 0, 7); g.fillStyle = COLORS.bad; g.fill();
        g.fillStyle = '#fff'; g.fillRect(x - s * .55, y - s * .16, s * 1.1, s * .32);
      });
      // The names of the next cross streets.
      if (r && flatness < .3) {
        const k0 = along(r, done).k;
        for (let k = k0; k < Math.min(r.points.length, k0 + 4); k += 1) {
          const n = r.path[k - 1]?.b; if (!n) continue;
          const way = r.path[k - 1].way;
          const cross = roads.get(n.id).find((e) => e.way % 2 !== way % 2);
          if (!cross) continue;
          const p = eye(n.x + (cross.b.x - n.x) * .3, n.y + (cross.b.y - n.y) * .3);
          if (p[2] < 14 || p[2] > 95) continue;
          const [x, y] = spot(p);
          if (y > 120 && x > 70 && x < W - 70) words(cross.street, x, y, { size: 14 });
        }
      }
      pins.forEach((pin) => {
        const p = eye(pin.x, pin.y);
        if (p[2] < NEAR || (flatness < .5 && p[2] > 140)) return;
        const [x, y] = spot(p); pin.sx = x; pin.sy = y;
        if (pin.big) {
          g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 4, y - 13, x - 15, y - 17, x - 15, y - 29); g.arc(x, y - 29, 15, Math.PI, 0); g.bezierCurveTo(x + 15, y - 17, x + 4, y - 13, x, y); g.fillStyle = COLORS.ink; g.fill();
          g.beginPath(); g.arc(x, y - 29, 5, 0, 7); g.fillStyle = '#fff'; g.fill();
          if (flatness > .5) words(pin.name, x, y + 14, { size: 15, bold: true });
        } else if (flatness > .5) {
          g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = COLORS.ink; g.stroke();
          if (!pin.quiet) words(pin.name, x, y + 17, { size: 13 });
        }
      });
      if (truck && flatness < .96) {
        const s = 1 + flatness * 3.4; const [sn, cs] = [Math.sin(truck.turn), Math.cos(truck.turn)];
        box(truck.x + sn * 1.35 * s, truck.y - cs * 1.35 * s, truck.turn, 1.25 * s, 1 * s, .15, 1.15 * s, '#3c3c38', COLORS.ink);
        box(truck.x - sn * .45 * s, truck.y + cs * .45 * s, truck.turn, 1.4 * s, 2.7 * s, .15, 1.5 * s, COLORS.truck, COLORS.truckSide);
      }
    }
    return { draw, size, get ratio() { return W / (H || 1); } };
  }

  return { nodes, edges, nearest, bridge, route, join, along, flat, scene, KM, PARKS, river };
})();
