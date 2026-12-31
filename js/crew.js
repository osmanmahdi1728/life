// The Crew view of Delivery Tracker: four helpers share the work, check each other, and stop at the person.
// They follow fixed rules in the browser. The steps are paced so a visitor can follow them.
const Crew = (() => {
  const { el, button, say } = Kit;
  const { h, icon, list, count, still, ref, deliveries } = Desk;
  const COLUMNS = [['todo', 'To do'], ['working', 'Working'], ['checking', 'Checking'], ['needs', 'Needs you'], ['done', 'Done']];
  const AGENTS = { Checker: 'c1', Investigator: 'c2', Writer: 'c3', Reviewer: 'c4' };
  const FACES = { Lead: 'send', Checker: 'shield', Investigator: 'search', Writer: 'pencil', Reviewer: 'check' };
  const BUILT_IN = [
    { words: ['rating', 'cue', 'metadata', 'title', 'artwork', 'subtitle', 'caption'], kind: 'file' },
    { words: ['format', 'hd', '4k', 'codec', 'resolution'], kind: 'jam' },
    { words: ['date', 'year', 'deadline'], kind: 'date' },
    { words: ['upload', 'timeout', 'server', 'frozen', 'stopped'], kind: 'retry' },
  ];
  const GROUP = { file: 'Missing content', jam: 'Wrong format', date: 'Wrong date', retry: 'Stopped upload' };
  const SMALL_WORDS = new Set(['the', 'and', 'was', 'were', 'with', 'that', 'this', 'from', 'have', 'has', 'not', 'wrong', 'order', 'delivery', 'video', 'customer', 'client', 'they', 'their', 'needs', 'wants', 'came', 'very', 'been', 'about', 'after', 'before', 'didn', 'doesn', 'isn', 'off', 'too']);
  let root;
  let parts;
  let cards = [];
  let run = 0;
  let state = 'ready';
  let skipping = false;
  let wakers = [];
  let queue = {};
  let rules = [];
  let taught = [];

  const sleep = (ms) => new Promise((resolve) => {
    if (skipping || still.matches) { resolve(); return; }
    const timer = setTimeout(resolve, ms);
    wakers.push(() => { clearTimeout(timer); resolve(); });
  });

  function talk(who, text, ...extra) {
    parts.thread.append(h('li', who === 'You' ? 'mine' : '', who === 'You' ? null : h('strong', '', h('span', `badge ${AGENTS[who] || 'c0'}`, icon(FACES[who])), who), h('div', 'said', el('p', '', text), ...extra)));
    parts.thread.scrollTop = parts.thread.scrollHeight;
    if (who !== 'You') say(text);
  }

  function drawRules() {
    parts.rules.replaceChildren(...rules.map((rule) => h('li', '', icon('check'), el('span', '', rule.text), rule.mine ? button('Forget', () => { rules = rules.filter((r) => r !== rule); taught = taught.filter((t) => t !== rule.match); drawRules(); say('Rule forgotten.'); parts.input.focus(); }, 'link') : null)));
  }
  function remember(text, match) {
    rules.push({ text, mine: true, match });
    if (match) taught.unshift(match);
    drawRules();
  }

  // ——— Screens: what each helper is doing right now ———
  async function type(agent, lines, ms) {
    const screen = parts.screens[agent];
    screen.box.classList.add('awake');
    screen.text.replaceChildren();
    const mine = run;
    for (const line of lines) {
      const node = el('span', /^×/.test(line) ? 'miss' : /^✓/.test(line) ? 'hit-line' : '');
      screen.text.append(node);
      const chunks = 8;
      for (let i = 1; i <= chunks; i += 1) {
        node.textContent = line.slice(0, Math.ceil((line.length * i) / chunks));
        await sleep(ms / lines.length / chunks);
        if (mine !== run) return;
      }
    }
    await sleep(200);
    if (mine === run) screen.box.classList.remove('awake');
  }

  // Each helper does one thing at a time, so the others wait their turn.
  function use(agent, card, note, lines, ms) {
    const before = queue[agent] || Promise.resolve();
    const mine = run;
    const job = before.then(async () => {
      if (mine !== run) return;
      Object.assign(card, { agent, note, busy: true });
      draw(card);
      await type(agent, lines, ms);
      card.busy = false;
    });
    queue[agent] = job;
    if (card.col !== 'todo') { card.note = `Waiting for the ${agent}`; draw(card); }
    return job;
  }

  function put(card, col) { card.col = col; draw(card); }

  function draw(card) {
    const column = parts.columns[card.col];
    const { node } = card;
    if (node.parentElement !== column) { column.append(node); node.classList.remove('landed'); node.getBoundingClientRect(); node.classList.add('landed'); }
    node.classList.toggle('busy', Boolean(card.busy));
    const kids = [h('div', 'cc-top', card.agent ? h('span', `badge ${AGENTS[card.agent]}`, icon(FACES[card.agent])) : null, el('strong', '', card.title)), el('p', 'cc-note', card.note)];
    if (card.agent) kids[0].lastChild.setAttribute('aria-hidden', 'true');
    if (card.checks) kids.push(h('p', 'cc-ok', icon('check'), card.checks));
    if (card.col === 'needs') {
      const decision = Desk.byKind(card.kind);
      if (card.kind === 'call') kids.push(h('div', 'cc-act', ...Desk.TEAMS.map((team) => button(team, () => { Desk.settle('call', [Desk.waiting('call')[0]], team); talk('Lead', `Thanks. It’s with the ${team.toLowerCase()}.`); next(); }, 'btn quiet'))));
      else {
        kids.push(h('div', 'cc-act', button('Not yet', () => { talk('Lead', `OK, “${card.title}” waits here.`); }, 'btn quiet'), button('Yes', () => {
          if (decision.risk === 'High risk') { Desk.approve(card.kind, next); return; }
          Desk.settle(card.kind, Desk.chosen(card.kind));
          next();
        })));
        if (decision.risk === 'High risk') kids.splice(2, 0, el('p', 'cc-risk', 'High risk. You’ll see each step first.'));
      }
    }
    node.replaceChildren(...kids);
    COLUMNS.forEach(([id]) => { parts.counts[id].textContent = cards.filter((c) => c.col === id).length; });
  }
  const next = () => { (parts.columns.needs.querySelector('.btn:not(.quiet)') || parts.columns.needs.querySelector('.btn') || parts.input).focus({ preventScroll: true }); };

  // ——— One run ———
  async function work(card, delay) {
    const mine = run;
    const gone = () => mine !== run;
    await sleep(delay);
    const orders = Desk.waiting(card.kind);
    await (async () => { if (!gone()) put(card, 'working'); })();
    const read = card.kind === 'ok' ? ['Reading 3 deliveries', '✓ On time', '✓ Nothing missing'] : [`Reading ${deliveries(orders.length)}`, ...orders.slice(0, 3).map((o) => `${ref(o)} ${o.title}`)];
    await use('Checker', card, 'Reading the deliveries', read, 850);
    if (gone()) return;
    if (card.kind === 'ok') { Object.assign(card, { note: 'On track, nothing to do', agent: null }); put(card, 'done'); return; }
    if (['jam', 'retry', 'call', 'date'].includes(card.kind)) {
      const found = { jam: ['Client refused HD', 'Order says 4K', '× HD was packaged'], retry: ['Upload stopped at 48%', '✓ File is fine', 'Nobody tried again'], call: ['“End of stream”', 'Content? Media?', '× No rule covers it'], date: ['Typed in December', '× Due January 2028', 'Meant January 2027'] }[card.kind];
      await use('Investigator', card, 'Following the error', found, 1100);
      if (gone()) return;
    }
    if (card.kind === 'call') {
      card.note = '“Unexpected end of stream.” Who owns it?';
      put(card, 'needs');
      talk('Lead', 'One error has no clear owner. I won’t guess, so that one is your call.');
      return;
    }
    const drafts = { file: 'Hi Maya, five deliveries miss a rating', jam: 'Send again in 4K', date: 'Change the year to 2027', retry: 'Upload both files again', ready: 'Good news, your packages are ready' };
    await use('Writer', card, 'Writing the answer', [drafts[card.kind]], 1000);
    if (gone()) return;
    put(card, 'checking');
    const knows = rules.some((rule) => rule.late);
    const slip = card.kind === 'file' && !knows;
    await use('Reviewer', card, 'Checking the answer', slip ? ['✓ Right person', '✓ Right deliveries', '× One is late, not said'] : ['✓ Right person', '✓ Right deliveries', '✓ Safe to send'], 1000);
    if (gone()) return;
    if (slip) {
      talk('Reviewer', 'The message to Maya doesn’t say one delivery is already late. Sending it back.');
      put(card, 'working');
      await use('Writer', card, 'Fixing the message', ['The first one was due yesterday'], 900);
      if (gone()) return;
      put(card, 'checking');
      await use('Reviewer', card, 'Checking again', ['✓ Says it’s late', '✓ Safe to send'], 700);
      if (gone()) return;
      offerLate();
    }
    Object.assign(card, { note: Desk.byKind(card.kind).sub, checks: slip ? '4 checks passed, after one fix' : '3 checks passed' });
    put(card, 'needs');
  }

  function offerLate() {
    const box = h('div', 'cc-act');
    const answer = (text) => { box.replaceWith(el('p', 'calm', text)); parts.input.focus({ preventScroll: true }); };
    box.append(button('No', () => answer('Not saved.'), 'btn quiet'), button('Remember it', () => { rules.push({ text: 'Say it when a delivery is already late', mine: true, late: true }); drawRules(); answer('Saved. The Writer won’t miss it next time.'); }));
    talk('Lead', 'Should we always say when a delivery is late?', box);
  }

  function clear() {
    run += 1;
    wakers.forEach((wake) => wake());
    wakers = [];
    queue = {};
    skipping = false;
    Object.values(parts.screens).forEach((screen) => { screen.box.classList.remove('awake'); screen.text.replaceChildren(); });
  }

  function deal() {
    const titles = { ok: '3 deliveries on track' };
    Object.values(parts.columns).forEach((column) => column.replaceChildren());
    cards = [...Desk.openDecisions().map((d) => d.kind), 'ok'].map((kind) => ({ kind, title: titles[kind] || Desk.byKind(kind).title(Desk.waiting(kind).length), col: 'todo', note: kind === 'ok' ? 'Files are moving' : deliveries(Desk.waiting(kind).length), node: el('li', 'cc') }));
    cards.forEach(draw);
  }

  async function start() {
    if (state === 'running') { skipping = true; wakers.forEach((wake) => wake()); wakers = []; return; }
    clear();
    deal();
    state = 'running';
    const mine = run;
    parts.go.textContent = 'Skip to the end';
    parts.root.classList.add('running');
    talk('Lead', `${count(cards.length, 'job')}. I’m handing them out, and nothing goes out without your yes.`);
    await Promise.all(cards.map((card, i) => work(card, 300 + i * 500)));
    if (mine !== run) return;
    skipping = false;
    state = 'done';
    parts.root.classList.remove('running');
    parts.go.textContent = 'Run again';
    const left = cards.filter((card) => card.col === 'needs').length;
    talk('Lead', left ? `Done. ${count(left, 'answer')} ${left === 1 ? 'waits' : 'wait'} for you.` : 'Done. Nothing needs you.');
  }

  // A decision answered on another page leaves the board too.
  function sync() {
    if (state === 'ready') { deal(); return; }
    cards.forEach((card) => {
      if (card.kind === 'ok') return;
      const decision = Desk.byKind(card.kind);
      const left = Desk.waiting(card.kind);
      if (!left.length && card.col === 'needs') { Object.assign(card, { note: decision.last ? decision.did(decision.last.length, decision.last) : 'Done', checks: null, agent: null }); put(card, 'done'); }
      else if (left.length && card.col === 'done') { Object.assign(card, { title: decision.title(left.length), note: decision.sub }); put(card, 'needs'); }
      else if (left.length) { card.title = decision.title(left.length); draw(card); }
    });
  }

  // ——— The room ———
  const wordsIn = (text) => text.toLowerCase().match(/[a-zà-ÿ0-9]+/g) || [];
  function findRule(words) {
    const mine = taught.find((rule) => words.includes(rule.word));
    if (mine) return { ...mine, taught: true };
    for (const rule of BUILT_IN) { const word = words.find((w) => rule.words.includes(w) || rule.words.some((k) => w === `${k}s`)); if (word) return { word, kind: rule.kind }; }
    return null;
  }

  function place(text, kind) {
    const order = Desk.addOrder(text, kind);
    const card = cards.find((c) => c.kind === kind);
    const title = Desk.byKind(kind).title(Desk.waiting(kind).length);
    if (card) {
      if (card.col === 'done') { Object.assign(card, { note: Desk.byKind(kind).sub, checks: null }); card.col = 'needs'; }
      card.title = title;
      draw(card);
    } else {
      const fresh = { kind, title, col: state === 'ready' ? 'todo' : 'needs', note: state === 'ready' ? '1 delivery' : Desk.byKind(kind).sub, node: el('li', 'cc') };
      cards.push(fresh);
      draw(fresh);
    }
    return order;
  }

  function askWhere(text, words) {
    const box = h('div', 'cc-act many');
    Object.entries(GROUP).forEach(([kind, name]) => box.append(button(name, () => {
      const order = place(text, kind);
      box.remove();
      const word = words.filter((w) => w.length > 2 && !SMALL_WORDS.has(w)).sort((a, b) => b.length - a.length)[0];
      if (!word) { talk('Lead', `${ref(order)} is in “${name}”.`); parts.input.focus(); return; }
      const keep = h('div', 'cc-act');
      keep.append(button('Just this once', () => { keep.replaceWith(el('p', 'calm', 'Not saved.')); parts.input.focus(); }, 'btn quiet'), button('Remember it', () => { remember(`“${word}” goes to ${name}`, { word, kind }); keep.replaceWith(el('p', 'calm', `Saved. Try another one with “${word}”.`)); parts.input.focus(); }));
      talk('Lead', `${ref(order)} is in “${name}”. Should “${word}” always go there?`, keep);
      keep.lastChild.focus();
    }, 'btn quiet')));
    talk('Lead', 'No rule covers that, so I won’t guess. Where does it belong?', box);
    box.firstChild.focus();
  }

  function answer(text) {
    const words = wordsIn(text);
    const lower = text.toLowerCase();
    const orders = Desk.all();
    const number = words.map(Number).find((n) => orders.some((o) => o.id === n));
    talk('You', text);
    if (number) { const o = orders.find((x) => x.id === number); const who = Desk.owner(o); talk('Lead', `${ref(o)}, ${o.title}: ${Desk.due(o).text.toLowerCase()}.${who ? ` ${who === 'You' ? 'It waits for you' : `It waits for ${who}`}.` : ' It’s on track.'}`); return; }
    if (/\b(always|never)\b/.test(lower)) { remember(text.replace(/^./, (c) => c.toUpperCase())); talk('Lead', 'Got it. That’s in our rules now.'); return; }
    if (/\b(who|owes|owe)\b/.test(lower)) { talk('Lead', `${Desk.owedBy().map(([name, items]) => `${name}: ${items.length}`).join(', ') || 'Nobody owes anything'}.`); return; }
    if (/\b(late|overdue)\b/.test(lower)) { const late = orders.filter((o) => o.due < 0 && Desk.status(o) !== 'sent'); talk('Lead', late.length ? `${list(late.map((o) => `${ref(o)}, ${o.title}`))}. It waits for a fix from Content.` : 'Nothing is late.'); return; }
    if (/\b(today|due|week|urgent)\b/.test(lower) && !/\bdate\b/.test(lower)) { const now = orders.filter((o) => Desk.status(o) !== 'sent' && Desk.urgency(o) <= 1); talk('Lead', now.length ? `Due by tomorrow: ${list(now.map(ref))}.` : 'Nothing is due before tomorrow night.'); return; }
    if (/\b(check|run|start)\b/.test(lower) && words.length < 5) { if (state !== 'running') start(); return; }
    if (words.length < 2) { talk('Lead', 'Ask what’s late or who owes what, or tell me what went wrong with a delivery.'); return; }
    if (Desk.full()) { talk('Lead', 'The board is full for this demo. Start over to add more.'); return; }
    const rule = findRule(words);
    if (!rule) { askWhere(text, words); return; }
    const order = place(text, rule.kind);
    talk('Lead', `That’s ${ref(order)} now. “${rule.word}” puts it in “${GROUP[rule.kind]}”${rule.taught ? ', the rule you taught me' : ''}.`);
  }

  function build() {
    parts = { columns: {}, counts: {}, screens: {} };
    parts.rules = el('ul', 'rules');
    parts.thread = el('ul', 'thread-list');
    parts.thread.tabIndex = 0;
    parts.thread.setAttribute('aria-label', 'Messages');
    parts.input = el('input');
    parts.input.maxLength = 90;
    parts.input.placeholder = 'Ask, or teach a rule';
    parts.input.setAttribute('aria-label', 'Message the crew');
    parts.input.autocomplete = 'off';
    const send = el('button', 'btn', 'Send');
    send.type = 'submit';
    const form = h('form', 'ask-line', parts.input, send);
    form.addEventListener('submit', (event) => { event.preventDefault(); const text = parts.input.value.trim(); parts.input.value = ''; if (text) answer(text); });
    const tries = h('div', 'tries', ...['What’s late?', 'Who owes what?', 'The sound is out of sync'].map((text) => button(text, () => answer(text), 'btn quiet')));
    parts.go = button('Put the crew to work', start);
    parts.go.id = 'crew-go';
    const board = h('div', 'crew-board', ...COLUMNS.map(([id, name]) => {
      parts.columns[id] = el('ul', '');
      parts.counts[id] = el('span', '', '0');
      return h('section', `cc-col k-${id}`, h('h3', '', name, ' ', parts.counts[id]), parts.columns[id]);
    }));
    const screens = h('div', 'screens', ...Object.entries(AGENTS).map(([name, tone]) => {
      const text = el('div', 'screen-text');
      const box = h('div', `mini-screen ${tone}`, h('span', 'asleep', icon(FACES[name]), 'Asleep'), text, el('span', 'cursor', name));
      parts.screens[name] = { box, text };
      return box;
    }));
    screens.setAttribute('aria-hidden', 'true');
    parts.root = h('div', 'crew', h('div', 'room', h('div', 'memory', h('h3', '', icon('book'), 'Memory'), parts.rules), parts.thread, tries, form), h('div', 'crew-main', h('div', 'crew-top', h('div', '', el('h2', '', 'Delivery crew'), h('ul', 'crew-who', ...Object.keys(FACES).map((name) => h('li', '', h('span', `badge ${AGENTS[name] || 'c0'}`, icon(FACES[name])), name)), h('li', '', el('span', 'badge you', 'AM'), 'You'))), parts.go), board, screens));
    root = parts.root;
    drawRules();
    talk('Lead', 'Say the word and we split up the work. You can also ask me what’s late.');
  }

  function reset() {
    if (parts) clear();
    state = 'ready';
    rules = [{ text: 'Nothing goes out without your yes' }, { text: 'If no rule covers it, ask' }];
    taught = [];
    root = null;
    parts = null;
  }
  reset();
  return { node: () => { if (!root) build(); return root; }, sync, reset };
})();

Desk.start();
