// Dot: a guide that flies to a control, circles it and waits for the visitor to act.
// Answers come from what the visitor taught first, then from the written guide. It never guesses.
// The climbing gym, its classes and its members are invented.
(() => {
  const { $, el, button, say } = Kit;
  const { h, icon, columns, count } = App;
  const stage = $('stage');
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const HOURS = [9, 12, 18, 19.5];
  const time = (t) => `${((Math.floor(t) + 11) % 12) + 1}:${t % 1 ? '30' : '00'} ${t < 12 ? 'AM' : 'PM'}`;
  const TODAY = 3;
  const classes = [
    { name: 'Beginner basics', day: 0, at: 18, kind: 'start', booked: 9, room: 12 }, { name: 'Kids’ wall', day: 1, at: 9, kind: 'kids', booked: 8, room: 10 },
    { name: 'Overhang practice', day: 1, at: 19.5, kind: 'skill', booked: 6, room: 8 }, { name: 'Lunch climb', day: 2, at: 12, kind: 'open', booked: 11, room: 20 },
    { name: 'Beginner basics', day: 3, at: 18, kind: 'start', booked: 12, room: 12 }, { name: 'Overhang practice', day: 3, at: 19.5, kind: 'skill', booked: 5, room: 8 },
    { name: 'Lunch climb', day: 4, at: 12, kind: 'open', booked: 7, room: 20 }, { name: 'Friday social', day: 4, at: 19.5, kind: 'open', booked: 18, room: 30 },
    { name: 'Kids’ wall', day: 5, at: 9, kind: 'kids', booked: 10, room: 10 }, { name: 'Lead climbing', day: 5, at: 12, kind: 'skill', booked: 4, room: 6 },
    { name: 'Family morning', day: 6, at: 9, kind: 'kids', booked: 14, room: 24 },
  ];
  const members = [
    { name: 'Jules Tremblay', plan: 'Monthly', last: 'Tuesday', face: 'f2', at: 18 }, { name: 'Mei Chen', plan: 'Monthly', last: 'February 12', face: 'f3', at: 18 },
    { name: 'Omar Farah', plan: 'Ten visits', last: 'Yesterday', face: 'f4', at: 19.5 }, { name: 'Sofia Reyes', plan: 'Yearly', last: 'Yesterday', face: 'f1' },
    { name: 'Anders Holm', plan: 'Monthly', last: 'Sunday', face: 'f6' }, { name: 'Ruth Osei', plan: 'Yearly', last: 'Monday', face: 'f5' },
  ];
  const first = (member) => member.name.split(' ')[0];
  const hours = LONG.map((day, i) => ({ day, open: i > 4 ? 8 : 7, close: i > 4 ? 20 : 22 }));
  const VIEW_NAMES = { today: 'Today', classes: 'Classes', members: 'Members', gym: 'The gym' };
  const VIEW_ICONS = { today: 'home', classes: 'date', members: 'crew', gym: 'gear' };
  const UNKNOWN = 'I don’t know that one, so I won’t guess. You can teach me.';
  let view = App.recall('view', ['today', 'classes', 'members', 'gym'], 'today');
  let formOpen = false;
  let editHours = false;
  let steps = [];
  let step = 0;
  let target = null;
  let taught = [];
  let lesson = null;

  // `until` is the event on the target that moves the guide to its next step.
  const GUIDE = [
    {
      q: 'How do I add a class?',
      fits: (t) => /\bclass/.test(t) && /\b(add|new|creat|make|publish|schedul|start)/.test(t),
      steps: [
        { find: '[data-view="classes"]', text: 'Classes live here. Click it.', until: 'click', skip: () => view === 'classes' },
        { find: '#new-class', text: 'Now click New class.', until: 'click' },
        { find: '#class-name', text: 'Give it a name, then press Tab.', until: 'change' },
        { find: '#publish', text: 'Members will see this right away, so check the name first. Then publish.', until: 'click' },
        { find: '.gc.new', text: 'Done. You added a class yourself.' },
      ],
    },
    {
      q: 'How do I pause Mei’s payments?',
      fits: (t) => /\b(freez|paus|hold|stop|injur)/.test(t) && /\b(member|pay|mei|jules|omar|account)/.test(t),
      steps: [
        { find: '[data-view="members"]', text: 'Memberships are under Members. Click it.', until: 'click', skip: () => view === 'members' },
        { find: '[data-member="Mei"]', text: 'This stops the payments, so check it’s the right person. Then click Pause.', until: 'click', skip: () => members[1].paused },
        { find: '[data-member="Mei"]', text: 'Mei is paused. The same button starts her payments again.' },
      ],
    },
    {
      q: 'Which class is full tonight?',
      fits: (t) => /\b(who|list|book|attend|full|which)/.test(t) && /\b(tonight|today|coming|book|class|evening|full)/.test(t),
      steps: [
        { find: '[data-view="today"]', text: 'Tonight is under Today. Click it.', until: 'click', skip: () => view === 'today' },
        { find: '#tonight', text: 'This one. All 12 places are taken.' },
      ],
    },
    {
      q: 'Can you do it for me?',
      fits: (t) => /\b(for me|do it|yourself|automatic)/.test(t),
      steps: [{ text: 'I point and you click. You’ll know how next time, and nothing happens by surprise.' }],
    },
  ];
  // Dot has no answer for this one: it says so and offers to learn.
  const NO_ANSWER = 'How do I change hours?';

  /* ---------- the gym’s own app ---------- */

  const seats = (c) => { const bar = el('i'); bar.style.width = `${(c.booked / c.room) * 100}%`; return h('span', `track-bar${c.booked === c.room ? ' full' : ''}`, bar); };

  const PAGES = {
    today() {
      const tonight = classes.filter((c) => c.day === TODAY).sort((a, b) => a.at - b.at);
      const here = members.filter((m) => m.at);
      const visits = [6, 9, 7, 5, 12, 15, 9, 6, 11, 21, 34, 38, 29, 14];
      return [h('div', 'g-top', h('div', '', el('p', 'calm', 'Thursday, March 4'), el('h2', '', 'Two classes tonight'))),
        h('div', 'g-cards', ...tonight.map((c, i) => { const card = h('section', `tile-in g-next k-${c.kind}`, h('div', 'tile-top', el('p', '', time(c.at)), c.booked === c.room ? el('span', 'tag bad', 'Full') : null), el('h3', '', c.name), el('p', 'calm', `${c.booked} of ${c.room} places taken`), seats(c)); if (i === 0) card.id = 'tonight'; return card; }),
          h('section', 'tile-in', el('h3', '', 'Busiest around 6 PM'), columns(visits, 'cols g-visits', 11), h('p', 'g-axis', el('span', '', '7 AM'), el('span', '', '10 PM')))),
        h('section', 'tile-in', el('h3', '', 'Booked for tonight'), h('ul', 'g-people', ...here.map((m) => {
          const b = button(m.in ? 'Checked in' : 'Check in', () => { m.in = !m.in; draw(`[data-check="${first(m)}"]`); say(`${first(m)} is ${m.in ? 'checked in' : 'not checked in'}.`); }, `btn ${m.in ? '' : 'quiet'}`);
          b.dataset.check = first(m);
          b.setAttribute('aria-label', `${b.textContent}: ${m.name}`);
          return h('li', '', el('i', `face ${m.face}`, first(m)[0]), h('span', '', el('strong', '', m.name), el('small', '', `${classes.find((c) => c.day === TODAY && c.at === m.at).name}, ${time(m.at)}`)), b);
        })))];
    },

    classes() {
      const grid = h('div', 'g-week', el('span', ''), ...DAYS.map((d, i) => el('strong', i === TODAY ? 'on' : '', d)));
      HOURS.forEach((at) => {
        grid.append(el('span', 'g-at', time(at)));
        DAYS.forEach((d, day) => {
          const c = classes.find((x) => x.day === day && x.at === at);
          grid.append(c ? h('div', `gc k-${c.kind}${c.fresh ? ' new' : ''}`, el('b', '', c.name), el('small', '', `${DAYS[day]} ${time(at)}`), el('span', '', c.booked === c.room ? 'Full' : `${c.booked} of ${c.room}`)) : el('div', 'g-none'));
        });
      });
      const add = button('', () => { formOpen = true; draw('#class-name'); });
      add.append(icon('plus'), 'New class');
      add.id = 'new-class';
      let form = null;
      if (formOpen) {
        const input = el('input');
        Object.assign(input, { id: 'class-name', maxLength: 22, autocomplete: 'off', placeholder: 'Class name' });
        input.setAttribute('aria-label', 'Class name');
        const publish = button('Publish', () => {
          classes.forEach((c) => { delete c.fresh; });
          // Evenings first, then any other gap in the week.
          const free = [...HOURS].reverse().flatMap((at) => [4, 2, 0, 6, 5, 1, 3].map((day) => [day, at])).sort((a, b) => (a[1] === 18 ? 0 : 1) - (b[1] === 18 ? 0 : 1)).find(([day, at]) => !classes.some((c) => c.day === day && c.at === at));
          if (free) classes.push({ name: input.value.trim() || 'New class', day: free[0], at: free[1], kind: 'start', booked: 0, room: 12, fresh: true });
          formOpen = false;
          draw('#new-class');
        });
        publish.id = 'publish';
        form = h('div', 'tile-in g-form', input, el('p', 'calm', 'Goes in the next free slot, for 12 people.'), publish);
      }
      return [h('div', 'g-top', el('h2', '', 'This week'), formOpen ? null : add), form, h('div', 'tile-in g-week-box', grid)];
    },

    members() {
      return [h('div', 'g-top', h('div', '', el('h2', '', 'Members'))), h('section', 'tile-in', h('ul', 'g-people table', ...members.map((m) => {
        const b = button(m.paused ? 'Start again' : 'Pause', () => { m.paused = !m.paused; draw(`[data-member="${first(m)}"]`); say(`${first(m)}’s membership is ${m.paused ? 'paused' : 'running'}.`); }, 'btn quiet');
        b.dataset.member = first(m);
        b.setAttribute('aria-label', `${b.textContent} ${first(m)}’s membership`);
        return h('li', m.paused ? 'off' : '', el('i', `face ${m.face}`, first(m)[0]), h('span', '', el('strong', '', m.name), el('small', '', `${m.plan}, last here ${m.last.toLowerCase() === m.last || /\d/.test(m.last) ? m.last : m.last === 'Yesterday' ? 'yesterday' : `on ${m.last}`}`)), m.paused ? el('span', 'tag warn', 'Paused') : null, b);
      })))];
    },

    gym() {
      const rows = h('ul', 'g-hours', ...hours.map((row) => {
        const span = el('i');
        span.style.left = `${((row.open - 6) / 18) * 100}%`;
        span.style.width = `${((row.close - row.open) / 18) * 100}%`;
        const later = editHours ? h('span', 'g-step', ...[['Earlier', -1], ['Later', 1]].map(([label, by]) => { const b = button(by < 0 ? '−' : '+', () => { row.close = Math.max(12, Math.min(24, row.close + by)); draw(`[data-hour="${row.day}${by}"]`); say(`${row.day} closes at ${time(row.close)}.`); }, ''); b.dataset.hour = `${row.day}${by}`; b.setAttribute('aria-label', `Close ${label.toLowerCase()} on ${row.day}`); return b; })) : null;
        return h('li', '', el('strong', '', row.day), h('span', 'g-span', span), el('span', 'g-time', `${time(row.open).replace(':00', '')} to ${row.close === 24 ? 'midnight' : time(row.close).replace(':00', '')}`), later);
      }));
      const b = button(editHours ? 'Done' : 'Change hours', () => { editHours = !editHours; draw('#hours'); }, 'btn quiet');
      b.id = 'hours';
      return [h('div', 'g-top', el('h2', '', 'The gym')), h('section', 'tile-in', h('div', 'row-top', el('h3', '', 'Opening hours'), b), rows)];
    },
  };

  function draw(focus) {
    stage.querySelectorAll('[data-view]').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('view').replaceChildren(...PAGES[view]().filter(Boolean));
    if (focus) $('view').querySelector(focus)?.focus({ preventScroll: true });
    // The control may have been drawn again, so point at the new one.
    if (target && !target.isConnected) target = target.dataset.find ? stage.querySelector(target.dataset.find) : null;
    place();
  }

  /* ---------- pointing ---------- */

  function place() {
    const area = stage.getBoundingClientRect();
    const dot = $('dot');
    const ringBox = $('ring');
    const bubble = $('bubble');
    const dock = $('dock').getBoundingClientRect();
    const floor = dock.top - area.top;
    let x = Math.min(dock.right - area.left - 62, area.width - 70);
    let y = floor - 66;
    ringBox.hidden = !target;
    if (target) {
      const box = target.getBoundingClientRect();
      const left = box.left - area.left;
      const top = box.top - area.top;
      Object.assign(ringBox.style, { left: `${left - 7}px`, top: `${top - 7}px`, width: `${box.width + 14}px`, height: `${box.height + 14}px` });
      x = Math.max(8, Math.min(left + Math.min(box.width, 220) + 8, area.width - 56));
      y = Math.min(top + Math.min(box.height, 90) + 6, floor - 52);
    }
    dot.style.transform = `translate(${x}px, ${y}px)`;
    const width = Math.min(290, area.width - 24);
    bubble.style.width = `${width}px`;
    const roomRight = target && x + 54 + width < area.width;
    const bubbleX = roomRight ? x + 52 : Math.max(12, Math.min(x - width + 36, area.width - width - 12));
    const below = roomRight ? y + 6 : y + 52;
    const bubbleY = target && below + bubble.offsetHeight < floor - 8 ? below : Math.max(8, y - bubble.offsetHeight - 8);
    bubble.style.transform = `translate(${bubbleX}px, ${bubbleY}px)`;
  }

  function tell(text, at, of) {
    $('bubble').replaceChildren(el('span', '', text));
    if (of > 1) $('bubble').append(h('span', 'g-dots', ...Array.from({ length: of }, (_, i) => el('i', i <= at ? 'on' : ''))));
    say(text);
    place();
  }

  function show() {
    while (steps[step]?.skip?.()) step += 1;
    const now = steps[step];
    if (!now) return;
    target = now.find ? stage.querySelector(now.find) : null;
    if (target) target.dataset.find = now.find;
    tell(now.text, step, steps.length);
    if (now.until && target) {
      target.addEventListener(now.until, () => {
        // Ignore a leftover listener from a question the visitor has since replaced.
        if (steps[step] !== now) return;
        step += 1;
        setTimeout(show, 0);
      }, { once: true });
    }
  }

  stage.querySelectorAll('[data-view]').forEach((b) => {
    b.prepend(icon(VIEW_ICONS[b.dataset.view]));
    b.addEventListener('click', () => {
      const guiding = target;
      view = b.dataset.view;
      App.remember('view', view);
      formOpen = false;
      draw();
      // If the visitor wanders off mid-tour, stop pointing at something that has gone.
      if (guiding && guiding !== b && (!target || !target.isConnected)) { target = null; steps = []; tell('You moved on, so I stopped. Ask me again any time.'); }
    });
  });

  /* ---------- asking ---------- */

  const SMALL_WORDS = new Set(['the', 'how', 'can', 'you', 'what', 'where', 'why', 'who', 'does', 'did', 'was', 'are', 'for', 'and', 'our', 'your', 'from', 'with', 'there']);
  const keyWords = (text) => (text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => w.length > 2 && !SMALL_WORDS.has(w)).map((w) => w.replace(/(ing|es|s)$/, ''));

  function lookUp(question) {
    const asked = keyWords(question);
    const known = taught.find((item) => {
      const words = keyWords(item.q);
      const shared = words.filter((w) => asked.includes(w)).length;
      return item.q.toLowerCase() === question.toLowerCase() || (words.length > 0 && shared >= Math.ceil(words.length / 2));
    });
    if (known) {
      return [
        { find: `[data-view="${known.view}"]`, text: `It’s under ${VIEW_NAMES[known.view]}. Click it.`, until: 'click', skip: () => view === known.view },
        { find: known.find, text: known.say },
      ];
    }
    return GUIDE.find((item) => item.fits(question.toLowerCase()))?.steps || null;
  }

  function ask(question) {
    endLesson();
    formOpen = false;
    target = null;
    draw();
    step = 0;
    const found = lookUp(question);
    if (found) { steps = found; show(); return; }
    steps = [];
    tell(UNKNOWN);
    lesson = { q: question };
    $('ask-box').hidden = true;
    $('teach').hidden = false;
    $('teach-title').textContent = question;
    $('teach-say').value = '';
    place();
  }

  /* ---------- teaching: say the answer, then click the thing Dot should point at ---------- */

  function endLesson() {
    lesson = null;
    stage.classList.remove('picking');
    $('teach').hidden = true;
    $('ask-box').hidden = false;
    $('teach-go').disabled = false;
    $('teach-go').textContent = 'Pick what to point at';
  }

  function selectorFor(node) {
    if (node.dataset.member) return `[data-member="${node.dataset.member}"]`;
    if (node.dataset.check) return `[data-check="${node.dataset.check}"]`;
    return node.id ? `#${node.id}` : null;
  }

  $('teach').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!$('teach-say').value.trim()) { $('teach-say').focus(); return; }
    lesson.say = $('teach-say').value.trim();
    stage.classList.add('picking');
    $('teach-go').textContent = 'Waiting for your click';
    $('teach-go').disabled = true;
    target = null;
    tell('Show me. Open the right page, then click what I should point at.');
    stage.scrollIntoView({ block: 'nearest' });
  });

  stage.addEventListener('click', (event) => {
    if (!lesson?.say || event.target.closest('.g-dock')) return;
    const node = event.target.closest('button, #tonight');
    // Menu items keep working, so the visitor can reach another page first.
    if (!node || node.dataset.view) return;
    const find = selectorFor(node);
    if (!find) return;
    event.preventDefault();
    event.stopPropagation();
    const item = { q: lesson.q, say: lesson.say, find, view };
    taught = [item, ...taught.filter((x) => x.q !== item.q)];
    endLesson();
    renderAsks();
    target = null;
    tell('Got it. Ask me that again.');
    $('asks').querySelector('.mine')?.focus({ preventScroll: true });
  }, true);

  $('teach-cancel').addEventListener('click', () => { endLesson(); tell('No problem. Ask me something else.'); $('ask-text').focus(); });

  $('ask-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const question = $('ask-text').value.trim();
    if (!question) { $('ask-text').focus(); return; }
    ask(question);
  });

  function renderAsks() {
    const mine = taught.map((item) => item.q);
    const all = [...GUIDE.map((item) => item.q), ...(mine.includes(NO_ANSWER) ? [] : [NO_ANSWER])];
    $('asks').replaceChildren(...mine.map((q) => { const b = button('', () => ask(q), 'mine'); b.append(icon('check'), q); b.setAttribute('aria-label', `${q} You taught this.`); return b; }), ...all.map((q) => button(q, () => ask(q), '')));
  }

  renderAsks();
  $('ask-go').append(icon('send'));
  draw();
  tell('Hi, I’m Dot. Ask me how something works here.');
  $('live').textContent = '';
  document.fonts.ready.then(place);
  new ResizeObserver(place).observe(stage);
})();
