// Wazihealth: one request from symptoms to approval, seen by three people. The rules are for show only.
(() => {
  const { $, el, say } = Kit;
  const ROLES = ['patient', 'insurer', 'doctor'];
  const SYMPTOMS = ['Fever', 'Cough', 'Stomach pain', 'Tiredness'];
  const SIGNS = ['Chills', 'Rash', 'Trouble breathing', 'Chest pain'];
  const URGENT = ['Trouble breathing', 'Chest pain'];
  const SLOTS = ['Today, 4:30 PM', 'Tomorrow, 9:00 AM', 'Tomorrow, 2:15 PM'];
  const CODE = 'WZ-4821';
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  let role;
  let s;

  const reset = () => {
    role = 'patient';
    s = { stage: 'symptoms', picked: new Set(), slot: null, log: ['Amina opened Wazihealth'] };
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
    group.append(el('legend', '', label));
    options.forEach((option) => {
      const wrap = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = s.picked.has(option);
      box.addEventListener('change', () => {
        if (box.checked) s.picked.add(option); else s.picked.delete(option);
        $('check').disabled = s.picked.size === 0;
      });
      wrap.append(box, el('span', '', option));
      group.append(wrap);
    });
    return group;
  }

  const reported = () => [...s.picked].join(', ');

  const VIEWS = {
    patient() {
      if (s.stage === 'symptoms') {
        const check = Kit.button('Check my symptoms', () => {
          const urgent = URGENT.some((sign) => s.picked.has(sign));
          go(urgent ? 'urgent' : 'slots', urgent ? 'Serious signs found. Booking stopped' : 'Symptoms checked: see a doctor within two days');
        });
        check.id = 'check';
        check.disabled = s.picked.size === 0;
        return [...heading('What’s wrong today?', 'Pick everything that applies.'), chips('Symptoms', SYMPTOMS), chips('Other signs', SIGNS), actions(check)];
      }
      if (s.stage === 'urgent') {
        const box = el('div', 'urgent');
        box.append(...heading('Get emergency help now', 'These signs can be serious. Call your local emergency number or go to the nearest emergency room. Don’t wait for an appointment.'));
        return [box];
      }
      if (s.stage === 'slots') {
        return [...heading('See a doctor within two days', 'It doesn’t look like an emergency. Pick a time and we’ll ask your insurer about cover.'),
          actions(...SLOTS.map((slot) => Kit.button(slot, () => { s.slot = slot; go('insurer', `Amina booked ${slot.toLowerCase()}`); }, 'btn quiet')))];
      }
      if (s.stage === 'insurer') return heading('Booked. Your insurer is deciding', `Your visit is ${s.slot.toLowerCase()}. You have nothing to do. We'll message you with the answer.`);
      if (s.stage === 'declined') return heading('Your insurer didn’t approve this visit', 'Your booking is still there. You can pay for the visit yourself, or cancel it for free.');
      return [...heading('Your visit is covered', 'Show this code when you arrive. You don’t need any paperwork.'), el('p', 'code', CODE), facts([['Visit', s.slot], ['Code is valid for', '48 hours']])];
    },
    insurer() {
      if (['symptoms', 'slots', 'urgent'].includes(s.stage)) return heading('No request yet', s.stage === 'urgent' ? 'The patient was sent to emergency care, so there is nothing to approve.' : 'A request arrives once the patient has booked.');
      if (s.stage === 'insurer') {
        return [...heading('Cover this consultation?', 'The case is summarized. The decision is yours.'),
          facts([['Patient', 'Ami***'], ['Reported', reported()], ['Advice given', 'See a doctor within two days'], ['Asked to cover', 'One consultation']]),
          actions(Kit.button('Decline', () => go('declined', 'The insurer declined the visit'), 'btn quiet'), Kit.button('Approve the visit', () => go('approved', 'The insurer approved the visit')))];
      }
      return heading(s.stage === 'declined' ? 'You declined this visit' : 'You approved this visit', 'The patient has been told.');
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
