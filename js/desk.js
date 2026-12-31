// Delivery Tracker: the whole working day of an invented TV delivery team. Every view reads the same deliveries,
// so an answer given in one place shows everywhere. Nothing is sent or saved.
const Desk = (() => {
  const { $, el, button, say } = Kit;
  const STAGES = ['Requested', 'In Orders', 'Files', 'Packaged', 'Delivered'];
  const MOST_ORDERS = 26;
  const { h, icon, list, count, still } = App;
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, still.matches ? 0 : ms); });

  // ticket, title, client, what it needs, stage reached, days until it is due
  const START = [
    [335, 'Northwind Festival, monthly', 'Northwind Video', 'file', 2, -1], [341, 'Northwind Karaoke, February', 'Northwind Video', 'file', 2, 0],
    [307, 'Orbit Kids Classical, February', 'Orbit Kids', 'file', 2, 6], [312, 'Orbit Kids Bedtime, spring', 'Orbit Kids', 'file', 2, 8], [272, 'Maple Cable Karaoke, January', 'Maple Cable', 'file', 2, 2],
    [493, 'Bluewave Air Concerts, April', 'Bluewave Air', 'jam', 3, 0], [494, 'Bluewave Air Concerts, May', 'Bluewave Air', 'jam', 3, 1], [508, 'Bluewave Air Jazz, winter', 'Bluewave Air', 'jam', 3, 5],
    [319, 'Lumen Streaming Concert TV', 'Lumen Streaming', 'retry', 1, 1], [324, 'Lumen Streaming Yoga, new year', 'Lumen Streaming', 'retry', 1, 3],
    [410, 'Lumen Streaming Calm playlists', 'Lumen Streaming', 'ready', 3, 4], [411, 'Lumen Streaming Focus playlists', 'Lumen Streaming', 'ready', 3, 4], [367, 'Bluewave Air Kids, holidays', 'Bluewave Air', 'ready', 3, 3], [372, 'Maple Cable Country, January', 'Maple Cable', 'ready', 3, 5],
    [415, 'Northwind Opera, winter', 'Northwind Video', 'date', 0, 2], [418, 'Maple Cable Folk, February', 'Maple Cable', 'date', 0, 3],
    [388, 'Orbit Kids Animal Songs', 'Orbit Kids', 'call', 2, 1],
    [420, 'Maple Cable Jazz, spring', 'Maple Cable', 'ok', 2, 9], [422, 'Northwind Soul, spring', 'Northwind Video', 'ok', 1, 11], [425, 'Orbit Kids Dance, spring', 'Orbit Kids', 'ok', 2, 13],
  ];
  const WHY = {
    file: 'A rating or a “Coming up next” cue is missing', jam: 'The client refused HD. The order says 4K', date: 'The due date says January 2028',
    retry: 'The upload stopped halfway and nobody tried again', ready: 'Packaged, and the client doesn’t know',
    call: '“Unexpected end of stream.” Content or Media?', ok: 'Nothing. It’s on track',
  };
  const ref = (o) => `DEL-${o.id}`;
  const deliveries = (n) => count(n, 'delivery', 'deliveries');
  const numbers = (orders) => list(orders.map(ref));
  const customers = (orders) => [...new Set(orders.map((o) => o.client))];

  const DECISIONS = [
    {
      kind: 'file', risk: 'Low risk', warning: 'Maya is notified as soon as it posts.',
      title: (n) => `Ask Content for ${count(n, 'fix', 'fixes')}`,
      sub: 'Missing ratings and cues, one message for all',
      draft: (orders) => `Hi Maya, ${orders.length === 1 ? 'one delivery is' : `${orders.length} deliveries are`} missing a rating or a “Coming up next” cue (${numbers(orders)}).${orders.some((o) => o.due < 0) ? ' The first one was due yesterday.' : ''} Could you add ${orders.length === 1 ? 'it' : 'them'} today?`,
      act: () => 'Send 1 message',
      steps: (orders) => ['Comment to Maya Tran', `Mark ${numbers(orders)} as waiting for Content`],
      did: (n) => `Asked Content for ${count(n, 'fix', 'fixes')}`,
    },
    {
      kind: 'jam', risk: 'High risk', warning: 'The client gets the files right away, so there is no undo for this one.', stage: 4,
      title: (n) => `Send ${count(n, 'package')} again in 4K`,
      sub: 'The client refused the HD version',
      act: (n) => `Send ${count(n, 'package')}`,
      steps: (orders) => orders.map((o) => `Send ${ref(o)} in 4K to ${o.client}`),
      did: (n) => `${count(n, 'package')} sent again in 4K`,
    },
    {
      kind: 'retry', risk: 'Low risk', stage: 2,
      title: (n) => `Retry ${count(n, 'upload')} once`,
      sub: 'Looks temporary and was never retried',
      act: (n) => `Retry ${count(n, 'upload')}`,
      steps: (orders) => orders.map((o) => `Upload ${ref(o)}, ${o.title}, again`),
      did: (n) => `${count(n, 'upload')} went through`,
    },
    {
      kind: 'ready', risk: 'Low risk', warning: 'Clients are notified as soon as it posts.', stage: 4,
      title: (n) => `Post the ready note on ${deliveries(n)}`,
      sub: 'One note for each client',
      draft: (orders) => `Good news, your packages are ready (${numbers(orders)}). They go out today.`,
      act: (n, orders) => `Post ${count(customers(orders).length, 'note')}`,
      steps: (orders) => customers(orders).map((name) => `Note to ${name}`),
      did: (n) => `Ready note posted on ${deliveries(n)}`,
    },
    {
      kind: 'date', risk: 'Low risk', stage: 1,
      title: (n) => `Fix ${count(n, 'due date')} typed a year too late`,
      sub: 'January 2028 should be January 2027',
      act: (n) => `Fix ${count(n, 'date')}`,
      steps: (orders) => orders.map((o) => `Change ${ref(o)} from January 2028 to January 2027`),
      did: (n) => `${count(n, 'date')} fixed`,
    },
    {
      kind: 'call',
      title: (n) => (n === 1 ? 'Say who owns 1 error' : `Say who owns ${n} errors`),
      sub: 'Unexpected end of stream while muxing segment 14',
      did: (n, orders) => `${numbers(orders)} went to the ${orders[0].owner}`,
    },
  ];
  const byKind = (kind) => DECISIONS.find((d) => d.kind === kind);

  const TEAMS = ['Media team', 'Content team'];
  const GLYPH = { file: 'message', jam: 'alert', date: 'date', retry: 'retry', ready: 'orders', call: 'question', ok: 'check' };
  const VIEWS = [['today', 'Today'], ['crew', 'Crew'], ['orders', 'Deliveries'], ['owes', 'Who owes what'], ['activity', 'Activity']];
  let orders;
  let log;
  let view = 'today';
  let open = null;
  let editing = false;
  let shownWidgets;
  let filter = 'All';
  let checking = false;
  let picked = null;
  let byTicket = false;

  const waiting = (kind) => orders.filter((o) => o.kind === kind && !o.done);
  const chosen = (kind) => waiting(kind).filter((o) => !o.out);
  const openDecisions = () => DECISIONS.filter((d) => waiting(d.kind).length);

  function status(o) {
    if (o.kind === 'ready') return o.done ? 'sent' : 'ready';
    if (o.kind === 'ok') return 'moving';
    if (!o.done) return 'stuck';
    return o.kind === 'file' || o.kind === 'call' ? 'asked' : 'moving';
  }
  const LABEL = { sent: 'Delivered', ready: 'Ready', moving: 'Moving', asked: 'Waiting for a reply', stuck: 'Needs an answer' };
  const owner = (o) => (o.kind === 'file' ? 'Maya Tran' : status(o) === 'asked' ? o.owner : ['stuck', 'ready'].includes(status(o)) ? 'You' : null);

  function due(o) {
    if (o.kind === 'date' && !o.done) return { text: 'Jan 2028', tone: 'warn' };
    if (status(o) === 'sent') return { text: 'Delivered', tone: 'good' };
    if (o.due < 0) return { text: `${-o.due}d late`, tone: 'bad' };
    if (o.due === 0) return { text: 'Today', tone: 'warn' };
    return { text: o.due === 1 ? 'Tomorrow' : `In ${o.due}d`, tone: '' };
  }
  const duePill = (o) => { const d = due(o); return el('span', `due ${d.tone}`, d.text); };
  // An order with a wrong year sorts last until the year is fixed: that is why nobody noticed it.
  const urgency = (o) => (status(o) === 'sent' ? 900 : o.kind === 'date' && !o.done ? 800 : o.due);
  const face = (name) => { const node = el('span', `face f${name.length % 5}`, (name === 'You' ? 'Alex Morgan' : name).split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()); node.setAttribute('aria-hidden', 'true'); return node; };

  function record(text) { log.unshift({ text, n: log.length + 1 }); }

  // ——— Answers ———
  function settle(kind, batch, team) {
    const decision = byKind(kind);
    batch.forEach((o) => { o.done = true; o.was = o.stage; if (decision.stage !== undefined) o.stage = decision.stage; if (team) o.owner = team; });
    waiting(kind).forEach((o) => { o.out = false; });
    decision.last = batch;
    decision.edited = undefined;
    record(decision.did(batch.length, batch));
    open = null;
    const left = openDecisions().length;
    paint();
    say(`${decision.did(batch.length, batch)}. ${left ? `${count(left, 'decision')} left.` : 'Nothing needs you right now.'}`);
  }

  function undo(kind) {
    const decision = byKind(kind);
    record(`Undone: ${decision.did(decision.last.length, decision.last)}`);
    decision.last.forEach((o) => { o.done = false; o.stage = o.was; delete o.owner; });
    decision.last = null;
    paint();
    say('Undone.');
    focusHead(kind);
  }
  const focusHead = (kind) => document.querySelector(kind ? `#d-${kind}` : '.dk-head')?.focus({ preventScroll: true });

  // The one place where anything leaves the desk. It shows each step, then waits for a yes.
  function approve(kind, after) {
    const decision = byKind(kind);
    const batch = chosen(kind);
    const dialog = $('approve');
    const steps = decision.steps(batch).map((text) => h('li', '', h('span', 'tick', icon('check')), el('span', '', text)));
    const yes = button(decision.act(batch.length, batch), run, 'btn teal');
    const no = button('Not yet', () => dialog.close(), 'btn plain');
    const shut = button('', () => dialog.close(), 'ap-x');
    shut.append(icon('close'));
    shut.setAttribute('aria-label', 'Close');
    let text = null;
    if (decision.draft) {
      text = el('textarea');
      text.rows = 4;
      text.maxLength = 300;
      text.setAttribute('aria-label', 'Message');
      text.value = decision.edited ?? decision.draft(batch);
      text.addEventListener('input', () => { decision.edited = text.value; });
    }
    const title = el('h2', '', decision.title(batch.length));
    title.id = 'approve-title';
    dialog.replaceChildren(
      h('div', 'ap-bar', h('i', 'dk-logo', icon('truck')), el('span', '', 'Delivery Tracker wants to make a change'), el('span', 'sim', 'Simulated'), shut),
      h('div', 'ap-body', ...[
        h('div', 'ap-top', title, el('span', `risk ${decision.risk === 'High risk' ? 'high' : ''}`, decision.risk)),
        decision.warning ? h('p', `ap-warn ${decision.risk === 'High risk' ? 'high' : ''}`, icon('alert'), decision.warning) : null,
        text, h('ol', 'ap-steps', ...steps)].filter(Boolean)),
      h('div', 'ap-foot', no, yes));
    dialog.showModal();
    yes.focus();
    async function run() {
      [yes, no, shut].forEach((b) => { b.disabled = true; });
      if (text) text.readOnly = true;
      yes.textContent = 'Working';
      dialog.dataset.busy = 'yes';
      for (const step of steps) {
        step.className = 'now';
        await wait(420);
        step.className = 'ok';
      }
      await wait(350);
      delete dialog.dataset.busy;
      dialog.close();
      settle(kind, batch);
      if (after) after(); else focusHead();
    }
  }

  // ——— Today ———
  function decisionRow(d) {
    const orders = waiting(d.kind);
    const isOpen = open === d.kind;
    const head = button('', () => { open = isOpen ? null : d.kind; paint(); focusHead(d.kind); }, 'dk-head');
    head.id = `d-${d.kind}`;
    head.setAttribute('aria-expanded', String(isOpen));
    head.append(h('span', `mark ${d.kind}`, icon(GLYPH[d.kind]), el('b', '', String(orders.length))), h('span', 'dk-title', el('strong', '', d.title(orders.length)), el('span', '', d.sub)), icon('down'));
    const late = orders.filter((o) => o.due < 0 && o.kind !== 'date').length;
    if (d.kind === 'file') head.lastChild.before(face('Maya Tran'));
    if (late) head.lastChild.before(el('span', 'due bad dot', `${late} late`));
    const li = h('li', `dk-row${isOpen ? ' open' : ''}`, head);
    if (isOpen) li.append(d.kind === 'call' ? callBody(orders) : decisionBody(d, orders));
    return li;
  }

  function decisionBody(d, all) {
    const batch = chosen(d.kind);
    const picks = h('div', 'picks', ...all.map((o) => {
      const pick = button('', () => { o.out = !o.out; d.edited = undefined; paint(); document.querySelector(`[data-pick="${o.id}"]`).focus({ preventScroll: true }); say(`${ref(o)} ${o.out ? 'left out' : 'included'}.`); }, 'pick');
      pick.dataset.pick = o.id;
      pick.setAttribute('aria-pressed', String(!o.out));
      pick.append(h('span', 'box', icon('check')), el('code', '', ref(o)), el('span', 'pick-name', o.title), duePill(o));
      return pick;
    }));
    const act = button('', () => approve(d.kind));
    act.append(d.act(batch.length, batch), icon('arrow'));
    act.dataset.act = d.kind;
    act.disabled = !batch.length;
    const later = button('', () => { open = openDecisions().find((x) => x !== d)?.kind ?? null; paint(); focusHead(open); }, 'btn plain');
    later.append(icon('clock'), 'Later');
    return h('div', 'dk-body', picks, h('div', 'dk-act', act, later));
  }

  function callBody(all) {
    const [o] = all;
    return h('div', 'dk-body', h('p', '', el('code', '', ref(o)), ` ${o.own ? `“${o.title}”` : `${o.title}. No rule covers this error.`}`), h('div', 'asks', ...TEAMS.map((team) => button(team, () => { settle('call', [o], team); focusHead(); }, 'btn quiet'))));
  }

  function strip() {
    const bar = h('div', 'strip', ...DECISIONS.map((d) => {
      const n = waiting(d.kind).length;
      if (!n) return null;
      const group = h('span', open && open !== d.kind ? 'dim' : '', ...Array.from({ length: n }, () => el('i', `t-${d.kind}`)));
      group.style.flexGrow = n;
      return group;
    }));
    const calm = orders.length - openDecisions().reduce((sum, d) => sum + waiting(d.kind).length, 0);
    if (calm) { const group = h('span', open ? 'dim' : '', ...Array.from({ length: calm }, () => el('i'))); group.style.flexGrow = calm; bar.append(group); }
    bar.setAttribute('aria-hidden', 'true');
    return bar;
  }

  function health() {
    const kinds = [['Ready or sent', ['ready', 'sent'], 'h-ready'], ['Moving', ['moving'], 'h-moving'], ['Waiting', ['asked'], 'h-asked'], ['Stuck', ['stuck'], 'h-stuck']];
    const groups = kinds.map(([name, states, tone]) => [name, orders.filter((o) => states.includes(status(o))).length, tone]);
    const good = groups[0][1] + groups[1][1];
    const dots = h('div', 'dots', ...groups.flatMap(([, n, tone]) => Array.from({ length: n }, () => el('i', tone))));
    dots.setAttribute('aria-hidden', 'true');
    return h('section', 'card', h('div', 'card-top', h('span', 'disc', icon('shield')), el('h3', '', 'Package health'), el('span', 'due', deliveries(orders.length))),
      h('p', 'big', `${Math.round((good / orders.length) * 100)}%`, el('span', '', `${good} of ${orders.length} on track`)), dots,
      h('ul', 'key', ...groups.map(([name, n, tone]) => h('li', '', el('i', tone), name, el('b', '', String(n))))));
  }

  function stages() {
    const jammed = orders.filter((o) => ['stuck', 'asked'].includes(status(o))).length;
    return h('section', 'card', h('div', 'card-top', h('span', 'disc', icon('layers')), el('h3', '', 'Where deliveries are'), jammed ? el('span', 'due bad dot', `${jammed} stuck`) : null), h('ul', 'stages', ...STAGES.map((name, i) => {
      const reached = orders.filter((o) => o.stage >= i).length;
      const stuck = orders.filter((o) => o.stage === i && ['stuck', 'asked'].includes(status(o))).length;
      const bar = h('span', 'bar-line', el('i'), el('i', 'stuck'));
      bar.children[0].style.width = `${((reached - stuck) / orders.length) * 100}%`;
      bar.children[1].style.width = `${(stuck / orders.length) * 100}%`;
      return h('li', '', el('span', '', name), bar, h('span', 'n', String(reached), stuck ? el('em', '', ` ${stuck} stuck`) : null));
    })));
  }

  const row = (o, extra) => { const b = button('', () => showOrder(o), 'line'); b.append(el('code', '', ref(o)), el('span', 'line-name', o.title), extra ?? duePill(o)); return h('li', '', b); };

  const WIDGETS = {
    days: ['Next 14 days', () => {
      const cells = Array.from({ length: 14 }, (_, day) => {
        const here = orders.filter((o) => status(o) !== 'sent' && !(o.kind === 'date' && !o.done) && Math.max(o.due, 0) === day);
        const cell = button('', () => { picked = picked === day ? null : day; paint(); document.querySelector(`[data-day="${day}"]`).focus({ preventScroll: true }); }, `day${day === 0 ? ' now' : ''}`);
        cell.dataset.day = day;
        cell.setAttribute('aria-pressed', String(picked === day));
        cell.setAttribute('aria-label', `${day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : `In ${day} days`}: ${deliveries(here.length)}`);
        cell.append(h('span', 'stack', ...here.map((o) => el('i', `h-${status(o)}`))), el('span', '', day === 0 ? 'Now' : `+${day}`));
        return cell;
      });
      const show = orders.filter((o) => status(o) !== 'sent' && !(o.kind === 'date' && !o.done) && (picked === null || Math.max(o.due, 0) === picked)).sort((a, b) => a.due - b.due).slice(0, 4);
      return [h('div', 'day-row', ...cells), show.length ? h('ul', 'lines', ...show.map((o) => row(o))) : el('p', 'calm', 'Nothing due that day.')];
    }],
    owes: ['Who owes what', () => [h('ul', 'people-list', ...owedBy().map(([name, items]) => h('li', '', face(name), h('span', '', el('strong', '', name), el('span', '', deliveries(items.length))), duePill([...items].sort((a, b) => urgency(a) - urgency(b))[0]))))]],
    problems: ['Top problems', () => {
      const rows = [['Missing rating or cue', 'file'], ['Wrong format', 'jam'], ['Upload stopped', 'retry'], ['Wrong year', 'date'], ['No clear owner', 'call']].map(([name, kind]) => [name, waiting(kind).length, kind]).filter(([, n]) => n);
      return [rows.length ? h('ul', 'problems', ...rows.map(([name, n, kind]) => { const bar = el('i', `t-${kind}`); bar.style.width = `${(n / Math.max(...rows.map((r) => r[1]))) * 100}%`; return h('li', '', el('span', '', name), el('b', '', String(n)), bar); })) : el('p', 'calm', 'No open problems.')];
    }],
    recent: ['Just done', () => [log.length ? h('ul', 'lines plain-lines', ...log.slice(0, 4).map((entry) => el('li', '', entry.text))) : el('p', 'calm', 'Your answers will show up here.')]],
    clients: ['By client', () => [h('ul', 'people-list', ...customers(orders).map((name) => {
      const items = orders.filter((o) => o.client === name);
      const good = items.filter((o) => ['ready', 'sent', 'moving'].includes(status(o))).length;
      return h('li', '', face(name), h('span', '', el('strong', '', name), el('span', '', `${good} of ${items.length} on track`)), h('span', 'mini-dots', ...items.map((o) => el('i', `h-${status(o)}`))));
    }))]],
  };

  function owedBy() {
    const map = new Map();
    orders.forEach((o) => { const name = owner(o); if (name) map.set(name, [...(map.get(name) || []), o]); });
    return [...map].sort((a, b) => b[1].length - a[1].length);
  }

  function moveWidget(name, to) {
    const from = shownWidgets.indexOf(name);
    if (to < 0 || to >= shownWidgets.length || from === to) return;
    shownWidgets.splice(to, 0, shownWidgets.splice(from, 1)[0]);
    paint();
  }

  function board() {
    const grid = h('div', `widgets${editing ? ' editing' : ''}`, ...shownWidgets.map((name, i) => {
      const [title, make] = WIDGETS[name];
      const card = h('section', `card w-${name}`, el('h3', '', title), ...make());
      card.dataset.widget = name;
      if (editing) {
        const tool = (label, text, act, off) => { const b = button(text, act, 'btn quiet'); b.setAttribute('aria-label', `${label} ${title}`); b.disabled = off; return b; };
        const again = (part) => document.querySelector(`[data-widget="${name}"] ${part}`)?.focus({ preventScroll: true });
        card.append(h('div', 'tools', tool('Move earlier:', '←', () => { moveWidget(name, i - 1); again('.tools button:first-child'); }, i === 0), tool('Move later:', '→', () => { moveWidget(name, i + 1); again('.tools button:nth-child(2)'); }, i === shownWidgets.length - 1), tool('Hide', 'Hide', () => { shownWidgets = shownWidgets.filter((w) => w !== name); paint(); $('customize').focus({ preventScroll: true }); })));
        card.draggable = true;
        card.addEventListener('dragstart', (event) => { event.dataTransfer.setData('text/plain', name); event.dataTransfer.effectAllowed = 'move'; });
        card.addEventListener('dragover', (event) => { event.preventDefault(); card.classList.add('over'); });
        card.addEventListener('dragleave', () => card.classList.remove('over'));
        card.addEventListener('drop', (event) => { event.preventDefault(); const from = event.dataTransfer.getData('text/plain'); if (WIDGETS[from]) moveWidget(from, i); });
      }
      return card;
    }));
    const toggle = button(editing ? 'Done' : 'Customize', () => { editing = !editing; paint(); $('customize').focus({ preventScroll: true }); }, 'btn quiet');
    toggle.id = 'customize';
    const hidden = Object.keys(WIDGETS).filter((name) => !shownWidgets.includes(name));
    return [h('div', 'board-head', el('h2', '', 'Your board'), toggle),
      editing && hidden.length ? h('div', 'asks add', ...hidden.map((name) => button(`Add ${WIDGETS[name][0]}`, () => { shownWidgets.push(name); paint(); $('customize').focus({ preventScroll: true }); }, 'btn quiet'))) : null, grid];
  }

  function today() {
    const left = openDecisions();
    const done = DECISIONS.filter((d) => d.last);
    const total = left.reduce((sum, d) => sum + waiting(d.kind).length, 0);
    const rows = byTicket
      ? h('ul', 'dk-list tickets', ...[...orders].filter((o) => status(o) !== 'sent').sort((a, b) => urgency(a) - urgency(b)).slice(0, 9).map((o) => { const b = button('', () => showOrder(o), 'dk-head'); b.append(h('span', `mark ${o.kind}`, icon(GLYPH[o.kind])), h('span', 'dk-title', el('strong', '', o.title), el('span', '', o.done ? LABEL[status(o)] : WHY[o.kind])), duePill(o)); return h('li', 'dk-row', b); }))
      : h('ul', 'dk-list', ...left.map(decisionRow));
    const inbox = h('section', 'inbox', el('h3', '', left.length ? `${count(left.length, 'decision needs', 'decisions need')} you` : 'Nothing needs you right now'),
      el('p', 'calm', left.length ? `Grouped from ${deliveries(total)} by the answer they need.` : 'Every delivery is moving or waiting for a reply.'), strip(), rows,
      done.length ? h('ul', 'done-list', ...done.map((d) => h('li', '', icon('check'), el('span', '', d.did(d.last.length, d.last)), d.risk === 'High risk' ? null : button('Undo', () => undo(d.kind), 'link')))) : null);
    const next = [...orders].filter((o) => status(o) !== 'sent').sort((a, b) => urgency(a) - urgency(b)).slice(0, 7);
    const late = orders.filter((o) => o.due < 0 && status(o) !== 'sent').length;
    const tabs = h('div', 'dk-tabs', ...[[false, 'Decisions', left.length], [true, 'Deliveries', orders.filter((o) => status(o) !== 'sent').length]].map(([id, name, n]) => { const b = button('', () => { byTicket = id; paint(); document.querySelector('.dk-tabs [aria-pressed=true]').focus({ preventScroll: true }); }, ''); b.append(name, el('em', '', String(n))); b.setAttribute('aria-pressed', String(byTicket === id)); return b; }));
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Show work by');
    const all = button('', () => go('orders'), 'card-foot');
    all.append(`View all ${deliveries(orders.length)}`, icon('arrow'));
    const hour = new Date().getHours();
    return [h('div', 'dk-hello', h('div', '', el('h2', '', `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, Alex`), el('p', 'calm', `${deliveries(orders.length)}, ${late || 'none'} past due.`)), tabs),
      h('div', 'today-top', inbox, h('section', 'card next-up', h('div', 'card-top', h('span', 'disc', icon('date')), el('h3', '', 'Due next'), late ? el('span', 'due bad dot', `${late} late`) : null), h('ul', 'lines two-line', ...next.map((o) => { const b = button('', () => showOrder(o), 'line'); b.append(h('span', 'line-name', el('strong', '', o.title), h('small', '', el('i', `h-${status(o)}`), el('code', '', ref(o)), ` · ${LABEL[status(o)]}`)), duePill(o)); return h('li', '', b); })), all)),
      h('div', 'two', health(), stages()), ...board()];
  }

  // ——— Orders, who owes what, activity ———
  const FILTERS = { All: () => true, Stuck: (o) => status(o) === 'stuck', Waiting: (o) => status(o) === 'asked', 'This week': (o) => status(o) !== 'sent' && urgency(o) < 7, 'On track': (o) => ['ready', 'sent', 'moving'].includes(status(o)) };
  const steps = (o) => { const bar = h('span', 'steps', ...STAGES.map((_, i) => el('i', i < o.stage || status(o) === 'sent' ? 'on' : i === o.stage ? (['stuck', 'asked'].includes(status(o)) ? 'bad' : 'on') : ''))); bar.setAttribute('aria-hidden', 'true'); return bar; };

  function ordersView() {
    const shown = orders.filter(FILTERS[filter]).sort((a, b) => urgency(a) - urgency(b));
    return [el('h2', '', 'Deliveries'),
      h('div', 'filters', ...Object.keys(FILTERS).map((name) => { const b = button(`${name} ${orders.filter(FILTERS[name]).length}`, () => { filter = name; paint(); document.querySelector('.filters [aria-pressed=true]').focus({ preventScroll: true }); }, 'btn quiet'); b.setAttribute('aria-pressed', String(filter === name)); return b; })),
      h('ul', 'table card', ...shown.map((o) => {
        const b = button('', () => showOrder(o), 'table-row');
        const who = owner(o);
        b.append(h('span', 'cell-name', el('strong', '', o.title), el('span', '', `${ref(o)} · ${o.client}`)), h('span', 'cell-stage', steps(o), el('span', '', ['stuck', 'asked'].includes(status(o)) ? `Stuck · ${STAGES[o.stage]}` : STAGES[o.stage])),
          who ? h('span', 'cell-who', face(who), who) : el('span', 'cell-who', ''), duePill(o));
        return h('li', '', b);
      }), shown.length ? null : el('li', 'calm none', 'No deliveries here.'))];
  }

  function owesView() {
    return [el('h2', '', 'Who owes what'), h('div', 'owe-lanes', ...owedBy().map(([name, items]) => {
      const lane = h('section', 'card', h('div', 'lane-head', face(name), h('div', '', el('h3', '', name), el('p', 'calm', deliveries(items.length)))), h('ul', 'lines', ...[...items].sort((a, b) => urgency(a) - urgency(b)).map((o) => row(o))));
      if (name === 'You') lane.append(button('Go to your decisions', () => go('today'), 'btn quiet'));
      else if (items.some((o) => status(o) === 'stuck')) lane.append(button('Write the first message', () => { open = 'file'; go('today'); focusHead('file'); }));
      else {
        const nudge = button('Write a follow-up', () => {
          const text = el('textarea');
          text.rows = 3;
          text.setAttribute('aria-label', `Follow-up to ${name}`);
          text.value = `Hi, just checking on ${numbers(items)}. Do you have what you need from us?`;
          const send = button('Send it', () => { record(`Followed up with ${name}`); const note = el('p', 'good-note', 'Follow-up sent.'); note.tabIndex = -1; text.remove(); send.replaceWith(note); note.focus(); say(`Follow-up sent to ${name}.`); });
          nudge.replaceWith(text, send);
          text.focus();
        }, 'btn quiet');
        lane.append(nudge);
      }
      return lane;
    }))];
  }

  function activityView() {
    return [el('h2', '', 'Activity'), log.length
      ? h('ol', 'log card', ...log.map((entry) => h('li', '', icon('check'), el('span', '', entry.text), el('span', 'calm', 'Alex said yes'))))
      : h('div', 'card empty', el('p', '', 'Nothing yet. Every answer you give is listed here.'), button('Go to your decisions', () => go('today')))];
  }

  // ——— One order ———
  function showOrder(o) {
    const sheet = $('sheet');
    const state = status(o);
    const title = el('h2', '', o.title);
    title.id = 'sheet-title';
    const who = owner(o);
    const parts = [h('div', 'ap-top', h('div', '', title, el('p', 'calm', `${ref(o)} · ${o.client}`)), duePill(o)),
      h('ol', 'track', ...STAGES.map((name, i) => h('li', i < o.stage || state === 'sent' ? 'on' : i === o.stage ? (['stuck', 'asked'].includes(state) ? 'bad' : 'on') : '', name))),
      h('dl', 'facts-small', el('dt', '', 'What’s wrong'), el('dd', '', o.done || o.kind === 'ok' ? (state === 'asked' ? `Asked ${who}, no reply yet` : 'Nothing. It’s on track') : o.own ? o.title : WHY[o.kind]), el('dt', '', 'Status'), el('dd', '', LABEL[state]), who ? el('dt', '', 'Next move') : null, who ? el('dd', '', who) : null)];
    const foot = h('div', 'ap-foot', button('Close', () => sheet.close(), 'btn quiet'));
    if (!o.done && o.kind !== 'ok') foot.append(button('Open the decision', () => { sheet.close(); open = o.kind; go('today'); focusHead(o.kind); }));
    sheet.replaceChildren(...parts, foot);
    sheet.showModal();
  }

  // ——— Search ———
  function results(text) {
    const q = text.trim().toLowerCase();
    if (!q) return [];
    const hits = VIEWS.filter(([, name]) => name.toLowerCase().includes(q)).map(([id, name]) => ({ name, note: 'Page', act: () => go(id) }));
    openDecisions().forEach((d) => { const name = d.title(waiting(d.kind).length); if (name.toLowerCase().includes(q)) hits.push({ name, note: 'Decision', act: () => { open = d.kind; go('today'); focusHead(d.kind); } }); });
    orders.forEach((o) => { if (`${ref(o)} ${o.title} ${o.client} ${owner(o) || ''}`.toLowerCase().includes(q)) hits.push({ name: `${ref(o)}, ${o.title}`, note: o.client, act: () => showOrder(o) }); });
    return hits.slice(0, 6);
  }
  function drawResults() {
    const box = $('found');
    const text = $('find').value;
    const hits = results(text);
    box.hidden = !text.trim();
    box.replaceChildren(...(hits.length ? hits.map((hit) => { const b = button('', () => { $('find').value = ''; box.hidden = true; hit.act(); }, 'hit'); b.append(el('span', '', hit.name), el('span', 'calm', hit.note)); return h('li', '', b); }) : [el('li', 'calm none', 'Nothing found. Try “karaoke” or “Maple”.')]));
  }

  // ——— Frame ———
  function side() {
    const badges = { today: openDecisions().length, orders: orders.length, owes: owedBy().reduce((sum, [name, items]) => sum + (name === 'You' ? 0 : items.length), 0) };
    $('dk-nav').replaceChildren(...VIEWS.map(([id, name]) => {
      const b = button('', () => { go(id); }, '');
      b.dataset.view = id;
      if (view === id) b.setAttribute('aria-current', 'page');
      b.append(icon(id), el('span', '', name));
      if (badges[id]) b.append(el('em', id === 'today' ? 'hot' : '', String(badges[id])));
      return h('li', '', b);
    }));
    const good = orders.filter((o) => ['ready', 'sent', 'moving'].includes(status(o))).length;
    $('dk-runs').replaceChildren(...orders.map((o, i) => el('i', i < good ? 'on' : '')));
    const chase = owedBy().filter(([name]) => name !== 'You').reduce((sum, [, items]) => sum + items.length, 0);
    $('chase-note').textContent = `${chase} waiting on others`;
    $('dk-ready').textContent = `${Math.round((good / orders.length) * 100)}%`;
  }

  const MAKE = { today, orders: ordersView, owes: owesView, activity: activityView };
  function paint() {
    side();
    if (view === 'crew') { Crew.sync(); return; }
    $('dk-view').replaceChildren(...MAKE[view]().filter(Boolean));
  }
  function go(id, first) {
    view = id;
    if (!first) App.remember('view', id);
    $('dk-view').className = `dk-view v-${id}`;
    if (id === 'crew') $('dk-view').replaceChildren(Crew.node());
    paint();
    if (!first) document.querySelector(`#dk-nav [data-view="${id}"]`).focus({ preventScroll: true });
  }

  // The check walks through every order, one system after another.
  async function check() {
    if (checking) return;
    checking = true;
    $('check').disabled = true;
    const chain = [...$('chain').children];
    for (const [i, node] of chain.entries()) {
      node.className = 'now';
      $('check-note').textContent = `Checking ${node.textContent.toLowerCase()}`;
      await wait(620);
      chain[i].className = 'ok';
    }
    $('check-note').textContent = `Just now · ${deliveries(orders.length)}`;
    say(`${deliveries(orders.length)} checked. ${count(openDecisions().length, 'decision')} for you.`);
    await wait(900);
    chain.forEach((node) => { node.className = ''; });
    $('check').disabled = false;
    checking = false;
  }

  function addOrder(text, kind) {
    const o = { id: 430 + orders.length, title: text.slice(0, 48), client: 'Added by you', kind, stage: { file: 2, date: 0, jam: 3, retry: 1, ready: 3, call: 2 }[kind], due: 3, own: true };
    orders.push(o);
    byKind(kind).edited = undefined;
    side();
    return o;
  }

  function reset() {
    orders = START.map(([id, title, client, kind, stage, dueIn]) => ({ id, title, client, kind, stage, due: dueIn }));
    log = [];
    open = document.querySelector('.dk').hasAttribute('data-closed') ? null : 'file';
    editing = false;
    picked = null;
    filter = 'All';
    byTicket = false;
    shownWidgets = ['days', 'owes', 'problems', 'recent'];
    DECISIONS.forEach((d) => { d.last = null; d.edited = undefined; });
  }

  function start() {
    ['approve', 'sheet'].forEach((id) => {
      $(id).addEventListener('click', (event) => { if (event.target === $(id) && !$(id).dataset.busy) $(id).close(); });
      $(id).addEventListener('cancel', (event) => { if ($(id).dataset.busy) event.preventDefault(); });
    });
    $('dk-search-icon').append(icon('search'));
    $('check').append(icon('play'));
    document.querySelector('.dk-brand i').append(icon('truck'));
    $('chase').prepend(h('span', 'mark file', icon('message')));
    $('chase').append(icon('arrow'));
    $('chase').addEventListener('click', () => go('owes'));
    $('check').addEventListener('click', check);
    $('find').addEventListener('input', drawResults);
    $('find').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); $('found').querySelector('button')?.click(); }
      if (event.key === 'ArrowDown') { event.preventDefault(); $('found').querySelector('button')?.focus(); }
      if (event.key === 'Escape') { $('find').value = ''; drawResults(); }
    });
    $('found').addEventListener('keydown', (event) => {
      const hits = [...$('found').querySelectorAll('button')];
      const at = hits.indexOf(document.activeElement);
      if (event.key === 'Escape') { $('find').value = ''; drawResults(); $('find').focus(); }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); (hits[at + (event.key === 'ArrowDown' ? 1 : -1)] || $('find')).focus(); }
    });
    document.addEventListener('click', (event) => { if (!event.target.closest('.dk-search')) $('found').hidden = true; });
    addEventListener('keydown', (event) => { if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); $('find').focus(); } });
    $('restart').addEventListener('click', () => { reset(); Crew.reset(); view = 'today'; $('dk-view').className = 'dk-view v-today'; paint(); say('Started over.'); });
    reset();
    paint();
    // The crew's script loads after this one, so a link to its page waits for it.
    const asked = App.recall('view', ['orders', 'owes', 'activity', 'crew'], null);
    if (asked) document.addEventListener('DOMContentLoaded', () => go(asked, true));
  }

  return {
    h, icon, list, count, still, waiting, chosen, openDecisions, byKind, settle, approve, addOrder, status, owner, due, urgency, owedBy, start, TEAMS, ref, deliveries,
    all: () => orders, full: () => orders.length >= MOST_ORDERS,
  };
})();
