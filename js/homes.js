// Property Manager: a template for estate agents. The agency, the homes and the callers are invented.
// The call is written ahead, but who answers, when it hands over and which homes are left all follow from your choices.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, reveal, still, recall, remember } = App;
  const root = $('ho');
  const money = (n) => `$${n.toLocaleString('en-CA')}`;

  /* ---------- the homes ---------- */

  const HOMES = [
    { id: 'linden', name: '14 Linden Row', area: 'Old Mill', price: 612000, beds: 3, dogs: true, out: 'Garden', look: 'gable', wall: '#c9694a', roof: '#4d2b2a', door: '#1f4a45', sky: '#f3ddc8' },
    { id: 'ferry', name: '3 Ferry Lane', area: 'Harbour', price: 585000, beds: 3, dogs: true, out: 'Garden', look: 'cottage', wall: '#f1e7d3', roof: '#5b6f78', door: '#b9472f', sky: '#cfe0e4' },
    { id: 'mason', name: '28 Mason Street', area: 'Old Mill', price: 548000, beds: 2, dogs: true, out: 'Terrace', look: 'row', wall: '#8d9f86', roof: '#37433a', door: '#e8b04a', sky: '#e8e6d2' },
    { id: 'quay', name: 'Quay House 5B', area: 'Harbour', price: 639000, beds: 3, dogs: false, out: 'Balcony', look: 'block', wall: '#d8b48c', roof: '#6b4a35', door: '#3c4f6b', sky: '#cbdce9' },
    { id: 'orchard', name: '9 Orchard Hill', area: 'Hillside', price: 745000, beds: 4, dogs: true, out: 'Garden', look: 'modern', wall: '#f7f3ea', roof: '#2e2b29', door: '#c17a3f', sky: '#d9e6cf' },
    { id: 'chapel', name: '41 Chapel Walk', area: 'Hillside', price: 569000, beds: 3, dogs: true, out: 'None', look: 'row', wall: '#b86a78', roof: '#472631', door: '#f0d9a8', sky: '#f0dcdc' },
  ];
  const home = (id) => HOMES.find((x) => x.id === id);

  // Each front is drawn from the same few parts, so a new home needs a line of data and no picture.
  function front(x) {
    const r = (a, b, w, d, fill, more = {}) => svg('rect', { x: a, y: b, width: w, height: d, fill, ...more });
    const p = (d, fill, more = {}) => svg('path', { d, fill, ...more });
    const glass = '#fbe9b4';
    const pane = (a, b, w = 26, d = 34) => svg('g', {}, r(a - 3, b - 3, w + 6, d + 6, '#fffdf7'), r(a, b, w, d, glass), p(`M${a + w / 2} ${b}v${d}M${a} ${b + d / 2}h${w}`, 'none', { stroke: '#fffdf7', 'stroke-width': 2.5 }), r(a - 5, b + d + 3, w + 10, 4, '#fffdf7'));
    const door = (a, b, w = 26, d = 48) => svg('g', {}, r(a - 4, b - 4, w + 8, d + 4, '#fffdf7'), r(a, b, w, d, x.door), svg('circle', { cx: a + w - 6, cy: b + d / 2, r: 2, fill: '#fffdf7' }), r(a - 8, b + d, w + 16, 5, '#cfc8ba'));
    const tree = (a, b, s, fill) => svg('g', {}, r(a - 2.5, b - 12, 5, 16, '#6d5140'), svg('ellipse', { cx: a, cy: b - 12 - s, rx: s * .8, ry: s, fill }));
    const bush = (a, w, fill = '#7c9a63') => svg('ellipse', { cx: a, cy: 170, rx: w, ry: w * .62, fill });
    const g = svg('g', {}, r(0, 0, 320, 200, x.sky), svg('circle', { cx: 262, cy: 40, r: 17, fill: '#fff', opacity: .75 }), p('M0 150C60 128 110 150 170 138S280 126 320 142V200H0Z', '#a9bd8f'), r(0, 170, 320, 30, '#93aa78'));
    if (x.look === 'gable') g.append(tree(40, 168, 30, '#5f8156'), r(196, 40, 16, 40, x.roof), p('M84 86L160 30L236 86Z', x.roof), r(94, 84, 132, 87, x.wall), p('M94 86L160 40L226 86Z', x.wall), pane(147, 62, 26, 26), pane(108, 104), pane(186, 104), door(147, 122), bush(104, 15), bush(214, 17), tree(278, 170, 24, '#6f9260'));
    if (x.look === 'cottage') g.append(r(102, 34, 18, 34, x.roof), p('M66 96L98 52H222L254 96Z', x.roof), r(78, 94, 164, 77, x.wall), p('M104 78a16 16 0 0 1 32 0v14h-32ZM184 78a16 16 0 0 1 32 0v14h-32Z', x.wall), r(110, 72, 20, 18, glass), r(190, 72, 20, 18, glass), pane(94, 112, 32, 28), pane(194, 112, 32, 28), door(147, 122), p('M20 172V152M32 172V152M44 172V152M56 172V152M14 158H64', 'none', { stroke: '#fffdf7', 'stroke-width': 4 }), bush(262, 20), bush(288, 14, '#91ad72'), tree(300, 168, 26, '#5f8156'));
    if (x.look === 'row') g.append(r(34, 60, 74, 111, '#d9cfbd'), pane(56, 78, 30, 32), pane(56, 126, 30, 34), r(212, 52, 76, 119, '#cdbfa9'), pane(235, 72, 30, 34), pane(235, 122, 30, 38), r(108, 36, 104, 135, x.wall), r(102, 30, 116, 11, x.roof), pane(122, 54, 26, 36), pane(172, 54, 26, 36), pane(122, 112, 30, 42), door(172, 118, 26, 52), r(28, 54, 80, 8, '#a99a83'), r(212, 46, 82, 8, '#9d8b72'), bush(134, 12));
    if (x.look === 'block') {
      g.append(r(84, 20, 152, 151, x.wall), r(78, 14, 164, 9, x.roof));
      [32, 68, 104].forEach((y) => [98, 147, 196].forEach((a, i) => { g.append(r(a, y, 26, 26, glass)); if (i !== 1) g.append(r(a - 6, y + 18, 38, 12, 'none', { stroke: x.roof, 'stroke-width': 2.5 }), p(`M${a + 3} ${y + 18}v12M${a + 13} ${y + 18}v12M${a + 23} ${y + 18}v12`, 'none', { stroke: x.roof, 'stroke-width': 1.6 })); }));
      g.append(door(143, 136, 34, 35), pane(98, 140, 26, 22), pane(196, 140, 26, 22), tree(48, 170, 26, '#6f9260'), tree(276, 170, 32, '#5f8156'));
    }
    if (x.look === 'modern') g.append(r(70, 92, 180, 79, x.wall), r(110, 48, 150, 46, '#b98a5a'), r(102, 42, 166, 8, x.roof), r(62, 88, 56, 7, x.roof), r(124, 58, 60, 28, glass), r(194, 58, 52, 28, '#cfe3e6'), p('M154 58v28M220 58v28', 'none', { stroke: x.roof, 'stroke-width': 2.5 }), r(84, 108, 70, 63, glass), p('M107 108v63M130 108v63', 'none', { stroke: x.roof, 'stroke-width': 2.5 }), door(174, 120, 28, 51), r(214, 118, 28, 53, '#d8d1c2'), tree(34, 170, 28, '#5f8156'), bush(270, 22), bush(296, 14, '#91ad72'));
    return svg('svg', { viewBox: '0 0 320 200', class: 'ho-front', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' }, g);
  }

  /* ---------- the call ---------- */

  // `gives` fills in one detail about the buyer. `ask` is a moment where a person may have to step in.
  const LINES = [
    { who: 'ai', text: 'Pine & Co, good afternoon. I’m the assistant, and Hannah is at a viewing. How can I help?' },
    { who: 'buyer', text: 'Hi, it’s Marcus Vale. We’re looking for three bedrooms, near the harbour if we can.', gives: { beds: '3 or more', area: 'Harbour, if possible' } },
    { who: 'ai', text: 'Three bedrooms, near the harbour. What would you like to spend?' },
    { who: 'buyer', text: 'Up to six hundred and fifty. We’ve been approved by the bank already.', gives: { budget: 'Up to $650,000', bank: 'Approved' } },
    { who: 'ai', text: 'Good to know. Is there anything the home has to have?' },
    { who: 'buyer', text: 'We have a big dog, so she has to be allowed. And somewhere outside for her.', gives: { dog: 'Must be allowed', out: 'Garden or balcony' } },
    { who: 'ai', text: 'That leaves two good ones: 14 Linden Row and 3 Ferry Lane. When do you need to move?' },
    { who: 'buyer', text: 'By March. Ferry Lane looks lovely. Would they take five sixty?', gives: { move: 'By March' }, ask: 'price' },
  ];
  const FIELDS = [['beds', 'Bedrooms'], ['budget', 'Budget'], ['area', 'Area'], ['dog', 'Dog'], ['out', 'Outside'], ['bank', 'Bank'], ['move', 'Moving']];
  const HAND = [['price', 'Price comes up'], ['upset', 'The caller is upset'], ['person', 'They ask for a person']];
  const ENDS = {
    // You took the call.
    offer: { name: 'Offer to pass it on', lines: [{ who: 'you', text: 'Hi Marcus, it’s Hannah. I’ll take five sixty to the seller tonight and call you tomorrow by ten.' }, { who: 'buyer', text: 'Perfect. Can we see it on Thursday too?' }, { who: 'you', text: 'Thursday at 4:30 works. See you there.' }], task: 'Take $560,000 to the seller of 3 Ferry Lane', visit: true },
    firm: { name: 'Say what others paid', lines: [{ who: 'you', text: 'Hi Marcus, it’s Hannah. Two homes on that street sold for 578 and 590 this autumn, so 560 is a little low.' }, { who: 'buyer', text: 'That’s fair. Let’s see it first, then talk.' }, { who: 'you', text: 'Thursday at 4:30. I’ll bring both sales.' }], task: 'Bring the two sales to the viewing', visit: true },
    see: { name: 'Suggest a visit first', lines: [{ who: 'you', text: 'Hi Marcus, it’s Hannah. See it before you name a price. Thursday at 4:30?' }, { who: 'buyer', text: 'Yes, let’s do that.' }], task: 'Show 3 Ferry Lane to Marcus Vale', visit: true },
    // The assistant carried on.
    ai: { lines: [{ who: 'ai', text: 'I can’t speak for the seller on price. Hannah can, and she’ll call you before six.' }, { who: 'buyer', text: 'All right. Can we see it on Thursday?' }, { who: 'ai', text: 'Thursday at 4:30 is open. I’ve booked it and sent you the address.' }], task: 'Call Marcus Vale about $560,000 before 6:00', visit: true },
  };
  let view = recall('view', ['today', 'calls', 'homes'], 'calls');
  let shownHome = recall('home', HOMES.map((x) => x.id), null);
  let slotOpen = false;
  let shown = 2; // how many lines of the call have been said
  let mode = 'live'; // live, asking, yours, over
  let extra = []; // what was said after the price came up
  let hand = { price: true, upset: true, person: true };
  let timer = null;
  let spot = null; // the line a detail came from
  let ended = null;
  const tasks = [{ id: 't1', text: 'Sign the listing for 28 Mason Street', from: 'The seller agreed at 9:10', done: false }, { id: 't2', text: 'Approve the text about 14 Linden Row', from: 'Drafted for 12 buyers who asked for a garden', done: false, act: 'Send it' }];
  const visits = [{ at: '3:30', home: 'quay', who: 'Ada Whitlock' }, { at: '5:15', home: 'linden', who: 'The Morenos' }];
  let filter = { max: 750, beds: 0, dogs: false, outside: false };
  const said = () => [...LINES.slice(0, shown), ...extra];
  const known = () => Object.assign({}, ...said().map((l) => l.gives || {}));

  // A home stays if it meets everything the buyer has said so far. Otherwise the first thing it misses is shown.
  function misses(x, k) {
    if (k.beds && x.beds < 3) return `Only ${x.beds} bedrooms`;
    if (k.budget && x.price > 650000) return 'Over budget';
    if (k.dog && !x.dogs) return 'No dogs';
    if (k.out && x.out === 'None') return 'Nothing outside';
    return '';
  }

  function play() {
    clearTimeout(timer); timer = null;
    if (view !== 'calls' || mode !== 'live') return;
    const next = LINES[shown];
    if (!next) return;
    timer = setTimeout(() => {
      shown += 1;
      if (next.ask && hand[next.ask]) { mode = 'asking'; refresh(); update('take', 'Marcus asked about the price. The assistant is waiting for you.'); return; }
      if (next.ask) { finish('ai'); return; }
      refresh(); play();
    }, still.matches ? 900 : 1700 + next.text.length * 14);
  }
  let paused = true;
  function toggle() { paused = !paused; if (paused) { clearTimeout(timer); timer = null; } else play(); update('listen', paused ? 'Paused' : 'Listening to the call'); }
  function finish(id) {
    const end = ENDS[id];
    mode = 'yours'; paused = true;
    ended = { id, by: id === 'ai' ? 'The assistant' : 'You' };
    let i = 0;
    const say = () => {
      if (i < end.lines.length) { extra.push(end.lines[i]); i += 1; refresh(); timer = setTimeout(say, still.matches ? 500 : 1500); return; }
      mode = 'over';
      if (!tasks.some((t) => t.id === 'call')) { tasks.unshift({ id: 'call', text: end.task, from: 'From the call with Marcus Vale', done: false }); visits.splice(1, 0, { at: 'Thu 4:30', home: 'ferry', who: 'Marcus Vale' }); }
      update('again', `Call over. New task: ${end.task}.`);
    };
    update('', id === 'ai' ? 'The assistant carries on.' : 'You’re on the call.');
    say();
  }
  function again() {
    clearTimeout(timer); shown = 2; extra = []; mode = 'live'; ended = null; spot = null; paused = true;
    const t = tasks.findIndex((x) => x.id === 'call'); if (t >= 0) tasks.splice(t, 1);
    const v = visits.findIndex((x) => x.home === 'ferry'); if (v >= 0) visits.splice(v, 1);
    update('listen', 'Back to the start of the call');
  }
  function refresh() { if (view === 'calls') { const held = document.activeElement?.dataset?.key; render(); if (held) root.querySelector(`[data-key="${held}"]`)?.focus({ preventScroll: true }); } }

  const NAMES = { ai: 'Assistant', buyer: 'Marcus', you: 'You' };
  function calls() {
    const k = known();
    const lines = said();
    const live = mode === 'live' && !paused;
    const status = { live: paused ? 'On hold' : 'Assistant on the call', asking: 'Waiting for you', yours: ended?.id === 'ai' ? 'Assistant on the call' : 'You’re on the call', over: 'Call over' }[mode];
    const talk = h('ol', 'ho-talk', ...lines.map((l, i) => h('li', `${l.who}${spot === i ? ' spot' : ''}${i === lines.length - 1 ? ' last' : ''}`, el('small', '', NAMES[l.who]), el('p', '', l.text))));
    const wave = h('div', `ho-wave${live || mode === 'yours' ? ' on' : ''}`, ...Array.from({ length: 34 }, (_, i) => { const b = el('i'); b.style.height = `${18 + Math.abs(Math.sin(i * 1.7) * 58 + Math.cos(i * .6) * 24)}%`; b.style.animationDelay = `${-(i % 7) * .17}s`; return b; }));
    wave.setAttribute('aria-hidden', 'true');
    const foot = h('div', 'ho-foot');
    if (mode === 'live') foot.append(key(button(paused ? (shown > 2 ? 'Keep listening' : 'Listen to the call') : 'Pause', toggle), 'listen'), key(button('Take the call', () => { clearTimeout(timer); mode = 'asking'; shown = LINES.length; update('r-offer', 'You’re on the call. Pick what to say.'); }, 'btn quiet'), 'take'));
    if (mode === 'asking') foot.append(h('div', 'ho-ask', h('p', '', el('strong', '', 'He asked if they’d take $560,000'), 'Asking price $585,000. The seller’s lowest is $570,000.'), h('div', 'ho-replies', ...['offer', 'firm', 'see'].map((id) => key(button(ENDS[id].name, () => finish(id), 'btn quiet'), id === 'offer' ? 'take' : `r-${id}`))), button('Let the assistant answer', () => finish('ai'), 'link')));
    if (mode === 'yours') foot.append(el('p', 'calm', ended.id === 'ai' ? 'It won’t name a price. It takes a message.' : 'You’re talking. The assistant takes notes.'));
    if (mode === 'over') foot.append(h('div', 'ho-over', h('p', '', icon('check'), h('span', '', el('strong', '', ENDS[ended.id].task), 'Added to Today, with the visit on Thursday at 4:30.')), h('div', 'ho-two', key(button('Open Today', () => go('today')), 'open'), key(button('Play it again', again, 'btn quiet'), 'again'))));
    const call = h('section', 'tile-in ho-call', h('div', 'ho-top', el('i', 'face f5', 'M'), h('div', '', el('h2', '', 'Marcus Vale'), el('p', 'calm', 'Calling about a home to buy')), el('span', `tag ${mode === 'asking' ? 'warn' : ''}`, status)), wave, talk, foot);
    const wants = h('section', 'tile-in', h('h3', '', 'What he wants'), h('ul', 'ho-wants', ...FIELDS.map(([id, name]) => {
      const at = lines.findIndex((l) => l.gives?.[id]);
      if (!k[id]) return h('li', 'empty', el('span', '', name), el('i', ''));
      const b = key(button('', () => { spot = spot === at ? null : at; refresh(); root.querySelector('.ho-talk .spot')?.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); Kit.say(`He said: ${lines[at].text}`); }, ''), `w-${id}`);
      b.setAttribute('aria-pressed', String(spot === at));
      b.append(el('span', '', name), el('strong', '', k[id]));
      return h('li', '', b);
    })));
    const list = HOMES.map((x) => ({ x, miss: misses(x, k) })).sort((a, b) => Boolean(a.miss) - Boolean(b.miss) || (b.x.area === 'Harbour') - (a.x.area === 'Harbour'));
    const fits = list.filter((o) => !o.miss).length;
    const homes = h('section', 'tile-in ho-fits', h('div', 'tile-top', el('h3', '', `${count(fits, 'home')} left`), el('p', '', `of ${HOMES.length}`)), h('ul', '', ...list.map(({ x, miss }) => h('li', miss ? 'out' : '', front(x), h('div', '', el('strong', '', x.name), el('small', '', miss || money(x.price)))))));
    const rules = h('fieldset', 'ho-rules', el('legend', '', 'Hand the call to you when'), ...HAND.map(([id, text]) => { const box = key(el('input'), `h-${id}`); box.type = 'checkbox'; box.checked = hand[id]; box.addEventListener('change', () => { hand[id] = box.checked; Kit.say(`${text}: ${box.checked ? 'you take the call' : 'the assistant carries on'}`); }); return h('label', '', box, text); }));
    return h('div', 'ho-calls', h('div', 'ho-col', call), h('div', 'ho-col side', wants, h('section', 'tile-in', rules)), homes);
  }

  /* ---------- today ---------- */

  function today() {
    const open = tasks.filter((t) => !t.done);
    const list = h('ul', 'ho-tasks', ...tasks.map((t) => h('li', t.done ? 'done' : '', h('div', '', el('strong', '', t.text), el('small', '', t.done ? 'Done' : t.from)), key(button(t.done ? 'Undo' : t.act || 'Done', () => { t.done = !t.done; update(`t-${t.id}`, `${t.text}: ${t.done ? 'done' : 'open again'}`); }, 'btn quiet'), `t-${t.id}`))));
    const day = h('ul', 'ho-visits', ...visits.map((v) => { const x = home(v.home); return h('li', '', front(x), h('div', '', el('time', '', v.at), el('strong', '', x.name), el('small', '', v.who))); }));
    return [h('section', 'ho-hello', h('div', '', el('h2', '', open.length ? `${count(open.length, 'thing')} need${open.length === 1 ? 's' : ''} you` : 'Nothing needs you'), el('p', '', mode === 'over' ? 'Marcus Vale just called about 3 Ferry Lane.' : 'Marcus Vale is on the phone with the assistant.')), key(button(mode === 'over' ? 'Read the call' : 'Listen in', () => go('calls'), 'btn'), 'listen-in')),
      h('section', 'tile-in', h('h3', '', 'Needs you'), list), h('section', 'tile-in', h('h3', '', 'Viewings'), day)];
  }

  /* ---------- every home ---------- */

  function homes() {
    if (shownHome) return one(home(shownHome));
    const fits = (x) => x.price <= filter.max * 1000 && x.beds >= filter.beds && (!filter.dogs || x.dogs) && (!filter.outside || x.out !== 'None');
    const range = key(el('input'), 'max'); Object.assign(range, { type: 'range', min: 540, max: 750, step: 5, value: filter.max, id: 'ho-max' });
    const label = el('label', '', `Up to ${money(filter.max * 1000)}`); label.htmlFor = 'ho-max';
    const grid = h('ul', 'ho-grid');
    const title = el('h2', '');
    const fill = () => {
      const list = HOMES.filter(fits);
      title.textContent = list.length ? `${count(list.length, 'home')} for sale` : 'No home fits all of that';
      grid.replaceChildren(...list.map((x) => h('li', '', openHome(x), h('div', '', h('p', '', el('strong', '', x.name), el('b', '', money(x.price))), el('small', '', [x.area, `${x.beds} bedrooms`, x.out === 'None' ? '' : x.out, x.dogs ? 'Dogs welcome' : 'No dogs'].filter(Boolean).join(', '))))));
      label.textContent = `Up to ${money(filter.max * 1000)}`;
    };
    range.addEventListener('input', () => { filter.max = Number(range.value); fill(); });
    const chip = (name, on, set) => { const b = key(button(name, () => { set(); update(`c-${name}`, `${HOMES.filter(fits).length} homes`); }, ''), `c-${name}`); b.setAttribute('aria-pressed', String(on)); return b; };
    fill();
    return [h('div', 'row-top', title), h('section', 'tile-in ho-filter', h('div', '', label, range), h('div', 'ho-chips', chip('3 bedrooms', filter.beds === 3, () => { filter.beds = filter.beds ? 0 : 3; }), chip('Dogs welcome', filter.dogs, () => { filter.dogs = !filter.dogs; }), chip('Somewhere outside', filter.outside, () => { filter.outside = !filter.outside; }))), grid];
  }

  function openHome(x) {
    const b = key(button('', () => { shownHome = x.id; slotOpen = false; remember('home', x.id); update('back', `${x.name}, floor plan`); reveal('#ho-view'); }, 'ho-open'), `h-${x.id}`);
    b.setAttribute('aria-label', `See the floor plan of ${x.name}`); b.append(front(x), h('span', '', 'Floor plan', icon('next')));
    return b;
  }
  // One home from above. Marcus's sofa is already in it.
  const TIMES = ['Wed 5:00', 'Thu 6:15', 'Sat 10:00', 'Sat 11:30'];
  function one(x) {
    const f = Floor.view(x.id, (focus, message) => update(focus, message));
    const back = key(button('', () => { shownHome = null; remember('home', ''); update(`h-${x.id}`, 'All homes'); }, 'ho-back'), 'back'); back.append(icon('back')); back.setAttribute('aria-label', 'All homes');
    const booked = visits.find((v) => v.home === x.id && v.mine);
    const book = booked ? h('div', 'ho-booked', h('p', '', icon('check'), `Viewing on ${booked.at}`), key(button('Cancel it', () => { visits.splice(visits.indexOf(booked), 1); update('book', 'Viewing cancelled'); }, 'link'), 'unbook'))
      : slotOpen ? h('div', 'ho-slots', el('p', '', 'Pick a time'), h('div', '', ...TIMES.map((t, i) => key(button(t, () => { visits.push({ at: t, home: x.id, who: 'Marcus Vale', mine: true }); slotOpen = false; update('unbook', `Viewing booked for ${t}. It’s on Today.`); }, 'btn quiet'), `slot-${i}`)))) : key(button('Book a viewing', () => { slotOpen = true; update('slot-0'); }), 'book');
    return [h('div', 'ho-one-top', back, h('div', '', el('h2', '', x.name), el('p', 'calm', `${money(x.price)}, ${x.area}, ${x.beds} bedrooms`))),
      h('div', 'ho-one', h('section', 'tile-in fl-stage', f.picture), h('section', 'tile-in fl-side', h('div', '', el('h3', '', 'Does it fit?'), f.result), f.tools, h('div', '', el('h3', '', 'Add furniture'), f.add), book))];
  }

  function go(id) { view = id; if (id !== 'calls') { clearTimeout(timer); timer = null; if (mode === 'live') paused = true; } update(); reveal('#ho-view'); }
  function render() {
    nav($('ho-nav'), [{ id: 'today', label: 'Today', icon: 'today', badge: tasks.filter((t) => !t.done).length }, { id: 'calls', label: 'Calls', icon: 'phone', badge: mode === 'asking' ? 1 : 0, hot: true }, { id: 'homes', label: 'Homes', icon: 'home' }], view, go);
    const top = root.querySelector('.ho-talk')?.scrollTop;
    $('ho-view').replaceChildren(...[{ today, calls, homes }[view]()].flat());
    const talk = root.querySelector('.ho-talk');
    if (talk) talk.scrollTop = spot === null ? talk.scrollHeight : top;
  }
  const update = updater(root, render);
  render();
})();
