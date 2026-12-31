// Desktop Assistant: a small stingray on a pretend desktop with its own Mail, Calendar and Notes.
// It shows where to click, does a job while you watch, works in the background, and stops when you touch anything.
// Every job is written out here. There is no model behind it, and an unknown question gets "I don't know".
(() => {
  const { $, el, button, say } = Kit;
  const { h, icon, still, ring, count } = App;
  const stage = $('as');
  const DAYS = { tue: 'Tue 12', wed: 'Wed 13', thu: 'Thu 14' };
  const PEOPLE = { priya: 'Priya Shah', dana: 'Dana Reyes', sam: 'Sam Ortiz' };
  const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
  const clock = (hour) => `${hour > 12 ? hour - 12 : hour} ${hour < 12 ? 'AM' : 'PM'}`;
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const at = (node, name) => { node.dataset.at = name; return node; };
  const find = (name) => stage.querySelector(`[data-at="${name}"]`);

  const fresh = () => ({
    mails: [
      { id: 'priya', from: 'Priya Shah', subject: 'Design review', text: 'See you at 2. I’ll bring the new sketches.' },
      { id: 'deals', from: 'Daily Deals', subject: '40% off garden chairs', text: 'Only until midnight.', news: true },
      { id: 'dana', from: 'Dana Reyes', subject: 'December invoice', text: 'The invoice is attached. It’s due on the 20th.' },
      { id: 'digest', from: 'Weekly Digest', subject: '12 stories you missed', text: 'Your Tuesday reading list is here.', news: true },
      { id: 'sam', from: 'Sam Ortiz', subject: 'Lunch on Thursday', text: 'The noodle place at 12?' },
      { id: 'shoes', from: 'Shoe Club', subject: 'New arrivals', text: 'Fresh pairs for spring.', news: true },
    ],
    open: 'priya', picked: new Set(), draft: null, note: '',
    events: [
      { id: 'team', name: 'Team meeting', day: 'tue', hour: 9, people: ['dana', 'sam'] },
      { id: 'budget', name: 'Budget', day: 'tue', hour: 11, people: ['dana'] },
      { id: 'review', name: 'Design review', day: 'tue', hour: 14, people: ['priya'] },
      { id: 'interview', name: 'Interview', day: 'wed', hour: 10, people: ['sam'] },
      { id: 'supplier', name: 'Supplier call', day: 'wed', hour: 14, people: ['dana'] },
      { id: 'lunch', name: 'Lunch', day: 'thu', hour: 12, people: ['sam'] },
    ],
    card: null, adding: false,
  });
  let S = fresh();

  // ——— The three apps. They work by hand too. ———
  function front(app) {
    ['mail', 'calendar', 'notes'].forEach((id) => {
      $(`w-${id}`).classList.toggle('front', id === app);
      find(`tab-${id}`).setAttribute('aria-pressed', String(id === app));
    });
    $('as-app').textContent = { mail: 'Mail', calendar: 'Calendar', notes: 'Notes' }[app];
  }
  // Redraws one app and keeps the keyboard where it was.
  function redraw(app) {
    const held = document.activeElement?.dataset?.at;
    if (app === 'mail') mail(); else calendar();
    if (held && document.activeElement === document.body) find(held)?.focus({ preventScroll: true });
  }

  function mail() {
    const tools = h('div', 'as-tools',
      at(button('New message', () => { S.draft = { to: '', subject: '', text: '' }; S.note = ''; redraw('mail'); find('to').focus({ preventScroll: true }); }, 'as-btn'), 'new'),
      at(button(S.picked.size ? `Delete ${S.picked.size}` : 'Delete', () => {
        const gone = S.picked.size;
        S.mails = S.mails.filter((m) => !S.picked.has(m.id));
        S.picked.clear();
        if (!S.mails.some((m) => m.id === S.open)) S.open = S.mails[0]?.id;
        S.note = `${count(gone, 'email')} deleted`;
        redraw('mail');
        say(S.note);
      }, 'as-btn quiet'), 'delete'));
    tools.lastChild.disabled = !S.picked.size;
    if (S.note) tools.append(h('span', 'as-note', icon('check'), S.note));
    const rows = S.mails.map((m) => {
      const tick = at(el('input'), `pick-${m.id}`);
      Object.assign(tick, { type: 'checkbox', checked: S.picked.has(m.id) });
      tick.setAttribute('aria-label', `Select ${m.subject} from ${m.from}`);
      tick.addEventListener('change', () => { S.picked[tick.checked ? 'add' : 'delete'](m.id); redraw('mail'); });
      const open = at(button('', () => { S.open = m.id; S.draft = null; redraw('mail'); }, ''), `mail-${m.id}`);
      open.append(el('strong', '', m.from), el('span', '', m.subject));
      if (S.open === m.id && !S.draft) open.setAttribute('aria-current', 'true');
      return h('li', S.picked.has(m.id) ? 'on' : '', h('label', '', tick), open);
    });
    const m = S.mails.find((x) => x.id === S.open);
    $('mail').replaceChildren(tools, h('div', 'as-mail', h('ul', 'as-list', ...rows), h('div', 'as-read', S.draft ? draft() : m ? letter(m) : el('p', 'soft', 'No emails left.'))));
  }
  function letter(m) {
    const reply = () => { S.draft = { to: m.from, subject: `Re: ${m.subject}`, text: '' }; S.note = ''; redraw('mail'); find('text').focus({ preventScroll: true }); };
    return h('article', 'as-letter', el('h4', '', m.subject), el('p', 'soft', m.from), el('p', '', m.text), at(button('Reply', reply, 'as-btn quiet'), 'reply'));
  }
  function draft() {
    const field = (name, label, long) => {
      const input = at(el(long ? 'textarea' : 'input'), name);
      Object.assign(input, { value: S.draft[name], maxLength: 240, autocomplete: 'off', placeholder: label });
      if (long) input.rows = 5;
      input.setAttribute('aria-label', label);
      input.addEventListener('input', () => { S.draft[name] = input.value; });
      return input;
    };
    const form = h('form', 'as-draft', field('to', 'To'), field('subject', 'Subject'), field('text', 'Message', true),
      h('div', 'as-row', at(button('Send', send, 'as-btn'), 'send'), at(button('Discard', () => { S.draft = null; redraw('mail'); }, 'as-btn quiet'), 'discard')));
    form.addEventListener('submit', (event) => { event.preventDefault(); send(); });
    return form;
  }
  function send() {
    if (!S.draft.to.trim()) { find('to').focus(); say('Add who it goes to'); return; }
    S.note = `Sent to ${S.draft.to.trim()}`;
    S.draft = null;
    redraw('mail');
    say(S.note);
  }

  const taken = (day, hour, id) => S.events.find((e) => e.day === day && e.hour === hour && e.id !== id);
  function calendar() {
    const slot = (day, hour) => {
      const e = S.events.find((x) => x.day === day && x.hour === hour);
      if (!e) return el('span', 'as-slot');
      const open = () => { S.card = { ...e, people: [...e.people] }; S.adding = false; redraw('calendar'); find(`day-${day}`).focus({ preventScroll: true }); };
      const b = at(button('', open, `as-event e-${e.id} ${S.card?.id === e.id ? 'on' : ''}`), `ev-${e.id}`);
      b.append(el('strong', '', e.name));
      b.setAttribute('aria-label', `${e.name}, ${DAYS[day]}, ${clock(hour)}`);
      return b;
    };
    $('calendar').replaceChildren(h('div', 'as-week', h('div', 'as-hours', el('span'), ...HOURS.map((x) => el('span', '', clock(x)))),
      ...Object.entries(DAYS).map(([day, label]) => h('div', `as-day ${day === 'tue' ? 'now' : ''}`, el('h4', '', label), ...HOURS.map((hour) => slot(day, hour))))), ...(S.card ? [card()] : []));
  }
  function card() {
    const c = S.card;
    const clash = taken(c.day, c.hour, c.id);
    const day = (id) => {
      const b = at(button(DAYS[id], () => { c.day = id; redraw('calendar'); }, ''), `day-${id}`);
      b.setAttribute('aria-pressed', String(c.day === id));
      return b;
    };
    const hour = (n) => {
      const other = taken(c.day, n, c.id);
      const b = at(button(clock(n), () => { c.hour = n; redraw('calendar'); }, ''), `hour-${n}`);
      b.setAttribute('aria-pressed', String(c.hour === n && !other));
      b.disabled = Boolean(other);
      if (other) b.setAttribute('aria-label', `${clock(n)}, taken by ${other.name}`);
      return b;
    };
    const left = Object.keys(PEOPLE).filter((id) => !c.people.includes(id));
    const save = at(button('Save', () => {
      S.events = S.events.map((e) => (e.id === c.id ? c : e));
      S.card = null;
      redraw('calendar');
      say(`${c.name} saved, ${DAYS[c.day]} at ${clock(c.hour)}`);
    }, 'as-btn'), 'save');
    save.disabled = Boolean(clash);
    return h('section', 'as-card', el('h4', '', c.name),
      h('div', 'as-picks', day('tue'), day('wed'), day('thu')), h('div', 'as-picks four', ...HOURS.map(hour)),
      clash ? el('p', 'as-clash', `${clock(c.hour)} is taken by ${clash.name}.`) : null,
      h('p', 'as-people', ...c.people.map((id) => el('span', '', PEOPLE[id])), left.length && !S.adding ? at(button('Add people', () => { S.adding = true; redraw('calendar'); }, 'as-link'), 'add') : null),
      S.adding ? h('div', 'as-people', ...left.map((id) => at(button(PEOPLE[id], () => { c.people.push(id); S.adding = false; redraw('calendar'); }, 'as-btn quiet'), `add-${id}`))) : null,
      h('div', 'as-row', save, at(button('Cancel', () => { S.card = null; redraw('calendar'); }, 'as-btn quiet'), 'cancel')));
  }

  // ——— The stingray: follows the pointer, or flies to a control on a curve ———
  const fish = { x: 0, y: 0, turn: -32 };
  let spot = null; // the control it points at
  let words = ''; // what it says beside it
  let flight = null;
  let mouse = null;
  let watching = false; // the desktop is on screen
  const inStage = (node) => {
    const a = stage.getBoundingClientRect();
    const b = node.getBoundingClientRect();
    return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
  };
  function goal() {
    const target = spot && find(spot);
    if (target) { const b = inStage(target); return { x: b.x + Math.min(b.w + 4, 200), y: b.y + Math.min(b.h + 12, 50) }; }
    if (mouse && !busy) return { x: mouse.x + 24, y: mouse.y + 22 };
    const b = inStage($('as-form'));
    return { x: b.x + 25, y: b.y + b.h / 2 };
  }
  function move(now, to) {
    if (!flight) {
      const pull = still.matches ? 1 : 0.17;
      fish.x += (to.x - fish.x) * pull;
      fish.y += (to.y - fish.y) * pull;
      return;
    }
    const p = Math.min(1, (now - flight.start) / flight.long);
    const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    const { from } = flight;
    const bend = Math.min(130, Math.hypot(to.x - from.x, to.y - from.y) * 0.3);
    const curve = (a, b, c) => (1 - e) ** 2 * a + 2 * (1 - e) * e * b + e ** 2 * c;
    fish.x = curve(from.x, (from.x + to.x) / 2, to.x);
    fish.y = curve(from.y, (from.y + to.y) / 2 - bend, to.y);
    if (p === 1) { const { done } = flight; flight = null; done(); }
  }
  function frame(now) {
    const before = { ...fish };
    move(now, goal());
    const dx = fish.x - before.x;
    const dy = fish.y - before.y;
    const want = Math.hypot(dx, dy) > 1.4 && !still.matches ? Math.atan2(dy, dx) * 180 / Math.PI + 90 : -32;
    fish.turn += (((want - fish.turn) % 360 + 540) % 360 - 180) * (still.matches ? 1 : 0.16);
    $('as-ray').style.transform = `translate(${fish.x}px, ${fish.y}px) rotate(${fish.turn}deg)`;
    const target = spot && !flight && find(spot);
    $('as-ring').hidden = !target;
    $('as-bubble').hidden = !target || !words;
    if (target) {
      const b = inStage(target);
      Object.assign($('as-ring').style, { left: `${b.x - 5}px`, top: `${b.y - 5}px`, width: `${b.w + 10}px`, height: `${b.h + 10}px` });
    }
    if (target && words) {
      const bubble = $('as-bubble');
      if (bubble.textContent !== words) bubble.textContent = words;
      const wide = bubble.offsetWidth;
      const right = fish.x + 26 + wide < stage.clientWidth - 8;
      bubble.style.transform = `translate(${right ? fish.x + 26 : Math.max(8, fish.x - wide - 24)}px, ${Math.min(fish.y + 14, stage.clientHeight - bubble.offsetHeight - 8)}px)`;
    }
    if (watching) requestAnimationFrame(frame);
  }
  new IntersectionObserver(([entry]) => {
    const was = watching;
    watching = entry.isIntersecting;
    if (watching && !was) requestAnimationFrame(frame);
  }).observe(stage);
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const a = stage.getBoundingClientRect();
    mouse = { x: event.clientX - a.left, y: event.clientY - a.top };
  });
  stage.addEventListener('pointerleave', () => { mouse = null; });

  function fly(name, text = '') {
    spot = name;
    words = text;
    if (text) speak(text);
    find(name)?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    if (still.matches || !watching) return Promise.resolve();
    const to = goal();
    return new Promise((done) => {
      flight?.done();
      flight = { from: { x: fish.x, y: fish.y }, start: performance.now(), long: Math.min(950, 480 + Math.hypot(to.x - fish.x, to.y - fish.y) * 0.5), done };
    });
  }

  // ——— What it says ———
  let aloud = false;
  function speak(text) {
    say(text);
    if (!aloud) return;
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
  // The black panel above the box: some words, then buttons.
  function tell(text, buttons = [], extra = null) {
    const panel = $('as-panel');
    panel.hidden = !text;
    panel.className = 'as-panel';
    if (!text) return;
    const row = buttons.length ? h('div', 'as-row', ...buttons.map(([label, act, kind]) => button(label, act, `as-pill ${kind || ''}`))) : null;
    panel.replaceChildren(...[el('p', '', text), extra, row].filter(Boolean));
    speak(text);
  }

  // ——— Doing a job. `run` changes the moment someone takes over, and every step checks it. ———
  const STOP = Symbol('stop');
  const NO = Symbol('no');
  const LOST = Symbol('lost');
  let run = 0;
  let busy = null;
  let answer = null;
  function hands(me) {
    const check = () => { if (me !== run) throw STOP; };
    const pause = async (ms) => { await wait(still.matches ? 40 : ms); check(); };
    const need = (name) => { const node = find(name); if (!node) throw LOST; return node; };
    const reach = async (name, text) => {
      check();
      need(name);
      await fly(name, text);
      await pause(text ? 1300 : 260);
      need(name);
    };
    const write = (name, text) => { const field = need(name); field.value = text; field.dispatchEvent(new Event('input')); };
    return {
      reach,
      open: async (app) => { front(app); await pause(300); },
      press: async (name, text) => {
        await reach(name, text);
        $('as-ring').classList.remove('tap');
        void $('as-ring').offsetWidth; // restarts the tap animation
        $('as-ring').classList.add('tap');
        need(name).click();
        await pause(420);
      },
      type: async (name, text) => {
        await reach(name);
        for (let i = 1; !still.matches && i < text.length; i += 1) { write(name, text.slice(0, i)); await pause(16); }
        write(name, text);
      },
      ask: async (title, note, yes) => {
        const said = await new Promise((done) => {
          answer = done;
          tell(title, [['Stop', () => done(false)], [yes, () => done(true), 'hot']], el('p', 'as-warn', note));
          $('as-panel').classList.add('risky');
          $('as-panel').querySelector('.hot').focus({ preventScroll: true });
        });
        answer = null;
        check();
        if (!said) throw NO;
        progress();
      },
    };
  }
  function progress() {
    const { job, step } = busy;
    tell(job.plan[step], [['Stop', takeOver]], h('div', 'as-steps', ...job.plan.map((_, i) => el('i', i < step ? 'done' : i === step ? 'on' : ''))));
  }
  async function go(job, from = 0) {
    quiet();
    const me = run;
    const hand = hands(me);
    stage.classList.add('working');
    try {
      for (let i = from; i < job.steps.length; i += 1) {
        busy = { job, step: i };
        progress();
        await job.steps[i](hand);
      }
      busy = null;
      spot = null;
      tell(job.end);
    } catch (why) {
      if (why === STOP) return;
      busy = null;
      spot = null;
      if (why === NO) tell(job.no);
      else if (why === LOST) tell('The screen changed, so I stopped.', [['Start again', () => ask(job.q)]]);
      else throw why;
    } finally {
      if (me === run) stage.classList.remove('working');
    }
  }
  function takeOver() {
    if (!busy) return;
    const { job, step } = busy;
    quiet();
    tell(`You took over, so I stopped at step ${step + 1} of ${job.steps.length}.`, [['Carry on', () => go(job, step), 'hot'], ['Leave it', () => tell('Okay. It’s yours.')]]);
  }
  // Clears whatever it was doing before something new starts.
  function quiet() {
    run += 1;
    answer?.(false);
    answer = null; busy = null; spot = null; words = ''; guide = null; lesson = null;
    stage.classList.remove('working', 'seeing', 'picking');
    $('as-result').hidden = true;
  }

  const review = () => S.events.find((e) => e.id === 'review');
  const MOVE = {
    q: 'Move my 2 PM to tomorrow and tell Priya',
    plan: ['Open the 2 PM meeting', 'Move it to tomorrow', 'Save it', 'Write to Priya', 'Send it, after you say yes'],
    ready: () => (review().day === 'tue' && review().hour === 14 ? '' : 'Your 2 PM is already moved. Press Start over to see it again.'),
    steps: [
      async (hand) => { await hand.open('calendar'); await hand.press('ev-review'); },
      async (hand) => { await hand.press('day-wed'); await hand.press('hour-15', '2 PM is taken tomorrow, so I’ll use 3.'); },
      async (hand) => { await hand.press('save'); },
      async (hand) => {
        await hand.open('mail');
        await hand.press('new');
        await hand.type('to', 'Priya Shah');
        await hand.type('subject', 'Design review, new time');
        await hand.type('text', 'Hi Priya, can we do the design review tomorrow at 3 PM instead of today at 2? Thanks, Alex');
      },
      async (hand) => { await hand.reach('send'); await hand.ask('Send this to Priya Shah?', 'You can’t unsend an email.', 'Send it'); await hand.press('send'); },
    ],
    end: 'Done. The review is tomorrow at 3 PM, and Priya knows.',
    no: 'Okay, I didn’t send it. The draft is still there.',
  };
  const news = () => S.mails.filter((m) => m.news);
  const CLEAN = {
    q: 'Delete the newsletters',
    plan: ['Find the newsletters', 'Delete them, after you say yes'],
    ready: () => (news().length ? '' : 'There are no newsletters left.'),
    steps: [
      async (hand) => { await hand.open('mail'); for (const m of news()) if (!S.picked.has(m.id)) await hand.press(`pick-${m.id}`); },
      async (hand) => { await hand.reach('delete'); await hand.ask(`Delete ${count(S.picked.size, 'email')}?`, 'You can’t get them back.', 'Delete'); await hand.press('delete'); },
    ],
    end: 'Done. The newsletters are gone.',
    no: 'Okay, I kept them. They’re still ticked.',
  };
  function plan(job) {
    quiet();
    const why = job.ready();
    if (why) { tell(why); return; }
    Object.assign(S, { card: null, draft: null, note: '' });
    S.picked.clear();
    mail();
    calendar();
    tell('Here’s my plan.', [['Do it', () => go(job), 'hot'], ['Not now', () => tell('Okay.')]], h('ol', 'as-plan', ...job.plan.map((x) => el('li', '', x))));
    $('as-panel').querySelector('.hot').focus({ preventScroll: true });
  }

  // ——— Showing where to click. It waits for you, with no timer. ———
  let guide = null;
  const ADD = {
    q: 'How do I add someone to a meeting?', app: 'calendar', end: 'That’s it. They’re on the meeting now.',
    steps: [['ev-review', 'Click the meeting.'], ['add', 'Click Add people.'], ['add-dana', 'Pick who to add.'], ['save', 'Click Save.']],
  };
  function lead(how) {
    quiet();
    Object.assign(S, { card: null, adding: false });
    review().people = ['priya'];
    calendar();
    front(how.app);
    guide = { how, step: 0 };
    tell('');
    point();
  }
  function point() {
    const { how, step } = guide;
    if (step >= how.steps.length) { guide = null; spot = null; tell(how.end); return; }
    const [name, text] = how.steps[step];
    if (!find(name)) { guide = null; spot = null; tell('You went another way, so I stopped.', [['Show me again', () => lead(how)]]); return; }
    fly(name, `${step + 1} of ${how.steps.length}. ${text}`);
    find(name).focus({ preventScroll: true });
  }

  // ——— What it can see ———
  function look() {
    quiet();
    stage.classList.add('seeing');
    const rows = [['Mail', count(S.mails.length, 'message')], ['Calendar', count(S.events.length, 'meeting')], ['Notes', '1 line, and 1 password hidden']];
    tell('This is what I can read right now.', [['Close', () => { quiet(); tell(''); }]], h('dl', 'as-seen', ...rows.map(([name, what]) => h('div', '', el('dt', '', name), el('dd', '', what)))));
  }

  // ——— Background jobs, on the rail at the edge ———
  let jobs = [];
  let timer = null;
  const table = (head, rows, best) => h('table', '', h('thead', '', h('tr', '', ...head.map((x) => el('th', '', x)))), h('tbody', '', ...rows.map((row, i) => h('tr', i === best ? 'best' : '', ...row.map((x) => el('td', '', x))))));
  // Price, cents a page, then the first year at 500 pages a month.
  const PRINTERS = [['Arden 210', 149, 6.2], ['Kestrel S', 229, 2.1], ['Lumen Duo', 329, 1.9]].map(([name, price, page]) => [name, price, page, Math.round(price + page * 60)]);
  function printers() {
    const best = PRINTERS.reduce((low, p, i) => (p[3] < PRINTERS[low][3] ? i : low), 0);
    return [el('p', '', `${PRINTERS[best][0]} costs the least over a year, at 500 pages a month.`), table(['Printer', 'Price', 'A page', 'First year'], PRINTERS.map(([name, price, page, year]) => [name, `$${price}`, `${page}¢`, `$${year}`]), best)];
  }
  function week() {
    const on = (day) => S.events.filter((e) => e.day === day);
    const busiest = Object.keys(DAYS).reduce((most, day) => (on(day).length > on(most).length ? day : most));
    return [el('p', '', `${count(S.events.length, 'meeting')} in three days. ${DAYS[busiest]} is the busiest.`), table(['Day', 'Meetings'], Object.keys(DAYS).map((day) => [DAYS[day], on(day).map((e) => e.name).join(', ') || 'None']))];
  }
  const JOBS = [{ name: 'Compare 3 printers', mark: 'search', speed: 9, draw: printers }, { name: 'Sum up my week', mark: 'date', speed: 6, draw: week }];
  function rail() {
    $('as-rail').hidden = !jobs.length;
    $('as-jobs').replaceChildren(...jobs.map((job) => {
      const done = job.at >= 100;
      const b = button('', () => (done ? show(job) : tell(`${job.name}: ${job.at}% done. I’ll tell you when it’s ready.`)), done ? 'done' : '');
      b.append(h('span', '', ring(job.at, 'as-dial'), icon(done ? 'check' : job.mark)), el('small', '', done ? 'Open' : `${job.at}%`));
      b.setAttribute('aria-label', `${job.name}, ${done ? 'done, open the result' : `${job.at}% done`}`);
      return h('li', '', b);
    }));
  }
  function show(job) {
    const close = button('', () => { $('as-result').hidden = true; }, 'as-x');
    close.append(icon('close'));
    close.setAttribute('aria-label', 'Close');
    $('as-result').hidden = false;
    $('as-result').replaceChildren(h('header', '', el('h4', '', job.name), close), ...job.draw());
    close.focus({ preventScroll: true });
  }
  function background() {
    quiet();
    clearInterval(timer);
    jobs = JOBS.map((job) => ({ ...job, at: 0 }));
    rail();
    tell('I’m on both. Keep using your computer, or give me something else.');
    timer = setInterval(() => {
      const held = [...$('as-jobs').children].findIndex((li) => li.contains(document.activeElement));
      jobs.filter((job) => job.at < 100).forEach((job) => {
        job.at = Math.min(100, job.at + job.speed);
        const free = !busy && !guide && !lesson && !$('as-panel').querySelector('.as-plan, .as-seen');
        if (job.at === 100 && free) tell(`${job.name}: ready.`, [['Open it', () => show(job), 'hot']]);
      });
      rail();
      if (held >= 0) $('as-jobs').children[held].querySelector('button').focus({ preventScroll: true });
      if (jobs.every((job) => job.at >= 100)) clearInterval(timer);
    }, 550);
  }

  // ——— Teaching it an answer ———
  let taught = [];
  let lesson = null;
  function learn(question) {
    lesson = { q: question };
    const input = el('input');
    Object.assign(input, { maxLength: 90, autocomplete: 'off', placeholder: 'What should I say?' });
    input.setAttribute('aria-label', 'What should it say?');
    const cancel = () => { quiet(); tell('No problem.'); };
    const next = (event) => {
      event.preventDefault();
      if (!input.value.trim()) { input.focus(); return; }
      lesson.say = input.value.trim();
      stage.classList.add('picking');
      tell('Now click the thing I should point at.', [['Cancel', cancel]]);
    };
    const form = h('form', 'as-teach', input);
    form.addEventListener('submit', next);
    tell(`I don’t know that one, so I won’t guess. You can teach me.`, [['Next', next, 'hot'], ['Cancel', cancel]], form);
    input.focus({ preventScroll: true });
  }
  function pick(event) {
    const node = event.target.closest('.win [data-at]');
    event.preventDefault();
    event.stopPropagation();
    if (!node) return;
    const { q } = lesson;
    taught = [{ q, app: node.closest('.win').id.slice(2), name: node.dataset.at, say: lesson.say }, ...taught.filter((x) => x.q !== q)];
    quiet();
    tell('Got it. Ask me that again.', [['Ask it again', () => ask(q), 'hot']]);
  }

  // ——— Asking ———
  const SMALL = new Set(['the', 'how', 'can', 'you', 'what', 'where', 'why', 'who', 'does', 'did', 'was', 'are', 'for', 'and', 'our', 'your', 'with']);
  const core = (text) => (text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => w.length > 2 && !SMALL.has(w));
  function recall(question) {
    const asked = core(question);
    return taught.find((item) => {
      const mine = core(item.q);
      return item.q.toLowerCase() === question.toLowerCase() || (mine.length > 0 && mine.filter((w) => asked.includes(w)).length >= Math.ceil(mine.length / 2));
    });
  }
  function ask(question) {
    const q = question.toLowerCase();
    const known = recall(question);
    if (known) {
      quiet();
      front(known.app);
      if (!find(known.name)) { tell(known.say); return; }
      tell('');
      fly(known.name, known.say);
    } else if (/\b(move|resched|postpone|2 ?pm)/.test(q)) plan(MOVE);
    else if (/\b(newsletter|delete|clean|junk|spam)/.test(q)) plan(CLEAN);
    else if (/\b(add|invite)\b/.test(q)) lead(ADD);
    else if (/\b(printer|compare|week|sum up|background)/.test(q)) background();
    else if (/\b(see|read|privacy|watching)\b/.test(q)) look();
    else { quiet(); learn(question); }
  }
  const TRY = { show: ADD.q, do: MOVE.q, risky: CLEAN.q, back: 'Compare 3 printers and sum up my week', see: 'What can you see?', teach: 'Where is the Wi-Fi password?' };
  const picks = [...document.querySelectorAll('[data-show]')];
  picks.forEach((b) => b.addEventListener('click', () => {
    picks.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('as-text').value = '';
    $('as-heard').textContent = TRY[b.dataset.show];
    ask(TRY[b.dataset.show]);
    if (innerWidth < 1250) document.querySelector('.as').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
  }));

  // Touching the desktop while it works means you want it back.
  stage.addEventListener('pointerdown', (event) => { if (busy && !event.target.closest('.as-dock, .as-rail, .as-result')) takeOver(); }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (busy) takeOver();
    else if (guide || lesson || stage.classList.contains('seeing')) { quiet(); tell('Stopped.'); }
  });
  stage.addEventListener('click', (event) => {
    if (event.target.closest('.as-dock, .as-rail, .as-result, .as-bar, .as-tabs')) return;
    if (lesson?.say) { pick(event); return; }
    if (busy) return;
    const win = event.target.closest('.win');
    if (win) front(win.id.slice(2));
    if (!guide) { spot = null; return; }
    const [name] = guide.how.steps[guide.step];
    // Any person is a good answer to "pick who to add".
    if (event.target.closest(name.startsWith('add-') ? '[data-at^="add-"]' : `[data-at="${name}"]`)) guide.step += 1;
    const mine = guide;
    setTimeout(() => { if (guide === mine) point(); }, 0);
  }, true);

  $('as-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const q = $('as-text').value.trim();
    if (!q) { $('as-text').focus(); tell('Try “move my 2 PM to tomorrow”.'); return; }
    $('as-text').value = '';
    $('as-heard').textContent = q;
    ask(q);
  });
  if ('speechSynthesis' in window) {
    $('as-voice').hidden = false;
    $('as-voice').append(icon('wave'));
    $('as-voice').addEventListener('click', () => {
      aloud = !aloud;
      $('as-voice').setAttribute('aria-pressed', String(aloud));
      if (!aloud) speechSynthesis.cancel();
      tell(aloud ? 'I’ll read my answers out loud.' : 'Voice is off.');
    });
  }
  $('as-go').append(icon('up'));
  ['mail', 'calendar', 'notes'].forEach((id) => find(`tab-${id}`).addEventListener('click', () => front(id)));
  function begin() {
    quiet();
    clearInterval(timer);
    S = fresh();
    jobs = [];
    taught = [];
    $('as-heard').textContent = '';
    picks.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    rail();
    mail();
    calendar();
    front('mail');
    tell('Hi. Ask me where something is, or give me a job.');
  }
  $('as-restart').addEventListener('click', begin);
  begin();
  const first = goal();
  fish.x = first.x;
  fish.y = first.y;
  // A link can open one of these straight away: guide.html?show=do
  picks.find((b) => b.dataset.show === new URLSearchParams(location.search).get('show'))?.click();
})();
