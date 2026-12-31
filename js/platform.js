// Internal Platform: a concept for a company's AI workspace. Agents prepare the work and a person decides.
// The hotels, the people, the agents and every number are invented. One state feeds every screen:
// clear something on Today and it is also done in the Inbox.
(() => {
  const { $, el, say } = Kit;
  const { h, svg, icon, count, key, still, recall, remember, reveal } = App;
  const root = $('bt');
  const view = $('bt-view');

  /* ---------- data ---------- */

  const AGENTS = [
    { id: 'guest', name: 'Guest Replies', team: 'Front desk', icon: 'message', does: 'Answers guest emails from each hotel’s own rules.', reads: ['Shared mailbox', 'Bookings', 'House rules'], asks: ['Sending a reply', 'Any refund'], spent: 212, budget: 300, score: 94, used: '10 min ago' },
    { id: 'rates', name: 'Rate Watch', team: 'Revenue', icon: 'chart', does: 'Compares room prices with hotels nearby.', reads: ['Bookings', 'Public prices'], asks: ['Changing a price'], spent: 342, budget: 400, score: 91, used: 'Now' },
    { id: 'supply', name: 'Supplier Desk', team: 'Finance', icon: 'truck', does: 'Matches each invoice with its order and delivery.', reads: ['Invoices', 'Orders'], asks: ['Paying anyone', 'Writing to a supplier'], spent: 96, budget: 250, score: 97, used: '1 h ago' },
    { id: 'rota', name: 'Rota Helper', team: 'People', icon: 'date', does: 'Finds who can take an empty shift.', reads: ['Rota', 'Time off'], asks: ['Offering a shift'], spent: 58, budget: 150, score: 92, used: '2 h ago' },
    { id: 'terms', name: 'Contract Reader', team: 'Legal', icon: 'file', does: 'Finds dates and terms in supplier contracts.', reads: ['Contracts'], asks: ['Sending a notice'], spent: 121, budget: 200, score: 95, used: 'Now' },
    { id: 'night', name: 'Night Audit', team: 'Finance', icon: 'moon', does: 'Closes the day’s books for each hotel at 2 AM.', reads: ['Payments', 'Bookings'], asks: ['Correcting an entry'], spent: 143, budget: 300, score: 99, used: '2:04 AM' },
  ];
  const agent = (id) => AGENTS.find((a) => a.id === id);
  const PEOPLE = { am: ['AM', 'Alex Morgan'], rb: ['RB', 'Rosa Blum'], dk: ['DK', 'Dev Kapoor'], lf: ['LF', 'Lena Fox'] };

  // `hard` means it can't be taken back, so the Inbox sends you to the full card first.
  const CARDS = [
    { id: 'lift', by: 'guest', title: 'Reply to 3 guests about the lift', from: 'Written from the repair note Dev posted at 8:40', act: 'Send 3 replies', done: '3 replies sent', risk: 'Can’t unsend', hard: true, body: mail },
    { id: 'price', by: 'rates', title: 'Raise 2 prices for the long weekend', from: 'Hotels nearby are 90% full', act: 'Apply 2 changes', done: '2 prices changed', risk: 'You can change them back', body: prices },
    { id: 'towels', by: 'supply', title: 'A towel invoice doesn’t match its order', from: 'Invoice 2207, compared with the delivery note', act: 'Ask the supplier', done: 'Question sent to the supplier', risk: 'Nothing is paid yet', body: invoice },
    { id: 'shift', by: 'rota', title: 'Saturday breakfast is missing a person', from: 'Marc is off sick until Monday', act: 'Offer it to Ines', done: 'Shift offered to Ines', risk: 'Ines can say no', body: shift },
    { id: 'laundry', by: 'terms', title: 'The laundry contract renews in 12 days', from: 'Clause 9, page 4', act: 'Draft the notice', done: 'Notice drafted for Lena to sign', risk: 'Only a draft', body: contract },
    { id: 'friday', by: 'rates', title: 'You’ve asked for this summary 4 Fridays in a row', from: 'Rooms sold, by hotel', act: 'Do it every Friday', done: 'Summary set for Fridays at 9 AM', risk: 'Turn it off any time', body: routine },
  ];
  const RUNS = [
    { id: 'contracts', by: 'terms', name: 'Checking 14 contracts for renewal dates', steps: ['Open the contracts folder', 'Find the renewal clause in each one', 'Compare the dates with the calendar', 'Write the list'], unit: 'Contract', items: ['Laundry', 'Lift repair', 'Coffee beans', 'Window cleaning', 'Linen', 'Fire alarms', 'Garden', 'Card terminals', 'Key cards', 'Pest control', 'Piano tuning', 'Pool', 'Waste', 'Wi-Fi'], found: (i) => ['renews Jan 12', 'renews Mar 1', 'no end date', 'renews Apr 30', 'ends Jun 15'][i % 5], at: 5 },
    { id: 'nearby', by: 'rates', name: 'Comparing prices at 9 hotels nearby', steps: ['Read tonight’s bookings', 'Look up each hotel nearby', 'Compare room by room', 'Suggest a price'], unit: 'Hotel', items: ['The Anchor', 'Mill House', 'Station Rooms', 'Bay View', 'The Crown', 'Old Post', 'Park Lodge', 'North Pier', 'The Lamb'], found: (i) => [`$${168 + i * 7} a night`, 'sold out'][i % 4 === 3 ? 1 : 0], at: 3 },
  ];
  const TOOLS = [['Mailbox', 'message'], ['Bookings', 'date'], ['Documents', 'file'], ['Payments', 'card']];
  const JOBS = [
    { text: 'Sort the events mailbox and draft replies', name: 'Events Desk', icon: 'message', tools: ['Mailbox', 'Documents'], first: ['Read 12 new emails', 'Set aside 3 that aren’t about events', 'Matched 4 with the room list', 'Drafted 3 replies'] },
    { text: 'Every Monday, tell me which rooms need repairs', name: 'Repair List', icon: 'pulse', tools: ['Bookings', 'Documents'], first: ['Read last week’s 38 notes', 'Grouped them by room', 'Found 5 rooms with repeat problems', 'Wrote the list'] },
    { text: 'Answer staff questions from our handbook', name: 'Handbook', icon: 'book', tools: ['Documents'], first: ['Read the 41-page handbook', 'Took 10 past questions', 'Answered 9 with the page number', 'Left 1 for a person'] },
  ];
  const TASKS = [
    { id: 'invite', group: 'Waiting on you', name: 'Approve the invitation', who: 'guest' }, { id: 'menu', group: 'Waiting on you', name: 'Pick the breakfast menu', who: 'am' },
    { id: 'rooms', group: 'In progress', name: 'Photograph the 24 rooms', who: 'rb' }, { id: 'prices', group: 'In progress', name: 'Set opening prices', who: 'rates' },
    { id: 'staff', group: 'To do', name: 'Fill 6 opening shifts', who: 'rota' }, { id: 'sign', group: 'To do', name: 'Put up the sign', who: 'dk' },
    { id: 'lease', group: 'Done', name: 'Check the lease dates', who: 'terms' }, { id: 'beds', group: 'Done', name: 'Order the beds', who: 'supply' },
  ];
  const ANSWERS = [
    { ask: 'What should I do first?', words: /first|priorit|urgent|need/i, say: () => { const next = CARDS.find((c) => !done.has(c.id)); return next ? [`${next.title}. ${next.from}.`, next.by, () => toCard(next.id), 'Open it'] : ['Nothing is waiting for you.']; } },
    { ask: 'Who is working right now?', words: /work|now|running|busy/i, say: () => ['Contract Reader and Rate Watch. Both only read, so nothing changes without you.', 'terms', () => watch('contracts'), 'Watch one'] },
    { ask: 'What did the agents cost this month?', words: /cost|spend|spent|budget|money/i, say: () => { const sum = AGENTS.reduce((n, a) => n + (a.spent || 0), 0); return [`$${sum.toLocaleString('en-CA')} so far. Rate Watch is closest to its limit, at $342 of $400.`, 'rates', () => openAgent('rates'), 'See its budget']; } },
    { ask: 'Can an agent pay a supplier?', words: /pay|supplier|allowed|can (an|it)/i, say: () => ['No. Supplier Desk compares invoices, then asks a person before anyone is paid.', 'supply', () => openAgent('supply'), 'See what it may do'] },
  ];

  /* ---------- state ---------- */

  const done = new Set(); const read = new Set();
  let page = recall('view', ['today', 'inbox', 'project', 'agents', 'new'], 'today');
  let tab = 'All'; let person = 'Ines'; let open = null; let find = ''; let chosen = null;
  let running = null; let clock = null; let trying = null;
  let invited = null; const thread = [];
  const fresh = () => ({ step: 0, job: '', pick: null, tools: new Set(), people: new Set(['am']), made: 0 });
  let make = fresh();
  const runs = Object.fromEntries(RUNS.map((r) => [r.id, { at: r.at, log: [], paused: false, mine: false, over: false }]));
  RUNS.forEach((r) => { for (let i = 0; i < r.at; i++) runs[r.id].log.push({ who: 'Agent', t: 9 + i * 14, text: `${r.items[i]}, ${r.found(i)}` }); });

  /* ---------- small parts ---------- */

  const btn = (label, go, className = 'bt-btn', name) => { const b = Kit.button(label, go, className); return name ? key(b, name) : b; };
  const withIcon = (b, name) => { b.prepend(icon(name)); return b; };
  const badge = (id) => { const a = agent(id); return h('i', `bt-mark m-${a.mine ? 'new' : id}`, icon(a.icon)); };
  const face = (id) => { const f = h('i', `bt-face p-${id}`, PEOPLE[id][0]); f.title = PEOPLE[id][1]; return f; };
  const who = (id) => (PEOPLE[id] ? face(id) : badge(id));
  const clockText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const spin = (state) => h('i', `bt-dot ${state}`, state === 'ok' ? icon('check') : null);
  const table = (head, rows, className = '') => {
    const t = el('table', `bt-table ${className}`); const top = el('tr');
    head.forEach((x) => { const th = el('th', '', x); th.scope = 'col'; top.append(th); });
    t.append(h('thead', '', top), h('tbody', '', ...rows.map((r) => h('tr', '', ...r.map((c) => (c instanceof Node ? h('td', '', c) : el('td', '', c)))))));
    return t;
  };
  const change = (from, to) => h('span', 'bt-change', el('s', '', from), icon('arrow'), el('b', '', to));

  function mail() {
    return [h('dl', 'bt-mail', el('dt', '', 'To'), h('dd', '', ...['Mr. Adeyemi', 'Ms. Laurent', 'The Okafor family'].map((n) => el('span', 'bt-chip', n))), el('dt', '', 'Subject'), el('dd', '', 'The lift is working again')),
      h('div', 'bt-letter', el('p', '', 'Good morning,'), el('p', '', 'The lift at Harbour House was repaired at 8:30 this morning. I’m sorry about the stairs last night.'), el('p', '', 'Breakfast is on us tomorrow. Just give your room number.'), el('p', '', 'Alex'))];
  }
  function prices() { return [table(['Room', 'Friday to Sunday'], [['Harbour double', change('$189', '$214')], ['Garden twin', change('$156', '$172')]])]; }
  function invoice() { return [table(['Item', 'Ordered', 'Delivered', 'Invoiced'], [['Bath towels', '400', '400', el('b', 'bad', '460')], ['Hand towels', '200', '200', '200']])]; }
  function shift(card) {
    const people = [['Ines', 'Free, 32 hours this week'], ['Paulo', 'Free, but it takes him over 40 hours'], ['Kit', 'Asked for Saturday off']];
    return [h('div', 'bt-picks', ...people.map(([name, note]) => {
      const b = key(Kit.button('', () => { person = name; card.act = `Offer it to ${name}`; card.done = `Shift offered to ${name}`; card.risk = `${name} can say no`; redraw(`pick-${name}`); }, ''), `pick-${name}`);
      b.setAttribute('aria-pressed', String(person === name)); b.append(el('strong', '', name), el('span', '', note)); return b;
    }))];
  }
  function contract() { return [h('blockquote', 'bt-quote', 'This agreement renews for one year unless either side gives ', el('mark', '', 'ten days’ written notice'), '.')]; }
  function routine() { return [table(['Hotel', 'Rooms sold', 'Last week'], [['Harbour House', '86%', '81%'], ['Mill Lane', '74%', '77%'], ['The Garden', '91%', '88%']])]; }

  /* ---------- Today ---------- */

  function act(card, focus) {
    done.add(card.id); read.add(card.id);
    redraw(focus || `undo-${card.id}`, card.done);
  }
  function undo(card) { done.delete(card.id); redraw(`act-${card.id}`, `Taken back: ${card.title}`); }

  function cardNode(card) {
    const a = agent(card.by);
    if (done.has(card.id)) {
      const back = btn('Undo', () => undo(card), 'bt-link', `undo-${card.id}`); back.setAttribute('aria-label', `Undo: ${card.done}`);
      return h('article', 'bt-card closed', spin('ok'), h('p', '', el('strong', '', card.done), el('span', '', a.name)), back);
    }
    const title = el('h3', '', card.title); title.id = `card-${card.id}`;
    const node = h('article', `bt-card e-${card.by}`, h('header', '', badge(card.by), h('div', '', title, el('p', '', `${a.name} · ${card.from}`))), ...card.body(card),
      h('footer', '', btn(card.act, () => act(card), 'bt-btn', `act-${card.id}`), h('span', 'bt-risk', icon(card.hard ? 'lock' : 'retry'), card.risk)));
    node.setAttribute('aria-labelledby', title.id);
    node.dataset.card = card.id;
    return node;
  }

  function today() {
    const left = CARDS.filter((c) => !done.has(c.id));
    const list = h('ul', 'bt-todo', ...CARDS.map((c) => {
      const b = key(Kit.button('', () => toCard(c.id), done.has(c.id) ? 'gone' : ''), `go-${c.id}`);
      b.append(done.has(c.id) ? spin('ok') : badge(c.by), el('span', '', c.title)); if (done.has(c.id)) b.disabled = true; return h('li', '', b);
    }));
    const working = h('div', 'bt-working', el('h3', 'bt-label', 'Working now'), ...RUNS.map((r) => {
      const s = runs[r.id]; const b = key(Kit.button('', () => watch(r.id), ''), `watch-${r.id}`);
      b.append(badge(r.by), h('span', '', el('strong', '', r.name), el('small', '', s.over ? 'Finished' : s.mine ? 'You’re doing this' : s.paused ? 'Paused' : `${r.unit} ${Math.min(s.at + 1, r.items.length)} of ${r.items.length}`)), h('em', '', 'Watch')); return b;
    }));
    return h('div', 'bt-today', h('div', 'bt-brief', h('h2', '', 'Good morning, ', el('span', '', 'Alex')), h('p', 'bt-lead', left.length ? 'Your agents worked overnight. ' : 'You’re all caught up. ', el('b', '', left.length ? `${count(left.length, 'thing')} ${left.length === 1 ? 'is' : 'are'} ready for you.` : 'Nothing is waiting.')), list, working),
      h('div', 'bt-stack', ...CARDS.map(cardNode)));
  }

  /* ---------- Inbox ---------- */

  const EXTRA = [
    { id: 'pass', by: 'supply', kind: 'Security', title: 'A supplier file has a password in it', when: '2 h ago', act: 'Tell the owner', done: 'Owner told', risk: '' },
    { id: 'books', by: 'night', kind: 'Finished', title: 'All 3 hotels closed their books', when: '2:04 AM' },
  ];
  function inbox() {
    const items = [...CARDS.map((c, i) => ({ ...c, card: c, kind: c.hard ? 'Approval' : 'Review', when: ['10 min ago', '25 min ago', '1 h ago', '2 h ago', '3 h ago', 'Yesterday'][i] })), ...EXTRA];
    const isDone = (x) => done.has(x.id) || !x.act;
    const sets = { All: items, 'Needs you': items.filter((x) => !isDone(x)), Done: items.filter(isDone) };
    const tabs = h('div', 'bt-tabs', ...Object.entries(sets).map(([name, set]) => { const b = btn('', () => { tab = name; redraw(`tab-${name}`); }, '', `tab-${name}`); b.append(name, el('span', '', String(set.length))); b.setAttribute('aria-pressed', String(tab === name)); return b; }));
    const rows = sets[tab].map((x) => {
      const actions = isDone(x) ? [el('span', 'bt-note', x.act ? x.done : 'Nothing to do')] : x.hard ? [btn('Review', () => toCard(x.id), 'bt-btn quiet', `in-${x.id}`)] : [btn(x.act, () => { read.add(x.id); done.add(x.id); redraw(`tab-${tab}`, x.done); }, 'bt-btn', `in-${x.id}`)];
      if (x.act && done.has(x.id)) { const back = btn('Undo', () => { done.delete(x.id); redraw(`tab-${tab}`, 'Taken back'); }, 'bt-link', `back-${x.id}`); back.setAttribute('aria-label', `Undo: ${x.done}`); actions.push(back); }
      return h('li', isDone(x) || read.has(x.id) ? '' : 'new', badge(x.by), h('div', '', el('small', `k-${x.kind.toLowerCase()}`, x.kind), el('strong', '', x.title), el('span', '', `${agent(x.by).name} · ${x.when}`)), h('p', '', ...actions));
    });
    const all = btn('Mark all as read', () => { items.forEach((x) => read.add(x.id)); redraw('read', 'All marked as read'); }, 'bt-btn quiet', 'read');
    return h('div', 'bt-page', h('div', 'bt-top', el('h2', '', 'Inbox'), all), tabs, rows.length ? h('ul', 'bt-inbox', ...rows) : el('p', 'bt-empty', 'Nothing here.'));
  }

  /* ---------- a project: people and agents in one place ---------- */

  function project() {
    const line = (id, time, ...body) => h('li', '', who(id), h('div', '', h('p', 'bt-by', el('strong', '', PEOPLE[id] ? PEOPLE[id][1] : agent(id).name), PEOPLE[id] ? null : el('em', '', 'Agent'), el('time', '', time)), ...body));
    const split = h('ul', 'bt-split', ...[['ok', 'terms', 'Check the lease dates'], ['on', 'rates', 'Set opening prices'], [invited ? 'ok' : 'wait', 'guest', 'Write the invitation']].map(([state, id, text]) => h('li', '', spin(state), badge(id), el('span', '', text), state === 'wait' ? el('em', '', 'Waiting on you') : null)));
    const ask = invited ? h('p', 'bt-sent', spin(invited === 'sent' ? 'ok' : 'wait'), invited === 'sent' ? 'Sent to 140 past guests.' : 'Held. Guest Replies will ask again tomorrow.', btn('Undo', () => { invited = null; redraw('invite', 'Taken back'); }, 'bt-link', 'uninvite'))
      : h('div', 'bt-ask', h('p', 'bt-risk', icon('lock'), 'Can’t unsend'), el('strong', '', 'Send 1 email to 140 past guests'), h('p', '', el('b', '', 'Subject: '), 'Quay Street opens on February 6'), el('p', '', 'The first weekend is 20% off for people who’ve stayed with us before.'),
        h('footer', '', btn('Send to 140', () => { invited = 'sent'; redraw('uninvite', 'Sent to 140 past guests'); }, 'bt-btn', 'invite'), btn('Not yet', () => { invited = 'held'; redraw('uninvite', 'Held'); }, 'bt-btn quiet', 'later')));
    const chat = h('ol', 'bt-thread', line('am', '9:10', el('p', '', 'Quay Street opens on February 6. Let’s get everything ready by January 30.')), line('terms', '9:11', el('p', '', 'The lease starts on January 15, so there are two weeks to set up. I split the rest across three agents.'), split), line('rb', '9:24', el('p', '', 'I’ll photograph the rooms on Thursday.')), line('guest', '11:48', el('p', '', 'The invitation is ready. It goes to 140 people, so it needs your OK.'), ask), ...thread.map((m) => line(m.who, m.time, el('p', '', m.text))));
    const quick = [['What’s left?', 'terms', () => `${TASKS.filter((t) => group(t) !== 'Done').length} tasks. The invitation and the breakfast menu are waiting on you.`], ['Will we open on time?', 'terms', () => 'Yes, if the 6 opening shifts are filled by January 23. That’s the tightest date.'], ['Who can photograph sooner?', 'rota', () => 'Dev is free on Wednesday afternoon. Want me to ask him?']];
    const send = (text) => { const hit = quick.find(([q]) => q === text); thread.push({ who: 'am', time: 'Now', text }, hit ? { who: hit[1], time: 'Now', text: hit[2]() } : { who: 'terms', time: 'Now', text: 'I’ve added that to the plan for everyone here to see.' }); redraw('say', thread.at(-1).text); $('bt-say-end')?.scrollIntoView({ block: 'nearest' }); };
    const input = key(el('input'), 'say'); input.maxLength = 120; input.autocomplete = 'off'; input.placeholder = 'Write to everyone here'; input.setAttribute('aria-label', 'Write to the project');
    const go = Kit.button('', () => {}, 'bt-send'); go.type = 'submit'; go.setAttribute('aria-label', 'Send'); go.append(icon('up'));
    const form = h('form', 'bt-say', input, go); form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) send(input.value.trim()); });
    const end = el('span'); end.id = 'bt-say-end';
    const tasks = h('aside', 'bt-tasks', h('h3', '', 'Tasks ', el('span', '', String(TASKS.length))), ...['Waiting on you', 'In progress', 'To do', 'Done'].map((g) => { const set = TASKS.filter((t) => group(t) === g); return set.length ? h('div', '', h('h4', '', g, el('span', '', String(set.length))), h('ul', '', ...set.map((t) => { const b = key(Kit.button('', () => { t.group = group(t) === 'Done' ? (t.was || 'To do') : (t.was = group(t), 'Done'); if (t.id === 'invite') invited = t.group === 'Done' ? 'sent' : null; redraw(`task-${t.id}`, `${t.name}: ${t.group}`); }, ''), `task-${t.id}`); b.setAttribute('aria-pressed', String(g === 'Done')); b.setAttribute('aria-label', `${t.name}, ${g === 'Done' ? 'done' : 'mark as done'}`); b.append(spin(g === 'Done' ? 'ok' : g === 'Waiting on you' ? 'wait' : g === 'In progress' ? 'on still' : ''), el('span', '', t.name), who(t.who)); return h('li', '', b); }))) : null; }));
    return h('div', 'bt-project', h('div', 'bt-talk', h('header', '', h('i', 'bt-mark m-project', icon('shop')), h('div', '', el('h2', '', 'Open the Quay Street hotel'), el('p', '', 'Done when the first guest checks in')), h('p', 'bt-faces', face('am'), face('rb'), face('dk'), badge('guest'), badge('terms'))), chat, h('div', 'bt-quick', ...quick.map(([q], i) => btn(q, () => send(q), '', `q-${i}`))), form, end), tasks);
  }
  function group(t) { return t.id === 'invite' && invited === 'sent' ? 'Done' : t.group; }

  /* ---------- agents ---------- */

  function agents() {
    if (chosen) return oneAgent(agent(chosen));
    const input = key(el('input'), 'find'); input.type = 'search'; input.value = find; input.placeholder = 'Find an agent by name or job'; input.setAttribute('aria-label', 'Find an agent');
    const grid = el('div', 'bt-agents');
    const fill = () => {
      const hits = AGENTS.filter((a) => `${a.name} ${a.does} ${a.team}`.toLowerCase().includes(find.trim().toLowerCase()));
      grid.replaceChildren(...(hits.length ? hits.map((a) => { const b = key(Kit.button('', () => openAgent(a.id), ''), `agent-${a.id}`); const waiting = CARDS.filter((c) => c.by === a.id && !done.has(c.id)).length; b.append(badge(a.id), h('span', '', el('strong', '', a.name), el('small', '', a.does)), el('em', waiting ? 'need' : '', waiting ? 'Needs you' : a.off ? 'Paused' : a.used)); return b; }) : [h('p', 'bt-empty', 'No agent does that yet. ', btn('Make one', () => go('new'), 'bt-link'))]));
    };
    input.addEventListener('input', () => { find = input.value; fill(); }); fill();
    return h('div', 'bt-page', h('div', 'bt-top', el('h2', '', 'Agents'), withIcon(btn('New agent', () => go('new'), 'bt-btn', 'new'), 'plus')), h('label', 'bt-find', icon('search'), input), grid);
  }
  function oneAgent(a) {
    const share = Math.round((a.spent / a.budget) * 100); const bar = el('i'); bar.style.width = `${share}%`;
    const off = btn(a.off ? 'Turn it back on' : 'Pause this agent', () => { a.off = !a.off; redraw('off', a.off ? `${a.name} is paused` : `${a.name} is on`); }, 'bt-btn quiet', 'off');
    const list = (title, items, name) => h('section', '', el('h3', '', title), h('ul', '', ...items.map((x) => h('li', '', icon(name), x))));
    return h('div', 'bt-page', withIcon(btn('All agents', () => { chosen = null; redraw(`agent-${a.id}`); }, 'bt-link back', 'all'), 'back'), h('div', 'bt-top', h('div', 'bt-who', badge(a.id), h('div', '', el('h2', '', a.name), el('p', '', a.does))), off),
      h('div', 'bt-facts', list('It reads', a.reads, 'book'), list('It asks you before', a.asks, 'lock'),
        h('section', '', el('h3', '', 'Spent this month'), h('p', 'bt-big', `$${a.spent}`, el('span', '', ` of $${a.budget}`)), h('div', `bt-meter ${share > 80 ? 'near' : ''}`, bar), el('p', 'bt-note', share > 80 ? 'At this pace it reaches its limit on January 26.' : 'On pace to stay under its limit.')),
        h('section', '', el('h3', '', 'Tested on past cases'), h('p', 'bt-big', `${a.score}`, el('span', '', ' of 100 right')), el('p', 'bt-note', 'Below 90, it can’t be shared.'))));
  }

  /* ---------- a new agent, in four steps ---------- */

  function creator() {
    const s = make; const step = s.step;
    const next = (label, ready = true) => { const b = btn(label, () => { s.step++; if (s.step === 3) tryIt(); redraw('next-title'); }, 'bt-btn', 'next'); b.disabled = !ready; return b; };
    const back = () => btn('Back', () => { s.step--; redraw('next-title'); }, 'bt-btn quiet', 'back');
    const title = (text) => { const t = key(el('h2', '', text), 'next-title'); t.tabIndex = -1; return t; };
    let body;
    if (step === 0) {
      const box = key(el('textarea'), 'job'); box.rows = 3; box.maxLength = 160; box.value = s.job; box.placeholder = 'Say it the way you’d ask a colleague'; box.setAttribute('aria-label', 'What should your agent do?');
      const on = next('Continue', s.job.trim().length > 7);
      box.addEventListener('input', () => { s.job = box.value; s.pick = null; on.disabled = s.job.trim().length <= 7; $('bt-preview').replaceWith(preview()); });
      body = [title('What should your agent do?'), box, h('div', 'bt-jobs', ...JOBS.map((j, i) => { const b = key(Kit.button('', () => { s.job = j.text; s.pick = j; s.tools = new Set(j.tools); redraw(`job-${i}`); }, ''), `job-${i}`); b.setAttribute('aria-pressed', String(s.pick === j)); b.append(h('i', 'bt-mark m-new', icon(j.icon)), h('span', '', el('strong', '', j.name), el('small', '', j.text))); return b; })), h('footer', '', on)];
    } else if (step === 1) {
      body = [title('What can it read?'), el('p', 'bt-lead', 'It only sees what you turn on.'), h('div', 'bt-switches', ...TOOLS.map(([name, mark]) => { const b = key(Kit.button('', () => { if (!s.tools.delete(name)) s.tools.add(name); redraw(`tool-${name}`); }, ''), `tool-${name}`); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(s.tools.has(name))); b.append(icon(mark), el('span', '', name), el('i')); return b; })), h('footer', '', next('Continue', s.tools.size > 0), back())];
    } else if (step === 2) {
      body = [title('Who can use it?'), el('p', 'bt-lead', 'Start small. You can add people later.'), h('div', 'bt-switches', ...Object.entries(PEOPLE).map(([id, [, name]]) => { const b = key(Kit.button('', () => { if (!s.people.delete(id)) s.people.add(id); redraw(`who-${id}`); }, ''), `who-${id}`); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(s.people.has(id))); if (id === 'am') b.disabled = true; b.append(face(id), el('span', '', id === 'am' ? `${name} (you)` : name), el('i')); return b; })), h('footer', '', next('Try it'), back())];
    } else {
      const lines = firstJob(); const over = s.made >= lines.length;
      body = [title(over ? 'It’s ready' : 'Its first job'), el('p', 'bt-lead', over ? 'Nothing was sent. Replies and changes wait for you.' : 'Watch how it works. Nothing is sent.'), h('ol', 'bt-steps', ...lines.map((x, i) => h('li', i > s.made ? 'later' : '', spin(i < s.made ? 'ok' : i === s.made ? 'on' : ''), x))),
        h('footer', '', over ? btn('See it with the others', () => { make = fresh(); chosen = null; find = ''; go('agents'); }, 'bt-btn', 'finish') : null, over ? btn('Make another', () => { make = fresh(); redraw('next-title'); }, 'bt-btn quiet', 'again') : null)];
    }
    const bars = h('p', 'bt-progress', ...[0, 1, 2, 3].map((i) => el('i', i <= step ? 'on' : '')), `Step ${step + 1} of 4`);
    return h('div', 'bt-new', h('div', '', bars, ...body), preview());
  }
  const firstJob = () => (make.pick || { first: ['Read the job you gave it', `Opened ${[...make.tools].join(' and ')}`, 'Did 5 examples', 'Left the result for you to check'] }).first;
  const nameOf = () => (make.pick ? make.pick.name : make.job.trim() ? make.job.trim().split(/\s+/).slice(0, 3).join(' ') : 'Your agent');
  function preview() {
    const node = h('aside', 'bt-preview', h('p', 'bt-lights', el('i'), el('i'), el('i')), h('div', '', h('p', 'bt-who', h('i', 'bt-mark m-new', icon(make.pick ? make.pick.icon : 'agent')), el('strong', '', nameOf())),
      el('h3', 'bt-label', 'Reads'), make.tools.size ? h('p', 'bt-chips', ...[...make.tools].map((t) => el('span', 'bt-chip', t))) : el('p', 'bt-note', 'Nothing yet'), el('h3', 'bt-label', 'People'), h('p', 'bt-faces', ...[...make.people].map(face))));
    node.id = 'bt-preview'; return node;
  }
  function tryIt() {
    clearInterval(trying); make.made = 0; const mine = make;
    trying = setInterval(() => {
      if (make !== mine || mine.step !== 3) { clearInterval(trying); return; }
      mine.made++;
      if (mine.made >= firstJob().length) {
        clearInterval(trying);
        AGENTS.push({ id: `new${AGENTS.length}`, mine: true, name: nameOf(), team: 'Yours', icon: mine.pick ? mine.pick.icon : 'agent', does: mine.job.trim(), reads: [...mine.tools], asks: ['Sending or changing anything'], spent: 1, budget: 50, score: 90, used: 'Just made' });
        say(`${nameOf()} is ready`);
      }
      if (page === 'new') redraw(mine.made >= firstJob().length ? 'finish' : null);
    }, still.matches ? 250 : 950);
  }

  /* ---------- watch it work ---------- */

  const drawer = $('bt-watch');
  function watch(id) { running = id; if (!drawer.open) drawer.show(); drawWatch(); tick(); drawer.querySelector('h2').focus({ preventScroll: true }); if (innerWidth < 1000) root.scrollIntoView({ block: 'start' }); }
  function unwatch() { clearInterval(clock); if (drawer.open) drawer.close(); const id = running; running = null; redraw(id ? `watch-${id}` : null); }
  const seconds = (s) => (s.log.length ? s.log.at(-1).t : 0);
  function advance(r, s, whom) {
    const i = s.at; if (i >= r.items.length) return;
    s.log.push({ who: whom, t: seconds(s) + (whom === 'You' ? 6 : 14), text: `${r.items[i]}, ${r.found(i)}` }); s.at++;
    if (s.at >= r.items.length) { s.over = true; s.mine = false; say(`${r.name}: finished`); }
  }
  function tick() {
    clearInterval(clock);
    clock = setInterval(() => { const r = RUNS.find((x) => x.id === running); if (!r) return; const s = runs[r.id]; if (s.paused || s.mine || s.over) return; advance(r, s, 'Agent'); drawWatch(document.activeElement?.dataset?.key); }, 1600);
  }
  function drawWatch(focus) {
    const r = RUNS.find((x) => x.id === running); const s = runs[r.id];
    const at = s.over ? 4 : s.at >= r.items.length ? 3 : 1;
    const title = el('h2', '', r.name); title.id = 'bt-watch-title'; title.tabIndex = -1;
    const shut = key(Kit.button('', unwatch, 'bt-x'), 'shut'); shut.setAttribute('aria-label', 'Close'); shut.append(icon('close'));
    const state = s.over ? 'Finished' : s.mine ? 'You have it' : s.paused ? 'Paused' : 'Working';
    const controls = s.over ? [btn('Run it again', () => { Object.assign(s, { at: 0, log: [], paused: false, mine: false, over: false }); drawWatch('pause'); }, 'bt-btn quiet', 'pause')]
      : s.mine ? [btn('Hand it back', () => { s.mine = false; say('The agent has it again'); drawWatch('take'); }, 'bt-btn', 'take')]
        : [btn(s.paused ? 'Resume' : 'Pause', () => { s.paused = !s.paused; say(s.paused ? 'Paused' : 'Working again'); drawWatch('pause'); }, 'bt-btn quiet', 'pause'), btn('Take over', () => { s.mine = true; s.paused = false; say('You have it. The agent waits.'); drawWatch('mine'); }, 'bt-btn quiet', 'take')];
    const total = Math.max(60, r.items.length * 14);
    const lane = (name) => { const row = h('div', 'bt-lane', el('span', '', name)); const box = el('div'); s.log.filter((x) => x.who === name).forEach((x) => { const d = el('i', name === 'You' ? 'you' : ''); d.style.left = `${Math.min(98, (x.t / total) * 100)}%`; box.append(d); }); row.append(box); return row; };
    drawer.replaceChildren(h('header', '', badge(r.by), h('div', '', title, h('p', '', agent(r.by).name, ' · ', el('b', state === 'Working' ? 'on' : '', state), ` · ${clockText(seconds(s))}`)), ...controls, shut),
      s.mine ? h('div', 'bt-mine', h('p', '', el('strong', '', `${r.unit} ${s.at + 1}: ${r.items[s.at]}`), 'The agent is waiting. What you do is written in the same record.'), btn('Check this one myself', () => { advance(r, s, 'You'); drawWatch(s.over ? 'pause' : 'mine'); }, 'bt-btn', 'mine'))
        : h('div', 'bt-now', badge(r.by), h('p', '', el('strong', '', s.over ? 'All done' : r.steps[at]), el('span', '', s.over ? `${count(r.items.length, r.unit.toLowerCase())} checked` : `${r.unit} ${s.at + 1} of ${r.items.length}: ${r.items[s.at]}`)), h('em', '', icon('book'), 'Only reads')),
      h('ol', 'bt-steps', ...r.steps.map((x, i) => h('li', i > at ? 'later' : '', spin(i < at ? 'ok' : i === at ? (s.paused || s.mine ? 'wait' : 'on') : ''), x, i === 1 ? el('span', '', `${Math.min(s.at, r.items.length)} of ${r.items.length}`) : null))),
      el('h3', 'bt-label', 'Timeline'), lane('Agent'), lane('You'), el('h3', 'bt-label', 'Every step'), h('ol', 'bt-log', ...[...s.log].reverse().map((x) => h('li', '', el('time', '', clockText(x.t)), el('b', '', x.who), el('span', '', x.text)))));
    if (focus) drawer.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }
  drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); unwatch(); } });

  /* ---------- ask ---------- */

  const asker = $('bt-asker'); let answer = null;
  function drawAsk(focus) {
    const input = key(el('input'), 'ask-text'); input.maxLength = 90; input.autocomplete = 'off'; input.placeholder = 'Ask about your agents'; input.setAttribute('aria-label', 'Your question');
    const go = Kit.button('', () => {}, 'bt-send'); go.type = 'submit'; go.setAttribute('aria-label', 'Ask'); go.append(icon('up'));
    const form = h('form', 'bt-say', input, go);
    const reply = (text, a) => { answer = { text, a: a ? a.say() : ['I can only answer about what’s in this demo. Try one of these.'] }; drawAsk('ask-text'); say(answer.a[0]); };
    form.addEventListener('submit', (e) => { e.preventDefault(); const text = input.value.trim(); if (text) reply(text, ANSWERS.find((x) => x.words.test(text))); });
    const title = el('h2', '', 'Ask a question'); title.id = 'bt-asker-title';
    const shut = Kit.button('', () => asker.close(), 'bt-x'); shut.setAttribute('aria-label', 'Close'); shut.append(icon('close'));
    const [text, by, jump, label] = answer ? answer.a : [];
    asker.replaceChildren(h('header', '', title, shut), ...(answer ? [el('p', 'bt-asked', answer.text), h('div', 'bt-answer', by ? badge(by) : null, h('div', '', el('p', '', text), jump ? btn(label, () => { asker.close(); jump(); }, 'bt-btn quiet') : null))] : []), h('div', 'bt-quick', ...ANSWERS.filter((x) => x.ask !== answer?.text).map((x) => btn(x.ask, () => reply(x.ask, x), ''))), form);
    if (focus) asker.querySelector(`[data-key="${focus}"]`)?.focus();
  }
  $('bt-ask').addEventListener('click', () => { answer = null; drawAsk(); asker.showModal(); asker.querySelector('input').focus(); });
  asker.addEventListener('click', (e) => { if (e.target === asker) asker.close(); });

  /* ---------- frame ---------- */

  const PAGES = { today, inbox, project, agents, new: creator };
  const MENU = [['today', 'Today', 'today'], ['inbox', 'Inbox', 'bell'], ['project', 'Quay Street', 'shop'], ['agents', 'Agents', 'agent']];
  function redraw(focus, message) {
    const left = CARDS.filter((c) => !done.has(c.id)).length + (done.has('pass') ? 0 : 1);
    $('bt-nav').replaceChildren(...MENU.map(([id, label, mark]) => {
      const b = key(Kit.button('', () => { if (id === 'agents') chosen = null; go(id, `nav-${id}`); }, ''), `nav-${id}`); b.append(icon(mark), el('span', '', label));
      if (id === 'inbox' && left) b.append(el('em', '', String(left)));
      if (id === page || (id === 'agents' && page === 'new')) b.setAttribute('aria-current', 'page'); return h('li', '', b);
    }));
    view.className = `bt-view v-${page}`; view.replaceChildren(PAGES[page]());
    if (focus) root.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  function go(to, focus) { if (drawer.open) { clearInterval(clock); drawer.close(); running = null; } page = to; remember('view', to); redraw(focus); view.scrollTop = 0; }
  function openAgent(id) { chosen = id; go('agents', 'all'); }
  function toCard(id) {
    go('today'); const node = view.querySelector(`[data-card="${id}"]`); if (!node) return;
    node.classList.add('look'); node.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); node.querySelector('footer .bt-btn').focus({ preventScroll: true });
  }

  // The buttons beside the app. Each one opens the part it names.
  const SHOW = { today: () => go('today'), watch: () => { go('today'); watch('contracts'); }, take: () => { go('today'); runs.contracts.over = false; if (runs.contracts.at >= 14) Object.assign(runs.contracts, { at: 5, log: runs.contracts.log.slice(0, 5) }); runs.contracts.mine = true; watch('contracts'); }, inbox: () => go('inbox'), project: () => go('project'), budget: () => openAgent('rates'), make: () => { make = fresh(); go('new'); } };
  const jumps = [...document.querySelectorAll('[data-show]')];
  jumps.forEach((b) => b.addEventListener('click', () => { SHOW[b.dataset.show](); jumps.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); say(b.querySelector('strong').textContent); if (innerWidth < 1200) reveal('#bt'); }));
  const full = $('bt-full');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}));
  $('bt-restart').addEventListener('click', () => location.assign(location.pathname));
  root.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); $('bt-ask').click(); } });

  redraw();
})();
