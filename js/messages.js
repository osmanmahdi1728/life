// The message desk. A real trained model (js/reader.js) says what each message is about.
// Ordinary code finds the facts, picks the reply and decides what a person has to see.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, reveal, recall, remember } = App;
  const root = $('ms');
  const words = Reader.lexicon(READER_WORDS);
  let model = READER_MODEL;

  const TOPICS = { track: 'Where is it', time: 'Change the time', address: 'Change the address', damage: 'Damage', bill: 'Bill or price', access: 'Note for the driver', return: 'Return or cancel', person: 'Something else' };
  // The help page. Every reply uses these sentences, so changing one here changes the replies.
  const HELP = {
    track: 'You’ll get a text message when the driver is one stop away.',
    time: 'You can change the day for free until the truck is loaded.',
    address: 'You can change the address for free until the truck is loaded.',
    bill: 'Your invoice is sent by email on the day of delivery. Prices include tax.',
    access: 'Your driver reads your note before leaving the last stop.',
    return: 'We collect returns for free within 30 days. The refund takes 5 working days.',
  };
  const ORDERS = [
    { id: 'NL-48213', name: 'June Park', thing: 'oak table', when: 'today at 2:40 PM', loaded: true, to: '12 Fern Street' },
    { id: 'NL-50177', name: 'Theo Martin', thing: 'washing machine', when: 'on Thursday, 10 to 12', to: '480 Harbour Street' },
    { id: 'NL-61204', name: 'Ada Kim', thing: 'bookshelf', when: 'on Friday, 1 to 3', to: '31 Dock Street' },
    { id: 'NL-33960', name: 'Eastgate Clinic', thing: 'cold medicine', when: 'today at 10:34 AM', loaded: true, medicine: true, to: '2 Eastgate Avenue' },
    { id: 'NL-20988', name: 'Lou Becker', thing: 'sofa', when: 'yesterday', done: true, to: '77 Station Avenue' },
    { id: 'NL-39015', name: 'Mara Singh', thing: 'crib', when: 'on Monday, 8 to 10', to: '9 Pine Street' },
  ];
  const TEAM = { damage: 'Priya in claims', bill: 'Owen in billing', person: 'Marc at the front desk', medicine: 'Rosa’s dispatcher' };
  let inbox = [
    ['Theo Martin', 'hi, somthing came up at work and i cant be home thursday. could NL-50177 come saturday instead? thx'],
    ['June Park', 'I took the day off for this. Is somebody actually on the way with NL-48213?'],
    ['Lou Becker', 'Unpacked the sofa from NL-20988 and one of the legs is snapped off. There’s a rip in the back too.'],
    ['Ada Kim', 'We just moved! Please send NL-61204 to 210 Birch Avenue'],
    ['Eastgate Clinic', 'NL-33960 has to be here before noon, where is the driver?'],
    ['Mara Singh', 'Found a crib from my sister so we don’t need NL-39015 any more, how do I cancel'],
    ['Sam Ortiz', 'The gate code is 5530 and the elevator is out, so use the stairs on the left'],
    ['Birch & Sons', 'We’re a furniture chain and want to discuss a yearly contract'],
    ['June Park', 'Why did I pay $140 more than the quote for NL-48213??'],
    ['Unknown', 'I still haven’t got my parcel'],
  ].map(([from, text], i) => ({ id: i, from, text, state: 'open' }));

  let view = recall('view', ['inbox', 'help', 'tests'], 'inbox');
  let open = inbox[0];
  let limit = 80;
  let writing = false;
  let allWrong = false;
  let taught = []; // { text, topic, before, after, model }
  let note = '';

  const pct = (n) => Math.min(99, Math.round(n * 100));

  /* ---------- facts and rules: ordinary code ---------- */

  const DAYS = /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week)\b/gi;
  function facts(text) {
    const id = text.match(/\bnl[- ]?(\d{5})\b/i);
    const place = text.match(/\b\d{1,5} [A-Z][\p{L}’']+(?: [A-Z][\p{L}’']+)? (?:Street|Avenue|Road|Lane|Boulevard)\b/u);
    const days = [...text.matchAll(DAYS)].map((m) => m[0][0].toUpperCase() + m[0].slice(1).toLowerCase());
    const money = text.match(/\$\s?(\d[\d,.]*)/);
    return { number: id && `NL-${id[1]}`, order: id && ORDERS.find((o) => o.id === `NL-${id[1]}`), place: place?.[0], day: days.at(-1), money: money && Number(money[1].replace(/,/g, '')) };
  }
  // What to do with a message, and why. The rules come before the model's own certainty.
  function decide(message) {
    const f = facts(message.text);
    const read = message.topic ? { topic: message.topic, sure: 1 } : Reader.read(model, words, message.text);
    const o = f.order;
    const person = (who, why) => ({ f, read, who, why });
    const reply = (text, ...from) => ({ f, read, reply: text, from });
    if (read.topic === 'damage') return person(TEAM.damage, 'Damage always goes to a person.');
    if (o?.medicine) return person(TEAM.medicine, 'Medicine always goes to a person.');
    if (f.money > 100) return person(TEAM.bill, 'Anything over $100 goes to a person.');
    if (read.topic === 'person') return person(TEAM.person, 'None of the prepared replies fit.');
    if (read.sure * 100 < limit) return person(TEAM.person, `It’s ${Math.round(read.sure * 100)}% sure, and your limit is ${limit}%.`);
    if (f.number && !o) return reply(`I can’t find order ${f.number}. Could you check the number? It’s on your confirmation email and starts with NL.`, 'Orders');
    if (!o && read.topic !== 'access' && read.topic !== 'bill') return reply('Could you send me your order number? It’s on your confirmation email and starts with NL.', 'Orders');
    const hi = o ? `Hi ${o.name.split(' ')[0]}, ` : 'Hi, ';
    const change = read.topic === 'time' || read.topic === 'address';
    if (change && o.loaded) return person(TEAM.person, 'The truck is already loaded, so someone has to call the driver.');
    switch (read.topic) {
      case 'track': return o.done ? reply(`${hi}your ${o.thing} was delivered ${o.when} to ${o.to}. If it isn’t there, reply to this message and a person will look into it.`, o.id) : reply(`${hi}your ${o.thing} arrives ${o.when}. ${HELP.track}`, o.id, 'track');
      case 'time': return f.day ? reply(`${hi}your ${o.thing} now comes on ${f.day}. I’ll send the hour the evening before. ${HELP.time}`, o.id, 'time') : reply(`${hi}which day suits you for your ${o.thing}? ${HELP.time}`, o.id, 'time');
      case 'address': return f.place ? reply(`${hi}your ${o.thing} now goes to ${f.place}. It still arrives ${o.when}. ${HELP.address}`, o.id, 'address') : reply(`${hi}what’s the full new address for your ${o.thing}? ${HELP.address}`, o.id, 'address');
      case 'bill': return reply(`${hi}${HELP.bill[0].toLowerCase()}${HELP.bill.slice(1)} If something looks wrong, tell me the amount and a person will check it.`, 'bill');
      case 'access': return reply(`${hi}thanks, I’ve added this to the driver’s notes. ${HELP.access}`, 'access');
      default: return o.done ? reply(`${hi}we can collect your ${o.thing}. ${HELP.return} Which day suits you?`, o.id, 'return') : reply(`${hi}I’ve stopped the delivery of your ${o.thing}. Nothing else to do. ${HELP.return}`, o.id, 'return');
    }
  }

  /* ---------- inbox ---------- */

  function list() {
    const rows = h('ul', 'ms-list', ...inbox.map((m) => {
      const b = key(button('', () => { open = m; writing = false; note = ''; update(`m-${m.id}`); reveal('#ms-open'); }, ''), `m-${m.id}`);
      if (m === open && !writing) b.setAttribute('aria-current', 'true');
      b.append(h('span', '', el('strong', '', m.from), el('small', '', m.text)), m.state === 'open' ? icon('next') : el('em', '', m.state === 'sent' ? 'Answered' : 'With a person'));
      return h('li', '', b);
    }));
    const write = key(button('Write a message', () => { writing = true; update('new'); reveal('#ms-open'); }, 'btn quiet wide'), 'write');
    return h('div', 'ms-side', write, rows);
  }
  function composer() {
    const area = key(el('textarea'), 'new'); Object.assign(area, { id: 'ms-new', rows: 5, maxLength: 400 });
    const name = el('label', '', 'Message from a customer'); name.htmlFor = 'ms-new';
    const error = el('p', 'ms-error', 'Write at least two words.'); error.hidden = true; error.id = 'ms-error';
    const add = () => {
      if (area.value.trim().split(/\s+/).length < 2) { error.hidden = false; area.setAttribute('aria-invalid', 'true'); area.setAttribute('aria-describedby', 'ms-error'); area.focus(); return; }
      open = { id: inbox.length, from: 'You', text: area.value.trim(), state: 'open' }; inbox = [open, ...inbox]; writing = false; note = '';
      const d = decide(open); update('topic', `${TOPICS[d.read.topic]}, ${Math.round(d.read.sure * 100)}% sure. ${d.reply || d.why}`);
    };
    const orders = h('p', 'calm', 'Orders you can use: ', ORDERS.slice(0, 3).map((o) => `${o.id} (${o.thing})`).join(', '), '.');
    return h('section', 'tile-in ms-open ms-write', name, area, error, orders, key(button('Read this message', add), 'read'));
  }
  // The words that decided the topic are marked. Each one was left out in turn to see what changed.
  function marked(message) {
    const parts = Reader.reasons(model, words, message.text);
    const most = [...parts].sort((a, b) => b.pull - a.pull).slice(0, 3).filter((p) => p.pull > .02);
    return h('p', 'ms-text', ...parts.map((p) => (most.includes(p) ? el('mark', '', p.word) : p.word)));
  }
  function message() {
    const m = open; const d = decide(m); const { f, read } = d;
    const topic = key(el('select'), 'topic'); topic.id = 'ms-topic';
    Object.entries(TOPICS).forEach(([id, name]) => { const o = el('option', '', name); o.value = id; topic.append(o); });
    topic.value = read.topic; topic.disabled = m.state !== 'open';
    topic.addEventListener('change', () => { m.topic = topic.value; note = ''; const now = decide(m); update('topic', now.reply || now.why); });
    const name = el('label', '', 'Topic'); name.htmlFor = 'ms-topic';
    const was = m.topic ? Reader.read(model, words, m.text).topic : null;
    const fix = m.topic && was !== m.topic && m.state === 'open' ? key(button('Teach it this topic', () => teach(m), 'btn quiet'), 'teach') : null;
    const found = [['Order', f.number && (f.order ? `${f.number}, ${f.order.thing}` : `${f.number}, not found`)], ['Day', f.day], ['Address', f.place], ['Amount', f.money && Kit.money(f.money)]].filter(([, v]) => v);
    const done = m.state !== 'open';
    const body = [];
    if (done) body.push(h('p', 'ms-done', icon('check'), m.state === 'sent' ? 'Reply sent' : `With ${m.who}`), m.state === 'sent' ? el('p', 'ms-sent', m.reply) : '', key(button('Undo', () => { m.state = 'open'; update('send', 'Undone'); }, 'link'), 'undo'));
    else if (d.reply) {
      const area = key(el('textarea'), 'reply'); Object.assign(area, { id: 'ms-reply', rows: 5, value: m.draft ?? d.reply }); area.addEventListener('input', () => { m.draft = area.value; });
      const label = el('label', '', 'Reply'); label.htmlFor = 'ms-reply';
      const from = h('p', 'ms-from', 'From ', ...d.from.flatMap((x, i) => [i ? ' and ' : '', HELP[x] ? key(button(`“${TOPICS[x]}” on the help page`, () => { view = 'help'; update(`help-${x}`); }, 'link'), `src-${x}`) : x.startsWith('NL') ? `order ${x}` : 'the order list']));
      body.push(h('div', 'ms-reply', label, area, from), h('div', 'ms-acts', key(button('Send reply', () => { m.state = 'sent'; m.reply = area.value; step('Reply sent.'); }), 'send'), key(button(`Give to ${TEAM.person.split(' ')[0]}`, () => { m.state = 'person'; m.who = TEAM.person; step(`With ${TEAM.person}.`); }, 'btn quiet'), 'give')));
    } else {
      body.push(h('div', 'ms-hand', el('h3', '', `This needs ${d.who}`), el('p', '', d.why)), h('div', 'ms-acts', key(button(`Give to ${d.who.split(/ |’/)[0]}`, () => { m.state = 'person'; m.who = d.who; step(`With ${d.who}.`); }), 'send')));
    }
    return h('section', 'tile-in ms-open', el('h2', '', m.from), marked(m),
      h('div', 'ms-facts', h('div', 'ms-topic', name, topic, m.topic ? '' : el('span', 'calm', `${pct(read.sure)}% sure`)), found.length ? h('dl', '', ...found.map(([a, b]) => h('div', '', el('dt', '', a), el('dd', '', b)))) : ''),
      fix, note ? el('p', 'ms-note', note) : null, ...body);
  }
  // Moves on to the next open message.
  function step(said) {
    const next = inbox.find((m) => m.state === 'open'); note = '';
    if (next) open = next;
    update(next ? 'send' : `m-${open.id}`, next ? `${said} Next, ${next.from}.` : `${said} The inbox is done.`);
  }
  // A correction is only kept if the exam doesn't get worse.
  function teach(m) {
    const before = exam(model).right; const next = Reader.teach(model, words, m.text, m.topic); const after = exam(next).right;
    if (after < before - 1) { note = `Not saved. It would now get ${after} of the ${READER_TESTS.length} test messages right instead of ${before}. Your topic is still used for this message.`; update('topic', note); return; }
    taught = [...taught, { text: m.text, topic: m.topic, before, after, model }]; model = next; scores = null;
    note = `Saved. It gets ${after} of the ${READER_TESTS.length} test messages right${after === before ? ', the same as before' : `, and it was ${before}`}.`;
    update('topic', note);
  }

  /* ---------- the exam ---------- */

  let scores = null;
  function exam(which) {
    const rows = READER_TESTS.map(([topic, text]) => ({ topic, text, read: Reader.read(which, words, text) }));
    return { rows, right: rows.filter((r) => r.read.topic === r.topic).length };
  }
  const at = (bar) => { const alone = scores.rows.filter((r) => r.read.sure * 100 >= bar && r.read.topic !== 'person' && r.read.topic !== 'damage'); return { alone: alone.length, wrong: alone.filter((r) => r.read.topic !== r.topic).length }; };
  function chart() {
    const W = 640; const H = 260; const L = 44; const R = 150; const B = 34; const T = 14;
    const bars = [30, 40, 50, 60, 70, 80, 90];
    const x = (b) => L + ((b - 30) / 65) * (W - L - R); const y = (v) => T + (1 - v / 100) * (H - T - B);
    const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ms-chart', role: 'img', 'aria-label': `At a limit of ${limit}%, it answers ${at(limit).alone} of ${scores.rows.length} alone and gets ${at(limit).wrong} wrong.` });
    const text = (tx, ty, words2, c = '') => { const t = svg('text', { x: tx, y: ty, class: c }); t.textContent = words2; return t; };
    [0, 50, 100].forEach((v) => pic.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), text(L - 8, y(v) + 5, `${v}%`, 'end')));
    pic.append(svg('line', { x1: x(limit), x2: x(limit), y1: T, y2: H - B, class: 'now' }), text(L, H - 6, 'Limit 30%'), text(x(90), H - 6, '90%', 'mid'));
    [['alone', (b) => (at(b).alone / scores.rows.length) * 100, 'Answered alone'], ['wrong', (b) => (at(b).wrong / Math.max(1, at(b).alone)) * 100, 'Of those, wrong']].forEach(([c, f, name]) => {
      pic.append(svg('polyline', { points: bars.map((b) => `${x(b)},${y(f(b))}`).join(' '), class: `line ${c}` }), ...bars.map((b) => svg('rect', { x: x(b) - 4, y: y(f(b)) - 4, width: 8, height: 8, class: `dot ${c}` })), svg('rect', { x: x(limit) - 7, y: y(f(limit)) - 7, width: 14, height: 14, class: `dot ${c}` }), text(x(90) + 16, y(f(90)) + 5, name, c));
    });
    return pic;
  }
  function tests() {
    scores ||= exam(model);
    const wrong = scores.rows.filter((r) => r.read.topic !== r.topic).sort((a, b) => b.read.sure - a.read.sure);
    const input = key(el('input'), 'limit'); Object.assign(input, { type: 'range', min: 30, max: 90, step: 5, value: limit, id: 'ms-limit' });
    const out = el('output', '', `${limit}% sure`); const name = h('label', '', 'Answer alone when at least ', out); name.htmlFor = 'ms-limit';
    const holder = el('div', ''); const line = el('p', 'ms-line');
    const draw = () => { const n = at(limit); out.textContent = `${limit}% sure`; line.textContent = `It answers ${n.alone} alone and gets ${n.wrong} of them wrong. A person reads the other ${scores.rows.length - n.alone}.`; holder.replaceChildren(chart()); };
    input.addEventListener('input', () => { limit = Number(input.value); draw(); }); input.addEventListener('change', () => Kit.say(line.textContent)); draw();
    const shown = allWrong ? wrong : wrong.slice(0, 5);
    return h('div', 'app-view', h('div', 'row-top', el('h2', '', `${scores.right} of ${scores.rows.length} test messages read correctly`)),
      h('section', 'tile-in ms-bar', name, input, line, holder),
      h('section', 'tile-in', el('h3', '', 'What it got wrong'), h('ul', 'ms-wrong', ...shown.map((r) => h('li', '', el('p', '', r.text), h('span', '', `Read as “${TOPICS[r.read.topic]}”, ${pct(r.read.sure)}% sure`), h('span', '', `It’s “${TOPICS[r.topic]}”`)))), wrong.length > 5 ? key(button(allWrong ? 'Show five' : `Show all ${wrong.length}`, () => { allWrong = !allWrong; update('more'); }, 'link'), 'more') : null),
      taught.length ? h('section', 'tile-in', el('h3', '', 'What you taught it'), h('ul', 'ms-wrong', ...taught.map((t) => h('li', '', el('p', '', t.text), el('span', '', TOPICS[t.topic]), el('span', '', `${t.before} right before, ${t.after} after`)))), key(button('Undo the last one', () => { model = taught.at(-1).model; taught = taught.slice(0, -1); scores = null; update('limit', 'Undone'); }, 'link'), 'untaught')) : null);
  }

  /* ---------- the help page ---------- */

  function help() {
    return h('div', 'app-view', h('div', 'row-top', h('div', '', el('h2', '', 'Help page'), el('p', 'calm', 'Replies use these sentences. Change one, and the next reply changes too.'))),
      h('section', 'tile-in ms-help', ...Object.keys(HELP).map((id) => {
        const area = key(el('textarea'), `help-${id}`); Object.assign(area, { id: `help-${id}`, rows: 2, value: HELP[id], maxLength: 220 });
        area.addEventListener('input', () => { if (area.value.trim()) HELP[id] = area.value.trim(); });
        const name = el('label', '', TOPICS[id]); name.htmlFor = area.id; return h('div', '', name, area);
      })));
  }

  function render() {
    nav($('ms-nav'), [{ id: 'inbox', label: 'Inbox', icon: 'message', badge: inbox.filter((m) => m.state === 'open').length }, { id: 'help', label: 'Help page', icon: 'file' }, { id: 'tests', label: 'Tests', icon: 'check' }], view, (id) => { view = id; update(); });
    root.dataset.view = view;
    if (view === 'inbox') { const pane = writing ? composer() : message(); pane.id = 'ms-open'; $('ms-view').replaceChildren(h('div', 'ms-body', list(), pane)); }
    else $('ms-view').replaceChildren(view === 'help' ? help() : tests());
  }
  const update = updater(root, render);
  render();
})();
