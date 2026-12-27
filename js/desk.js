// Dispatch Desk: the whole working day of an invented print shop. Every view reads the same orders,
// so an answer given in one place shows everywhere. Nothing is sent or saved.
const Desk = (() => {
  const { $, el, button, say } = Kit;
  const STAGES = ['Ordered', 'Files in', 'Printed', 'Packed', 'Sent'];
  const MOST_ORDERS = 26;
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
  const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, still.matches ? 0 : ms); });

  // Builds an element around text and other elements.
  function h(tag, className, ...kids) {
    const node = el(tag, className);
    node.append(...kids.filter((kid) => kid !== null && kid !== undefined && kid !== false));
    return node;
  }

  const PATHS = {
    today: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
    crew: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 11a3 3 0 1 0 0-6M17 14c3 .4 5 2.7 5 6',
    orders: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
    owes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6 1.5 0 2.8.4 3.8 1.2M15 18h7M19 15l3 3-3 3',
    activity: 'M2 12h5l3-8 4 16 3-8h5',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
    play: 'M7 4l13 8-13 8z',
    check: 'M4 12.5l5 5L20 6.5',
    down: 'M6 9l6 6 6-6',
    file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
    jam: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
    date: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5',
    retry: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5',
    ready: 'M4 12.5l5 5L20 6.5',
    call: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18v.5',
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ico');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', PATHS[name]);
    svg.append(path);
    return svg;
  }

  const START = [
    [201, 'Spring catalogue', 'Juniper Books', 'date', 0, 2], [202, 'Event posters', 'Harbor Museum', 'date', 0, 3],
    [203, 'Poetry series, book 1', 'Lumen Press', 'file', 0, -1], [204, 'Poetry series, book 2', 'Lumen Press', 'file', 0, 0],
    [205, 'Poetry series, book 3', 'Lumen Press', 'file', 0, 2], [206, 'Cookbook', 'Lumen Press', 'file', 0, 4],
    [207, 'Travel journal', 'Lumen Press', 'file', 0, 6], [208, 'Class schedule', 'Atlas Gym', 'jam', 1, 1],
    [209, 'Price list', 'Atlas Gym', 'jam', 1, 1], [210, 'Staff handbook', 'Atlas Gym', 'jam', 1, 5],
    [211, 'Menu cards', 'Café Nord', 'retry', 1, 0], [212, 'Loyalty cards', 'Café Nord', 'retry', 1, 3],
    [213, 'Exhibition guide', 'Harbor Museum', 'ready', 3, 2], [214, 'Postcards', 'Harbor Museum', 'ready', 3, 2],
    [215, 'Gift tags', 'Fern & Co', 'ready', 3, 3], [216, 'Seed packets', 'Fern & Co', 'ready', 3, 5],
    [217, 'Photo book', 'Fern & Co', 'call', 2, 1], [218, 'Bookmarks', 'Juniper Books', 'ok', 2, 7],
    [219, 'Tote bags', 'Café Nord', 'ok', 2, 9], [220, 'Wall calendar', 'Atlas Gym', 'ok', 2, 12],
  ];
  const WHY = {
    file: 'The cover file never arrived', jam: 'The press has A4 paper, the order says A5', date: 'The due date says March 2028',
    retry: 'The upload stopped halfway and nobody tried again', ready: 'Packed, and the customer doesn’t know',
    call: '“Ink too heavy on page 14.” Design or press?', ok: 'Nothing. It’s on track',
  };
  const numbers = (orders) => list(orders.map((o) => o.id));
  const customers = (orders) => [...new Set(orders.map((o) => o.client))];

  const DECISIONS = [
    {
      kind: 'file', risk: 'Low risk',
      title: (n) => `Ask Lumen Press for ${count(n, 'file')}`,
      sub: 'One message covers all of them',
      draft: (orders) => `Hi, ${orders.length === 1 ? 'one of your orders is' : `${orders.length} of your orders are`} waiting for a final file (${numbers(orders)}).${orders.some((o) => o.due < 0) ? ' The first one was due yesterday.' : ''} Could you send ${orders.length === 1 ? 'it' : 'them'} today?`,
      act: () => 'Send 1 message',
      steps: () => ['Send the message to Lumen Press', 'Mark the orders as waiting for a file'],
      did: (n) => `Asked for ${count(n, 'file')}`,
    },
    {
      kind: 'jam', risk: 'High risk', warning: 'Paper can’t be un-printed, so there is no undo for this one.', stage: 2,
      title: (n) => `Reprint ${count(n, 'order')} on A4`,
      sub: 'The press stopped on the wrong paper size',
      act: (n) => `Reprint ${count(n, 'order')}`,
      steps: (orders) => orders.map((o) => `Print ${o.id}, ${o.title}, on A4`),
      did: (n) => `${count(n, 'order')} reprinted on A4`,
    },
    {
      kind: 'date', risk: 'Low risk', stage: 1,
      title: (n) => `Fix ${count(n, 'due date')} typed a year too late`,
      sub: 'March 2028 should be March 2027',
      act: (n) => `Fix ${count(n, 'date')}`,
      steps: (orders) => orders.map((o) => `Change ${o.id} from March 2028 to March 2027`),
      did: (n) => `${count(n, 'date')} fixed`,
    },
    {
      kind: 'retry', risk: 'Low risk', stage: 2,
      title: (n) => `Try ${count(n, 'upload')} again`,
      sub: 'Looks temporary, and nobody has retried',
      act: (n) => `Retry ${count(n, 'upload')}`,
      steps: (orders) => orders.map((o) => `Send ${o.id}, ${o.title}, to the press again`),
      did: (n) => `${count(n, 'upload')} went through`,
    },
    {
      kind: 'ready', risk: 'Low risk', stage: 4,
      title: (n) => `Tell customers ${count(n, 'order is', 'orders are')} ready`,
      sub: 'One note for each customer',
      draft: (orders) => `Good news, your order is printed and packed (${numbers(orders)}). It leaves the shop today.`,
      act: (n, orders) => `Send ${count(customers(orders).length, 'note')}`,
      steps: (orders) => customers(orders).map((name) => `Send the note to ${name}`),
      did: (n) => `${count(n, 'order')} on the way`,
    },
    {
      kind: 'call',
      title: (n) => (n === 1 ? 'Say who owns 1 error' : `Say who owns ${n} errors`),
      sub: 'No rule covers it, so nothing was guessed',
      did: (n, orders) => `${numbers(orders)} went to ${orders[0].owner}`,
    },
  ];
  const byKind = (kind) => DECISIONS.find((d) => d.kind === kind);

  const TEAMS = ['Press team', 'Design team'];
  const VIEWS = [['today', 'Today'], ['crew', 'Crew'], ['orders', 'Orders'], ['owes', 'Who owes what'], ['activity', 'Activity']];
  let orders;
  let log;
  let view = 'today';
  let open = null;
  let editing = false;
  let shownWidgets;
  let filter = 'All';
  let checking = false;
  let picked = null;

  const waiting = (kind) => orders.filter((o) => o.kind === kind && !o.done);
  const chosen = (kind) => waiting(kind).filter((o) => !o.out);
  const openDecisions = () => DECISIONS.filter((d) => waiting(d.kind).length);

  function status(o) {
    if (o.kind === 'ready') return o.done ? 'sent' : 'ready';
    if (o.kind === 'ok') return 'moving';
    if (!o.done) return 'stuck';
    return o.kind === 'file' || o.kind === 'call' ? 'asked' : 'moving';
  }
  const LABEL = { sent: 'Sent', ready: 'Ready', moving: 'Moving', asked: 'Waiting for a reply', stuck: 'Needs an answer' };
  const owner = (o) => (o.kind === 'file' ? 'Lumen Press' : status(o) === 'asked' ? o.owner : ['stuck', 'ready'].includes(status(o)) ? 'You' : null);

  function due(o) {
    if (o.kind === 'date' && !o.done) return { text: 'March 2028', tone: 'warn' };
    if (status(o) === 'sent') return { text: 'Sent', tone: 'good' };
    if (o.due < 0) return { text: `${count(-o.due, 'day')} late`, tone: 'bad' };
    if (o.due === 0) return { text: 'Today', tone: 'warn' };
    return { text: o.due === 1 ? 'Tomorrow' : `In ${o.due} days`, tone: '' };
  }
  const duePill = (o) => { const d = due(o); return el('span', `due ${d.tone}`, d.text); };
  // An order with a wrong year sorts last until the year is fixed: that is why nobody noticed it.
  const urgency = (o) => (status(o) === 'sent' ? 900 : o.kind === 'date' && !o.done ? 800 : o.due);
  const face = (name) => { const node = el('span', `face f${name.length % 5}`, name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()); node.setAttribute('aria-hidden', 'true'); return node; };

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
    decision.last.forEach((o) => { o.done = false; o.stage = o.was; delete o.owner; });
    record(`Undone: ${decision.did(decision.last.length, decision.last)}`);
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
    const yes = button(decision.act(batch.length, batch), run);
    const no = button('Not yet', () => dialog.close(), 'btn quiet');
    const text = decision.draft && (decision.edited ?? decision.draft(batch));
    const title = el('h2', '', decision.title(batch.length));
    title.id = 'approve-title';
    dialog.replaceChildren(...[
      h('div', 'ap-top', title, el('span', `risk ${decision.risk === 'High risk' ? 'high' : ''}`, decision.risk)),
      decision.warning ? el('p', 'ap-warn', decision.warning) : null,
      text ? el('blockquote', '', text) : null,
      h('ol', 'ap-steps', ...steps),
      h('div', 'ap-foot', no, yes),
    ].filter(Boolean));
    dialog.showModal();
    yes.focus();
    async function run() {
      yes.disabled = true;
      no.disabled = true;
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
    head.append(h('span', `mark ${d.kind}`, icon(d.kind)), h('span', 'dk-title', el('strong', '', d.title(orders.length)), el('span', '', d.sub)), icon('down'));
    const late = orders.filter((o) => o.due < 0 && o.kind !== 'date').length;
    if (late) head.lastChild.before(el('span', 'due bad', `${late} late`));
    const li = h('li', `dk-row${isOpen ? ' open' : ''}`, head);
    if (isOpen) li.append(d.kind === 'call' ? callBody(orders) : decisionBody(d, orders));
    return li;
  }

  function decisionBody(d, all) {
    const batch = chosen(d.kind);
    const picks = h('div', 'picks', ...all.map((o) => {
      const pick = button('', () => { o.out = !o.out; d.edited = undefined; paint(); document.querySelector(`[data-pick="${o.id}"]`).focus({ preventScroll: true }); say(`Order ${o.id} ${o.out ? 'left out' : 'included'}.`); }, 'pick');
      pick.dataset.pick = o.id;
      pick.setAttribute('aria-pressed', String(!o.out));
      pick.append(h('span', 'box', icon('check')), el('b', '', String(o.id)), el('span', 'pick-name', o.title), duePill(o));
      return pick;
    }));
    const body = h('div', 'dk-body', picks);
    if (batch.length && d.draft) {
      const text = el('textarea');
      text.rows = 3;
      text.maxLength = 300;
      text.setAttribute('aria-label', 'Message');
      text.value = d.edited ?? d.draft(batch);
      text.addEventListener('input', () => { d.edited = text.value; });
      body.append(text);
    }
    const act = button(d.act(batch.length, batch), () => approve(d.kind));
    act.dataset.act = d.kind;
    act.disabled = !batch.length;
    body.append(act);
    return body;
  }

  function callBody(all) {
    const [o] = all;
    return h('div', 'dk-body', h('p', '', `${o.id}, ${o.title}: `, el('strong', '', o.kind === 'call' && o.own ? `“${o.title}”` : '“Ink too heavy on page 14.”')), h('div', 'asks', ...TEAMS.map((team) => button(team, () => { settle('call', [o], team); focusHead(); }, 'btn quiet'))));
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
    return h('section', 'card', el('h3', '', 'Order health'),
      h('p', 'big', `${Math.round((good / orders.length) * 100)}%`, el('span', '', `${good} of ${orders.length} on track`)), dots,
      h('ul', 'key', ...groups.map(([name, n, tone]) => h('li', '', el('i', tone), `${name} ${n}`))));
  }

  function stages() {
    return h('section', 'card', el('h3', '', 'Where orders are'), h('ul', 'stages', ...STAGES.map((name, i) => {
      const reached = orders.filter((o) => o.stage >= i).length;
      const stuck = orders.filter((o) => o.stage === i && ['stuck', 'asked'].includes(status(o))).length;
      const bar = h('span', 'bar-line', el('i'), el('i', 'stuck'));
      bar.children[0].style.width = `${((reached - stuck) / orders.length) * 100}%`;
      bar.children[1].style.width = `${(stuck / orders.length) * 100}%`;
      return h('li', '', el('span', '', name), bar, h('span', 'n', String(reached), stuck ? el('em', '', ` ${stuck} stuck`) : null));
    })));
  }

  const row = (o, extra) => { const b = button('', () => showOrder(o), 'line'); b.append(el('b', '', String(o.id)), el('span', 'line-name', o.title), extra ?? duePill(o)); return h('li', '', b); };

  const WIDGETS = {
    days: ['Next 14 days', () => {
      const cells = Array.from({ length: 14 }, (_, day) => {
        const here = orders.filter((o) => status(o) !== 'sent' && !(o.kind === 'date' && !o.done) && Math.max(o.due, 0) === day);
        const cell = button('', () => { picked = picked === day ? null : day; paint(); document.querySelector(`[data-day="${day}"]`).focus({ preventScroll: true }); }, `day${day === 0 ? ' now' : ''}`);
        cell.dataset.day = day;
        cell.setAttribute('aria-pressed', String(picked === day));
        cell.setAttribute('aria-label', `${day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : `In ${day} days`}: ${count(here.length, 'order')}`);
        cell.append(h('span', 'stack', ...here.map((o) => el('i', `h-${status(o)}`))), el('span', '', day === 0 ? 'Now' : `+${day}`));
        return cell;
      });
      const show = orders.filter((o) => status(o) !== 'sent' && !(o.kind === 'date' && !o.done) && (picked === null || Math.max(o.due, 0) === picked)).sort((a, b) => a.due - b.due).slice(0, 4);
      return [h('div', 'day-row', ...cells), show.length ? h('ul', 'lines', ...show.map((o) => row(o))) : el('p', 'calm', 'Nothing due that day.')];
    }],
    owes: ['Who owes what', () => [h('ul', 'people-list', ...owedBy().map(([name, items]) => h('li', '', face(name), h('span', '', el('strong', '', name), el('span', '', count(items.length, 'order'))), duePill([...items].sort((a, b) => urgency(a) - urgency(b))[0]))))]],
    problems: ['Top problems', () => {
      const rows = [['No final file', 'file'], ['Wrong paper size', 'jam'], ['Upload stopped', 'retry'], ['Wrong year', 'date'], ['No clear owner', 'call']].map(([name, kind]) => [name, waiting(kind).length, kind]).filter(([, n]) => n);
      return [rows.length ? h('ul', 'problems', ...rows.map(([name, n, kind]) => { const bar = el('i', `t-${kind}`); bar.style.width = `${(n / Math.max(...rows.map((r) => r[1]))) * 100}%`; return h('li', '', el('span', '', name), el('b', '', String(n)), bar); })) : el('p', 'calm', 'No open problems.')];
    }],
    recent: ['Just done', () => [log.length ? h('ul', 'lines plain-lines', ...log.slice(0, 4).map((entry) => el('li', '', entry.text))) : el('p', 'calm', 'Your answers will show up here.')]],
    clients: ['By customer', () => [h('ul', 'people-list', ...customers(orders).map((name) => {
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
    const inbox = h('section', 'inbox', el('h2', '', left.length ? `${count(left.length, 'decision needs', 'decisions need')} you` : 'Nothing needs you right now'),
      el('p', 'calm', left.length ? `${count(total, 'order')}, grouped by the answer they need.` : 'Every order is moving or waiting for a reply.'), strip(),
      h('ul', 'dk-list', ...left.map(decisionRow)),
      done.length ? h('ul', 'done-list', ...done.map((d) => h('li', '', icon('check'), el('span', '', d.did(d.last.length, d.last)), d.risk === 'High risk' ? null : button('Undo', () => undo(d.kind), 'link')))) : null);
    const next = [...orders].filter((o) => status(o) !== 'sent').sort((a, b) => urgency(a) - urgency(b)).slice(0, 6);
    const hour = new Date().getHours();
    return [h('div', 'dk-hello', el('h2', '', `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, Alex`)),
      h('div', 'today-top', inbox, h('section', 'card next-up', el('h3', '', 'Due next'), h('ul', 'lines', ...next.map((o) => row(o))))),
      h('div', 'two', health(), stages()), ...board()];
  }

  // ——— Orders, who owes what, activity ———
  const FILTERS = { All: () => true, Stuck: (o) => status(o) === 'stuck', Waiting: (o) => status(o) === 'asked', 'This week': (o) => status(o) !== 'sent' && urgency(o) < 7, 'On track': (o) => ['ready', 'sent', 'moving'].includes(status(o)) };
  const steps = (o) => { const bar = h('span', 'steps', ...STAGES.map((_, i) => el('i', i < o.stage || status(o) === 'sent' ? 'on' : i === o.stage ? (['stuck', 'asked'].includes(status(o)) ? 'bad' : 'on') : ''))); bar.setAttribute('aria-hidden', 'true'); return bar; };

  function ordersView() {
    const shown = orders.filter(FILTERS[filter]).sort((a, b) => urgency(a) - urgency(b));
    return [el('h2', '', 'Orders'),
      h('div', 'filters', ...Object.keys(FILTERS).map((name) => { const b = button(`${name} ${orders.filter(FILTERS[name]).length}`, () => { filter = name; paint(); document.querySelector('.filters [aria-pressed=true]').focus({ preventScroll: true }); }, 'btn quiet'); b.setAttribute('aria-pressed', String(filter === name)); return b; })),
      h('ul', 'table card', ...shown.map((o) => {
        const b = button('', () => showOrder(o), 'table-row');
        const who = owner(o);
        b.append(h('span', 'cell-name', el('strong', '', o.title), el('span', '', `${o.id}, ${o.client}`)), h('span', 'cell-stage', steps(o), el('span', '', ['stuck', 'asked'].includes(status(o)) ? `Stuck at ${STAGES[o.stage].toLowerCase()}` : STAGES[o.stage])),
          who ? h('span', 'cell-who', face(who), who) : el('span', 'cell-who', ''), duePill(o));
        return h('li', '', b);
      }), shown.length ? null : el('li', 'calm none', 'No orders here.'))];
  }

  function owesView() {
    return [el('h2', '', 'Who owes what'), h('div', 'owe-lanes', ...owedBy().map(([name, items]) => {
      const lane = h('section', 'card', h('div', 'lane-head', face(name), h('div', '', el('h3', '', name), el('p', 'calm', count(items.length, 'order')))), h('ul', 'lines', ...[...items].sort((a, b) => urgency(a) - urgency(b)).map((o) => row(o))));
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
    const parts = [h('div', 'ap-top', h('div', '', title, el('p', 'calm', `${o.id}, ${o.client}`)), duePill(o)),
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
    orders.forEach((o) => { if (`${o.id} ${o.title} ${o.client} ${owner(o) || ''}`.toLowerCase().includes(q)) hits.push({ name: `${o.id}, ${o.title}`, note: o.client, act: () => showOrder(o) }); });
    return hits.slice(0, 6);
  }
  function drawResults() {
    const box = $('found');
    const text = $('find').value;
    const hits = results(text);
    box.hidden = !text.trim();
    box.replaceChildren(...(hits.length ? hits.map((hit) => { const b = button('', () => { $('find').value = ''; box.hidden = true; hit.act(); }, 'hit'); b.append(el('span', '', hit.name), el('span', 'calm', hit.note)); return h('li', '', b); }) : [el('li', 'calm none', 'Nothing found. Try “poetry” or “gym”.')]));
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
    $('dk-ready').textContent = `${Math.round((good / orders.length) * 100)}% on track`;
  }

  const MAKE = { today, orders: ordersView, owes: owesView, activity: activityView };
  function paint() {
    side();
    if (view === 'crew') { Crew.sync(); return; }
    $('dk-view').replaceChildren(...MAKE[view]().filter(Boolean));
  }
  function go(id) {
    view = id;
    $('dk-view').className = `dk-view v-${id}`;
    if (id === 'crew') $('dk-view').replaceChildren(Crew.node());
    paint();
    document.querySelector(`#dk-nav [data-view="${id}"]`).focus({ preventScroll: true });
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
    $('check-note').textContent = `Just now, ${orders.length} orders`;
    say(`${orders.length} orders checked. ${count(openDecisions().length, 'decision')} for you.`);
    await wait(900);
    chain.forEach((node) => { node.className = ''; });
    $('check').disabled = false;
    checking = false;
  }

  function addOrder(text, kind) {
    const o = { id: 201 + orders.length, title: text.slice(0, 48), client: kind === 'file' ? 'Lumen Press' : 'Your order', kind, stage: { file: 0, date: 0, jam: 1, retry: 1, ready: 3, call: 2 }[kind], due: 3, own: true };
    orders.push(o);
    byKind(kind).edited = undefined;
    side();
    return o;
  }

  function reset() {
    orders = START.map(([id, title, client, kind, stage, dueIn]) => ({ id, title, client, kind, stage, due: dueIn }));
    log = [];
    open = 'file';
    editing = false;
    picked = null;
    filter = 'All';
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
  }

  return {
    h, icon, list, count, still, waiting, chosen, openDecisions, byKind, settle, approve, addOrder, status, owner, due, urgency, owedBy, start, TEAMS,
    all: () => orders, full: () => orders.length >= MOST_ORDERS,
  };
})();
