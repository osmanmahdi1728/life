// Wazihealth: one request from symptoms to approval, seen by three people. The rules are for show only.
(() => {
  const { $, el, say } = Kit;
  const ROLES = ['patient', 'insurer', 'doctor'];
  const SYMPTOMS = ['Fever', 'Cough', 'Stomach pain', 'Tiredness'];
  const SIGNS = ['Chills', 'Rash', 'Trouble breathing', 'Chest pain'];
  // The patient's side runs in two languages and two places. The clinic's side stays the same.
  const FR = {
    Fever: 'Fièvre', Cough: 'Toux', 'Stomach pain': 'Mal de ventre', Tiredness: 'Fatigue', Chills: 'Frissons', Rash: 'Éruption cutanée', 'Trouble breathing': 'Difficulté à respirer', 'Chest pain': 'Douleur à la poitrine',
    'Today, 4:30 PM': 'Aujourd’hui, 16 h 30', 'Tomorrow, 9:00 AM': 'Demain, 9 h', 'Tomorrow, 2:15 PM': 'Demain, 14 h 15',
    'What’s wrong today?': 'Qu’est-ce qui ne va pas aujourd’hui ?', 'Pick everything that applies.': 'Choisissez tout ce qui s’applique.', Symptoms: 'Symptômes', 'Other signs': 'Autres signes', 'Check my symptoms': 'Vérifier mes symptômes',
    'Get emergency help now': 'Demandez de l’aide d’urgence maintenant',
    'These signs can be serious. Call your local emergency number or go to the nearest emergency room. Don’t wait for an appointment.': 'Ces signes peuvent être graves. Appelez les urgences ou allez aux urgences les plus proches. N’attendez pas un rendez-vous.',
    'See a doctor within two days': 'Voyez un médecin d’ici deux jours',
    'It doesn’t look like an emergency. Pick a time and we’ll ask your insurer about cover.': 'Cela ne ressemble pas à une urgence. Choisissez une heure et nous demanderons à votre assureur si la visite est couverte.',
    'Booked. Your insurer is deciding': 'C’est réservé. Votre assureur décide',
    'You have nothing to do. We’ll message you with the answer.': 'Vous n’avez rien à faire. Nous vous enverrons la réponse.',
    'Your insurer didn’t approve this visit': 'Votre assureur n’a pas approuvé cette visite',
    'Your booking is still there. You can pay for the visit yourself, or cancel it for free.': 'Votre rendez-vous est maintenu. Vous pouvez payer la visite vous-même ou l’annuler sans frais.',
    'Your visit is covered': 'Votre visite est couverte', 'Show this code when you arrive. You don’t need any paperwork.': 'Montrez ce code à votre arrivée. Aucun papier n’est nécessaire.',
    Visit: 'Visite', 'Code is valid for': 'Code valable', '48 hours': '48 heures',
  };
  let french = false;
  let chat = false;
  const t = (text) => (french ? FR[text] || text : text);
  const URGENT = ['Trouble breathing', 'Chest pain'];
  const SLOTS = ['Today, 4:30 PM', 'Tomorrow, 9:00 AM', 'Tomorrow, 2:15 PM'];
  const CODE = 'WZ-4821';
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  let role;
  let s;

  const reset = () => {
    role = 'patient';
    s = {
      stage: 'symptoms', picked: new Set(), slot: null, log: ['Amina opened Wazihealth'],
      others: [
        { name: 'Kof***', ask: 'Blood test after a week of fever' },
        { name: 'Fat***', ask: 'One consultation', flag: 'Same patient and same clinic as a visit already paid on Monday' },
      ],
    };
  };
  const TURN = { symptoms: 'patient', slots: 'patient', insurer: 'insurer', approved: 'doctor' };

  const go = (stage, line) => {
    s.stage = stage;
    s.log.push(line);
    render();
    $('screen').focus({ preventScroll: true });
    say(line);
  };

  const heading = (title, text) => [el('h3', '', title), el('p', 'say', text)];
  const actions = (...buttons) => {
    const box = el('div', 'actions');
    box.append(...buttons);
    return box;
  };
  const facts = (rows) => {
    const list = el('dl', 'facts');
    rows.forEach(([key, value]) => {
      const row = el('div');
      row.append(el('dt', '', key), el('dd', '', value));
      list.append(row);
    });
    return list;
  };

  function chips(label, options) {
    const group = el('fieldset', 'chips');
    group.append(el('legend', '', t(label)));
    options.forEach((option) => {
      const wrap = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = s.picked.has(option);
      box.addEventListener('change', () => {
        if (box.checked) s.picked.add(option); else s.picked.delete(option);
        $('check').disabled = s.picked.size === 0;
      });
      wrap.append(box, el('span', '', t(option)));
      group.append(wrap);
    });
    return group;
  }

  const reported = () => [...s.picked].join(', ');

  // What the patient reads, without deciding how it is shown.
  function patientParts() {
    if (s.stage === 'symptoms') {
      const check = Kit.button(t('Check my symptoms'), () => {
        const urgent = URGENT.some((sign) => s.picked.has(sign));
        go(urgent ? 'urgent' : 'slots', urgent ? 'Serious signs found. Booking stopped' : 'Symptoms checked: see a doctor within two days');
      });
      check.id = 'check';
      check.disabled = s.picked.size === 0;
      return { title: 'What’s wrong today?', text: t('Pick everything that applies.'), below: [chips('Symptoms', SYMPTOMS), chips('Other signs', SIGNS), actions(check)] };
    }
    if (s.stage === 'urgent') return { urgent: true, title: 'Get emergency help now', text: t('These signs can be serious. Call your local emergency number or go to the nearest emergency room. Don’t wait for an appointment.') };
    if (s.stage === 'slots') {
      return { title: 'See a doctor within two days', text: t('It doesn’t look like an emergency. Pick a time and we’ll ask your insurer about cover.'),
        below: [actions(...SLOTS.map((slot) => Kit.button(t(slot), () => { s.slot = slot; go('insurer', `Amina booked ${slot.toLowerCase()}`); }, 'btn quiet')))] };
    }
    if (s.stage === 'insurer') return { title: 'Booked. Your insurer is deciding', text: `${t(s.slot)}. ${t('You have nothing to do. We’ll message you with the answer.')}` };
    if (s.stage === 'declined') return { title: 'Your insurer didn’t approve this visit', text: t('Your booking is still there. You can pay for the visit yourself, or cancel it for free.') };
    return { title: 'Your visit is covered', text: t('Show this code when you arrive. You don’t need any paperwork.'), below: [el('p', 'code', CODE), facts([[t('Visit'), t(s.slot)], [t('Code is valid for'), t('48 hours')]])] };
  }

  function patientSettings() {
    const bar = el('div', 'patient-bar');
    const pair = (label, names, active, set) => {
      const group = el('div', 'segments two');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', label);
      names.forEach((name, i) => {
        const b = Kit.button(name, () => {
          set(i === 1);
          render();
          $('screen').querySelector(`[aria-label="${label}"]`).children[i].focus({ preventScroll: true });
        }, '');
        b.setAttribute('aria-pressed', String(active === (i === 1)));
        group.append(b);
      });
      bar.append(group);
    };
    pair('Where the patient writes', ['App', 'WhatsApp'], chat, (on) => { chat = on; });
    pair('Patient’s language', ['English', 'Français'], french, (on) => { french = on; });
    return bar;
  }

  // The same steps as a conversation: earlier answers stay above the current question.
  function asChat(now) {
    const thread = el('div', 'thread');
    const bubble = (kind, ...nodes) => { const b = el('div', `msg ${kind}`); b.append(...nodes); thread.append(b); };
    if (s.stage !== 'symptoms') {
      bubble('from-us', el('p', '', t('What’s wrong today?')));
      bubble('from-you', el('p', '', [...s.picked].map(t).join(', ')));
    }
    if (s.slot) {
      bubble('from-us', el('p', '', t('See a doctor within two days')));
      bubble('from-you', el('p', '', t(s.slot)));
    }
    bubble(now.urgent ? 'from-us alarm' : 'from-us', el('h3', '', t(now.title)), el('p', '', now.text), ...(now.below && s.stage !== 'symptoms' && s.stage !== 'slots' ? now.below : []));
    if (s.stage === 'symptoms' || s.stage === 'slots') thread.append(...now.below);
    return thread;
  }

  function otherRequests() {
    if (!s.others.length) return [];
    const list = el('ul', 'others');
    s.others.forEach((item) => {
      const li = el('li');
      const text = el('div');
      text.append(el('strong', '', item.name), el('p', '', item.ask));
      if (item.flag) text.append(el('span', 'pill held', 'Possible duplicate'), el('p', '', `${item.flag}.`));
      li.append(text);
      if (item.did) li.append(el('span', 'pill done', item.did));
      else {
        const decide = (label, did, quiet) => {
          const b = Kit.button(label, () => { item.did = did; render(); $('screen').focus({ preventScroll: true }); say(`${item.name}: ${did}.`); }, quiet ? 'btn quiet' : 'btn');
          b.setAttribute('aria-label', `${label}: ${item.name}`);
          return b;
        };
        const box = el('div', 'pair');
        box.append(decide('Decline', 'Declined', true), decide('Approve', 'Approved', true));
        li.append(box);
      }
      list.append(li);
    });
    return [el('h4', '', 'Also waiting'), list];
  }

  const VIEWS = {
    patient() {
      const now = patientParts();
      const body = el('div', 'patient');
      if (french) body.lang = 'fr';
      if (chat) body.append(asChat(now));
      else {
        const top = [el('h3', '', t(now.title)), el('p', 'say', now.text)];
        if (now.urgent) { const box = el('div', 'urgent'); box.append(...top); body.append(box); } else body.append(...top, ...(now.below || []));
      }
      return [patientSettings(), body];
    },
    insurer() {
      if (['symptoms', 'slots', 'urgent'].includes(s.stage)) return heading('No request from Amina yet', s.stage === 'urgent' ? 'The patient was sent to emergency care, so there is nothing to approve.' : 'A request arrives once the patient has booked.').concat(otherRequests());
      if (s.stage === 'insurer') {
        return [...heading('Cover this consultation?', 'The case is summarized. The decision is yours.'),
          facts([['Patient', 'Ami***'], ['Reported', reported()], ['Advice given', 'See a doctor within two days'], ['Asked to cover', 'One consultation']]),
          actions(Kit.button('Decline', () => go('declined', 'The insurer declined the visit'), 'btn quiet'), Kit.button('Approve the visit', () => go('approved', 'The insurer approved the visit'))), ...otherRequests()];
      }
      return heading(s.stage === 'declined' ? 'You declined this visit' : 'You approved this visit', 'The patient has been told.').concat(otherRequests());
    },
    doctor() {
      if (['symptoms', 'slots', 'urgent'].includes(s.stage)) return heading('No visit booked', 'Bookings appear here with the symptoms already filled in.');
      const cover = { insurer: 'Waiting for the insurer', declined: 'Not covered', approved: `Approved, ${CODE}`, seen: `Approved, ${CODE}` }[s.stage];
      const rows = facts([['Visit', s.slot], ['Reported', reported()], ['Insurance', cover]]);
      if (s.stage === 'approved') return [...heading('Amina Diallo', 'Everything is ready for the visit.'), rows, actions(Kit.button('Mark as seen', () => go('seen', 'The doctor saw Amina')))];
      return [...heading('Amina Diallo', s.stage === 'seen' ? 'Visit complete.' : 'You can prepare now. The insurance answer will appear here.'), rows];
    },
  };

  function render() {
    tabs.forEach((tab) => {
      const selected = tab.dataset.role === role;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.querySelector('.turn').hidden = TURN[s.stage] !== tab.dataset.role;
    });
    $('screen').setAttribute('aria-labelledby', `tab-${role}`);
    const body = el('div', 'fresh');
    body.append(...VIEWS[role]());
    $('screen').replaceChildren(body);
    $('trail').replaceChildren(...s.log.map((line) => el('li', '', line)));
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => { role = tab.dataset.role; render(); });
    tab.addEventListener('keydown', (event) => {
      const next = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      role = ROLES[next];
      render();
      tabs[next].focus();
    });
  });
  $('restart').addEventListener('click', () => { reset(); render(); say('Back at the start.'); });

  reset();
  render();
})();
