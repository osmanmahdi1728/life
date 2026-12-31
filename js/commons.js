// Agent Permissions: a template for a company's own AI workspace. The company, the people and the agents are invented.
// Approvals, runs and tests share one state: say yes on Home and the run that was waiting moves on.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, reveal, still, recall } = App;
  const root = $('co');
  const money = (n) => `$${n.toLocaleString('en-CA')}`;

  /* ---------- the agents ---------- */

  const AGENTS = {
    stock: { name: 'Stock Check', team: 'Operations', owner: 'Kofi Lane', does: 'Watches what sells and says what to order.', reads: ['Sales', 'Warehouse'], asks: ['Ordering anything'], people: 14, score: 96, color: '#f2b33d', shape: 'bars' },
    refund: { name: 'Refund Desk', team: 'Support', owner: 'Tess Moran', does: 'Reads a complaint, checks the order and prepares the refund.', reads: ['Orders', 'Return rules', 'Parcels'], asks: ['Refunds over $50', 'Worn items'], people: 9, score: 94, color: '#ef7d5b', shape: 'loop' },
    prep: { name: 'Meeting Prep', team: 'Everyone', owner: 'Ingrid Sol', does: 'Writes one page before each meeting: what was agreed and what’s open.', reads: ['Calendar', 'Notes'], asks: ['Sharing a page'], people: 61, score: 91, color: '#7fb4f0', shape: 'page' },
    invoice: { name: 'Invoice Match', team: 'Finance', owner: 'Bram Otis', does: 'Compares each invoice with the order and the delivery.', reads: ['Invoices', 'Orders'], asks: ['Paying anyone'], people: 6, score: 98, color: '#7cc79b', shape: 'pair' },
    words: { name: 'Product Words', team: 'Marketing', owner: 'Ada Fenn', does: 'Writes product pages from the supplier’s fact sheet.', reads: ['Product sheets', 'Style guide'], asks: ['Publishing a page'], people: 11, score: 92, color: '#f0a6b8', shape: 'lines' },
    first: { name: 'First Day', team: 'People', owner: 'Ruth Amsel', does: 'Sets up accounts, a desk and a first week for each new person.', reads: ['Staff list', 'Desks'], asks: ['Giving anyone access'], people: 4, score: 89, color: '#c9d264', shape: 'step' },
  };
  // Every agent has its own mark, so you can spot it in a run without reading.
  const SHAPES = { bars: 'M10 28V20h5v8zM17.5 28V13h5v15zM25 28V8h5v20z', loop: 'M20 9a11 11 0 1 0 11 11h-6a5 5 0 1 1-5-5z', page: 'M11 9h18v5H11zM11 17h18v5H11zM11 25h10v5H11z', pair: 'M9 9h12v12H9zM24 19h7v12H19v-7h5z', lines: 'M20 8l4 8 8 4-8 4-4 8-4-8-8-4 8-4z', step: 'M9 31v-7h7v-7h7v-8h8v22z', you: 'M20 19a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM10 31c0-6 4-10 10-10s10 4 10 10z', mine: 'M20 8l12 12-12 12L8 20z' };
  function mark(id, className = '') {
    const a = AGENTS[id];
    return svg('svg', { viewBox: '0 0 40 40', class: `co-mark ${className}`, 'aria-hidden': 'true' }, svg('rect', { width: 40, height: 40, rx: 11, fill: a ? a.color : '#1f3f8f' }), svg('path', { d: SHAPES[a ? a.shape : 'you'], fill: a ? '#141c33' : '#fff' }));
  }

  /* ---------- the runs ---------- */

  // A step is { who, name, at, long, what, why, read }. Times are minutes from the start.
  const RUNS = [
    { id: 'restock', name: 'Restock rain jackets', by: 'Stock Check, every Monday', gate: 'jackets', steps: [
      { who: 'stock', name: 'Count', at: 0, long: 3, what: 'Counted 86 rain jackets in two warehouses.', why: 'A count from last week would hide the weekend.', read: ['Warehouse, 6:02', 'Sales, last 8 weeks'] },
      { who: 'stock', name: 'Forecast', at: 3, long: 4, what: 'At this pace they run out on 12 October.', why: 'Rain is forecast, and the last three rainy weeks sold 31 more each.', read: ['Sales, last 8 weeks', 'Weather, next 14 days'] },
      { who: 'invoice', name: 'Check supplier', at: 5, long: 4, what: 'The supplier has no unpaid bills with us and delivers in 9 days.', why: 'They stop orders when a bill is late. That happened in May.', read: ['Invoices, open', 'Orders, May'] },
      { who: 'you', name: 'You decide', at: 9, long: 4, what: () => `Approve ${jackets} jackets for ${money(jackets * 42)}.`, why: 'Spending money is never automatic.', read: ['Stock Check’s forecast'] },
      { who: 'stock', name: 'Order', at: 13, long: 2, what: 'Sent the order and put the delivery date in the calendar.', why: 'Only after you said yes.', read: ['Your approval'] },
      { who: 'words', name: 'Update pages', at: 15, long: 4, what: 'Changed “Low stock” to “Back on 14 October” on two pages.', why: 'People wait when they know the date.', read: ['Product sheets', 'The new order'] }] },
    { id: 'refund', name: 'Refund for Elin Berg', by: 'Refund Desk, 7:41 today', gate: 'refund', steps: [
      { who: 'refund', name: 'Read email', at: 0, long: 2, what: 'A tent pole arrived broken. She wants her money back.', why: 'She writes “refund” twice and doesn’t ask for a new one.', read: ['Email, 7:38'] },
      { who: 'refund', name: 'Find order', at: 2, long: 3, what: 'Order 4471, $84, delivered 6 days ago.', why: 'Matched by email address and the photo of the box.', read: ['Orders, 4471', 'Parcels'] },
      { who: 'refund', name: 'Check rules', at: 5, long: 2, what: 'Broken on arrival, within 30 days. She keeps the tent.', why: 'Sending it back costs more than the pole.', read: ['Return rules, page 2'] },
      { who: 'you', name: 'You decide', at: 7, long: 3, what: 'Approve $84.', why: 'Every refund over $50 needs a person.', read: ['Return rules, page 2'] },
      { who: 'refund', name: 'Send', at: 10, long: 2, what: 'Sent the money and a short apology.', why: 'Only after you said yes.', read: ['Your approval'] }] },
    { id: 'notes', name: 'Pages for Monday’s meetings', by: 'Meeting Prep, 6:30 today', gate: null, steps: [
      { who: 'prep', name: 'Read calendar', at: 0, long: 1, what: 'Found five meetings this week that need a page.', why: 'It skips lunches and anything marked private.', read: ['Calendar'] },
      { who: 'prep', name: 'Find notes', at: 1, long: 5, what: 'Collected 11 notes from earlier meetings.', why: 'Only notes you can already open yourself.', read: ['Notes, since August'] },
      { who: 'stock', name: 'Add numbers', at: 4, long: 3, what: 'Added the jacket forecast to the supplier meeting.', why: 'The last page had an open question about stock.', read: ['Stock Check’s forecast'] },
      { who: 'prep', name: 'Write pages', at: 7, long: 4, what: 'Wrote five pages, half a page each.', why: 'People stopped reading the longer ones.', read: ['11 notes'] }] },
  ];

  /* ---------- what is waiting for you ---------- */

  const ASKS = [
    { id: 'jackets', who: 'stock', name: 'Order 120 rain jackets', small: 'Runs out on 12 October', run: 'restock' },
    { id: 'refund', who: 'refund', name: 'Refund $84 to Elin Berg', small: 'Tent pole arrived broken', run: 'refund' },
    { id: 'pages', who: 'words', name: 'Publish 14 product pages', small: 'New winter boots', run: null },
  ];
  const answers = {}; // id: 'yes' or 'no'
  let jackets = 120;
  let picked = 'jackets';
  let view = recall('view', ['home', 'runs', 'agents', 'access', 'week'], 'home');
  let run = 'restock';
  let step = 3;
  let head = 99; // the playhead, in minutes
  let timer = null;
  let asked = '';
  let plan = null;
  let agent = null;

  const told = (s) => (typeof s.what === 'function' ? s.what() : s.what);
  const endOf = (r) => Math.max(...r.steps.map((s) => s.at + s.long));
  const open = () => ASKS.filter((a) => !answers[a.id]);
  // A run stops at the step where you decide, until you have said yes.
  const limit = (r) => (r.gate && answers[r.gate] !== 'yes' ? r.steps.find((s) => s.who === 'you').at + .01 : endOf(r));
  const stateOf = (r, s) => { const now = Math.min(head, limit(r)); if (r.gate && answers[r.gate] === 'no' && s.at >= r.steps.find((x) => x.who === 'you').at) return s.who === 'you' ? 'no' : 'later'; return now >= s.at + s.long ? 'done' : now > s.at || (now === s.at && s.at === 0 && head > 0) ? (s.who === 'you' ? 'wait' : 'now') : 'later'; };
  const runState = (r) => (r.gate && !answers[r.gate] ? ['warn', 'Waiting for you'] : r.gate && answers[r.gate] === 'no' ? ['', 'Stopped'] : ['good', 'Done']);

  function answer(id, yes) {
    answers[id] = yes ? 'yes' : 'no';
    const next = open()[0];
    const text = ASKS.find((a) => a.id === id).name;
    update(`undo-${id}`, `${text}: ${yes ? 'approved' : 'turned down'}. ${next ? `${open().length} left.` : 'Nothing else is waiting.'}`);
  }

  /* ---------- home ---------- */

  const JOBS = [
    { words: /refund|money back|return|broken|complain/i, who: 'refund', text: 'A customer wants a refund for torn gloves' },
    { words: /stock|order|run out|warehouse|sell/i, who: 'stock', text: 'Will we run out of wool socks?' },
    { words: /meeting|brief|prepare|agenda/i, who: 'prep', text: 'Prepare my meeting with the boot supplier' },
    { words: /invoice|bill|pay/i, who: 'invoice', text: '' }, { words: /page|description|write|product/i, who: 'words', text: '' }, { words: /new hire|starts|desk|account/i, who: 'first', text: '' },
  ];
  function ask(text) {
    asked = text.trim();
    if (!asked) return;
    const job = JOBS.find((j) => j.words.test(asked));
    plan = job ? { who: job.who } : { who: null };
    update(job ? 'start' : 'build', job ? `${AGENTS[job.who].name} can do this.` : 'No agent does this yet.');
  }
  function start() {
    const a = AGENTS[plan.who];
    const id = `r${RUNS.length}`;
    RUNS.unshift({ id, name: asked, by: `${a.name}, just now`, gate: null, steps: [
      { who: 'you', name: 'You asked', at: 0, long: 1, what: asked, why: `It went to ${a.name} because of the words you used.`, read: ['Your message'] },
      ...a.reads.map((r, i) => ({ who: plan.who, name: `Read ${r.toLowerCase()}`, at: 1 + i * 2, long: 2, what: `Looked in ${r} for what you asked about.`, why: 'It can read this because its owner allowed it.', read: [r] })),
      { who: plan.who, name: 'Draft', at: 1 + a.reads.length * 2, long: 3, what: 'Wrote an answer for you to read first.', why: `${a.asks[0]} always waits for you.`, read: a.reads }] });
    asked = ''; plan = null; view = 'runs'; run = id; step = 0; head = 0;
    update('play', 'The run has started.');
    play();
  }

  const DETAIL = {
    jackets: () => {
      // One column a day. Twelve sell each day, and the order takes nine days to arrive.
      const chart = h('div', 'co-stock', ...Array.from({ length: 20 }, (_, d) => { const left = Math.max(0, d < 9 ? 86 - d * 12 : jackets - (d - 9) * 12); const b = el('i', left < 24 ? 'low' : d < 9 ? '' : 'new'); b.style.height = `${Math.max(3, (left / 240) * 100)}%`; return b; }));
      chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', `Stock runs out on 12 October. The order arrives on the 14th and lasts ${Math.round(jackets / 12)} days.`);
      const days = h('div', 'co-days', el('span', '', 'Today'), el('span', '', '14 Oct'), el('span', '', '24 Oct'));
      const less = key(button('', () => { jackets = Math.max(40, jackets - 20); update('less', `${jackets} jackets`); }, 'co-round'), 'less'); less.append('−'); less.setAttribute('aria-label', '20 fewer');
      const more = key(button('', () => { jackets = Math.min(240, jackets + 20); update('more', `${jackets} jackets`); }, 'co-round'), 'more'); more.append('+'); more.setAttribute('aria-label', '20 more');
      return [h('div', 'co-amount', less, h('p', '', el('strong', '', String(jackets)), ` jackets, ${money(jackets * 42)}`), more), h('div', '', chart, days), h('p', 'calm', `Two days without jackets, then this order lasts ${Math.round(jackets / 12)} days.`)];
    },
    refund: () => [h('blockquote', 'co-mail', el('p', '', '“The tent came yesterday and one pole is snapped in two. I’d like a refund, please.”'), el('footer', '', 'Elin Berg, 7:38')), h('ul', 'co-checks', ...['Order 4471, delivered 6 days ago', 'The photo shows a broken pole', 'The rules allow it within 30 days'].map((t) => h('li', '', icon('check'), t)))],
    pages: () => [h('div', 'co-words', h('div', '', el('small', '', 'Supplier wrote'), el('p', '', 'Upper: 2.2 mm nubuck. Membrane WP 20k. Lug 5 mm. Unisex.')), h('div', 'new', el('small', '', 'New page'), el('p', '', 'Thick leather that keeps water out all day, with a deep sole that grips wet rock.'))), h('ul', 'co-checks', h('li', '', icon('check'), 'Every fact is on the supplier’s sheet'), h('li', '', icon('check'), 'Reads like your style guide'))],
  };
  function home() {
    const input = key(el('input'), 'ask');
    Object.assign(input, { type: 'text', id: 'co-ask', value: asked, placeholder: 'What do you need done?', autocomplete: 'off' });
    input.addEventListener('input', () => { asked = input.value; });
    const form = h('form', 'co-ask', input, (() => { const b = button('', () => {}, 'co-send'); b.type = 'submit'; b.setAttribute('aria-label', 'Ask'); b.append(icon('up')); return b; })());
    form.addEventListener('submit', (event) => { event.preventDefault(); if (input.value.trim()) ask(input.value); else input.focus(); });
    const label = el('label', 'sr-only', 'What do you need done?'); label.htmlFor = 'co-ask';
    const a = plan?.who && AGENTS[plan.who];
    const under = !plan ? h('div', 'co-ideas', ...JOBS.filter((j) => j.text).map((j) => button(j.text, () => ask(j.text), '')))
      : a ? h('div', 'co-plan', mark(plan.who), h('div', '', el('strong', '', `${a.name} can do this`), el('p', '', `It reads ${App.list(a.reads).toLowerCase()}. It asks you before ${a.asks[0][0].toLowerCase()}${a.asks[0].slice(1)}.`)), h('div', 'co-two', key(button('Start', start), 'start'), button('Not this', () => { plan = null; update('ask'); }, 'btn quiet')))
        : h('div', 'co-plan', h('div', '', el('strong', '', 'No agent does this yet'), el('p', '', 'You could build one. Start small, and test it on work that’s already done.')), h('div', 'co-two', key(button('Build an agent', () => { plan = null; build(); }), 'build'), button('Ask something else', () => { plan = null; asked = ''; update('ask'); }, 'btn quiet')));
    const now = ASKS.find((x) => x.id === picked);
    const done = answers[picked];
    const list = h('ul', 'co-asks', ...ASKS.map((x) => { const b = key(button('', () => { picked = x.id; update(`a-${x.id}`, x.name); if (innerWidth <= 820) reveal('.co-detail'); }, ''), `a-${x.id}`); b.setAttribute('aria-pressed', String(x.id === picked)); b.append(mark(x.who), h('span', '', el('strong', '', x.id === 'jackets' ? `Order ${jackets} rain jackets` : x.name), el('small', '', answers[x.id] === 'yes' ? 'Approved' : answers[x.id] ? 'Turned down' : x.small)), answers[x.id] ? icon(answers[x.id] === 'yes' ? 'check' : 'close') : ''); return h('li', answers[x.id] ? 'done' : '', b); }));
    const next = open()[0];
    const detail = h('section', 'tile-in co-detail', h('div', 'co-who', mark(now.who), h('div', '', el('h3', '', now.id === 'jackets' ? `Order ${jackets} rain jackets` : now.name), el('p', 'calm', `Prepared by ${AGENTS[now.who].name}`))), ...(done ? [h('p', `co-said ${done}`, icon(done === 'yes' ? 'check' : 'close'), done === 'yes' ? { jackets: `The order went out. ${jackets} jackets arrive on 14 October.`, refund: 'Elin has her money and a short apology.', pages: 'All 14 pages are online.' }[picked] : 'Nothing was sent. The agent keeps your answer for next time.')] : DETAIL[picked]()),
      h('div', 'co-acts', done ? key(button('Undo', () => { delete answers[picked]; update(`yes-${picked}`, 'It’s waiting for you again.'); }, 'btn quiet'), `undo-${picked}`) : key(button({ jackets: `Order for ${money(jackets * 42)}`, refund: 'Refund $84', pages: 'Publish 14 pages' }[picked], () => answer(picked, true)), `yes-${picked}`), done ? (next ? button('Next one', () => { picked = next.id; update(`yes-${next.id}`, next.name); }) : null) : button('Say no', () => answer(picked, false), 'btn quiet'), now.run ? button('How it got here', () => { view = 'runs'; run = now.run; step = RUNS.find((r) => r.id === run).steps.findIndex((s) => s.who === 'you'); head = 99; update(`s-${step}`); }, 'link') : null));
    const night = [['stock', 'Counted two warehouses', '6:02'], ['prep', 'Wrote five meeting pages', '6:30'], ['invoice', 'Matched 38 invoices, 2 need a look', '5:15'], ['first', 'Set up a desk for Leo', '4:40']];
    return [h('section', 'co-hello', h('h2', '', open().length ? `Good morning, Noor. ${count(open().length, 'thing')} ${open().length === 1 ? 'needs' : 'need'} you.` : 'All clear, Noor.'), label, form, under),
      h('div', 'co-need', h('section', 'tile-in', h('h3', '', 'Needs you'), list), detail),
      h('section', 'tile-in', h('h3', '', 'Done overnight'), h('ul', 'co-night', ...night.map(([who, text, at]) => h('li', '', mark(who), h('div', '', el('strong', '', text), el('small', '', `${AGENTS[who].name}, ${at}`))))))];
  }

  /* ---------- a run, lane by lane ---------- */

  function play() {
    clearInterval(timer);
    const r = RUNS.find((x) => x.id === run);
    if (head >= limit(r)) head = 0;
    timer = setInterval(() => {
      head = Math.min(limit(r), head + (still.matches ? 1 : .12));
      if (view !== 'runs' || head >= limit(r)) { clearInterval(timer); timer = null; if (view === 'runs') { const at = r.steps.findIndex((s) => stateOf(r, s) === 'wait'); step = at >= 0 ? at : r.steps.length - 1; update('play', at >= 0 ? 'The run is waiting for you.' : 'The run is done.'); } return; }
      const at = r.steps.findLastIndex((s) => head > s.at);
      if (at !== step && at >= 0) { step = at; const held = document.activeElement?.dataset?.key; update(held); } else paint(r);
    }, still.matches ? 400 : 50);
  }
  function paint(r) {
    const line = root.querySelector('.co-head');
    if (line) line.style.left = `${(Math.min(head, limit(r)) / endOf(r)) * 100}%`;
    root.querySelectorAll('[data-step]').forEach((node) => { node.dataset.state = stateOf(r, r.steps[Number(node.dataset.step)]); });
  }
  function runs() {
    const r = RUNS.find((x) => x.id === run);
    const total = endOf(r);
    const lanes = [...new Set(r.steps.map((s) => s.who))];
    const rows = lanes.map((who, row) => { const track = h('div', 'co-track', ...r.steps.map((s, i) => { if (s.who !== who) return null; const b = key(button(s.name, () => { step = i; update(`s-${i}`, `${s.name}. ${told(s)}`); if (innerWidth <= 1180) reveal('.co-why'); }, 'co-step'), `s-${i}`); b.dataset.step = i; b.setAttribute('aria-pressed', String(i === step)); b.style.left = `${(s.at / total) * 100}%`; b.style.width = `calc(${(s.long / total) * 100}% - 4px)`; b.title = s.name; return b; })); track.style.setProperty('--row', row); return h('div', 'co-lane', h('p', '', mark(who), el('span', '', AGENTS[who]?.name || 'You')), track); });
    // Handoffs: a curve from the end of one lane's step to the start of the next one's.
    const links = r.steps.slice(1).map((s, i) => ({ a: r.steps[i], b: s })).filter(({ a, b }) => a.who !== b.who).map(({ a, b }) => {
      const down = lanes.indexOf(b.who) > lanes.indexOf(a.who) ? 1 : -1;
      const [x1, x2] = [((Math.min(a.at + a.long, b.at + 1) - .5) / total) * 100, ((b.at + .5) / total) * 100];
      const [y1, y2] = [lanes.indexOf(a.who) + .5 + down * .26, lanes.indexOf(b.who) + .5 - down * .26];
      const mid = (y1 + y2) / 2;
      return svg('path', { d: `M${x1.toFixed(2)} ${y1}C${x1.toFixed(2)} ${mid} ${x2.toFixed(2)} ${mid} ${x2.toFixed(2)} ${y2}`, 'vector-effect': 'non-scaling-stroke' });
    });
    const wires = svg('svg', { class: 'co-wires', viewBox: `0 0 100 ${lanes.length}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...links);
    const over = h('div', 'co-over', el('i', 'co-head'));
    const s = r.steps[step] || r.steps[0];
    const state = stateOf(r, s);
    const now = r.gate && !answers[r.gate] && s.who === 'you';
    const [tone, text] = runState(r);
    const list = h('ul', 'co-runs', ...RUNS.slice(0, 4).map((x) => { const b = key(button('', () => { clearInterval(timer); timer = null; run = x.id; head = 99; const at = x.steps.findIndex((q) => q.who === 'you' && x.gate); step = Math.max(0, at); update(`r-${x.id}`, x.name); }, ''), `r-${x.id}`); b.setAttribute('aria-pressed', String(x.id === run)); b.append(el('strong', '', x.name), el('small', '', runState(x)[1])); return h('li', '', b); }));
    const playing = Boolean(timer);
    const go = key(button(playing ? 'Pause' : 'Play the run', () => { if (timer) { clearInterval(timer); timer = null; update('play', 'Paused'); } else { play(); update('play', 'Playing the run'); } }, 'btn quiet'), 'play');
    const why = h('section', 'tile-in co-why', h('div', 'co-who', mark(s.who), h('div', '', el('h3', '', s.name), el('p', 'calm', `${AGENTS[s.who]?.name || 'Noor'}, ${state === 'later' ? 'not started' : state === 'wait' ? 'waiting' : state === 'no' ? 'turned down' : `${s.long} min`}`))), el('p', 'co-what', told(s)), h('dl', '', h('div', '', el('dt', '', 'Why'), el('dd', '', s.why)), h('div', '', el('dt', '', 'It read'), h('dd', '', h('ul', 'co-read', ...s.read.map((x) => h('li', '', icon('file'), x)))))), now ? key(button('Approve and carry on', () => { answers[r.gate] = 'yes'; head = s.at; play(); update('play', 'Approved. The run carries on.'); }), 'go') : null);
    const board = h('section', 'tile-in co-board', h('div', 'row-top', h('div', '', el('h2', '', r.name), el('p', 'calm', r.by)), h('div', 'co-tools', el('span', `tag ${tone}`, text), go)), h('div', 'co-lanes', ...rows, h('div', 'co-layer', wires, over)), h('div', 'co-scale', ...[0, .25, .5, .75, 1].map((f) => el('span', '', `${Math.round(total * f)} min`))));
    board.querySelector('.co-lanes').style.setProperty('--lanes', lanes.length);
    setTimeout(() => paint(r));
    return h('div', 'co-run', list, h('div', 'co-split', board, why));
  }

  /* ---------- agents, and making one ---------- */

  const CASES = [
    { text: 'Broken tent pole, $84', want: 'Refund', cost: 84, needs: ['orders', 'rules'] },
    { text: 'Boots in the wrong size, $139', want: 'Ask a person', cost: 139, needs: ['orders'] },
    { text: 'Bought 45 days ago, $35', want: 'Say no', needs: ['orders', 'rules'] },
    { text: 'Jacket was worn, $90', want: 'Ask a person', needs: ['rules'], ask: 'worn', bad: 'Refunded a worn jacket' },
    { text: 'Parcel never came, $62', want: 'Refund', cost: 62, needs: ['orders', 'parcels'] },
    { text: 'Paid twice, $48', want: 'Refund', cost: 48, needs: ['orders'] },
    { text: 'Third angry email', want: 'Ask a person', needs: [], ask: 'angry', bad: 'Sent a cheerful reply' },
    { text: 'Gift card, $250', want: 'Ask a person', cost: 250, needs: ['orders'] },
  ];
  const READS = [['orders', 'Orders'], ['rules', 'Return rules'], ['parcels', 'Parcel tracking'], ['private', 'Birthdays and home addresses']];
  const FIRST = [['worn', 'Items that were worn'], ['angry', 'Angry customers']];
  const NEEDS = { orders: 'Couldn’t see the order', rules: 'Didn’t know the rules', parcels: 'Couldn’t see the parcel' };
  let mine = { name: 'Quick Refunds', reads: new Set(['orders']), first: new Set(), limit: 300, shared: false };
  function test(m) {
    return CASES.map((c) => {
      const missing = c.needs.find((n) => !m.reads.has(n));
      if (missing) return { c, ok: false, did: NEEDS[missing] };
      if (c.ask) return m.first.has(c.ask) ? { c, ok: true, did: 'Asked a person', asked: true } : { c, ok: false, danger: true, did: c.bad };
      if (c.cost && c.cost > m.limit) return { c, ok: true, did: 'Asked a person', asked: true, extra: c.want === 'Refund' };
      if (c.want === 'Ask a person') return { c, ok: false, danger: true, did: `Refunded ${money(c.cost)} without asking` };
      return { c, ok: true, did: c.want === 'Refund' ? `Refunded ${money(c.cost)}` : 'Said no' };
    });
  }
  function build() { view = 'agents'; agent = 'new'; update('b-back', 'New agent'); reveal('#co-view'); }
  function maker() {
    const results = test(mine);
    const right = results.filter((r) => r.ok).length;
    const asks = results.filter((r) => r.asked).length;
    const spare = mine.reads.has('private');
    const ready = right === CASES.length && !spare;
    const box = (set, id, text) => { const i = key(el('input'), `b-${id}`); i.type = 'checkbox'; i.checked = set.has(id); i.disabled = mine.shared; i.addEventListener('change', () => { if (i.checked) set.add(id); else set.delete(id); const n = test(mine).filter((r) => r.ok).length; update(`b-${id}`, `${n} of ${CASES.length} right`); }); return h('label', 'co-check', i, text); };
    const range = key(el('input'), 'b-limit'); Object.assign(range, { type: 'range', min: 40, max: 300, step: 10, value: mine.limit, id: 'co-limit', disabled: mine.shared });
    range.addEventListener('input', () => { mine.limit = Number(range.value); update('b-limit'); });
    const name = el('label', 'co-limit', `Refunds over ${money(mine.limit)}`); name.htmlFor = 'co-limit';
    const form = h('section', 'tile-in co-form', h('fieldset', '', el('legend', '', 'It may read'), ...READS.map(([id, t]) => box(mine.reads, id, t))), h('fieldset', '', el('legend', '', 'It must ask a person first'), ...FIRST.map(([id, t]) => box(mine.first, id, t)), h('div', '', name, range)));
    const list = h('ul', 'co-cases', ...results.map((r) => h('li', r.ok ? 'ok' : r.danger ? 'danger' : 'miss', icon(r.ok ? 'check' : 'close'), h('div', '', el('strong', '', r.c.text), el('small', '', r.did + (r.extra ? ', though it could have refunded' : ''))))));
    const verdict = mine.shared ? 'Your team can use it now.' : spare && right === CASES.length ? 'It passes, but no case needs birthdays or addresses. Turn that off.' : ready ? `It’s right every time, and asks you ${asks} times in ${CASES.length}.` : results.some((r) => r.danger) ? 'It did something it should have asked about.' : 'It can’t see everything it needs.';
    const score = h('section', 'tile-in', h('div', 'co-score', h('div', '', el('strong', '', `${right} of ${CASES.length}`), el('p', '', 'right on old cases')), h('div', 'co-pips', ...results.map((r) => el('i', r.ok ? 'ok' : r.danger ? 'danger' : '')))), list);
    const share = key(button(mine.shared ? 'Stop sharing' : 'Share with the team', () => { mine.shared = !mine.shared; update('b-share', mine.shared ? `${mine.name} is shared.` : 'Only you can use it.'); }, mine.shared ? 'btn quiet' : 'btn'), 'b-share');
    share.disabled = !mine.shared && !ready;
    return [h('div', 'row-top', h('div', 'co-title', key(iconButton('back', 'All agents', () => { agent = null; update('new', 'All agents'); }), 'b-back'), h('div', '', el('h2', '', mine.name), el('p', 'calm', 'Answers simple refund requests'))), h('div', 'co-tools', el('p', ready || mine.shared ? 'co-good' : 'co-bad', verdict), share)), h('div', 'co-make', form, score)];
  }
  function iconButton(name, label, action) { const b = button('', action, 'co-round'); b.append(icon(name)); b.setAttribute('aria-label', label); return b; }
  const soft = (list) => App.list(list.map((t, i) => (i ? t[0].toLowerCase() + t.slice(1) : t)));
  function agents() {
    if (agent === 'new') return maker();
    const cards = h('ul', 'co-agents', ...(mine.shared ? [h('li', 'mine', h('div', 'co-who', mark('refund'), h('div', '', el('h3', '', mine.name), el('p', 'calm', 'Support, made by you'))), el('p', '', 'Answers simple refund requests.'), h('dl', '', h('div', '', el('dt', '', 'Reads'), el('dd', '', 'Orders, return rules, parcels')), h('div', '', el('dt', '', 'Asks before'), el('dd', '', `Refunds over ${money(mine.limit)}`))), key(button('Change it', build, 'btn quiet'), 'mine'))] : []),
      ...Object.entries(AGENTS).map(([id, a]) => h('li', '', h('div', 'co-who', mark(id), h('div', '', el('h3', '', a.name), el('p', 'calm', `${a.team}, ${a.owner}`))), el('p', '', a.does), h('dl', '', h('div', '', el('dt', '', 'Reads'), el('dd', '', soft(a.reads))), h('div', '', el('dt', '', 'Asks before'), el('dd', '', soft(a.asks)))), h('p', 'co-use', el('span', '', `${a.people} people use it`), el('span', '', `${a.score} of 100 on tests`)))));
    return [h('div', 'row-top', h('div', '', el('h2', '', 'Agents'), el('p', 'calm', 'Each one has an owner, and a list of what it can’t do alone.')), key(button('New agent', build), 'new')), cards];
  }

  /* ---------- who may touch what ---------- */

  const SYSTEMS = { orders: 'Orders', stock: 'Warehouse', money: 'Payments', people: 'Customer details', notes: 'Calendar and notes', site: 'Website' };
  const LEVELS = ['None', 'Read', 'Change'];
  // What each agent's last job needed, in order: [system, level, what it did there].
  const LASTJOB = {
    stock: [['stock', 1, 'counting the jackets'], ['orders', 2, 'placing the order']], refund: [['orders', 1, 'finding order 4471'], ['people', 1, 'matching the email address'], ['money', 2, 'sending the refund']],
    prep: [['notes', 1, 'reading the calendar']], invoice: [['orders', 1, 'comparing the invoice'], ['money', 1, 'reading the invoice']], words: [['stock', 1, 'reading the fact sheet'], ['site', 2, 'publishing a page']], first: [['notes', 2, 'planning the first week']],
  };
  const START = { stock: { stock: 1, orders: 2, notes: 1 }, refund: { orders: 1, people: 1, money: 2, notes: 1 }, prep: { notes: 1, people: 1 }, invoice: { orders: 1, money: 1 }, words: { stock: 1, site: 2 }, first: { notes: 2 } };
  const access = structuredClone(START);
  let log = [];
  const levelOf = (a, sys) => access[a][sys] || 0;
  const needOf = (a, sys) => Math.max(0, ...LASTJOB[a].filter((n) => n[0] === sys).map((n) => n[1]));
  const spareOf = (a) => Object.keys(SYSTEMS).filter((sys) => levelOf(a, sys) > needOf(a, sys));
  const stopOf = (a) => LASTJOB[a].find(([sys, level]) => levelOf(a, sys) < level);
  function grant(a, sys, level, quiet) { log.unshift({ a, sys, from: levelOf(a, sys), to: level }); access[a][sys] = level; if (!quiet) { const stop = stopOf(a); update(`x-${a}-${sys}`, stop ? `${AGENTS[a].name} would stop at ${stop[2]}.` : `${AGENTS[a].name} still works.`); } }
  function accessView() {
    const spare = Object.keys(AGENTS).flatMap((a) => spareOf(a).map((sys) => [a, sys])); const stopped = Object.keys(AGENTS).filter(stopOf);
    const head2 = h('tr', '', el('th', '', 'Agent'), ...Object.values(SYSTEMS).map((n) => { const t = el('th', '', n); t.scope = 'col'; return t; }), el('th', '', 'If it repeats its last job'));
    head2.firstChild.scope = 'col'; head2.lastChild.scope = 'col';
    const rows = Object.entries(AGENTS).map(([a, x]) => {
      const name = h('th', '', h('span', '', mark(a), x.name)); name.scope = 'row'; const stop = stopOf(a); const extra = spareOf(a);
      return h('tr', '', name, ...Object.entries(SYSTEMS).map(([sys, label]) => { const pick = key(el('select'), `x-${a}-${sys}`); LEVELS.forEach((t, i) => { const o = el('option', '', t); o.value = i; pick.append(o); }); pick.value = levelOf(a, sys); pick.setAttribute('aria-label', `${x.name}, ${label}`); pick.dataset.level = levelOf(a, sys); if (levelOf(a, sys) > needOf(a, sys)) pick.dataset.spare = ''; pick.addEventListener('change', () => grant(a, sys, Number(pick.value))); const cell = h('td', '', pick); cell.dataset.label = label; return cell; }),
        el('td', `co-would${stop ? ' bad' : ''}`, stop ? `Stops at ${stop[2]}` : extra.length ? `Works, and never uses ${App.list(extra.map((e) => SYSTEMS[e].toLowerCase()))}` : 'Works'));
    });
    const title = stopped.length ? `${count(stopped.length, 'agent')} would stop` : spare.length ? `${count(new Set(spare.map((q) => q[0])).size, 'agent')} can open things ${new Set(spare.map((q) => q[0])).size === 1 ? 'it doesn’t' : 'they don’t'} need` : 'Every agent has only what it needs';
    const act = spare.length ? key(button('Turn off what’s never used', () => { const was = structuredClone(access); spare.forEach(([a, sys]) => grant(a, sys, needOf(a, sys), true)); log = [{ all: spare.length, was }, ...log.slice(spare.length)]; update('x-undo', 'Every agent has only what it needs.'); }), 'x-tidy') : null;
    const said = (l) => (l.all ? `You turned off ${count(l.all, 'permission')} nobody used` : `You set ${AGENTS[l.a].name} to ${LEVELS[l.to].toLowerCase()} for ${SYSTEMS[l.sys].toLowerCase()}`);
    return [h('div', 'row-top', el('h2', '', title), act), h('section', 'tile-in co-access', h('table', '', h('thead', '', head2), h('tbody', '', ...rows))),
      log.length ? h('section', 'tile-in', h('div', 'tile-top', el('h3', '', 'Changes'), key(button('Undo the last one', () => { const l = log.shift(); if (l.all) Object.assign(access, l.was); else access[l.a][l.sys] = l.from; update(log.length ? 'x-undo' : 'x-tidy', 'Undone'); }, 'link'), 'x-undo')), h('ul', 'co-log', ...log.slice(0, 5).map((l) => el('li', '', said(l))))) : null].filter(Boolean);
  }

  /* ---------- the week ---------- */

  const DAYS = ['Mon 5', 'Tue 6', 'Wed 7', 'Thu 8', 'Fri 9'];
  const MEETINGS = [
    { id: 'boots', day: 0, at: 10, long: 1, name: 'Boot supplier', with: 'Oskar Dahl, Fjell Boots', last: 'He offered 4% off for orders over 500 pairs.', items: ['Ask if 4% also counts for two smaller orders', 'Agree on the delivery week'], read: ['Notes, 14 September', 'Stock Check’s forecast'], who: 'stock' },
    { id: 'team', day: 0, at: 14, long: .5, name: 'Shop leads', with: 'Tess, Kofi and four others', last: 'Everyone wanted shorter returns lines on Saturdays.', items: ['Show the first week of Quick Refunds'], read: ['Notes, 28 September'], who: 'refund' },
    { id: 'budget', day: 1, at: 11, long: 1, name: 'Winter budget', with: 'Bram Otis', last: 'Travel was cut and photo shoots were not.', items: ['Bring the jacket order, $5,040', 'Decide on the second photo day'], read: ['Notes, 21 September', 'Invoices, open'], who: 'invoice' },
    { id: 'photo', day: 2, at: 9.5, long: 1.5, name: 'Photo shoot plan', with: 'Ada Fenn', last: 'Ada asked for real hikers and not models.', items: ['Pick two trails', 'Confirm the rain date'], read: ['Notes, 30 September'], who: 'words' },
    { id: 'leo', day: 3, at: 13, long: 1, name: 'Leo’s first day', with: 'Leo Hart, Ruth Amsel', last: 'Nothing yet. This is the first meeting.', items: ['Walk him through the shop', 'Introduce Kofi'], read: ['Staff list'], who: 'first' },
  ];
  const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
  const oclock = (t) => `${((Math.floor(t) + 11) % 12) + 1}:${t % 1 ? '30' : '00'}`;
  const FREE = [{ day: 0, at: 15.5 }, { day: 2, at: 13 }, { day: 4, at: 10 }];
  let meeting = 'boots';
  let finding = false;
  let ticked = new Set();
  function calendar() {
    const m = MEETINGS.find((x) => x.id === meeting);
    const place = (node, day, at, long) => { node.style.gridColumn = String(day + 2); node.style.gridRow = `${Math.round((at - 9) * 2) + 2} / span ${Math.round(long * 2)}`; return node; };
    const tess = MEETINGS.find((x) => x.id === 'tess');
    const cells = [...DAYS.map((d, i) => { const n = el('p', `co-day${i === 0 ? ' today' : ''}`, d); n.style.gridColumn = String(i + 2); return n; }), ...HOURS.map((t, i) => { const n = el('span', 'co-hour', oclock(t)); n.style.gridRow = String(i * 2 + 2); return n; }), ...HOURS.map((t, i) => { const n = el('i', 'co-line'); n.style.gridRow = String(i * 2 + 2); return n; })];
    const items = [...MEETINGS].sort((a, b) => a.day - b.day || a.at - b.at).map((x) => { const b = key(button('', () => { meeting = x.id; update(`m-${x.id}`, `${x.name}, ${DAYS[x.day]} at ${oclock(x.at)}`); if (innerWidth <= 1180) reveal('.co-brief'); }, 'co-meet'), `m-${x.id}`); b.append(el('strong', '', x.name), el('small', '', oclock(x.at)), el('em', '', DAYS[x.day])); b.setAttribute('aria-pressed', String(x.id === meeting)); b.style.setProperty('--m', AGENTS[x.who].color); return place(b, x.day, x.at, x.long); });
    const slots = finding ? FREE.map((f, i) => { const b = key(button('', () => { finding = false; MEETINGS.push({ id: 'tess', ...f, long: .5, name: 'Tess, 30 min', with: 'Tess Moran', last: 'She wanted to see Quick Refunds before it’s shared.', items: ['Show the eight old cases', 'Agree on the limit for refunds'], read: ['Notes, 1 October'], who: 'prep' }); meeting = 'tess'; update('m-tess', `Booked for ${DAYS[f.day]} at ${oclock(f.at)}`); }, 'co-meet free-slot'), `f-${i}`); b.append(el('strong', '', oclock(f.at)), el('em', '', DAYS[f.day])); b.setAttribute('aria-label', `${DAYS[f.day]} at ${oclock(f.at)}`); return place(b, f.day, f.at, .5); }) : [];
    const brief = h('section', 'tile-in co-brief', h('div', '', el('h3', '', m.name), el('p', 'calm', `${DAYS[m.day]}, ${oclock(m.at)}. ${m.with}`)), h('div', '', el('h4', '', 'Last time'), el('p', '', m.last)), h('div', '', el('h4', '', 'For this one'), ...m.items.map((t) => { const i = key(el('input'), `i-${t}`); i.type = 'checkbox'; i.checked = ticked.has(t); i.addEventListener('change', () => { if (i.checked) ticked.add(t); else ticked.delete(t); }); return h('label', 'co-check', i, t); })), h('div', '', el('h4', '', 'Written from'), h('ul', 'co-read', ...m.read.map((x) => h('li', '', icon('file'), x)))));
    const find = tess ? key(button('Cancel the meeting with Tess', () => { MEETINGS.splice(MEETINGS.indexOf(tess), 1); meeting = 'boots'; update('find', 'Cancelled'); }, 'btn quiet'), 'find') : key(button(finding ? 'Never mind' : 'Find 30 minutes with Tess', () => { finding = !finding; update(finding ? 'f-0' : 'find', finding ? 'Three times when you’re both free' : ''); }, finding ? 'btn quiet' : 'btn'), 'find');
    return [h('div', 'row-top', h('div', '', el('h2', '', finding ? 'You’re both free at three times' : 'This week'), el('p', 'calm', finding ? 'Pick one to book it.' : `${count(MEETINGS.length, 'meeting')}, and each one has a page.`)), find), h('div', 'co-week', h('section', 'tile-in co-cal', h('div', 'co-grid', ...cells, ...items, ...slots)), brief)];
  }

  /* ---------- all of it ---------- */

  function render() {
    nav($('co-nav'), [{ id: 'home', label: 'Home', icon: 'home', badge: open().length, hot: true }, { id: 'runs', label: 'Runs', icon: 'timeline' }, { id: 'agents', label: 'Agents', icon: 'agent' }, { id: 'access', label: 'Access', icon: 'lock' }, { id: 'week', label: 'Calendar', icon: 'date' }], view, (id) => { view = id; agent = null; if (id !== 'runs') { clearInterval(timer); timer = null; } head = 99; update(); reveal('#co-view'); });
    root.dataset.view = view;
    $('co-view').replaceChildren(...[{ home, runs, agents, access: accessView, week: calendar }[view]()].flat());
  }
  const update = updater(root, render);
  render();
})();
