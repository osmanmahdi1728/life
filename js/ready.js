// Ready Check: what is missing before a project can start, and who can answer it.
// The studio, its projects and every reply are invented. A reply only fills an answer when it is clear,
// and the words it came from are kept next to it.
(() => {
  const { $, el, button, say } = Kit;
  const { h, icon, ring, list, count, reveal } = App;

  const GROUPS = { deal: 'The deal', content: 'Content', visit: 'The visit', opening: 'Opening' };
  // `role` says who can answer. `must` answers are needed before work starts and count twice.
  const QUESTIONS = [
    { id: 'budget', group: 'deal', must: true, role: 'client', ask: 'Is the budget signed?', good: ['Yes, signed'], replies: [{ text: 'Signed this morning.', at: 0 }] },
    { id: 'owner', group: 'deal', must: true, role: 'client', ask: 'Who decides when it’s finished?', good: ['The client'], replies: [{ text: 'I decide when it’s finished.', at: 0 }] },
    { id: 'rights', group: 'deal', must: false, role: 'client', ask: 'Who owns the recordings?', good: ['The client', 'The studio'], replies: [{ text: 'We do. It’s in the contract.', at: 0 }] },
    { id: 'languages', group: 'content', must: true, role: 'writer', ask: 'Which languages?', good: ['English and French', 'English, French and Spanish'], replies: [{ text: 'English and French for the opening.', at: 0 }] },
    { id: 'scripts', group: 'content', must: true, role: 'writer', ask: 'Are the scripts final?', good: ['Yes, approved'], unclear: 'Still in review', replies: [{ text: 'The scripts are nearly there.', why: '“Nearly” isn’t approved, so this stays open.' }, { text: 'I read the last two. All scripts are approved.', at: 0 }] },
    { id: 'voices', group: 'content', must: false, role: 'writer', ask: 'Who reads the scripts?', good: ['Two actors', 'The curator'], replies: [{ text: 'We booked two actors.', at: 0 }] },
    { id: 'pictures', group: 'content', must: false, role: 'writer', ask: 'Do we have the pictures?', good: ['Yes, all of them'], replies: [{ text: 'Yes, they’re all in the folder.', at: 0 }] },
    { id: 'signal', group: 'visit', must: true, role: 'site', ask: 'Do phones have signal inside?', good: ['Yes, everywhere', 'No, it must work offline'], replies: [{ text: 'Not in the old part, so it has to work offline.', at: 1 }] },
    { id: 'phones', group: 'visit', must: false, role: 'site', ask: 'Which phones must it work on?', good: ['Any from the last five years'], replies: [{ text: 'Anything from the last five years.', at: 0 }] },
    { id: 'headphones', group: 'visit', must: false, role: 'site', ask: 'Who hands out headphones?', good: ['The front desk', 'Visitors bring their own'], replies: [{ text: 'The front desk will.', at: 0 }] },
    { id: 'date', group: 'opening', must: true, role: 'client', ask: 'Is the opening date final?', good: ['Yes, announced'], unclear: 'Probably', replies: [{ text: 'Probably. We’re waiting for the board.', why: '“Probably” isn’t a yes, so this stays open.' }, { text: 'The board said yes. We announced it.', at: 0 }] },
    { id: 'testers', group: 'opening', must: false, role: 'site', ask: 'Who tries it first?', good: ['Ten museum members'], replies: [{ text: 'Ten of our members said yes.', at: 0 }] },
    { id: 'success', group: 'opening', must: false, role: 'client', ask: 'How will we know it worked?', good: ['Half of visitors use it'], replies: [{ text: 'If half of our visitors use it, it worked.', at: 0 }] },
  ];
  const TODAY = new Date(2027, 2, 1);
  // `plan` holds four days counted from today: planning, making, testing, opening.
  // `known` has one mark per question, in the order above: y is answered, u is unclear, - is missing.
  const PROJECTS = [
    { id: 'museum', name: 'Audio guide', place: 'City Museum', face: 'f2', people: { client: 'Priya', writer: 'Marc', site: 'Lin' }, plan: [-20, 14, 50, 72], known: 'yy--uyyyy-yyy' },
    { id: 'port', name: 'Night walk', place: 'Old Port', face: 'f5', people: { client: 'Theo', writer: 'Marc', site: 'Ada' }, plan: [-34, -4, 18, 32], known: 'yy-y---u-yu--' },
    { id: 'garden', name: 'Kids’ trail', place: 'Botanical Garden', face: 'f4', people: { client: 'Noor', writer: 'Sam', site: 'Ada' }, plan: [-60, -28, 55, 88], known: 'yyyyyyyyyyy-y', started: true },
    { id: 'park', name: 'Sculpture map', place: 'Riverside Park', face: 'f7', people: { client: 'Theo', writer: 'Sam', site: 'Lin' }, plan: [-44, -10, 80, 109], known: 'yyyyyy-yyyy-y', started: true },
    { id: 'ship', name: 'Ship tour', place: 'Maritime Museum', face: 'f6', people: { client: 'Priya', writer: 'Marc', site: 'Ada' }, plan: [-100, -70, -8, 18], known: 'yyyyyyyyyyyyy', started: true },
    { id: 'tower', name: 'Tower climb', place: 'Old Cathedral', face: 'f3', people: { client: 'Noor', writer: 'Sam', site: 'Lin' }, plan: [-14, 10, 70, 95], known: 'yyyyyy-yyyyy-' },
  ];
  PROJECTS.forEach((p) => {
    p.answers = Object.fromEntries(QUESTIONS.map((q, i) => [q.id, { y: { value: q.good[0] }, u: { value: q.unclear || 'Not sure yet', unclear: true }, '-': {} }[p.known[i]]]));
  });
  PROJECTS[0].answers.signal.value = QUESTIONS.find((q) => q.id === 'signal').good[1];

  const FACES = { Priya: 'f1', Marc: 'f2', Lin: 'f4', Theo: 'f5', Ada: 'f3', Noor: 'f6', Sam: 'f7' };
  let view = App.recall('view', ['today', 'project', 'owes', 'timeline'], 'project');
  let project = PROJECTS[0];
  let picked = 'languages';
  let person = 'Marc';
  let talk = null; // { who, step: 'write' | 'reply', items, results }
  const asked = {};

  const answer = (p, q) => p.answers[q.id];
  const isKnown = (p, q) => Boolean(answer(p, q).value) && !answer(p, q).unclear;
  const gaps = (p) => QUESTIONS.filter((q) => !isKnown(p, q));
  const blockers = (p) => gaps(p).filter((q) => q.must);
  const weight = (questions) => questions.reduce((sum, q) => sum + (q.must ? 2 : 1), 0);
  const score = (p) => Math.round((weight(QUESTIONS.filter((q) => isKnown(p, q))) / weight(QUESTIONS)) * 100);
  const whoFor = (p, q) => p.people[q.role];
  const date = (days, long) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days).toLocaleDateString('en-CA', { month: long ? 'long' : 'short', day: 'numeric' });
  const stage = (p) => (!p.started ? 'Planning' : p.plan[2] <= 0 ? 'Testing' : 'Making');
  const isLate = (p) => !p.started && p.plan[1] < 0;
  const owed = () => {
    const people = {};
    PROJECTS.forEach((p) => gaps(p).forEach((q) => { (people[whoFor(p, q)] ||= []).push({ p, q }); }));
    return Object.entries(people).map(([who, items]) => ({ who, items })).sort((a, b) => b.items.length - a.items.length);
  };
  const tone = (value) => (value >= 90 ? 'high' : value >= 65 ? 'mid' : 'low');
  const face = (who) => el('i', `face ${FACES[who]}`, who[0]);
  const logo = (p) => el('i', `face square ${p.face}`, p.place.split(' ').map((word) => word[0]).join(''));

  // Draws everything again, then puts the keyboard where it was or where the next step is.
  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#rc [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  const key = (node, name) => { node.dataset.key = name; return node; };

  function openProject(id, question) {
    project = PROJECTS.find((p) => p.id === id);
    picked = question || (blockers(project)[0] || gaps(project)[0] || QUESTIONS[0]).id;
    talk = null;
    view = 'project';
  }
  function openView(id) { view = id; talk = null; update(null, { today: 'Today', owes: 'Who owes what', timeline: 'Timeline', project: 'Project' }[id]); }

  /* ---------- asking someone ---------- */

  function message(who, items) {
    const lower = (q) => q.ask.toLowerCase().replace('?', '');
    const projects = [...new Set(items.map((item) => item.p))];
    if (projects.length === 1) return `Hi ${who}, before we start on the ${projects[0].place}, could you confirm: ${list(items.map((item) => lower(item.q)))}? A short reply is enough.`;
    return `Hi ${who}, could you help with a few open answers? ${projects.map((p) => `${p.place}: ${list(items.filter((item) => item.p === p).map((item) => lower(item.q)))}.`).join(' ')}`;
  }

  function send(who, items, back) {
    const results = items.map(({ p, q }) => {
      const at = `${p.id}-${q.id}`;
      const turn = Math.min(asked[at] || 0, q.replies.length - 1);
      asked[at] = turn + 1;
      return { p, q, ...q.replies[turn] };
    });
    talk = { who, step: 'reply', items, results, back };
    update('use', `${who} replied. ${results.map((item) => item.text).join(' ')}`);
  }

  function use() {
    const clear = talk.results.filter((item) => item.at !== undefined);
    clear.forEach(({ p, q, at, text }) => { p.answers[q.id] = { value: q.good[at], proof: `${talk.who}: “${text}”` }; });
    const { who } = talk;
    talk = null;
    if (view === 'project') picked = (blockers(project)[0] || gaps(project)[0] || { id: picked }).id;
    update(view === 'project' && !blockers(project).length ? 'start' : 'ask', clear.length ? `${count(clear.length, 'answer')} from ${who} saved. ${project.place} is ${score(project)} percent ready.` : 'Nothing changed.');
  }

  function conversation() {
    const box = el('div', 'rc-talk');
    if (talk.step === 'write') {
      const go = key(button(`Send to ${talk.who}`, () => send(talk.who, talk.items)), 'send');
      const no = button('Not now', () => { talk = null; update('ask'); }, 'btn quiet');
      box.append(h('div', 'rc-who', face(talk.who), h('p', '', el('strong', '', `Message to ${talk.who}`))), el('p', 'rc-note', message(talk.who, talk.items)), h('div', 'rc-actions', go, no));
      return box;
    }
    const clear = talk.results.filter((item) => item.at !== undefined).length;
    const many = new Set(talk.results.map((item) => item.p)).size > 1;
    const said = h('ul', 'rc-said', ...talk.results.map((item) => h('li', '', el('p', 'quote', `“${item.text}”`),
      h('p', item.why ? 'open' : 'clear', icon(item.why ? 'alert' : 'check'), item.why ? `${many ? `${item.p.place}. ` : ''}${item.why}` : `${many ? `${item.p.place}. ` : ''}${item.q.ask} ${item.q.good[item.at]}.`))));
    box.append(h('div', 'rc-who', face(talk.who), h('p', '', el('strong', '', `${talk.who} replied`))), said,
      h('div', 'rc-actions', key(button(clear ? `Use ${clear === 1 ? 'this answer' : `these ${clear} answers`}` : 'Keep it open', use), 'use')));
    return box;
  }

  const write = (who, items) => { talk = { who, step: 'write', items }; update('send', `Message to ${who} written. Read it before you send it.`); };

  /* ---------- views ---------- */

  function stageBar() {
    const stages = ['Planning', 'Making', 'Testing'];
    return h('div', '', h('div', 'rc-stages', ...stages.map((name) => { const part = el('i', `s-${name.toLowerCase()}`); part.style.flexGrow = PROJECTS.filter((p) => stage(p) === name).length; return part; })),
      h('ul', 'rc-legend', ...stages.map((name) => h('li', '', el('i', `s-${name.toLowerCase()}`), el('span', '', name), el('b', '', String(PROJECTS.filter((p) => stage(p) === name).length))))));
  }

  function openingStrip() {
    const box = h('div', 'rc-strip');
    [0, 31, 61, 92].forEach((days) => { const line = el('span', 'rc-month', date(days)); line.style.left = `${(days / 120) * 100}%`; box.append(line); });
    PROJECTS.forEach((p, i) => { const dot = logo(p); dot.style.left = `${(p.plan[3] / 120) * 100}%`; dot.classList.add(i % 2 ? 'lower' : 'upper'); box.append(dot); });
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', PROJECTS.map((p) => `${p.place} opens ${date(p.plan[3], true)}`).join(', '));
    return box;
  }

  function projectRow(p) {
    const value = score(p);
    const row = key(button('', () => { openProject(p.id); update(null, `${p.name}, ${p.place}`); }, 'rc-row'), `row-${p.id}`);
    const bar = el('i');
    bar.style.width = `${value}%`;
    row.append(logo(p), h('span', 'rc-name', el('strong', '', p.place), el('small', '', p.name)), el('span', 'rc-stage', stage(p)),
      h('span', 'rc-date', isLate(p) ? el('span', 'tag bad', 'Late') : null, date(p.plan[3])),
      h('span', `rc-ready ${tone(value)}`, h('span', 'track-bar', bar), el('b', '', `${value}%`)),
      el('span', `rc-block ${blockers(p).length && !p.started ? 'on' : ''}`, p.started ? 'Started' : blockers(p).length ? `${blockers(p).length} needed` : 'Ready'));
    return h('li', '', row);
  }

  const VIEWS = {
    today() {
      const late = PROJECTS.filter(isLate).length;
      const month = PROJECTS.filter((p) => p.plan[3] < 31).length;
      const open = PROJECTS.reduce((sum, p) => sum + gaps(p).length, 0);
      const people = owed();
      const most = people[0]?.items.length || 1;
      return [
        h('div', 'rc-hero', el('p', '', 'Monday, March 1'), el('h2', '', 'Good morning, Alex'),
          h('ul', '', late ? h('li', 'bad', icon('alert'), `${late} late`) : null, h('li', '', icon('date'), `${month} opens this month`), h('li', '', icon('call'), count(open, 'answer') + ' missing'))),
        h('div', 'rc-three',
          h('section', 'tile-in', h('div', 'tile-top', el('h3', '', 'Projects')), el('p', 'big-number', String(PROJECTS.length)), stageBar()),
          h('section', 'tile-in', h('div', 'tile-top', el('h3', '', 'Opening next')), el('p', 'big-number', date(Math.min(...PROJECTS.map((p) => p.plan[3])))), openingStrip()),
          h('section', 'tile-in', h('div', 'tile-top', el('h3', '', 'Who has the answers')), people.length ? h('ul', 'rc-people', ...people.slice(0, 4).map(({ who, items }) => {
            const bar = el('i');
            bar.style.width = `${(items.length / most) * 100}%`;
            const b = button('', () => { person = who; openView('owes'); }, '');
            b.append(face(who), el('span', '', who), h('span', 'track-bar', bar), el('b', '', String(items.length)));
            return h('li', '', b);
          })) : el('p', 'calm', 'Nobody. Every answer is in.'))),
        h('section', 'tile-in rc-table', h('div', 'tile-top', el('h3', '', 'Your projects')), h('ul', '', ...[...PROJECTS].sort((a, b) => isLate(b) - isLate(a) || a.plan[3] - b.plan[3]).map(projectRow))),
      ];
    },

    project() {
      const p = project;
      const value = score(p);
      const need = blockers(p).length;
      const waiting = [...new Set(gaps(p).map((q) => whoFor(p, q)))];
      const days = p.plan[1];
      const facts = [
        ['Answered', `${QUESTIONS.length - gaps(p).length} of ${QUESTIONS.length}`],
        ['Needed first', String(need), need && !p.started ? 'bad' : ''],
        ['Waiting on', waiting.length ? list(waiting) : 'Nobody'],
        p.started ? ['Opens', date(p.plan[3], true)] : ['Work starts', days < 0 ? `${-days} days ago` : `In ${days} days`, days < 0 ? 'bad' : ''],
      ];
      const menuButton = key(button('', () => {}, 'rc-switch'), 'switch');
      menuButton.append(h('span', '', el('h2', '', p.place), el('small', '', `${p.name}, opens ${date(p.plan[3], true)}`)), icon('down'));
      menuButton.setAttribute('aria-label', `${p.place}. Change project`);
      const panel = el('div', 'glass');
      panel.hidden = true;
      App.menu(menuButton, panel, () => panel.replaceChildren(...PROJECTS.map((other) => {
        const b = button('', () => { openProject(other.id); update('switch', `${other.name}, ${other.place}. ${score(other)} percent ready.`); }, '');
        b.append(logo(other), h('span', '', el('strong', '', other.place), el('small', '', other.name)), el('b', `t-${tone(score(other))}`, `${score(other)}%`));
        if (other === p) b.setAttribute('aria-current', 'true');
        return b;
      })));
      const chart = ring(value, `ring-chart t-${tone(value)}`);
      return [
        h('div', 'rc-head', chart, h('div', 'glass-wrap', menuButton, panel), h('p', 'sr-only', `${value} percent ready`)),
        h('dl', 'rc-facts', ...facts.map(([label, text, className]) => h('div', '', el('dt', '', label), el('dd', className || '', text)))),
        h('div', 'rc-body', h('div', 'rc-right', readiness(p), plan(p)), h('div', 'rc-right', talk ? h('section', 'tile-in rc-next', conversation()) : question(p), gate(p))),
      ];
    },

    owes() {
      const people = owed();
      if (!people.length) return [el('h2', '', 'Who owes what'), h('section', 'tile-in', el('p', '', 'Nobody. Every project has its answers.'))];
      const now = people.find((x) => x.who === person) || people[0];
      person = now.who;
      const names = h('ul', 'rc-faces', ...people.map(({ who, items }) => {
        const b = key(button('', () => { person = who; talk = null; update(`p-${who}`); }, ''), `p-${who}`);
        b.append(face(who), h('span', '', el('strong', '', who), el('small', '', count(new Set(items.map((x) => x.p)).size, 'project'))), el('b', '', String(items.length)));
        b.setAttribute('aria-pressed', String(who === person));
        return h('li', '', b);
      }));
      const rows = h('ul', 'rc-open', ...now.items.map(({ p, q }) => {
        const b = button('', () => { openProject(p.id, q.id); update('ask'); }, '');
        b.append(logo(p), h('span', '', el('strong', '', q.ask), el('small', '', p.place)), q.must ? el('span', 'tag bad', 'Needed first') : '', icon('next'));
        return h('li', '', b);
      }));
      return [el('h2', '', 'Who owes what'), h('div', 'rc-pair', h('section', 'tile-in', names),
        h('section', 'tile-in', talk ? conversation() : h('div', '', h('div', 'rc-who', face(now.who), h('p', '', el('strong', '', now.who), el('span', 'calm', count(now.items.length, 'open answer')))), rows,
          h('div', 'rc-actions', key(button(`Write to ${now.who}`, () => write(now.who, now.items)), 'ask')))))];
    },

    timeline() {
      const from = -45;
      const span = 170;
      const at = (days) => Math.max(0, Math.min(100, ((days - from) / span) * 100));
      const box = h('div', 'rc-time');
      const months = h('div', 'rc-months');
      months.setAttribute('aria-hidden', 'true');
      [-28, 0, 31, 61, 92].forEach((days) => { const m = el('span', '', new Date(2027, 2, 1 + days).toLocaleDateString('en-CA', { month: 'short' })); m.style.left = `${at(days)}%`; months.append(m); });
      const lines = h('div', 'rc-now', el('span', '', 'Today'));
      lines.style.setProperty('--at', at(0) / 100);
      box.append(h('div', 'rc-axis', months), h('ul', '', ...[...PROJECTS].sort((a, b) => a.plan[3] - b.plan[3]).map((p) => {
        const bars = h('span', 'rc-bars');
        [['planning', 0, 1], ['making', 1, 2], ['testing', 2, 3]].forEach(([name, a, b]) => {
          const bar = el('i', `s-${name}`);
          bar.style.left = `${at(p.plan[a])}%`;
          bar.style.width = `${Math.max(0, at(p.plan[b]) - at(p.plan[a]))}%`;
          bars.append(bar);
        });
        if (isLate(p)) { const over = el('i', 's-late'); over.style.left = `${at(p.plan[1])}%`; over.style.width = `${at(0) - at(p.plan[1])}%`; bars.append(over); }
        const tick = el('b', 'rc-tick');
        tick.style.left = `${at(0)}%`;
        bars.append(tick);
        const row = key(button('', () => { openProject(p.id); update(null, p.place); }, 'rc-lane'), `lane-${p.id}`);
        row.setAttribute('aria-label', `${p.place}, ${stage(p).toLowerCase()}, opens ${date(p.plan[3], true)}${isLate(p) ? ', late' : ''}`);
        row.append(logo(p), h('span', 'rc-name', el('strong', '', p.place), el('small', '', isLate(p) ? `Late, opens ${date(p.plan[3])}` : `Opens ${date(p.plan[3])}`)), bars);
        return h('li', '', row);
      })), lines);
      return [el('h2', '', 'Timeline'), h('section', 'tile-in', box, h('ul', 'rc-key', ...['Planning', 'Making', 'Testing'].map((name) => h('li', '', el('i', `s-${name.toLowerCase()}`), name)), h('li', '', el('i', 's-late'), 'Should have started')))];
    },
  };

  function readiness(p) {
    const rows = Object.entries(GROUPS).map(([group, name]) => {
      const items = QUESTIONS.filter((q) => q.group === group);
      const known = items.filter((q) => isKnown(p, q)).length;
      const squares = h('div', 'rc-squares', ...items.map((q) => {
        const state = isKnown(p, q) ? 'known' : answer(p, q).value ? 'unclear' : 'missing';
        const b = key(button('', () => { picked = q.id; talk = null; update(`q-${q.id}`, `${q.ask} ${answer(p, q).value || 'No answer yet'}.`); reveal('#rc .rc-body .rc-right:last-child'); }, `sq ${state}${q.must && state !== 'known' ? ' must' : ''}`), `q-${q.id}`);
        b.setAttribute('aria-label', `${q.ask} ${{ known: answer(p, q).value, unclear: `Unclear: ${answer(p, q).value}`, missing: 'No answer yet' }[state]}`);
        b.setAttribute('aria-pressed', String(q.id === picked && !talk));
        b.title = q.ask;
        if (state === 'known') b.append(icon('check'));
        return b;
      }));
      return h('li', `g-${group}`, el('span', 'rc-group', name), squares, el('span', 'rc-count', `${known} of ${items.length}`));
    });
    return h('section', 'tile-in rc-map', el('h3', '', 'One square per answer'), h('ul', '', ...rows),
      h('ul', 'rc-key', h('li', '', el('i', 'k-known'), 'Answered'), h('li', '', el('i', 'k-unclear'), 'Unclear'), h('li', '', el('i', 'k-missing'), 'Missing'), h('li', '', el('i', 'k-must'), 'Needed first')));
  }

  // The same dates as the timeline, for one project.
  function plan(p) {
    const [from, , , to] = p.plan;
    const names = ['Planning', 'Making', 'Testing'];
    const bar = h('div', 'rc-plan', ...names.map((name, i) => { const part = el('i', `s-${name.toLowerCase()}`); part.style.flexGrow = Math.max(1, p.plan[i + 1] - p.plan[i]); return part; }));
    if (from <= 0 && to > 0) { const now = el('b'); now.style.left = `${(-from / (to - from)) * 100}%`; bar.append(now); }
    const steps = [...names, 'Open'].map((name, i) => h('li', stage(p) === name ? 'on' : '', el('strong', '', name), el('span', '', date(p.plan[i]))));
    return h('section', 'tile-in', el('h3', '', 'The plan'), bar, h('ol', 'rc-dates', ...steps));
  }

  function question(p) {
    const q = QUESTIONS.find((x) => x.id === picked);
    const now = answer(p, q);
    const who = whoFor(p, q);
    const theirs = gaps(p).filter((x) => whoFor(p, x) === who);
    const options = [...q.good.map((value) => ({ value })), { value: null, label: 'Not decided' }];
    const picks = h('div', 'rc-picks', ...options.map(({ value, label }, i) => {
      const on = isKnown(p, q) ? now.value === value : value === null;
      const b = key(button(label || value, () => {
        p.answers[q.id] = value ? { value } : {};
        update(`pick-${i}`, `${q.ask} ${value || 'Not decided'}. ${p.place} is ${score(p)} percent ready.`);
      }, ''), `pick-${i}`);
      b.setAttribute('aria-pressed', String(on));
      return b;
    }));
    picks.setAttribute('role', 'group');
    picks.setAttribute('aria-label', q.ask);
    const box = el('input');
    box.type = 'checkbox';
    box.checked = q.must;
    box.dataset.key = 'rule';
    box.addEventListener('change', () => { q.must = box.checked; update('rule', `${q.ask} ${q.must ? 'Needed before work starts' : 'Good to have'}. ${p.place} is ${score(p)} percent ready.`); });
    return h('section', `tile-in rc-next g-${q.group}`, el('p', 'rc-from', GROUPS[q.group]), el('h3', '', q.ask),
      h('div', 'rc-who', face(who), h('p', '', el('strong', '', `${who} can answer`), el('span', 'calm', now.proof || (now.unclear ? `Last answer: “${now.value}”` : now.value ? 'Answered' : 'No answer yet')))),
      picks, h('label', 'rc-rule', box, 'Needed before work starts'),
      h('div', 'rc-actions', theirs.length ? key(button(`Ask ${who}${theirs.length > 1 ? ` for ${theirs.length} answers` : ''}`, () => write(who, theirs.map((x) => ({ p, q: x })))), 'ask') : null));
  }

  function gate(p) {
    if (p.started) return h('section', 'tile-in rc-gate', h('div', 'rc-done', icon('check'), h('p', '', el('strong', '', 'Work has started'), p.reason ? el('span', 'calm', `With a gap. Reason: “${p.reason}”`) : null)));
    const begin = (reason) => { p.started = true; p.reason = reason; if (p.plan[1] > 0) p.plan[1] = 0; talk = null; update('switch', `Work has started on ${p.place}.`); };
    const need = blockers(p).length;
    if (!need) return h('section', 'tile-in rc-gate', h('p', '', 'Everything needed is agreed.'), key(button('Start the project', () => begin(null)), 'start'));
    const input = el('input');
    input.maxLength = 80;
    input.autocomplete = 'off';
    input.id = 'rc-reason';
    const label = h('label', '', 'Start anyway? Say why');
    label.htmlFor = 'rc-reason';
    const go = el('button', 'btn quiet', 'Start');
    go.type = 'submit';
    const form = h('form', '', label, h('div', 'ask-line', input, go));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input.value.trim()) { input.focus(); say('Enter a reason first.'); return; }
      begin(input.value.trim());
    });
    return h('section', 'tile-in rc-gate', form);
  }

  function render() {
    const open = owed().reduce((sum, x) => sum + x.items.length, 0);
    App.nav($('rc-nav'), [
      { id: 'today', label: 'Today', icon: 'home' },
      { id: 'project', label: 'Project', icon: 'today' },
      { id: 'owes', label: 'Who owes what', icon: 'owes', badge: open || null },
      { id: 'timeline', label: 'Timeline', icon: 'timeline' },
    ], view, openView);
    $('rc-projects').replaceChildren(...PROJECTS.map((p) => {
      const b = button('', () => { openProject(p.id); update(`side-${p.id}`, `${p.name}, ${p.place}`); }, '');
      key(b, `side-${p.id}`);
      b.append(el('i', `rc-dot t-${tone(score(p))}`), el('span', '', p.place), el('b', '', `${score(p)}%`));
      if (view === 'project' && p === project) b.setAttribute('aria-current', 'true');
      return h('li', '', b);
    }));
    $('rc-view').className = `app-view rc-${view}`;
    $('rc-view').replaceChildren(...VIEWS[view]());
  }

  render();
})();
