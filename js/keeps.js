// Keeps: design a stamp card, stamp it at the counter, then write to the people who hold it.
// The customers are invented. Nothing is sent.
(() => {
  const { $, el, say } = Kit;
  const TOTAL = 10;
  const LOOKS = [
    { name: 'Forest', bg: '#214d3a', ink: '#f3eadc', accent: '#d9743f' },
    { name: 'Lilac', bg: '#ecdcfb', ink: '#23143a', accent: '#d94a2b' },
    { name: 'Night', bg: '#16202e', ink: '#eef3fa', accent: '#e8b84a' },
  ];
  let look = LOOKS[0];
  let ink = look.ink;
  let count = 4;

  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  function renderCard(stampedNow) {
    const pass = $('pass');
    pass.style.setProperty('--pass-bg', look.bg);
    pass.style.setProperty('--pass-ink', ink);
    pass.style.setProperty('--pass-accent', look.accent);
    $('pass-name').textContent = $('shop').value.trim() || 'Your shop';
    $('pass-reward').textContent = $('reward').value.trim() || 'Your reward';
    renderNote();
    $('pass-count').textContent = `${count}/${TOTAL}`;
    $('stamps').setAttribute('aria-label', `${count} of ${TOTAL} stamps`);
    $('stamps').replaceChildren(...Array.from({ length: TOTAL }, (_, i) => {
      const on = i < count;
      return el('span', `${on ? 'on' : ''}${stampedNow && i === count - 1 ? ' pop' : ''}`, on ? '★' : String(i + 1));
    }));
    const full = count === TOTAL;
    $('stamp').textContent = full ? 'Give the reward' : 'Add a stamp';
    $('stamp-note').textContent = full ? 'The card is full. The reward is ready.' : `${TOTAL - count} to go`;
  }

  function renderContrast() {
    const ok = contrast(ink, look.bg) >= 4.5;
    const box = $('contrast');
    box.className = ok ? 'check good' : 'check bad';
    box.replaceChildren(el('span', '', ok ? 'The text is easy to read.' : 'This text is too faint to read on the card.'));
    if (!ok) {
      box.append(Kit.button('Fix it', () => {
        ink = contrast('#ffffff', look.bg) > contrast('#14211c', look.bg) ? '#ffffff' : '#14211c';
        $('ink').value = ink;
        render();
        $('ink').focus();
        say('Fixed. The text is easy to read.');
      }, 'btn quiet'));
    }
  }

  // The counter: everyone who holds a card.
  const people = [
    { name: 'Maya', stamps: 9, days: 2 },
    { name: 'Inès', stamps: 9, days: 5 },
    { name: 'Leo', stamps: 4, days: 41 },
    { name: 'Sam', stamps: 1, days: 1 },
  ];
  const AUDIENCES = [
    { name: 'One stamp away', who: (x) => x.stamps === TOTAL - 1, text: () => `One more visit and the ${reward()} is yours.` },
    { name: 'Away for a month', who: (x) => x.days > 30, text: () => 'We miss you. Your stamps are still here.' },
    { name: 'Everyone', who: () => true, text: () => 'New beans from Ethiopia are in this week.' },
  ];
  let audience = AUDIENCES[0];
  let edited = null;
  let sent = false;
  const reward = () => ($('reward').value.trim() || 'reward').toLowerCase();
  const reached = () => people.filter(audience.who);
  const visit = (days) => (days === 0 ? 'here now' : days === 1 ? 'yesterday' : `${days} days ago`);

  function renderPeople(focusName) {
    $('people').replaceChildren(...people.map((person) => {
      const li = el('li');
      const text = el('div');
      text.append(el('strong', '', person.name), el('p', '', `${person.stamps} of ${TOTAL}, ${visit(person.days)}`));
      const full = person.stamps === TOTAL;
      const b = Kit.button(full ? 'Give the reward' : 'Stamp', () => {
        person.stamps = full ? 0 : person.stamps + 1;
        person.days = 0;
        sent = false;
        renderPeople(person.name);
        renderNote();
        say(full ? `${person.name} got the reward. A new card has started.` : `${person.name} has ${person.stamps} of ${TOTAL}.`);
      }, full ? 'btn' : 'btn quiet');
      b.setAttribute('aria-label', `${b.textContent}: ${person.name}`);
      li.append(text, b);
      if (person.name === focusName) setTimeout(() => b.focus({ preventScroll: true }), 0);
      return li;
    }));
    $('join').hidden = people.length >= 7;
  }

  function renderNote() {
    const size = reached().length;
    const text = edited ?? audience.text();
    if (document.activeElement !== $('note')) $('note').value = text;
    $('lock-shop').textContent = $('shop').value.trim() || 'Your shop';
    $('lock-text').textContent = text || 'Your message';
    $('lock').style.background = look.bg;
    $('lock').style.color = look.ink;
    $('send').textContent = `Send to ${size} ${size === 1 ? 'person' : 'people'}`;
    $('send').disabled = !size || !text.trim() || sent;
    $('sent').textContent = sent ? `This would reach ${reached().map((x) => x.name).join(', ')}. Nothing was really sent.` : size ? `Goes to ${reached().map((x) => x.name).join(', ')}.` : 'Nobody fits this right now.';
  }

  AUDIENCES.forEach((option, i) => {
    const label = el('label');
    const input = el('input');
    input.type = 'radio';
    input.name = 'audience';
    input.checked = i === 0;
    input.addEventListener('change', () => { audience = option; edited = null; sent = false; renderNote(); });
    label.append(input, el('span', '', option.name));
    $('audiences').append(label);
  });
  $('note').addEventListener('input', () => { edited = $('note').value; sent = false; renderNote(); });
  $('send').addEventListener('click', () => { sent = true; renderNote(); say($('sent').textContent); });
  $('join').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('join-name').value.trim();
    if (!name) { $('join-name').focus(); return; }
    people.unshift({ name, stamps: 1, days: 0 });
    $('join-name').value = '';
    sent = false;
    renderPeople(name);
    renderNote();
    say(`${name} joined with one stamp.`);
  });

  function render() {
    renderCard();
    renderContrast();
  }

  LOOKS.forEach((option, i) => {
    const label = el('label');
    const input = el('input');
    input.type = 'radio';
    input.name = 'look';
    input.checked = i === 0;
    input.addEventListener('change', () => {
      look = option;
      ink = option.ink;
      $('ink').value = ink;
      render();
    });
    const face = el('span', '', option.name);
    face.style.background = option.bg;
    face.style.color = option.ink;
    label.append(input, face);
    $('looks').append(label);
  });

  $('ink').value = ink;
  $('ink').addEventListener('input', () => { ink = $('ink').value; render(); });
  ['shop', 'reward'].forEach((id) => $(id).addEventListener('input', () => renderCard()));
  $('stamp').addEventListener('click', () => {
    if (count === TOTAL) {
      count = 0;
      renderCard();
      $('stamp-note').textContent = 'Reward given. A new card has started.';
    } else {
      count += 1;
      renderCard(true);
    }
    say(`${count} of ${TOTAL} stamps. ${$('stamp-note').textContent}`);
  });

  renderPeople();
  render();
})();
