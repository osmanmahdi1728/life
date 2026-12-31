// Patient Queue: a template for a clinic. The clinic, the staff and the patients are invented.
// One rule picks who is next and says why. The same rule, run forward, gives the waiting times on the wall.
(() => {
  const { $, el, button } = Kit;
  const { h, svg, icon, nav, count, key, updater, iso, reveal, still, recall } = App;
  const root = $('cl');
  const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;
  const KINDS = { G: ['Doctor', 'Médecin'], B: ['Blood test', 'Prise de sang'], X: ['X-ray', 'Radiographie'] };
  const person = (id, name, age, reason, came, length, more = {}) => ({ id, name, age, reason, came, length, state: 'waiting', kind: id[0], ...more });
  const fresh = () => ({
    now: 634,
    rooms: [
      { n: 1, kind: 'G', who: 'Dr. Cole', p: 'G19', until: 641 }, { n: 2, kind: 'G', who: 'Dr. Perrin', p: 'G20' }, { n: 3, kind: 'G', who: 'Dr. Osei' },
      { n: 4, kind: 'B', who: 'Nurse Lind', p: 'B07', until: 638 }, { n: 5, kind: 'X', who: 'Mr. Tan', p: 'X04', until: 647 }, { n: 6, kind: 'G', who: 'Dr. Ruiz', clean: 637 },
    ],
    people: [
      person('G17', 'Ravi Menon', 39, 'Back pain', 565, 15, { state: 'done' }), person('B06', 'Ida Holm', 66, 'Blood test', 590, 8, { state: 'done' }), person('G18', 'Peter Quill', 50, 'Skin rash', 584, 12, { state: 'done' }),
      person('G19', 'Tilda Brandt', 29, 'Migraine', 592, 15, { state: 'in', room: 1 }), person('B07', 'Jonas Beck', 37, 'Blood test', 602, 8, { state: 'in', room: 4 }), person('X04', 'Mina Sato', 12, 'Elbow X-ray', 598, 15, { state: 'in', room: 5 }),
      person('G20', 'Owen Pike', 44, 'Knee pain', 597, 12, { state: 'called', room: 2, called: 633 }),
      person('G21', 'Paul Renner', 34, 'Sore throat', 602, 10), person('G23', 'Edith Moss', 78, 'Blood pressure', 608, 14), person('B08', 'Nadia Rahim', 45, 'Blood test', 612, 8), person('X05', 'Leo Strand', 19, 'Wrist X-ray', 615, 12),
      person('B09', 'Samir Haddad', 60, 'Blood test', 626, 8), person('G24', 'Joan Albright', 52, 'Chest pain', 629, 18, { urgent: true }), person('X06', 'Clara Voss', 41, 'Ankle X-ray', 630, 12),
    ],
    later: [person('G25', 'Hugo Marsh', 8, 'Ear ache', 638, 10), person('B10', 'Vera Lang', 72, 'Blood test', 642, 8), person('G26', 'Amir Dawes', 31, 'Cough', 649, 10), person('X07', 'June Ferris', 81, 'Hip X-ray', 653, 14), person('G27', 'Lena Fox', 27, 'Dizzy', 659, 14, { urgent: true })],
  });
  let s = fresh();
  let view = recall('view', ['queue', 'rooms', 'screen', 'patient'], 'queue');
  let chosen = null;
  let room = 3;
  let lang = 0;
  let mine = 'G21';
  let staff = false;
  let last = 'G20';

  /* ---------- the rule ---------- */

  const free = (state) => state.rooms.filter((r) => !r.p && !r.clean && !r.shut);
  const points = (p, now) => (p.urgent ? 1000 : 0) + (now - p.came) + (p.age >= 70 ? 10 : 0);
  function choose(state) {
    const open = free(state);
    const p = state.people.filter((x) => x.state === 'waiting' && open.some((r) => r.kind === x.kind)).sort((a, b) => points(b, state.now) - points(a, state.now))[0];
    return p ? { p, room: open.find((r) => r.kind === p.kind) } : null;
  }
  function why(p) {
    const wait = s.now - p.came;
    if (p.urgent) return `Urgent, marked by the nurse. Waiting ${wait} min.`;
    if (p.age >= 70) return `Waiting ${wait} min. People over 70 count 10 min more.`;
    return `Waiting longest, ${wait} min.`;
  }
  function place(state, p, r) { p.state = 'called'; p.room = r.n; p.called = state.now; r.p = p.id; }
  function minute(state) {
    state.now += 1;
    state.rooms.forEach((r) => {
      if (r.clean && state.now >= r.clean) r.clean = 0;
      const p = r.p && state.people.find((x) => x.id === r.p);
      if (!p) return;
      if (p.state === 'called' && state.now >= p.called + 2) { p.state = 'in'; r.until = state.now + p.length; } else if (p.state === 'in' && state.now >= r.until) { p.state = 'done'; r.p = null; r.clean = state.now + 3; }
    });
    while (state.later[0] && state.later[0].came <= state.now) state.people.push(state.later.shift());
  }
  // The rule run forward from now. This is how long each person still has to wait.
  function forecast() {
    const copy = structuredClone(s);
    copy.later = [];
    const wait = {};
    for (let i = 0; i < 180; i += 1) {
      for (let next = choose(copy); next; next = choose(copy)) { wait[next.p.id] = i; place(copy, next.p, next.room); }
      minute(copy);
    }
    return wait;
  }
  const about = (m) => (m === undefined ? ['Ask at the desk', 'Voir l’accueil'] : m < 3 ? ['Any moment', 'Bientôt'] : [`About ${Math.ceil(m / 5) * 5} min`, `Environ ${Math.ceil(m / 5) * 5} min`]);

  function call(p, r) {
    place(s, p, r); last = p.id; chosen = null;
    update(choose(s) ? 'call' : 'later', `${p.id}, ${p.name}, called to room ${r.n}`);
  }
  function pass(minutes) {
    const before = s.people.length;
    for (let i = 0; i < minutes; i += 1) minute(s);
    const came = s.people.length - before;
    update('later', `It’s ${clock(s.now)}. ${came ? `${count(came, 'person', 'people')} arrived. ` : ''}${count(free(s).length, 'room')} free.`);
  }

  /* ---------- the queue ---------- */

  const COLUMNS = [['waiting', 'Waiting'], ['called', 'Called'], ['in', 'With staff'], ['done', 'Done']];
  function move(p, to) {
    if (p.state === to) return;
    const old = s.rooms.find((r) => r.p === p.id);
    if (to === 'called' || to === 'in') {
      const r = old || free(s).find((x) => x.kind === p.kind);
      if (!r) { update(`p-${p.id}`, `No room is free for ${KINDS[p.kind][0].toLowerCase()}. ${p.name} stays in line.`); flash(`No ${KINDS[p.kind][0].toLowerCase()} room is free yet`); return; }
      place(s, p, r); last = p.id;
      if (to === 'in') { p.state = 'in'; r.until = s.now + p.length; }
    } else {
      if (old) { old.p = null; if (to === 'done' && p.state === 'in') old.clean = s.now + 3; }
      p.state = to; p.room = null;
    }
    update(`p-${p.id}`, `${p.name}: ${COLUMNS.find(([id]) => id === to)[1].toLowerCase()}`);
  }
  let note = '';
  let noteTimer;
  function flash(text) { note = text; render(); clearTimeout(noteTimer); noteTimer = setTimeout(() => { note = ''; if (view === 'queue') render(); }, 3200); }

  function card(p) {
    const wait = s.now - p.came;
    const r = s.rooms.find((x) => x.p === p.id);
    const side = p.state === 'waiting' ? `${wait} min` : p.state === 'called' ? `Room ${p.room}` : p.state === 'in' ? `${Math.max(0, r.until - s.now)} min left` : '';
    const b = key(button('', () => { chosen = chosen === p.id ? null : p.id; update(`p-${p.id}`); }, 'cl-face'), `p-${p.id}`);
    b.setAttribute('aria-expanded', String(chosen === p.id));
    b.append(el('b', `k-${p.kind}`, p.id), h('span', '', el('strong', '', p.name), el('small', '', `${p.says || p.reason}, ${p.age}`)), el('em', p.state === 'waiting' && wait > 30 ? 'long' : '', side));
    const item = h('li', `cl-card${p.urgent && p.state !== 'done' ? ' urgent' : ''}`, b);
    if (chosen === p.id) {
      const acts = h('div', 'cl-acts');
      if (p.state === 'waiting') acts.append(button('Call now', () => move(p, 'called')), button(p.urgent ? 'Not urgent' : 'Mark urgent', () => { p.urgent = !p.urgent; update(`p-${p.id}`, p.urgent ? `${p.name} is urgent and goes first.` : `${p.name} is no longer urgent.`); }, 'btn quiet'));
      if (p.state === 'called') acts.append(button('In the room', () => move(p, 'in')), button('Didn’t come', () => move(p, 'waiting'), 'btn quiet'));
      if (p.state === 'in') acts.append(button('Finished', () => move(p, 'done')));
      if (p.state === 'done') acts.append(button('Back in line', () => move(p, 'waiting'), 'btn quiet'));
      item.append(acts);
    }
    item.draggable = true;
    item.addEventListener('dragstart', (event) => { event.dataTransfer.setData('text/plain', p.id); event.dataTransfer.effectAllowed = 'move'; item.classList.add('held'); });
    item.addEventListener('dragend', () => item.classList.remove('held'));
    return item;
  }
  function queue() {
    const next = choose(s);
    const waiting = s.people.filter((p) => p.state === 'waiting');
    const longest = [...waiting].sort((a, b) => a.came - b.came)[0];
    const stuck = waiting.filter((p) => !free(s).some((r) => r.kind === p.kind));
    const hero = h('section', 'cl-next', next
      ? h('div', 'cl-who', el('p', '', 'Next'), el('strong', 'cl-token', next.p.id), h('div', '', el('h2', '', `${next.p.name} to room ${next.room.n}`), el('p', '', why(next.p))), key(button(`Call ${next.p.id}`, () => call(next.p, next.room), 'btn cl-call'), 'call'))
      : h('div', 'cl-who', h('div', '', el('h2', '', waiting.length ? 'Every room they need is busy' : 'Nobody is waiting'), el('p', '', waiting.length ? `The next one is free at ${clock(Math.min(...s.rooms.map((r) => (r.p ? (r.until || s.now + 14) + 3 : r.clean || 9999))))}. Let five minutes pass.` : s.later.length ? 'More people arrive soon.' : 'The morning is done.')), waiting.length || s.later.length ? null : key(button('Start the morning again', () => { s = fresh(); chosen = null; last = 'G20'; update('call', 'Back to 10:34.'); }, 'btn cl-call'), 'call')));
    const rooms = h('section', 'tile-in cl-mini', h('div', 'tile-top', el('h3', '', 'Rooms'), el('p', '', `${free(s).length} free`)), h('div', 'cl-dots', ...s.rooms.map((r) => { const b = button(String(r.n), () => { room = r.n; view = 'rooms'; update(`r-${r.n}`, `Room ${r.n}, ${stateOf(r)[1]}`); }, stateOf(r)[0]); b.setAttribute('aria-label', `Room ${r.n}, ${stateOf(r)[1]}`); return b; })));
    const wait = h('section', 'tile-in cl-mini', h('div', 'tile-top', el('h3', '', 'Longest wait'), el('p', '', longest ? longest.id : '')), el('p', 'big-number', longest ? `${s.now - longest.came} min` : 'None'));
    const board = h('div', 'cl-board', ...COLUMNS.map(([id, name]) => {
      const people = s.people.filter((p) => p.state === id);
      if (id === 'waiting') people.sort((a, b) => points(b, s.now) - points(a, s.now)); else people.reverse();
      const shown = id === 'done' ? people.slice(0, 5) : people;
      const column = h('section', 'cl-col', h('div', 'tile-top', el('h3', '', name), el('p', '', String(people.length))), h('ul', '', ...shown.map(card)));
      column.addEventListener('dragover', (event) => { event.preventDefault(); column.classList.add('over'); });
      column.addEventListener('dragleave', (event) => { if (!column.contains(event.relatedTarget)) column.classList.remove('over'); });
      column.addEventListener('drop', (event) => { event.preventDefault(); const p = s.people.find((x) => x.id === event.dataTransfer.getData('text/plain')); column.classList.remove('over'); if (p) move(p, id); });
      return column;
    }));
    return [h('div', 'cl-top', hero, wait, rooms), h('p', `cl-note${note ? ' warn' : ''}`, note || (stuck.length ? `${stuck.map((p) => p.id).join(', ')} can’t go in yet. Their rooms are busy.` : 'Drag a card to move someone yourself.')), board];
  }

  /* ---------- the rooms ---------- */

  const stateOf = (r) => (r.shut ? ['shut', 'closed'] : r.clean ? ['clean', `being cleaned until ${clock(r.clean)}`] : r.p ? ['busy', s.people.find((p) => p.id === r.p).state === 'called' ? 'patient on the way' : `busy until ${clock(r.until)}`] : ['free', 'free']);
  const SPOTS = { 1: [0, 0], 2: [4, 0], 3: [8, 0], 6: [12, 0], 4: [0, 5], 5: [4, 5] };
  function plan(guide) {
    const k = iso(27);
    const g = svg('g', {});
    const floor = (x, y, w, d, name) => k.face(name, [x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]);
    const someone = (x, y, name = '') => {
      const [cx, cy] = k.at(x, y, 0).map(Number);
      return svg('g', { class: `who ${name}`, transform: `translate(${cx} ${cy})` }, svg('ellipse', { cx: 1, cy: 1, rx: 10, ry: 5, class: 'shade' }), svg('path', { d: 'M-7 0V-14a7 7 0 0 1 14 0V0a7 3.5 0 0 1-14 0Z' }), svg('circle', { cx: 0, cy: -27, r: 6.2 }));
    };
    const onFloor = (x, y, text) => { const [a, b] = k.at(x, y, .01); const t = svg('text', { transform: `matrix(.866 .5 -.866 .5 ${a} ${b})`, class: 'cl-floor-n' }); t.textContent = text; return t; };
    g.append(floor(-.4, -.4, 16.6, 9.1, 'cl-ground'), floor(0, 3.3, 15.8, 1.6, 'cl-hall'));
    s.rooms.map((r) => ({ r, at: SPOTS[r.n] })).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).forEach(({ r, at: [x, y] }) => {
      const [name] = stateOf(r);
      const cell = svg('g', { class: `cl-room ${name}${r.n === room ? ' on' : ''}` }, floor(x, y, 3.8, 3.2, 'cl-floor'), k.box(x, y, 0, .14, 3.2, 1.25, 'wall'), k.box(x, y, 0, 3.8, .14, 1.25, 'wall'));
      if (r.kind === 'X') cell.append(k.box(x + .7, y + .5, 0, 2.2, .9, .5, 'bed'), k.box(x + 1.5, y + .3, .95, .7, .7, .5, 'gear'));
      else if (r.kind === 'B') cell.append(k.box(x + .5, y + .45, 0, 1, 1, .5, 'bed'), k.box(x + 2.3, y + .4, 0, 1.1, .6, .8, 'desk'));
      else cell.append(k.box(x + .5, y + .4, 0, 1.9, .85, .5, 'bed'), k.box(x + .5, y + .4, .5, .45, .85, .14, 'pillow'), k.box(x + 2.8, y + .5, 0, .6, 1.3, .6, 'desk'));
      const p = r.p && s.people.find((q) => q.id === r.p);
      if (p?.state === 'in') cell.append(someone(x + 1.55, y + 1.75), someone(x + 2.5, y + 2.05, 'doc'));
      else if (!r.shut && !r.clean) cell.append(someone(x + 2.35, y + 1.95, 'doc'));
      if (r.clean) cell.append(k.box(x + 1.7, y + 1.7, 0, .45, .45, .5, 'bucket'));
      cell.append(onFloor(x + .5, y + 2.95, String(r.n)));
      if (p?.state === 'called' && !(guide && p.id === you)) cell.append(someone(x + 2.9, y + 3.85));
      cell.addEventListener('click', () => { room = r.n; update(`r-${r.n}`, `Room ${r.n}, ${stateOf(r)[1]}`); });
      g.append(cell);
    });
    g.append(floor(8, 5, 7.8, 3.2, 'cl-lobby'));
    const waiting = s.people.filter((p) => p.state === 'waiting');
    for (let row = 0; row < 2; row += 1) for (let i = 0; i < 7; i += 1) {
      const [x, y] = [8.5 + i * 1.02, 5.4 + row * 1.35];
      const p = waiting[row * 7 + i];
      g.append(k.box(x, y, 0, .74, .16, .95, 'chair'), k.box(x, y + .16, 0, .74, .55, .42, 'chair'));
      if (p) g.append(someone(x + .4, y + .62, p.urgent ? 'hot' : ''));
    }
    if (guide) { g.append(k.line('cl-route', ...guide.path)); const me = someone(...guide.at, 'me'); g.append(me); guide.node = me; guide.spot = (x, y) => k.at(x, y, 0).map(Number); }
    return svg('svg', { viewBox: '-218 -52 602 400', class: 'cl-plan', 'aria-hidden': 'true' }, g);
  }
  // When each room opens again, soonest first.
  function opening() {
    const when = (r) => (r.shut ? 9999 : r.clean || (r.p ? (r.until > s.now ? r.until : s.now + 2 + s.people.find((p) => p.id === r.p).length) + 3 : s.now));
    const list = [...s.rooms].sort((a, b) => when(a) - when(b));
    return h('section', 'tile-in', h('h3', '', 'Rooms open again'), h('ol', 'cl-opens', ...list.map((r) => h('li', '', el('i', stateOf(r)[0], String(r.n)), el('strong', '', when(r) === 9999 ? 'Closed' : when(r) <= s.now ? 'Now' : clock(when(r)))))));
  }
  function rooms() {
    const r = s.rooms.find((x) => x.n === room);
    const [name, text] = stateOf(r);
    const p = r.p && s.people.find((x) => x.id === r.p);
    const next = !p && name === 'free' && s.people.filter((x) => x.state === 'waiting' && x.kind === r.kind).sort((a, b) => points(b, s.now) - points(a, s.now))[0];
    const act = p?.state === 'in' ? button('Finished', () => move2(p, 'done')) : p ? button('In the room', () => move2(p, 'in')) : next ? button(`Call ${next.id}, ${next.name}`, () => { place(s, next, r); last = next.id; update('room-act', `${next.name} called to room ${r.n}`); }) : r.shut ? button('Open the room', () => { r.shut = false; update('room-act', `Room ${r.n} is open`); }) : r.clean ? button('It’s clean', () => { r.clean = 0; update('room-act', `Room ${r.n} is free`); }) : null;
    if (act) key(act, 'room-act');
    const shut = name === 'free' ? key(button('Close it for today', () => { r.shut = true; update('room-act', `Room ${r.n} is closed. Waiting times changed.`); }, 'btn quiet'), 'room-shut') : null;
    const side = h('section', 'tile-in cl-side', h('div', 'cl-tabs', ...s.rooms.map((x) => { const b = key(button(String(x.n), () => { room = x.n; update(`r-${x.n}`, `Room ${x.n}, ${stateOf(x)[1]}`); }, stateOf(x)[0]), `r-${x.n}`); b.setAttribute('aria-pressed', String(x.n === room)); b.setAttribute('aria-label', `Room ${x.n}`); return b; })),
      h('div', '', el('h3', '', `Room ${r.n}`), el('p', 'calm', `${KINDS[r.kind][0]}, ${r.who}`)), h('p', `cl-state ${name}`, text[0].toUpperCase() + text.slice(1)),
      p ? h('div', 'cl-person', el('b', `k-${p.kind}`, p.id), h('span', '', el('strong', '', p.name), el('small', '', `${p.reason}, ${p.age}`))) : null, act || shut ? h('div', 'cl-stack', act, shut) : null);
    const key2 = h('ul', 'cl-key', ...[['free', 'Free'], ['busy', 'Busy'], ['clean', 'Cleaning']].map(([c, t]) => h('li', '', el('i', c), t)));
    const list = s.rooms.filter((x) => stateOf(x)[0] === 'free').length;
    return [h('div', 'row-top', h('div', '', el('h2', '', list ? `${count(list, 'room')} free` : 'Every room is in use'), el('p', 'calm', `${count(s.people.filter((x) => x.state === 'waiting').length, 'person', 'people')} in the waiting room`)), key2), h('div', 'cl-rooms', h('div', 'cl-stack2', h('section', 'tile-in cl-stage', plan()), opening()), side)];
  }
  function move2(p, to) { const r = s.rooms.find((x) => x.p === p.id); move(p, to); room = r.n; update('room-act'); }

  /* ---------- what the waiting room sees ---------- */

  const WORDS = { now: ['Now calling', 'Appel en cours'], room: ['Room', 'Salle'], next: ['Next', 'À suivre'], you: ['Your number', 'Votre numéro'], go: ['Go to room', 'Allez à la salle'], ahead: ['before you', 'avant vous'], none: ['Nobody is waiting', 'Personne en attente'], done: ['You’re done. Take care.', 'C’est terminé. Bonne journée.'], with: ['You’re in room', 'Vous êtes dans la salle'] };
  const say2 = (word) => WORDS[word][lang];
  function screen() {
    const wait = forecast();
    const now = s.people.find((p) => p.id === last && p.state !== 'waiting');
    const line = s.people.filter((p) => p.state === 'waiting').sort((a, b) => (wait[a.id] ?? 999) - (wait[b.id] ?? 999));
    const reveal2 = (p) => (staff ? el('small', '', `${p.name}, ${p.reason.toLowerCase()}`) : null);
    const tv = h('section', 'cl-tv', h('div', 'cl-tv-top', el('span', '', 'Clearwater Clinic'), el('span', '', clock(s.now))),
      h('div', 'cl-tv-now', el('p', '', say2('now')), h('div', '', el('strong', '', now ? now.id : '–'), now?.room || now?.state === 'done' ? h('span', '', say2('room'), el('b', '', String(now.room || ''))) : null), now ? reveal2(now) : null),
      h('div', 'cl-tv-list', el('p', '', say2('next')), line.length ? h('ol', '', ...line.slice(0, 5).map((p) => h('li', '', h('div', '', el('strong', '', p.id), reveal2(p)), el('span', '', KINDS[p.kind][lang]), el('em', '', about(wait[p.id])[lang])))) : el('p', 'cl-none', say2('none'))));
    tv.lang = lang ? 'fr' : 'en';
    const me = s.people.find((p) => p.id === mine) || line[0] || s.people[0];
    const before = line.filter((p) => p.kind === me.kind).indexOf(me);
    const mineBox = me.state === 'waiting' ? [el('strong', 'cl-wait', about(wait[me.id])[lang]), el('p', '', before > 0 ? `${before} ${say2('ahead')}` : say2('next'))] : me.state === 'done' ? [el('p', 'cl-wait', say2('done'))] : [el('p', '', say2(me.state === 'in' ? 'with' : 'go')), el('strong', 'cl-wait big', String(me.room))];
    const phone = h('div', 'phone cl-phone', h('div', 'phone-screen', h('div', 'phone-bar', el('span', '', clock(s.now)), el('i')), h('div', `cl-mine ${me.state}`, el('p', '', say2('you')), el('strong', 'cl-token', me.id), h('div', 'cl-mine-in', ...mineBox))));
    phone.lang = tv.lang;
    const langs = h('div', 'cl-seg', ...['English', 'Français'].map((t, i) => { const b = key(button(t, () => { lang = i; update(`l-${i}`, t); }, ''), `l-${i}`); b.setAttribute('aria-pressed', String(lang === i)); return b; }));
    langs.setAttribute('role', 'group'); langs.setAttribute('aria-label', 'Language on the screen');
    const pick = key(el('select'), 'mine'); pick.id = 'cl-mine';
    s.people.filter((p) => p.state !== 'done').forEach((p) => { const o = el('option', '', p.id); o.value = p.id; pick.append(o); });
    if (me.state === 'done') { const o = el('option', '', me.id); o.value = me.id; pick.prepend(o); }
    pick.value = me.id;
    pick.addEventListener('change', () => { mine = pick.value; update('mine', `The phone shows ${mine}`); });
    const name = el('label', '', 'Phone shows'); name.htmlFor = 'cl-mine';
    const box = key(el('input'), 'staff'); box.type = 'checkbox'; box.checked = staff;
    box.addEventListener('change', () => { staff = box.checked; update('staff', staff ? 'Names are shown, as staff see them' : 'Only numbers, as the waiting room sees them'); });
    const check = h('label', 'cl-check', box, 'Show what staff see');
    return [h('div', 'row-top', el('h2', '', staff ? 'Staff see the names' : 'The waiting room sees numbers'), h('div', 'cl-tools', check, langs)), h('div', 'cl-screens', tv, h('div', 'cl-phone-side', phone, h('div', 'cl-pick', name, pick)))];
  }

  /* ---------- the patient's own phone ---------- */

  // Checking in here adds a real person to the queue, and calling them there shows the way here.
  const VISITS = { G: ['See a doctor', 'Voir un médecin'], B: ['Blood test', 'Prise de sang'], X: ['X-ray', 'Radiographie'] };
  const T = { hello: ['Check in', 'Je m’enregistre'], why: ['Why are you here?', 'Pourquoi venez-vous ?'], signs: ['Do you have any of these now?', 'Avez-vous un de ces signes ?'], none: ['No, none of these', 'Non, aucun'], nurse: ['A nurse is coming to see you. Stay where you are.', 'Une infirmière arrive. Restez où vous êtes.'], walk: ['Start walking', 'Je me mets en route'], here: ['I’m in the room', 'Je suis dans la salle'], out: ['I have to leave', 'Je dois partir'] };
  const SIGNS = [['Chest pain', 'Douleur à la poitrine'], ['Trouble breathing', 'Difficulté à respirer'], ['Heavy bleeding', 'Saignement important']];
  let you = null; let visit = null; let steps = 0; let walked = 0; let walking = 0;
  const t2 = (id) => T[id][lang];
  // From the waiting room into the hall, then to the door. The words are worked out from the same points as the line.
  function wayTo(n) {
    const [x, y] = SPOTS[n]; const door = x + 2.9; const top = y === 0;
    const left = door < 8.25; const side = left === top ? 1 : 0; // 1 is on your right
    const nth = Object.values(SPOTS).filter(([a, b]) => (b === 0) === top && (left ? a + 2.9 < 8.25 && a >= x : a + 2.9 > 8.25 && a <= x)).length;
    const path = [[8.25, 7.8], [8.25, 4.1], [door, 4.1], [door, top ? 2.3 : 5.9]];
    const en = `Leave the waiting room and turn ${left ? 'left' : 'right'}. It’s the ${nth === 1 ? 'first' : 'second'} door on your ${side ? 'right' : 'left'}.`;
    const fr = `Sortez de la salle d’attente et tournez à ${left ? 'gauche' : 'droite'}. C’est la ${nth === 1 ? 'première' : 'deuxième'} porte à ${side ? 'droite' : 'gauche'}.`;
    return { path, words: [en, fr][lang] };
  }
  function pointOn(path, share) {
    const parts = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])); let left = share * parts.reduce((a, b) => a + b, 0);
    for (let i = 0; i < parts.length; i += 1) { if (left <= parts[i]) { const k = left / parts[i]; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; } left -= parts[i]; }
    return path.at(-1);
  }
  function walk(guide) {
    cancelAnimationFrame(walking);
    if (still.matches) { walked = 1; update('arrived', 'You’re at the door.'); return; }
    const began = performance.now();
    const tick = (now) => {
      walked = Math.min(1, (now - began) / 4200);
      const [x, y] = guide.spot(...pointOn(guide.path, walked)); guide.node.setAttribute('transform', `translate(${x} ${y})`);
      if (walked < 1 && guide.node.isConnected) walking = requestAnimationFrame(tick); else if (view === 'patient') update('arrived', 'You’re at the door.');
    };
    walking = requestAnimationFrame(tick);
  }
  function checkIn(sign) {
    const n = Math.max(...[...s.people, ...s.later].filter((p) => p.kind === visit).map((p) => Number(p.id.slice(1)))) + 1;
    you = `${visit}${String(n).padStart(2, '0')}`;
    s.people.push(person(you, 'You', 36, KINDS[visit][0], s.now, 10, sign ? { says: `Says: ${sign[0].toLowerCase()}`, sign } : {}));
    steps = 0; walked = 0; update('mine-out', `You’re number ${you}.`);
  }
  function patient() {
    const me = s.people.find((p) => p.id === you); const wait = forecast();
    const pressed = (label, action, id, className = 'btn wide') => key(button(label, action, className), id);
    let guide = null; let body;
    if (!me) {
      body = steps === 0 ? [el('h3', '', t2('why')), h('div', 'cl-choices', ...Object.entries(VISITS).map(([k, names]) => pressed(names[lang], () => { visit = k; steps = 1; update('sign-none'); }, `v-${k}`, 'cl-choice')))]
        : [el('h3', '', t2('signs')), h('div', 'cl-choices', ...SIGNS.map((x, i) => pressed(x[lang], () => checkIn(x), `sign-${i}`, 'cl-choice')), pressed(t2('none'), () => checkIn(null), 'sign-none', 'cl-choice'))];
    } else if (me.state === 'waiting') {
      const line = s.people.filter((p) => p.state === 'waiting' && p.kind === me.kind).sort((a, b) => (wait[a.id] ?? 999) - (wait[b.id] ?? 999)); const before = line.indexOf(me);
      body = [el('p', '', say2('you')), el('strong', 'cl-token', me.id), h('div', 'cl-mine-in', el('strong', 'cl-wait', about(wait[me.id])[lang]), el('p', '', before > 0 ? `${before} ${say2('ahead')}` : say2('next')), me.sign && !me.urgent ? el('p', '', t2('nurse')) : null), pressed(t2('out'), () => { s.people.splice(s.people.indexOf(me), 1); you = null; steps = 0; update('v-G', 'You left the line.'); }, 'mine-out', 'link')];
    } else if (me.state === 'called') {
      const w = wayTo(me.room); guide = { path: w.path, at: pointOn(w.path, walked) };
      body = [el('p', '', say2('go')), el('strong', 'cl-token', String(me.room)), el('p', 'cl-way', w.words), walked < 1 ? pressed(t2('walk'), (event) => { (event?.currentTarget || document.querySelector('[data-key=walk]')).disabled = true; walk(guide); }, 'walk') : pressed(t2('here'), () => { move(me, 'in'); update('later', `You’re in room ${me.room}.`); }, 'arrived')];
    } else body = me.state === 'in' ? [el('p', '', say2('with')), el('strong', 'cl-token', String(me.room))] : [el('h3', '', say2('done')), pressed(t2('hello'), () => { you = null; steps = 0; update('v-G'); }, 'again', 'btn wide quiet')];
    const phone = h('div', 'phone cl-phone', h('div', 'phone-screen', h('div', 'phone-bar', el('span', '', clock(s.now)), el('i')), h('div', `cl-own ${me ? me.state : ''}`, ...body))); phone.lang = lang ? 'fr' : 'en';
    const langs = h('div', 'cl-seg', ...['English', 'Français'].map((t, i) => { const b = key(button(t, () => { lang = i; update(`pl-${i}`, t); }, ''), `pl-${i}`); b.setAttribute('aria-pressed', String(lang === i)); return b; }));
    langs.setAttribute('role', 'group'); langs.setAttribute('aria-label', 'Language on the phone');
    const next = choose(s);
    const desk = me?.state === 'waiting' ? h('div', 'cl-desk', el('p', '', next ? `At the desk, the next to call is ${next.p.id === you ? 'you' : next.p.id}.` : `At the desk, every room is busy. It’s ${clock(s.now)}.`), next ? key(button(next.p.id === you ? 'Call yourself' : `Call ${next.p.id}`, () => { place(s, next.p, next.room); last = next.p.id; update(next.p.id === you ? 'walk' : 'desk-act', `${next.p.id} called to room ${next.room.n}`); }, 'btn quiet'), 'desk-act') : key(button('5 minutes later', () => { pass(5); update('desk-act'); }, 'btn quiet'), 'desk-act')) : null;
    const title = !me ? 'Check in from your phone' : { waiting: 'You’re in line', called: `Your way to room ${me.room}`, in: `You’re in room ${me.room}`, done: 'Your visit is done' }[me.state];
    return [h('div', 'row-top', el('h2', '', title), langs), h('div', 'cl-patient', h('div', 'cl-phone-side', phone), h('div', 'cl-stack2', h('section', 'tile-in cl-stage', plan(guide)), desk))];
  }

  /* ---------- all of it ---------- */

  function render() {
    const urgent = s.people.filter((p) => p.state === 'waiting' && p.urgent).length;
    nav($('cl-nav'), [{ id: 'queue', label: 'Queue', icon: 'crew', badge: urgent, hot: true }, { id: 'rooms', label: 'Rooms', icon: 'door' }, { id: 'screen', label: 'Screen', icon: 'screen' }, { id: 'patient', label: 'Patient', icon: 'member' }], view, (id) => { view = id; update(); reveal('#cl-view'); });
    $('cl-clock').replaceChildren(h('p', '', icon('clock'), el('strong', '', clock(s.now)), ' AM'.replace('AM', s.now < 720 ? 'AM' : 'PM')), key(button('5 minutes later', () => pass(5), 'btn quiet'), 'later'));
    $('cl-view').replaceChildren(...{ queue, rooms, screen, patient }[view]());
  }
  const update = updater(root, render);
  render();
})();
