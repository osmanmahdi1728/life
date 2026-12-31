// Launch Checklist: what is missing before a TV launch can move on, and who can answer it.
// The projects, the people and every reply are invented. A reply only fills an answer when it is clear,
// and the words it came from are kept next to it.
(() => {
  const { $, el, button, say } = Kit;
  const { h, svg, icon, list, count, reveal } = App;

  const GROUPS = { deal: 'Commercial', path: 'Delivery and ads', lineup: 'Lineup', tracker: 'Tracker', guide: 'TV guide', client: 'Client and date' };
  // `role` says who can answer. `must` answers block the next step and count twice.
  const QUESTIONS = [
    { id: 'signed', group: 'deal', must: true, role: 'sponsor', ask: 'Is the deal signed?', good: ['Yes, signed'], replies: [{ text: 'Signed this morning.', at: 0 }] },
    { id: 'split', group: 'deal', role: 'sponsor', ask: 'How is the ad revenue split?', good: ['Half and half', 'A flat fee'], replies: [{ text: 'Half and half, like last time.', at: 0 }] },
    { id: 'term', group: 'deal', role: 'sponsor', ask: 'How long is the contract?', good: ['One year', 'Three years'], replies: [{ text: 'One year to start.', at: 0 }] },
    { id: 'exclusive', group: 'deal', role: 'sponsor', ask: 'Can other platforms carry it?', good: ['Yes', 'Not in the first year'], replies: [{ text: 'Not in the first year.', at: 1 }] },
    { id: 'invoice', group: 'deal', role: 'sponsor', ask: 'Who gets the invoice?', good: ['The client’s finance team'], replies: [{ text: 'Send it to their finance team.', at: 0 }] },
    { id: 'ads', group: 'path', must: true, role: 'tech', ask: 'Who inserts the ads on these channels?', good: ['The client', 'We do', 'There are no ads'], unclear: 'Maybe the client', replies: [{ text: 'I think the client does.', why: '“I think” isn’t a yes, so this stays open.' }, { text: 'Checked with their team. The client inserts them.', at: 0 }] },
    { id: 'format', group: 'path', role: 'tech', ask: 'Which video format?', good: ['HD', 'HD and 4K'], replies: [{ text: 'HD is fine.', at: 0 }] },
    { id: 'backup', group: 'path', role: 'tech', ask: 'Is there a backup stream?', good: ['Yes, tested'], replies: [{ text: 'Yes, we tested it last week.', at: 0 }] },
    { id: 'channels', group: 'lineup', must: true, role: 'content', ask: 'Is the channel list final?', good: ['Yes, final'], unclear: 'Almost', replies: [{ text: 'Nearly there.', why: '“Nearly” isn’t final, so this stays open.' }, { text: 'The list is final.', at: 0 }] },
    { id: 'languages', group: 'lineup', role: 'content', ask: 'Which languages?', good: ['English and French', 'English and Spanish'], replies: [{ text: 'English and Spanish.', at: 1 }] },
    { id: 'logos', group: 'lineup', role: 'content', ask: 'Are the channel logos approved?', good: ['Yes, approved'], replies: [{ text: 'All approved.', at: 0 }] },
    { id: 'ticket', group: 'tracker', must: true, role: 'tech', ask: 'Is the launch in the tracker, with dates?', good: ['Yes, with dates'], replies: [{ text: 'Added it just now, with dates.', at: 0 }] },
    { id: 'guide', group: 'guide', role: 'content', ask: 'Who builds the TV guide?', good: ['We do', 'The client'], replies: [{ text: 'We do.', at: 0 }] },
    { id: 'contact', group: 'client', must: true, role: 'sponsor', ask: 'Who decides on their side?', good: ['One named person'], replies: [{ text: 'Their head of channels decides.', at: 0 }] },
    { id: 'date', group: 'client', must: true, role: 'sponsor', ask: 'Is the launch date final?', good: ['Yes, announced'], unclear: 'Probably', replies: [{ text: 'Probably.', why: '“Probably” isn’t a yes, so this stays open.' }, { text: 'They announced it today. It’s final.', at: 0 }] },
    { id: 'testers', group: 'client', role: 'content', ask: 'Who watches it first?', good: ['Ten people on their side'], replies: [{ text: 'Ten people on their side.', at: 0 }] },
  ];
  const STEPS = ['Intake', 'Handoff', 'Build', 'Review', 'Launch', 'After launch'];
  const STEP_NOTES = ['The request is logged', 'Answers are collected', 'Streams and guide are set up', 'We watch it together', 'The partner picks the day', 'First month of listening'];
  const TODAY = new Date(2026, 11, 26);
  // `known` has one mark per question, in the order above: y is answered, u is unclear, - is missing.
  const START = [
    [1225, 'Summit Channels', 'Second language guide', 'US', 2, -17, -3, 'yyy---yyyy--yyyy'], [1209, 'Cedar One', 'Ambient channels', 'US', 2, -32, 3, 'yy-y-yy-u-y-yyyy'],
    [1201, 'Harbor TV', 'Six music channels', 'US', 2, -40, 11, 'yyy-yyy-yy-yyyyy'], [1217, 'Beacon Live', 'Holiday channels', 'US', 4, -24, 5, 'yyyyyyyyyyyyyyyy'],
    [1233, 'Falcon Stream', 'Move to new playout', 'US', 4, -9, 8, 'yyyyyyyyyyyyyyy-'], [1205, 'Orbit Play', 'Concert library', 'Europe', 1, -36, 28, '-y---u--y-------'],
    [1241, 'Lantern One', 'Relaxing channels', 'Canada', 1, -4, 50, 'yy-y-yy-u--y--uy'], [1213, 'Nova Streaming', 'First channels', 'US', 1, 12, 75, '----------y-y--y'],
  ];
  const TEAMS = [{ sponsor: 'Priya Nair', tech: 'Marc Dubois', content: 'Lin Zhao' }, { sponsor: 'Theo Grant', tech: 'Ada Moreau', content: 'Lin Zhao' }, { sponsor: 'Noor Haddad', tech: 'Marc Dubois', content: 'Sam Reed' }];
  const PEOPLE = [...new Set(TEAMS.flatMap((team) => Object.values(team)))];
  const PROJECTS = START.map(([id, name, what, region, step, from, to, known], i) => ({
    id, name, what, region, step, from, to, i, people: TEAMS[i % 3],
    answers: Object.fromEntries(QUESTIONS.map((q, n) => [q.id, { y: { value: q.good[0] }, u: { value: q.unclear || 'Not sure yet', unclear: true }, '-': {} }[known[n]]])),
  }));

  let view = App.recall('view', ['today', 'sync', 'owes', 'board', 'timeline', 'project'], 'today');
  let project = PROJECTS[0];
  let tab = 'overview';
  let picked = 'ads';
  let answering = false;
  let person = null;
  let filter = 'all';
  let group = 'region';
  let talk = null; // { who, step: 'write' | 'reply', items, results }
  let sync = null; // the project number in the weekly sync
  let askOpen = false;
  let said = null;
  let xp = 0;
  const asked = {};

  const answer = (p, q) => p.answers[q.id];
  const isKnown = (p, q) => Boolean(answer(p, q).value) && !answer(p, q).unclear;
  const gaps = (p) => QUESTIONS.filter((q) => !isKnown(p, q));
  const blockers = (p) => gaps(p).filter((q) => q.must);
  const weight = (questions) => questions.reduce((sum, q) => sum + (q.must ? 2 : 1), 0);
  const score = (p) => Math.round((weight(QUESTIONS.filter((q) => isKnown(p, q))) / weight(QUESTIONS)) * 100);
  const nextGap = (p) => (blockers(p)[0] || gaps(p)[0] || QUESTIONS[0]).id;
  const day = (days, long) => new Date(2026, 11, 26 + days).toLocaleDateString('en-CA', { month: long ? 'long' : 'short', day: 'numeric' });
  const status = (p) => (p.step < 2 ? 'queue' : p.step < 4 ? 'work' : 'partner');
  const STATUS = { queue: 'Not started', work: 'Our work', partner: 'With partner' };
  const isLate = (p) => p.to < 0 && status(p) !== 'partner';
  const dueSoon = (p) => p.to >= 0 && p.to <= 14 && status(p) !== 'partner';
  const byDate = () => [...PROJECTS].sort((a, b) => a.to - b.to);
  const owed = () => PEOPLE.map((who) => ({ who, items: PROJECTS.flatMap((p) => gaps(p).filter((q) => p.people[q.role] === who).map((q) => ({ p, q }))) })).filter((x) => x.items.length).sort((a, b) => b.items.length - a.items.length);

  const face = (who) => { const node = el('i', `rc-face f${PEOPLE.indexOf(who) % 4}`, who.split(' ').map((w) => w[0]).join('')); node.setAttribute('aria-hidden', 'true'); return node; };
  const logo = (p) => { const node = el('i', `rc-logo l${p.i % 8}`, p.name[0] + p.name.split(' ')[0].at(-1)); node.setAttribute('aria-hidden', 'true'); return node; };
  const tone = (value) => (value >= 90 ? 'high' : value >= 50 ? 'mid' : 'low');
  const bar = (value, className = '') => { const node = h('span', `rc-bar ${className}`, el('i')); node.firstChild.style.width = `${value}%`; return node; };
  const key = (node, name) => { node.dataset.key = name; return node; };
  const chip = (text, className = '', glyph) => h('span', `rc-chip ${className}`, glyph ? icon(glyph) : null, text);
  const head = (glyph, title, note) => h('div', 'rc-card-head', h('span', 'rc-disc', icon(glyph)), el('h3', '', title), note ? el('span', 'rc-soft', note) : null);
  const tabs = (options, now, pick, name) => {
    const box = h('div', 'rc-seg', ...options.map(([id, label]) => { const b = key(button(label, () => { pick(id); update(`${name}-${id}`); }, ''), `${name}-${id}`); b.setAttribute('aria-pressed', String(id === now)); return b; }));
    box.setAttribute('role', 'group');
    return box;
  };
  function ring(value) {
    const circle = (name, share) => svg('circle', { class: name, cx: 24, cy: 24, r: 20, pathLength: 100, 'stroke-dasharray': `${share} 100` });
    return h('div', `rc-ring t-${tone(value)}`, svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, circle('track', 100), circle('fill', value)), el('b', '', String(value)));
  }

  // Draws everything again, then puts the keyboard where it was or where the next step is.
  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#rc [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  function openProject(p, question) {
    project = p;
    picked = question || nextGap(p);
    talk = null;
    answering = false;
    tab = 'overview';
    askOpen = false;
    view = 'project';
    update('title', `${p.name}, ${score(p)} percent ready`);
  }
  function go(id) { view = id; talk = null; askOpen = false; if (id === 'sync') sync = 0; App.remember('view', id); update(`nav-${id}`); }

  // ——— Asking someone ———
  function message(who, items) {
    const lower = (q) => q.ask.toLowerCase().replace('?', '').replace('tv ', 'TV ');
    const projects = [...new Set(items.map((item) => item.p))];
    const hi = `Hi ${who.split(' ')[0]}`;
    if (projects.length === 1) return `${hi}, to keep ${projects[0].name} moving, could you confirm: ${list(items.map((item) => lower(item.q)))}? A short reply is enough.`;
    return `${hi}, could you help with a few open answers? ${projects.map((p) => `${p.name}: ${list(items.filter((item) => item.p === p).map((item) => lower(item.q)))}.`).join(' ')}`;
  }
  function write(who, items) { talk = { who, items, step: 'write' }; update('send', message(who, items)); }
  function send() {
    const { who, items } = talk;
    const results = items.map(({ p, q }) => {
      const at = `${p.id}-${q.id}`;
      const turn = Math.min(asked[at] || 0, q.replies.length - 1);
      asked[at] = turn + 1;
      return { p, q, ...q.replies[turn] };
    });
    talk = { who, items, results, step: 'reply' };
    update('use', `${who} replied. ${results.map((item) => item.text).join(' ')}`);
  }
  function use() {
    const clear = talk.results.filter((item) => item.at !== undefined);
    clear.forEach(({ p, q, at, text }) => { p.answers[q.id] = { value: q.good[at], proof: `${talk.who}: “${text}”` }; });
    xp += clear.length * 10;
    const { who } = talk;
    talk = null;
    if (view === 'project') picked = nextGap(project);
    update('ask', clear.length ? `${count(clear.length, 'answer')} from ${who} saved.` : 'Nothing changed.');
  }
  function conversation() {
    const { who, items, results } = talk;
    if (talk.step === 'write') {
      return h('div', 'rc-talk', h('div', 'rc-who', face(who), h('p', '', el('strong', '', `Message to ${who}`), el('span', '', count(items.length, 'question')))), el('p', 'rc-note', message(who, items)),
        h('div', 'rc-actions', key(button(`Send to ${who.split(' ')[0]}`, send, 'rc-btn'), 'send'), button('Not now', () => { talk = null; update('ask'); }, 'rc-btn quiet')));
    }
    const clear = results.filter((item) => item.at !== undefined).length;
    const many = new Set(results.map((item) => item.p)).size > 1;
    return h('div', 'rc-talk', h('div', 'rc-who', face(who), h('p', '', el('strong', '', `${who} replied`), el('span', '', `${clear} of ${results.length} clear`))),
      h('ul', 'rc-said', ...results.map((item) => h('li', '', el('small', '', many ? `${item.p.name} · ${item.q.ask}` : item.q.ask), el('p', '', `“${item.text}”`), h('p', item.why ? 'open' : 'clear', icon(item.why ? 'alert' : 'check'), item.why || item.q.good[item.at])))),
      h('div', 'rc-actions', key(button(clear ? `Save ${count(clear, 'answer')}` : 'Keep it open', use, 'rc-btn'), 'use')));
  }

  // ——— Today ———
  function row(p) {
    const b = button('', () => openProject(p), 'rc-row');
    b.append(logo(p), h('span', 'rc-name', el('strong', '', `${p.name}: ${p.what}`), el('small', '', `PRJ-${p.id} · Alex Morgan`)), chip(STATUS[status(p)], `s-${status(p)} led`),
      chip(isLate(p) ? `${-p.to}d late` : dueSoon(p) ? `${p.to}d left` : day(p.to), isLate(p) ? 'bad' : dueSoon(p) ? 'warn' : ''),
      h('span', 'rc-score', bar(score(p), `t-${tone(score(p))}`), el('em', '', `${score(p)}%`)), blockers(p).length ? chip(count(blockers(p).length, 'blocker'), 'bad') : chip('Clear', 'good'));
    return h('li', '', b);
  }

  const VIEWS = {
    today() {
      const late = PROJECTS.filter(isLate);
      const soon = PROJECTS.filter(dueSoon);
      const partner = PROJECTS.filter((p) => status(p) === 'partner');
      const of = (id) => PROJECTS.filter((p) => status(p) === id).length;
      const hour = new Date().getHours();
      const start = key(button('', () => go('sync'), 'rc-btn'), 'start-sync');
      start.append(icon('date'), 'Start weekly sync');
      const hero = h('header', 'rc-hero', el('p', '', TODAY.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })), h('h2', '', `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'},`, el('em', '', 'Alex')),
        h('div', 'rc-hero-row', late.length ? chip(`${late.length} late`, 'bad', 'alert') : null, chip(`${soon.length} due in 14 days`, 'warn', 'clock'), chip(`${partner.length} with partner`, 'teal', 'send'), start));
      const split = h('div', 'rc-split', ...Object.keys(STATUS).map((id) => { const part = el('i', `s-${id}`); part.style.flexGrow = of(id); return part; }));
      const work = h('section', 'rc-card', head('layers', 'Workload'), h('p', 'rc-big', String(PROJECTS.length), chip('active projects')), split,
        h('ul', 'rc-legend', ...Object.entries(STATUS).map(([id, name]) => h('li', '', el('i', `s-${id}`), name, el('b', '', String(of(id)))))));
      const next30 = byDate().filter((p) => p.to <= 30 && status(p) !== 'partner');
      const chart = h('div', 'rc-days', el('span', 'late', 'Late'), el('span', 'now', 'Today'), ...next30.map((p) => {
        const b = button('', () => openProject(p), isLate(p) ? 'bad' : dueSoon(p) ? 'warn' : '');
        b.append(logo(p));
        b.setAttribute('aria-label', `${p.name}, ${day(p.to, true)}${isLate(p) ? ', late' : ''}`);
        b.style.left = `${isLate(p) ? 8 : 18 + (p.to / 30) * 76}%`;
        return b;
      }));
      const nextOne = next30.find((p) => p.to >= 0);
      const dates = h('section', 'rc-card', head('date', 'Delivery dates', 'Next 30 days'), h('p', 'rc-big', String(next30.length), chip('due'), late.length ? chip(`${late.length} late`, 'bad') : null), chart, el('p', 'rc-soft', nextOne ? `Next is ${nextOne.name}, ${day(nextOne.to)}` : 'Nothing else is due'));
      const owes = PROJECTS.reduce((sum, p) => sum + gaps(p).length, 0);
      const chase = button('', () => go('owes'), 'rc-line');
      chase.append(icon('message'), `People owe ${count(owes, 'answer')}`, icon('next'));
      const waits = h('section', 'rc-card', head('send', 'With partner'), h('p', 'rc-big', String(partner.length), chip('waiting to launch', 'teal')), h('ul', 'rc-small', ...partner.map((p) => { const b = button('', () => openProject(p), ''); b.append(logo(p), el('span', '', `${p.name}: ${p.what}`), el('em', '', day(p.to))); return h('li', '', b); })), chase);
      const FILTERS = { all: () => true, attention: (p) => isLate(p) || dueSoon(p), work: (p) => status(p) !== 'partner', partner: (p) => status(p) === 'partner' };
      const names = { all: 'All', attention: 'Needs attention', work: 'With us', partner: 'With partner' };
      return [hero, h('div', 'rc-trio', work, dates, waits), h('section', 'rc-card', h('div', 'rc-table-head', el('h3', '', 'Your projects'), tabs(Object.entries(names).map(([id, name]) => [id, `${name} · ${PROJECTS.filter(FILTERS[id]).length}`]), filter, (id) => { filter = id; }, 'filter')), h('ul', 'rc-rows', ...byDate().filter(FILTERS[filter]).map(row)))];
    },

    // One project at a time, the late one first.
    sync() {
      const order = byDate();
      const p = order[sync ?? 0];
      if (!p) {
        const open = owed();
        return [h('div', 'rc-title', el('h2', '', 'Weekly sync')), h('section', 'rc-card rc-sync', el('h3', 'rc-ask', 'That’s everyone.'), el('p', 'rc-soft', open.length ? `${count(PROJECTS.filter((x) => blockers(x).length).length, 'project is', 'projects are')} blocked. ${open[0].who} has the most open answers.` : 'Nothing is blocked.'), h('div', 'rc-actions', key(button('See who owes what', () => go('owes'), 'rc-btn'), 'sync-next'), button('Start over', () => { sync = 0; update('sync-next'); }, 'rc-btn quiet')))];
      }
      const need = blockers(p);
      return [h('div', 'rc-title', el('h2', '', 'Weekly sync'), el('span', 'rc-soft', `${sync + 1} of ${order.length}`)), h('div', 'rc-steps', ...order.map((_, i) => el('i', i <= sync ? 'on' : ''))),
        h('section', 'rc-card rc-sync', h('div', 'rc-top', ring(score(p)), h('div', '', el('h3', 'rc-ask', `${p.name}: ${p.what}`), h('p', 'rc-chips', chip(STEPS[p.step], 'blue'), chip(isLate(p) ? `${-p.to}d late` : `Ends ${day(p.to)}`, isLate(p) ? 'bad' : dueSoon(p) ? 'warn' : '')))),
          need.length ? h('ul', 'rc-need', ...need.map((q) => h('li', '', icon('alert'), el('span', '', q.ask), h('em', '', face(p.people[q.role]), p.people[q.role])))) : h('p', 'clear', icon('check'), 'Nothing blocks this one.'),
          h('div', 'rc-actions', key(button(sync === order.length - 1 ? 'Finish' : 'Next project', () => { sync += 1; update('sync-next', order[sync]?.name || 'That’s everyone.'); }, 'rc-btn'), 'sync-next'), button('Open project', () => openProject(p), 'rc-btn quiet')))];
    },

    owes() {
      const people = owed();
      if (!people.length) return [h('div', 'rc-title', el('h2', '', 'Who owes what')), h('section', 'rc-card', el('p', '', 'Nobody. Every project has its answers.'))];
      const now = people.find((x) => x.who === person) || people[0];
      const names = h('ul', 'rc-people', ...people.map(({ who, items }) => {
        const b = key(button('', () => { person = who; talk = null; update(`p-${who}`); }, ''), `p-${who}`);
        b.append(face(who), h('span', '', el('strong', '', who), el('small', '', count(new Set(items.map((x) => x.p)).size, 'project'))), bar((items.length / people[0].items.length) * 100, 't-mid'), el('em', '', String(items.length)));
        b.setAttribute('aria-pressed', String(who === now.who));
        return h('li', '', b);
      }));
      const open = h('ul', 'rc-rows', ...now.items.map(({ p, q }) => { const b = button('', () => openProject(p, q.id), 'rc-row short'); b.append(logo(p), h('span', 'rc-name', el('strong', '', q.ask), el('small', '', p.name)), q.must ? chip('Blocks handoff', 'bad') : '', icon('next')); return h('li', '', b); }));
      return [h('div', 'rc-title', el('h2', '', 'Who owes what')), h('div', 'rc-two', h('section', 'rc-card', names), h('section', 'rc-card', talk ? conversation() : h('div', '', h('div', 'rc-table-head', el('h3', '', `${now.who} · ${count(now.items.length, 'answer')}`), key(button(`Write to ${now.who.split(' ')[0]}`, () => write(now.who, now.items), 'rc-btn'), 'ask')), open)))];
    },

    board() {
      const lanes = [['Handoff', [0, 1]], ['Build', [2]], ['Review', [3]], ['Launch', [4, 5]]];
      return [h('div', 'rc-title', el('h2', '', 'Board'), el('span', 'rc-soft', count(PROJECTS.length, 'project'))), h('div', 'rc-lanes', ...lanes.map(([name, at]) => {
        const items = byDate().filter((p) => at.includes(p.step));
        return h('section', 'rc-lane', h('h3', '', name, ' ', el('span', 'rc-soft', String(items.length))), h('ul', '', ...items.map((p) => {
          const b = button('', () => openProject(p), 'rc-tile');
          b.append(h('span', 'rc-tile-top', logo(p), el('small', '', `PRJ-${p.id}`), chip(isLate(p) ? `${-p.to}d late` : day(p.to), isLate(p) ? 'bad' : dueSoon(p) ? 'warn' : '')), el('strong', '', p.name), el('small', '', p.what), h('span', 'rc-score', bar(score(p), `t-${tone(score(p))}`), el('em', '', `${score(p)}%`)));
          return h('li', '', b);
        })), items.length ? null : el('p', 'rc-soft', 'Empty'));
      }))];
    },

    timeline() {
      const from = -40;
      const span = 135;
      const at = (days) => Math.max(0, Math.min(100, ((days - from) / span) * 100));
      const months = h('div', 'rc-months', ...[-25, 6, 37, 65, 96].filter((d) => d < span + from).map((days) => { const m = el('span', '', new Date(2026, 11, 26 + days).toLocaleDateString('en-CA', { month: 'long' })); m.style.left = `${at(days)}%`; return m; }));
      const now = el('b', 'rc-now', 'Today');
      now.style.left = `${at(0)}%`;
      months.append(now);
      const groups = group === 'region' ? ['Europe', 'Canada', 'US'].map((name) => [name, (p) => p.region === name]) : Object.entries(STATUS).map(([id, name]) => [name, (p) => status(p) === id]);
      const rows = groups.map(([name, fits]) => [name, PROJECTS.filter(fits).sort((a, b) => a.from - b.from)]).filter(([, items]) => items.length).flatMap(([name, items]) => [h('li', 'rc-group', h('span', '', el('strong', '', name), ' ', el('em', '', String(items.length)))), ...items.map((p) => {
        const b = button('', () => openProject(p), 'rc-lane-row');
        const block = h('i', `rc-block s-${status(p)}`, logo(p), el('span', '', p.name));
        block.style.left = `${at(p.from)}%`;
        block.style.width = `${at(p.to) - at(p.from)}%`;
        const track = h('span', 'rc-track', block);
        if (isLate(p)) { const over = el('i', 'rc-over'); over.style.left = `${at(p.to)}%`; over.style.width = `${at(0) - at(p.to)}%`; track.append(over); }
        const line = el('i', 'rc-line-now');
        line.style.left = `${at(0)}%`;
        track.append(line);
        b.setAttribute('aria-label', `${p.name}, ${STATUS[status(p)].toLowerCase()}, ends ${day(p.to, true)}${isLate(p) ? ', late' : ''}`);
        b.append(h('span', 'rc-lane-name', logo(p), h('span', '', el('strong', '', `${p.name}: ${p.what}`), el('small', '', isLate(p) ? `${-p.to}d late` : `Ends ${day(p.to)}`))), track);
        return h('li', '', b);
      })]);
      return [h('div', 'rc-title', el('h2', '', 'Timeline'), tabs([['region', 'By region'], ['status', 'By status']], group, (id) => { group = id; }, 'group')),
        h('section', 'rc-card rc-time', h('div', 'rc-axis', el('span', '', count(PROJECTS.length, 'project')), months), h('ul', '', ...rows), h('ul', 'rc-key', ...Object.entries(STATUS).map(([id, name]) => h('li', '', el('i', `s-${id}`), name)), h('li', '', el('i', 'rc-over'), 'Past the end date')))];
    },

    project() {
      const p = project;
      const need = blockers(p);
      const crumb = button('Today', () => go('today'), '');
      const title = key(el('h2', '', `${p.name}: ${p.what}`), 'title');
      title.tabIndex = -1;
      const top = h('div', 'rc-top', ring(score(p)), h('div', '', el('p', 'rc-soft', `PRJ-${p.id}`), title, h('p', 'rc-chips', need.length ? chip('Blocked', 'bad led') : chip('Clear', 'good led'), chip(STEPS[p.step], 'blue'), chip(isLate(p) ? `${-p.to}d late` : `Ends ${day(p.to)}`, isLate(p) ? 'bad' : dueSoon(p) ? 'warn' : ''), h('span', 'rc-sponsor', face(p.people.sponsor), p.people.sponsor))));
      const bar2 = h('div', 'rc-tabs', ...[['overview', 'Overview', 'today'], ['handoff', 'Handoff', 'message', gaps(p).length], ['lifecycle', 'Lifecycle', 'retry']].map(([id, name, glyph, n]) => { const b = key(button('', () => { tab = id; talk = null; update(`tab-${id}`); }, ''), `tab-${id}`); b.append(icon(glyph), name); if (n) b.append(el('em', '', String(n))); b.setAttribute('aria-pressed', String(tab === id)); return b; }));
      const stat = (label, value, className) => h('div', '', el('dt', '', label), el('dd', className || '', value));
      const waiting = new Set(gaps(p).map((q) => p.people[q.role])).size;
      const stats = h('dl', 'rc-stats', stat('Handoff readiness', `${score(p)}%`), stat('Known answers', `${QUESTIONS.length - gaps(p).length}/${QUESTIONS.length}`), stat('Blockers', String(need.length), need.length ? 'red' : ''), stat('Open questions', String(gaps(p).length)), stat('People to ask', String(waiting)));
      const right = talk ? h('section', 'rc-card rc-next', conversation()) : question(p);
      const body = { overview: () => [stats, h('div', 'rc-two wide', map(p), right), lifecycle(p)], handoff: () => [h('div', 'rc-two wide', answers(p), right)], lifecycle: () => [lifecycle(p), gate(p)] }[tab]();
      return [h('p', 'rc-crumb', crumb, ' / ', el('span', '', `PRJ-${p.id} · ${p.name}`)), top, bar2, ...body];
    },
  };

  // ——— Project ———
  const state = (p, q) => (isKnown(p, q) ? 'known' : answer(p, q).value ? 'unclear' : 'missing');
  function pick(q, focus) { picked = q.id; talk = null; answering = false; update(focus, `${q.ask} ${answer(project, q).value || 'No answer yet'}.`); reveal('#rc .rc-next'); }

  function map(p) {
    return h('section', 'rc-card', h('div', 'rc-card-head', el('h3', '', 'Readiness map'), el('span', 'rc-soft left', 'One square per answer')), h('ul', 'rc-map', ...Object.entries(GROUPS).map(([id, name]) => {
      const items = QUESTIONS.filter((q) => q.group === id);
      const known = items.filter((q) => isKnown(p, q)).length;
      return h('li', `g-${id}`, h('span', 'rc-map-name', el('i'), name), h('span', 'rc-squares', ...items.map((q) => {
        const b = key(button('', () => pick(q, `q-${q.id}`), `sq ${state(p, q)}${q.must && !isKnown(p, q) ? ' must' : ''}`), `q-${q.id}`);
        b.setAttribute('aria-label', `${q.ask} ${{ known: answer(p, q).value, unclear: `Unclear: ${answer(p, q).value}`, missing: 'No answer yet' }[state(p, q)]}`);
        b.setAttribute('aria-pressed', String(q.id === picked && !talk));
        b.title = q.ask;
        return b;
      })), bar((known / items.length) * 100, 'mine'), el('em', '', `${known}/${items.length}`));
    })), h('ul', 'rc-key', h('li', '', el('i', 'k-known'), 'Known'), h('li', '', el('i', 'k-unclear'), 'Unclear'), h('li', '', el('i', 'k-missing'), 'Unknown'), h('li', '', el('i', 'k-must'), 'Blocks handoff')));
  }

  function answers(p) {
    return h('section', 'rc-card', ...Object.entries(GROUPS).map(([id, name]) => h('div', `rc-set g-${id}`, h('h3', '', el('i'), name), h('ul', '', ...QUESTIONS.filter((q) => q.group === id).map((q) => {
      const b = key(button('', () => pick(q, `a-${q.id}`), ''), `a-${q.id}`);
      b.append(el('span', '', q.ask), isKnown(p, q) ? el('em', '', answer(p, q).value) : chip(answer(p, q).value ? 'Unclear' : 'Unknown', answer(p, q).value ? 'warn' : 'bad'));
      b.setAttribute('aria-pressed', String(q.id === picked && !talk));
      return h('li', '', b);
    })))));
  }

  function question(p) {
    const q = QUESTIONS.find((x) => x.id === picked);
    const now = answer(p, q);
    const who = p.people[q.role];
    const theirs = gaps(p).filter((x) => p.people[x.role] === who);
    const worth = isKnown(p, q) ? 0 : Math.round(((q.must ? 2 : 1) / weight(QUESTIONS)) * 100);
    const picks = answering ? h('div', 'rc-picks', ...[...q.good, null].map((value, i) => {
      const b = key(button(value || 'Not decided', () => {
        if (value && !isKnown(p, q)) xp += 10;
        p.answers[q.id] = value ? { value } : {};
        answering = false;
        if (value) picked = nextGap(p);
        update('answer', `${q.ask} ${value || 'Not decided'}. ${p.name} is ${score(p)} percent ready.`);
      }, ''), `pick-${i}`);
      b.setAttribute('aria-pressed', String(isKnown(p, q) ? now.value === value : value === null));
      return b;
    })) : null;
    const first = who.split(' ')[0];
    const open = key(button('', () => { answering = !answering; update(answering ? 'pick-0' : 'answer'); }, 'rc-btn'), 'answer');
    open.append(answering ? 'Close' : isKnown(p, q) ? 'Change it' : 'Answer it', icon(answering ? 'close' : 'arrow'));
    const mark = theirs.length ? key(button('', () => write(who, theirs.map((x) => ({ p, q: x }))), 'rc-btn quiet'), 'ask') : null;
    if (mark) mark.append(icon('send'), theirs.length > 1 ? `Ask ${first} for ${theirs.length}` : `Ask ${first}`);
    return h('section', `rc-card rc-next g-${q.group}`, h('div', 'rc-card-head', el('h3', '', gaps(p).length ? 'Next up' : 'All answered'), worth ? el('span', 'rc-chip good', `+${worth}%`) : null),
      h('p', 'rc-chips', chip(GROUPS[q.group], 'mine'), q.must && !isKnown(p, q) ? chip('Blocks handoff', 'bad') : null, chip({ known: 'Known', unclear: 'Unclear', missing: 'Unknown' }[state(p, q)], { known: 'good', unclear: 'warn', missing: 'bad' }[state(p, q)])),
      el('p', 'rc-ask', q.ask), h('div', 'rc-who boxed', face(who), h('p', '', el('strong', '', who), el('span', '', now.proof || (now.unclear ? `Last answer: “${now.value}”` : now.value || 'Hasn’t been asked')))), picks, h('div', 'rc-actions', open, mark));
  }

  function lifecycle(p) {
    const go2 = tab === 'overview' ? button('Details', () => { tab = 'lifecycle'; update('tab-lifecycle'); }, 'rc-more') : null;
    return h('section', 'rc-card', h('div', 'rc-card-head', el('h3', '', 'Lifecycle'), go2), h('ol', `rc-life${tab === 'lifecycle' ? ' full' : ''}`, ...STEPS.map((name, i) => { const li = h('li', i < p.step ? 'done' : i === p.step ? 'on' : '', i < p.step ? icon('check') : el('i', '', String(i + 1)), h('span', '', el('strong', '', name), el('small', '', STEP_NOTES[i]))); if (i === p.step) li.setAttribute('aria-current', 'step'); return li; })));
  }

  // A project moves on when nothing blocks it, or with a reason on record.
  function gate(p) {
    const note = p.reason ? h('p', 'rc-soft', `Moved on early: “${p.reason}”`) : null;
    if (p.step === STEPS.length - 1) return h('section', 'rc-card rc-gate', h('p', 'clear', icon('check'), 'It’s live.'), note);
    const next = STEPS[p.step + 1];
    const move = (reason) => { p.step += 1; if (reason) p.reason = reason; update('tab-lifecycle', `${p.name} moved to ${next}.`); };
    const need = blockers(p);
    if (!need.length) return h('section', 'rc-card rc-gate', h('p', 'clear', icon('check'), 'Nothing blocks the next step.'), note, h('div', 'rc-actions', key(button(`Move to ${next}`, () => move(null), 'rc-btn'), 'move')));
    const input = el('input');
    Object.assign(input, { id: 'rc-reason', maxLength: 80, autocomplete: 'off', placeholder: 'Reason' });
    input.setAttribute('aria-label', `Reason for moving to ${next} early`);
    const send2 = el('button', 'rc-btn quiet', `Move to ${next} anyway`);
    send2.type = 'submit';
    const form = h('form', '', input, send2);
    form.addEventListener('submit', (event) => { event.preventDefault(); if (!input.value.trim()) { input.focus(); say('Enter a reason first.'); return; } move(input.value.trim()); });
    return h('section', 'rc-card rc-gate', el('h3', '', `${count(need.length, 'blocker')} before ${next}`), h('ul', 'rc-need', ...need.map((q) => h('li', '', icon('alert'), el('span', '', q.ask), h('em', '', face(p.people[q.role]), p.people[q.role])))), note, form);
  }

  // ——— Ask: three questions with answers read from the same data ———
  const ASKS = {
    'What’s late?': () => { const late = PROJECTS.filter(isLate); return late.length ? `${list(late.map((p) => `${p.name}, by ${count(-p.to, 'day')}`))}.` : 'Nothing is late.'; },
    'What’s blocked?': () => { const stuck = byDate().filter((p) => blockers(p).length); return stuck.length ? `${count(stuck.length, 'project')}: ${list(stuck.map((p) => p.name))}.` : 'Nothing is blocked.'; },
    'Who owes the most?': () => { const [top] = owed(); return top ? `${top.who}, with ${count(top.items.length, 'open answer')}.` : 'Nobody owes anything.'; },
  };
  function askPill() {
    const toggle = key(button('', () => { askOpen = !askOpen; said = null; update('ask-pill'); }, 'rc-ask-pill'), 'ask-pill');
    toggle.append(icon(askOpen ? 'close' : 'sparkle'), askOpen ? 'Close' : 'Ask');
    toggle.setAttribute('aria-expanded', String(askOpen));
    return [askOpen ? h('div', 'rc-ask-box', said ? el('p', '', said) : null, ...Object.keys(ASKS).map((q) => key(button(q, () => { said = ASKS[q](); update(`ask-${q}`, said); }, ''), `ask-${q}`))) : null, toggle].filter(Boolean);
  }

  // ——— Frame ———
  const NAV = [['today', 'Today', 'home'], ['sync', 'Weekly sync', 'message'], ['owes', 'Who owes what', 'owes'], ['board', 'Board', 'layout'], ['timeline', 'Timeline', 'timeline']];
  function render() {
    const item = ([id, name, glyph]) => { const b = key(button('', () => go(id), ''), `nav-${id}`); b.append(icon(glyph), el('span', '', name)); if (view === id) b.setAttribute('aria-current', 'page'); return h('li', '', b); };
    $('rc-nav').replaceChildren(...NAV.slice(0, 3).map(item), el('li', 'rc-label', 'Roadmap'), ...NAV.slice(3).map(item));
    $('rc-projects').replaceChildren(...[...PROJECTS].sort((a, b) => score(a) - score(b)).map((p) => {
      const b = key(button('', () => { openProject(p); }, ''), `side-${p.id}`);
      b.append(el('i', blockers(p).length ? 'red' : 'green'), el('small', '', String(p.id)), el('span', '', p.name), el('em', '', `${score(p)}%`));
      if (view === 'project' && p === project) b.setAttribute('aria-current', 'true');
      return h('li', '', b);
    }));
    $('rc-count').textContent = String(PROJECTS.length);
    const BELTS = ['White', 'Yellow', 'Green', 'Blue', 'Black'];
    const belt = Math.min(BELTS.length - 1, Math.floor(xp / 60));
    $('rc-belt').replaceChildren(h('p', '', el('i', `b${belt}`), el('strong', '', `${BELTS[belt]} belt`), el('span', '', `${xp} XP`)), bar(((xp % 60) / 60) * 100, 't-high'), el('small', '', BELTS[belt + 1] ? `${60 - (xp % 60)} XP to ${BELTS[belt + 1].toLowerCase()} belt` : 'Top belt'));
    $('rc-view').className = `rc-view v-${view}`;
    $('rc-view').replaceChildren(...VIEWS[view]().filter(Boolean));
    $('rc-ask').replaceChildren(...askPill());
  }

  render();
})();
