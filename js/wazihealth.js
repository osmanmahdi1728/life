// Wazihealth: one visit seen from three sides at once. The patient's phone is on the left, the insurer and the
// clinic are on the right. The people, the clinic and the rules are invented, and the rules are for show only.
(() => {
  const { $, el, button, say } = Kit;
  const { h, icon, count } = App;
  const SYMPTOMS = ['Fever', 'Cough', 'Stomach pain', 'Tiredness'];
  const SIGNS = ['Chills', 'Rash', 'Trouble breathing', 'Chest pain'];
  const URGENT = ['Trouble breathing', 'Chest pain'];
  // Each time is a day (0 is today) and an hour. The clinic's schedule uses the same numbers.
  const SLOTS = [{ label: 'Today, 4:30 PM', day: 0, at: 16.5 }, { label: 'Tomorrow, 9:00 AM', day: 1, at: 9 }, { label: 'Tomorrow, 2:15 PM', day: 1, at: 14.25 }];
  const CODE = 'WZ-4821';
  // The patient's side runs in two languages. The clinic's side stays the same.
  const FR = {
    Fever: 'Fièvre', Cough: 'Toux', 'Stomach pain': 'Mal de ventre', Tiredness: 'Fatigue', Chills: 'Frissons', Rash: 'Éruption cutanée', 'Trouble breathing': 'Difficulté à respirer', 'Chest pain': 'Douleur à la poitrine',
    'Today, 4:30 PM': 'Aujourd’hui, 16 h 30', 'Tomorrow, 9:00 AM': 'Demain, 9 h', 'Tomorrow, 2:15 PM': 'Demain, 14 h 15',
    'Hello Amina': 'Bonjour Amina', 'What’s wrong today?': 'Qu’est-ce qui ne va pas ?', 'Pick everything that applies.': 'Choisissez tout ce qui s’applique.', 'Check my symptoms': 'Vérifier mes symptômes',
    'Get emergency help now': 'Demandez de l’aide maintenant',
    'These signs can be serious. Call your local emergency number or go to the nearest emergency room. Don’t wait for an appointment.': 'Ces signes peuvent être graves. Appelez les urgences ou allez aux urgences les plus proches. N’attendez pas un rendez-vous.',
    'See a doctor within two days': 'Voyez un médecin d’ici deux jours', 'It doesn’t look like an emergency. Pick a time.': 'Cela ne ressemble pas à une urgence. Choisissez une heure.',
    'Your insurer is deciding': 'Votre assureur décide', 'You have nothing to do. We’ll message you with the answer.': 'Vous n’avez rien à faire. Nous vous enverrons la réponse.',
    'Your insurer said no': 'Votre assureur a refusé', 'Your booking is still there. You can pay for the visit yourself, or cancel it for free.': 'Votre rendez-vous est maintenu. Vous pouvez payer la visite vous-même ou l’annuler sans frais.',
    'Your visit is covered': 'Votre visite est couverte', 'Show this code when you arrive. You don’t need any paperwork.': 'Montrez ce code à votre arrivée. Aucun papier n’est nécessaire.',
    'Get well soon': 'Bon rétablissement', 'Your visit is done. Nothing to pay and nothing to send.': 'Votre visite est terminée. Rien à payer, rien à envoyer.',
  };
  let french = false;
  let chat = false;
  let desk = 'insurer';
  let open = 'amina';
  let s;
  const t = (text) => (french ? FR[text] || text : text);

  function reset() {
    desk = 'insurer';
    open = 'dup';
    s = {
      stage: 'symptoms', picked: new Set(), slot: null,
      requests: [
        { id: 'dup', name: 'Fat***', face: 'f3', ask: 'One consultation', reported: 'Headache, tiredness', advice: 1, used: 4, all: 8, wait: '20 min', twin: 'Paid on Monday, same clinic' },
        { id: 'lab', name: 'Kof***', face: 'f2', ask: 'Blood test', reported: 'Fever for a week', advice: 2, used: 1, all: 4, wait: '35 min' },
      ],
    };
  }

  const key = (node, name) => { node.dataset.key = name; return node; };
  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#wz [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  const reported = () => { const all = [...s.picked].join(', '); return all.charAt(0) + all.slice(1).toLowerCase(); };

  /* ---------- the patient ---------- */

  function check() {
    const urgent = URGENT.some((sign) => s.picked.has(sign));
    s.stage = urgent ? 'urgent' : 'slots';
    update('patient', urgent ? 'Serious signs found. Booking stopped.' : 'Symptoms checked: see a doctor within two days.');
  }
  function book(slot) {
    s.slot = slot;
    s.stage = 'insurer';
    s.requests.unshift({ id: 'amina', name: 'Ami***', face: 'f4', ask: 'One consultation', reported: reported(), advice: 1, used: 2, all: 8, wait: 'Just now' });
    desk = 'insurer';
    open = 'amina';
    update('approve', `Amina booked ${slot.label.toLowerCase()}. The insurer has the request.`);
  }

  function patientScreen() {
    const chips = h('div', 'w-chips', ...[...SYMPTOMS, ...SIGNS].map((name) => {
      const b = key(button(t(name), () => { if (s.picked.has(name)) s.picked.delete(name); else s.picked.add(name); update(`s-${name}`); }, ''), `s-${name}`);
      b.setAttribute('aria-pressed', String(s.picked.has(name)));
      return b;
    }));
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', t('What’s wrong today?'));
    const go = key(button(t('Check my symptoms'), check, 'w-go'), 'check');
    go.disabled = s.picked.size === 0;
    const slots = h('div', 'w-slots', ...SLOTS.map((slot, i) => { const b = key(button('', () => book(slot), ''), `slot-${i}`); b.append(icon('clock'), t(slot.label)); return b; }));
    const booked = s.slot ? h('p', 'w-booked', icon('date'), t(s.slot.label)) : null;
    return {
      symptoms: { title: 'What’s wrong today?', text: 'Pick everything that applies.', below: [chips, go] },
      urgent: { title: 'Get emergency help now', text: 'These signs can be serious. Call your local emergency number or go to the nearest emergency room. Don’t wait for an appointment.', urgent: true },
      slots: { title: 'See a doctor within two days', text: 'It doesn’t look like an emergency. Pick a time.', below: [slots] },
      insurer: { title: 'Your insurer is deciding', text: 'You have nothing to do. We’ll message you with the answer.', below: [booked] },
      declined: { title: 'Your insurer said no', text: 'Your booking is still there. You can pay for the visit yourself, or cancel it for free.', below: [booked] },
      approved: { title: 'Your visit is covered', text: 'Show this code when you arrive. You don’t need any paperwork.', below: [h('div', 'w-code', el('strong', '', CODE), h('span', '', t(s.slot?.label || '')))] },
      seen: { title: 'Get well soon', text: 'Your visit is done. Nothing to pay and nothing to send.' },
    }[s.stage];
  }

  function phone() {
    const now = patientScreen();
    const title = key(el('h3', '', t(now.title)), 'patient');
    title.tabIndex = -1;
    const text = el('p', '', t(now.text));
    const below = (now.below || []).filter(Boolean);
    let body;
    if (chat) {
      // The same steps as a conversation: earlier answers stay above the current question.
      const line = (kind, ...nodes) => h('div', `msg ${kind}`, ...nodes);
      const thread = h('div', 'w-thread');
      if (s.stage !== 'symptoms') thread.append(line('us', el('p', '', t('What’s wrong today?'))), line('you', el('p', '', [...s.picked].map(t).join(', '))));
      if (s.slot) thread.append(line('us', el('p', '', t('See a doctor within two days'))), line('you', el('p', '', t(s.slot.label))));
      thread.append(line(`us${now.urgent ? ' alarm' : ''}`, title, text), ...below.filter((node) => !node.classList.contains('w-booked')));
      body = h('div', 'w-chat', h('div', 'w-chat-top', el('i', 'face f4', 'W'), h('p', '', el('strong', '', 'Wazihealth'), el('span', '', 'WhatsApp'))), thread);
      setTimeout(() => { thread.scrollTop = thread.scrollHeight; }, 0);
    } else {
      body = h('div', `w-app${now.urgent ? ' alarm' : ''} st-${s.stage}`, s.stage === 'symptoms' ? el('p', 'w-hello', t('Hello Amina')) : ['approved', 'seen'].includes(s.stage) ? h('i', 'w-badge', icon('check')) : ['insurer'].includes(s.stage) ? h('i', 'w-badge wait', icon('clock')) : null, title, text, ...below);
    }
    body.lang = french ? 'fr' : 'en';
    $('wz-phone').replaceChildren(h('div', `phone-screen${chat ? ' chat' : ''}${now.urgent && !chat ? ' alarm' : ''}`, h('div', 'phone-bar', el('span', '', '9:41'), el('i')), body));
    const pair = (host, label, names, active, set) => {
      host.setAttribute('aria-label', label);
      host.replaceChildren(...names.map((name, i) => { const b = key(button(name, () => { set(i === 1); update(`${label}-${i}`, name); }, ''), `${label}-${i}`); b.setAttribute('aria-pressed', String(active === (i === 1))); return b; }));
    };
    pair($('wz-where'), 'Where Amina writes', ['App', 'WhatsApp'], chat, (on) => { chat = on; });
    pair($('wz-lang'), 'Amina’s language', ['English', 'Français'], french, (on) => { french = on; });
    const next = { insurer: ['See the insurer decide', 'insurer'], approved: ['See the clinic', 'clinic'] }[s.stage];
    $('wz-jump').hidden = !next;
    if (next) $('wz-jump').replaceChildren(button(next[0], () => { desk = next[1]; update(); $('wz-desk').scrollIntoView({ behavior: App.still.matches ? 'auto' : 'smooth', block: 'start' }); }, 'btn'));
  }

  /* ---------- the four steps, always in view ---------- */

  function steps() {
    const at = { symptoms: 0, urgent: 0, slots: 1, insurer: 2, declined: 2, approved: 3, seen: 4 }[s.stage];
    const items = [
      ['Symptoms', 'Amina', s.stage === 'urgent' ? 'Sent to emergency' : at > 0 ? reported() : 'Amina is choosing', s.stage === 'urgent' ? 'stop' : ''],
      ['Time', 'Amina', s.slot ? s.slot.label : s.stage === 'slots' ? 'Amina is choosing' : ''],
      ['Insurance', 'Insurer', { insurer: 'Waiting for a yes', declined: 'Not covered', approved: 'Approved', seen: 'Approved' }[s.stage] || '', s.stage === 'declined' ? 'stop' : ''],
      ['Visit', 'Clinic', s.stage === 'seen' ? 'Done' : s.stage === 'approved' ? 'Ready' : ''],
    ];
    $('wz-steps').replaceChildren(...items.map(([name, , text, tone], i) => {
      const li = h('li', tone || (i < at ? 'done' : i === at ? 'now' : ''), h('i', '', tone === 'stop' ? icon('close') : i < at ? icon('check') : String(i + 1)), h('p', '', el('strong', '', name), el('span', '', text)));
      if (i === at) li.setAttribute('aria-current', 'step');
      return li;
    }));
  }

  /* ---------- the insurer ---------- */

  function decide(item, yes) {
    item.did = yes ? 'Approved' : 'Declined';
    if (item.id === 'amina') s.stage = yes ? 'approved' : 'declined';
    else open = s.requests.find((x) => !x.did)?.id || item.id;
    update(item.id === 'amina' && yes ? 'tab-clinic' : `r-${open}`, `${item.name}: ${item.did.toLowerCase()}.${item.id === 'amina' ? ' Amina’s phone has the answer.' : ''}`);
  }

  function insurer() {
    const now = s.requests.find((x) => x.id === open) || s.requests[0];
    const queue = h('ul', 'w-queue', ...s.requests.map((item) => {
      const b = key(button('', () => { open = item.id; update(`r-${item.id}`, `${item.name}, ${item.ask}`); }, ''), `r-${item.id}`);
      b.append(el('i', `face ${item.face}`, item.name[0]), h('span', '', el('strong', '', item.name), el('small', '', item.ask)), item.did ? el('em', item.did === 'Approved' ? 'yes' : 'no', item.did) : item.twin ? el('em', 'twin', 'Duplicate?') : el('em', '', item.wait));
      if (item === now) b.setAttribute('aria-current', 'true');
      return h('li', '', b);
    }));
    const levels = ['Can wait', 'Within two days', 'Today', 'Emergency'];
    const gauge = h('div', 'w-gauge', ...levels.map((name, i) => h('span', i === now.advice ? `on l${i}` : '', el('i'), name)));
    gauge.setAttribute('role', 'img');
    gauge.setAttribute('aria-label', `How soon: ${levels[now.advice].toLowerCase()}`);
    const visits = h('div', 'w-visits', ...Array.from({ length: now.all }, (_, i) => el('i', i < now.used ? 'used' : i === now.used ? 'this-one' : '')));
    const detail = h('section', 'tile-in w-case', h('div', 'w-who', el('i', `face ${now.face}`, now.name[0]), h('p', '', el('strong', '', now.name), el('span', 'calm', now.ask))),
      now.twin ? h('div', 'w-twin', icon('alert'), h('p', '', el('strong', '', 'This may be the same visit twice'), el('span', '', now.twin))) : null,
      h('div', 'w-line', el('p', '', 'Reported'), el('strong', '', now.reported)), h('div', 'w-line', el('p', '', 'How soon'), gauge),
      h('div', 'w-line', el('p', '', 'Visits this year'), h('div', '', visits, el('span', 'calm', `This would be number ${now.used + 1} of ${now.all}`))),
      now.did ? h('p', `w-result ${now.did === 'Approved' ? 'yes' : 'no'}`, icon(now.did === 'Approved' ? 'check' : 'close'), `${now.did}. The patient has been told.`)
        : h('div', 'w-actions', key(button('Decline', () => decide(now, false), 'btn quiet'), 'decline'), key(button(now.id === 'amina' ? 'Approve the visit' : 'Approve', () => decide(now, true)), 'approve')));
    return h('div', 'w-insurer', h('section', 'tile-in', el('h3', '', 'Requests'), queue), detail);
  }

  /* ---------- the clinic ---------- */

  const BOOKED = [
    { day: 0, at: 9, long: 1, name: 'Idriss Warsame', why: 'Follow-up' }, { day: 0, at: 11, long: 1, name: 'Hawa Ali', why: 'Check-up' }, { day: 0, at: 14, long: 1, name: 'Samir Haddad', why: 'Knee pain' },
    { day: 1, at: 10.5, long: 1, name: 'Leïla Omar', why: 'Check-up' }, { day: 1, at: 12.25, long: 1, name: 'Yonis Abdi', why: 'Cough' }, { day: 1, at: 16, long: 1, name: 'Nima Farah', why: 'Test results' },
  ];
  const clock = (at) => `${((Math.floor(at) + 11) % 12) + 1}:${String(Math.round((at % 1) * 60)).padStart(2, '0')}`;

  function clinic() {
    const from = 8.75;
    const span = 8.75;
    const amina = s.slot ? { ...s.slot, long: 1, name: 'Amina Diallo', why: reported(), mine: true } : null;
    const cover = { insurer: ['warn', 'Waiting for the insurer'], declined: ['bad', 'Not covered'], approved: ['good', `Covered, ${CODE}`], seen: ['good', 'Seen'] }[s.stage];
    const column = (day, name) => h('div', 'w-day', el('h3', '', name), h('div', 'w-grid', ...[9, 11, 13, 15, 17].map((at) => { const line = el('span', 'w-hour', clock(at)); line.style.top = `${((at - from) / span) * 100}%`; return line; }),
      ...[...BOOKED, amina].filter((x) => x && x.day === day).map((x) => {
        const box = h('div', `w-visit${x.mine ? ` mine ${cover[0]}` : ''}`, el('strong', '', x.name), el('span', '', `${clock(x.at)}, ${x.why.toLowerCase()}`));
        box.style.top = `${((x.at - from) / span) * 100}%`;
        box.style.height = `${(x.long / span) * 100}%`;
        return box;
      })));
    const panel = amina ? h('section', 'tile-in w-case', h('div', 'w-who', el('i', 'face f4', 'A'), h('p', '', el('strong', '', 'Amina Diallo'), el('span', 'calm', s.slot.label))),
      el('span', `tag ${cover[0]}`, cover[1]), h('div', 'w-line', el('p', '', 'Reported'), el('strong', '', reported())), h('div', 'w-line', el('p', '', 'Paperwork'), el('strong', '', s.stage === 'insurer' ? 'Coming with the answer' : 'None')),
      s.stage === 'approved' ? h('div', 'w-actions', key(button('Mark as seen', () => { s.stage = 'seen'; update('again', 'The doctor saw Amina. The visit is done.'); }), 'seen')) : s.stage === 'seen' ? h('div', 'w-actions', key(button('Try another patient', () => { reset(); update('patient', 'Back at the start.'); }, 'btn quiet'), 'again')) : null)
      : h('section', 'tile-in w-case', el('h3', '', s.stage === 'urgent' ? 'Nothing booked' : 'No visit from Amina yet'), el('p', 'calm', s.stage === 'urgent' ? 'Amina was sent to emergency care.' : 'It appears here with the symptoms already filled in.'));
    return h('div', 'w-clinic', h('section', 'tile-in w-days', column(0, 'Today'), column(1, 'Tomorrow')), panel);
  }

  function render() {
    phone();
    steps();
    const waiting = s.requests.filter((x) => !x.did).length;
    $('wz-tabs').replaceChildren(...[['insurer', 'Insurer', 'shield', waiting], ['clinic', 'Clinic', 'date', s.stage === 'approved' ? 1 : 0]].map(([id, name, mark, badge]) => {
      const b = key(button('', () => { desk = id; update(`tab-${id}`, name); }, ''), `tab-${id}`);
      b.append(icon(mark), el('span', '', name));
      if (badge) { b.append(el('em', '', String(badge))); b.setAttribute('aria-label', `${name}, ${count(badge, 'thing')} waiting`); }
      b.setAttribute('aria-pressed', String(desk === id));
      return b;
    }));
    $('wz-view').replaceChildren(desk === 'insurer' ? insurer() : clinic());
  }

  $('restart').addEventListener('click', () => { reset(); update('patient', 'Back at the start.'); });
  reset();
  render();
})();
