// Homepage: the four "What I can do" lines, and the before and after form.
(() => {
  const tabs = [...document.querySelectorAll('#acts [role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

  function choose(tab) {
    tabs.forEach((other, i) => {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => choose(tab));
    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowDown: (i + 1) % tabs.length,
        ArrowUp: (i + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      choose(tabs[next]);
      tabs[next].focus();
    });
  });

  // The first line plays when the section is reached, not while it is still below the screen.
  const acts = document.getElementById('acts');
  if ('IntersectionObserver' in window) {
    acts.classList.add('waiting');
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      acts.classList.remove('waiting');
      observer.disconnect();
    }, { threshold: 0.35 }).observe(acts);
  }

  const FIELDS = [
    ['Full name', 'known'], ['Date of birth', 'known'], ['Phone', 'known'], ['Email', 'known'], ['Home address', 'known'],
    ['How did you hear about us?', 'unused'], ['Reason for visit', 'keep'], ['Day', 'keep'], ['Time', 'keep'],
  ];
  const NOTES = {
    before: 'A clinic asks for nine things to book a visit. Press After to see what is needed.',
    after: 'Three fields are left. Five were already on file, and nobody used the sixth.',
  };
  const form = document.getElementById('fake-form');
  const buttons = [...document.querySelectorAll('[data-form]')];

  form.append(...FIELDS.map(([label, kind]) => {
    const row = document.createElement('span');
    row.className = kind === 'keep' ? 'keep' : 'cut';
    row.textContent = label;
    return row;
  }));

  function compare(state, announce) {
    const shown = FIELDS.filter(([, kind]) => state === 'before' || kind === 'keep').map(([label]) => label);
    form.className = `fake-form ${state}`;
    form.setAttribute('aria-label', `Booking form with ${shown.length} fields: ${shown.join(', ')}`);
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.form === state)));
    document.getElementById('form-note').textContent = NOTES[state];
    if (announce) document.getElementById('live').textContent = NOTES[state];
  }
  buttons.forEach((button) => button.addEventListener('click', () => compare(button.dataset.form, true)));
  compare('before');
})();
