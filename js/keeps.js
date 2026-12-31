// Loyalty Cards: a café's stamp card, from both sides. The shop works on the left, the customer's phone shows the result.
// The café and its customers are invented. Nothing is sent.
(() => {
  const { $, el, button, say } = Kit;
  const { h, svg, icon, columns, count } = App;
  const LOOKS = [
    { name: 'Forest', bg: '#214d3a', ink: '#f3eadc', accent: '#e58a52' },
    { name: 'Rose', bg: '#f3c4cd', ink: '#3a1420', accent: '#c4402a' },
    { name: 'Night', bg: '#16202e', ink: '#eef3fa', accent: '#e8b84a' },
    { name: 'Butter', bg: '#f6d98a', ink: '#33260a', accent: '#2f6b4f' },
    { name: 'Brick', bg: '#a8432b', ink: '#fff3ea', accent: '#f7c469' },
    { name: 'Sky', bg: '#bcd9ef', ink: '#10273a', accent: '#e06a3c' },
  ];
  const SYMBOLS = {
    Star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 17.2 6.4 20.2l1.2-6.2L3 9.6l6.3-.8z',
    Cup: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9.5h1.5a2.5 2.5 0 0 1 0 5H16zM8 3h1.5v3H8zM11.5 3H13v3h-1.5z',
    Heart: 'M12 20.5C5 15.5 3 12 3 8.8A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 9 2.1c0 3.2-2 6.7-9 11.7z',
    Leaf: 'M20 4C10 4 5 8.5 5 14.5c0 1 .2 1.9.5 2.7L3.5 20 5 21.3l2.2-2.6c1 .5 2.1.8 3.3.8C17 19.5 20 13 20 4z',
  };
  const people = [
    { name: 'Leo', face: 'f2', stamps: 4, days: 41, joined: 'March' }, { name: 'Maya', face: 'f1', stamps: 9, days: 2, joined: 'May' },
    { name: 'Inès', face: 'f3', stamps: 9, days: 5, joined: 'June' }, { name: 'Sam', face: 'f4', stamps: 1, days: 1, joined: 'November' },
    { name: 'Theo', face: 'f6', stamps: 6, days: 3, joined: 'April' }, { name: 'Noor', face: 'f7', stamps: 7, days: 36, joined: 'January' },
  ];
  const shop = { name: 'Northside Coffee', reward: 'Free pour-over', look: LOOKS[0], ink: LOOKS[0].ink, symbol: 'Star', total: 10 };
  const week = [31, 24, 27, 35, 48, 62, 22];
  let given = 14;
  let view = App.recall('view', ['home', 'card', 'counter', 'messages'], 'card');
  let person = people[0];
  let notice = null; // the message on the customer's phone
  let popped = false;
  let audience = 0;
  let edited = null;
  const sentLog = [];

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
  const readable = () => contrast(shop.ink, shop.look.bg) >= 4.5;
  const shopName = () => shop.name.trim() || 'Your shop';
  const reward = () => shop.reward.trim() || 'Your reward';
  const visit = (days) => (days === 0 ? 'here now' : days === 1 ? 'yesterday' : `${days} days ago`);
  const isFull = (x) => x.stamps >= shop.total;
  const symbol = (name) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'k-symbol' }, svg('path', { d: SYMBOLS[name] }));
  const key = (node, name) => { node.dataset.key = name; return node; };

  const AUDIENCES = [
    { name: 'One stamp away', who: (x) => x.stamps === shop.total - 1, text: () => `One more visit and the ${reward().toLowerCase()} is yours.` },
    { name: 'Away for a month', who: (x) => x.days > 30, text: () => 'We miss you. Your stamps are still here.' },
    { name: 'Everyone', who: () => true, text: () => 'New beans from Ethiopia are in this week.' },
  ];

  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#kp [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }

  /* ---------- the customer's phone ---------- */

  function pass(holder, landed) {
    const node = h('div', 'pass', h('div', 'pass-top', el('strong', '', shopName()), el('span', '', `${holder.stamps} of ${shop.total}`)),
      h('div', 'stamps', ...Array.from({ length: shop.total }, (_, i) => { const on = i < holder.stamps; const spot = el('span', `${on ? 'on' : ''}${landed && i === holder.stamps - 1 ? ' pop' : ''}`); if (on) spot.append(symbol(shop.symbol)); return spot; })),
      h('div', 'pass-foot', h('p', '', el('span', '', 'Reward'), el('strong', '', reward())), h('p', '', el('span', '', 'Member'), el('strong', '', holder.name))));
    node.style.setProperty('--pass-bg', shop.look.bg);
    node.style.setProperty('--pass-ink', shop.ink);
    node.style.setProperty('--pass-accent', shop.look.accent);
    node.style.setProperty('--per-row', shop.total === 6 ? 3 : shop.total / 2);
    node.querySelector('.stamps').setAttribute('role', 'img');
    node.querySelector('.stamps').setAttribute('aria-label', `${holder.stamps} of ${shop.total} stamps`);
    return node;
  }

  function phone() {
    const alert = notice ? h('div', 'k-notice', h('i', '', symbol(shop.symbol)), h('p', '', el('strong', '', shopName()), el('span', '', notice))) : null;
    if (alert) { alert.firstChild.style.background = shop.look.bg; alert.firstChild.style.color = shop.ink; }
    $('kp-phone').replaceChildren(h('div', 'phone-screen', h('div', 'phone-bar', el('span', '', '9:41'), el('i')), alert, h('div', 'k-wallet', el('p', 'k-wallet-title', 'Wallet'), pass(person, popped), h('div', 'k-behind', el('i'), el('i'))),
      el('p', 'k-foot', isFull(person) ? 'Show this card to get your reward' : `${count(shop.total - person.stamps, 'stamp')} to go`)));
    $('kp-owner').textContent = `${person.name}’s phone`;
    popped = false;
  }

  /* ---------- the shop's side ---------- */

  const face = (x) => el('i', `face ${x.face}`, x.name[0]);

  function stampPerson(x) {
    person = x;
    notice = null;
    if (isFull(x)) { x.stamps = 0; given += 1; notice = `Enjoy your ${reward().toLowerCase()}. A new card has started.`; }
    else { x.stamps += 1; popped = true; if (isFull(x)) notice = `Your ${reward().toLowerCase()} is ready.`; }
    if (x.days) week[5] += 1;
    x.days = 0;
    update('stamp', isFull(x) ? `${x.name}’s card is full. The reward is ready.` : x.stamps ? `${x.name} has ${x.stamps} of ${shop.total}.` : `${x.name} got the reward. A new card has started.`);
  }

  function peopleRows(items, act) {
    return h('ul', 'k-people', ...items.map((x) => {
      const b = key(button('', () => act(x), ''), `p-${x.name}`);
      const bar = el('i');
      bar.style.width = `${(x.stamps / shop.total) * 100}%`;
      b.append(face(x), h('span', '', el('strong', '', x.name), el('small', '', x.days ? `Last visit ${visit(x.days)}` : 'Here now')), h('span', 'track-bar', bar), el('b', '', `${x.stamps}/${shop.total}`));
      if (x === person) b.setAttribute('aria-current', 'true');
      return h('li', '', b);
    }));
  }

  const VIEWS = {
    home() {
      const close = people.filter((x) => x.stamps >= shop.total - 1);
      const away = people.filter(AUDIENCES[1].who);
      const openCounter = (x) => { person = x; notice = null; view = 'counter'; update('stamp', `${x.name}, ${x.stamps} of ${shop.total}`); };
      const code = el('img', 'k-code');
      Object.assign(code, { src: 'art/keeps-code.svg', alt: 'A code to scan with a phone camera', width: 160, height: 160 });
      const input = el('input');
      Object.assign(input, { maxLength: 14, autocomplete: 'off', placeholder: 'First name', id: 'kp-join' });
      input.setAttribute('aria-label', 'New customer’s first name');
      const join = el('button', 'btn', 'Join');
      join.type = 'submit';
      const form = h('form', 'ask-line', input, join);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = input.value.trim();
        if (!name) { input.focus(); return; }
        if (people.length < 9) people.unshift({ name, face: 'f5', stamps: 0, days: 0, joined: 'today' });
        [person] = people;
        notice = `Welcome, ${name}. Your card is ready.`;
        update('go-counter', `${name} joined. The card is on the phone.`);
      });
      return [h('div', 'row-top', h('h2', '', 'This week')),
        h('div', 'k-stats', h('section', 'tile-in', el('h3', '', 'Visits'), el('p', 'big-number', String(week.reduce((a, b) => a + b))), columns(week, 'cols', 5), h('p', 'k-days', ...'MTWTFSS'.split('').map((d) => el('span', '', d)))),
          h('section', 'tile-in', el('h3', '', 'Cards in phones'), el('p', 'big-number', String(people.length + 206)), h('p', 'calm', 'No app to install')),
          h('section', 'tile-in', el('h3', '', 'Rewards given'), el('p', 'big-number', String(given)), h('p', 'calm', reward()))),
        h('div', 'k-two', h('div', 'k-stack', h('section', 'tile-in', el('h3', '', 'Almost there'), close.length ? peopleRows(close, openCounter) : el('p', 'calm', 'Nobody is one stamp away right now.')),
          away.length ? h('section', 'tile-in', h('div', 'row-top', el('h3', '', 'Not seen for a month'), button('Write to them', () => { view = 'messages'; audience = 1; edited = null; update('send', 'Message for people away for a month.'); }, 'btn quiet')), peopleRows(away, openCounter)) : null),
          h('section', 'tile-in k-join', h('div', '', el('h3', '', 'On the counter'), el('p', 'calm', 'Customers scan it to join. Try it: it opens this page.'), form), code))];
    },

    card() {
      const field = (label, name, max) => {
        const input = el('input');
        Object.assign(input, { maxLength: max, value: shop[name], autocomplete: 'off' });
        input.dataset.key = name;
        input.addEventListener('input', () => { shop[name] = input.value; phone(); });
        return h('label', 'field', label, input);
      };
      const choice = (label, items, current, draw, pick) => {
        const group = h('div', `k-choice pick-${label.toLowerCase()}`, ...items.map((item) => {
          const b = key(button('', () => { pick(item); update(`${label}-${item.name || item}`, `${label}: ${item.name || item}`); }, ''), `${label}-${item.name || item}`);
          draw(b, item);
          b.setAttribute('aria-pressed', String(item === current));
          return b;
        }));
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', label);
        return h('div', 'k-field', el('p', '', label), group);
      };
      const color = el('input');
      Object.assign(color, { type: 'color', value: shop.ink, id: 'kp-ink' });
      color.addEventListener('input', () => { shop.ink = color.value; phone(); check(); });
      const note = h('div', 'k-check');
      const check = () => {
        note.className = `k-check ${readable() ? 'good' : 'bad'}`;
        note.replaceChildren(icon(readable() ? 'check' : 'alert'), el('span', '', readable() ? 'Easy to read' : 'Too faint to read'));
        if (!readable()) note.append(button('Fix it', () => { shop.ink = contrast('#ffffff', shop.look.bg) > contrast('#14211c', shop.look.bg) ? '#ffffff' : '#14211c'; update(null, 'Fixed. The text is easy to read.'); $('kp-ink').focus({ preventScroll: true }); }, 'btn'));
      };
      check();
      return [h('div', 'row-top', el('h2', '', 'Your card')),
        h('section', 'tile-in k-studio', h('div', 'k-pair', field('Shop name', 'name', 22), field('Reward', 'reward', 24)),
          choice('Look', LOOKS, shop.look, (b, look) => { b.style.setProperty('--bg', look.bg); b.style.setProperty('--ink', look.ink); b.style.setProperty('--accent', look.accent); b.append(el('i'), el('span', '', look.name)); }, (look) => { shop.look = look; shop.ink = look.ink; }),
          h('div', 'k-pair', choice('Stamp', Object.keys(SYMBOLS), shop.symbol, (b, name) => { b.append(symbol(name)); b.setAttribute('aria-label', name); }, (name) => { shop.symbol = name; }),
            choice('Visits', [6, 8, 10], shop.total, (b, n) => { b.textContent = n; b.setAttribute('aria-label', `${n} visits for a reward`); }, (n) => { shop.total = n; people.forEach((x) => { x.stamps = Math.min(x.stamps, n); }); })),
          h('div', 'k-ink', h('label', '', 'Text color', color), note))];
    },

    counter() {
      const x = person;
      const b = key(button(isFull(x) ? `Give the ${reward().toLowerCase()}` : 'Add a stamp', () => stampPerson(x), `k-stamp${isFull(x) ? ' full' : ''}`), 'stamp');
      b.prepend(isFull(x) ? icon('check') : symbol(shop.symbol));
      const spots = h('div', 'k-spots', ...Array.from({ length: shop.total }, (_, i) => el('i', i < x.stamps ? 'on' : '')));
      return [h('div', 'row-top', el('h2', '', 'At the counter')), h('div', 'k-two', h('section', 'tile-in', el('h3', '', 'Customers'), peopleRows(people, (y) => { person = y; notice = null; update(`p-${y.name}`, `${y.name}, ${y.stamps} of ${shop.total}`); })),
        h('section', 'tile-in k-pad', h('div', 'k-who', face(x), h('p', '', el('strong', '', x.name), el('span', 'calm', x.joined === 'today' ? 'Joined today' : `Member since ${x.joined}`))), h('p', 'k-count', el('strong', '', String(x.stamps)), ` of ${shop.total}`), spots, b))];
    },

    messages() {
      const now = AUDIENCES[audience];
      const reached = people.filter(now.who);
      const text = edited ?? now.text();
      const area = el('textarea');
      Object.assign(area, { rows: 3, maxLength: 90, value: text });
      area.setAttribute('aria-label', 'Message');
      const send = key(button('', () => {
        [person] = reached.includes(person) ? [person] : reached;
        notice = area.value.trim();
        sentLog.unshift({ text: notice, who: reached.map((x) => x.name) });
        sentLog.length = Math.min(sentLog.length, 3);
        update('send', `Shown on ${reached.length} phones. Nothing was really sent.`);
      }), 'send');
      const label = () => { send.textContent = `Send to ${count(reached.length, 'person', 'people')}`; send.disabled = !reached.length || !area.value.trim(); };
      area.addEventListener('input', () => { edited = area.value; label(); });
      label();
      const picks = h('div', 'k-audience', ...AUDIENCES.map((option, i) => {
        const size = people.filter(option.who).length;
        const b = key(button('', () => { audience = i; edited = null; update(`a-${i}`, `${option.name}, ${count(size, 'person', 'people')}`); }, ''), `a-${i}`);
        b.append(el('strong', '', option.name), h('span', 'k-heads', ...people.filter(option.who).slice(0, 5).map(face)), el('small', '', count(size, 'person', 'people')));
        b.setAttribute('aria-pressed', String(i === audience));
        return b;
      }));
      picks.setAttribute('role', 'group');
      picks.setAttribute('aria-label', 'Who gets the message');
      return [h('div', 'row-top', el('h2', '', 'Write to them')), picks, h('section', 'tile-in k-write', area, h('div', 'row-top', el('p', 'calm', reached.length ? `Goes to ${App.list(reached.map((x) => x.name))}` : 'Nobody fits this right now'), send)),
        sentLog.length ? h('section', 'tile-in', el('h3', '', 'Sent'), h('ul', 'k-log', ...sentLog.map((item) => h('li', '', el('p', '', item.text), el('span', 'calm', App.list(item.who)))))) : null];
    },
  };

  function render() {
    App.nav($('kp-nav'), [{ id: 'home', label: 'Overview', icon: 'home' }, { id: 'card', label: 'Card', icon: 'card' }, { id: 'counter', label: 'Counter', icon: 'stamp' }, { id: 'messages', label: 'Messages', icon: 'message' }], view,
      (id) => { view = id; if (id !== 'messages') notice = null; update(null, { home: 'Overview', card: 'Card', counter: 'Counter', messages: 'Messages' }[id]); });
    $('kp-view').replaceChildren(...VIEWS[view]().filter(Boolean));
    phone();
  }

  render();
})();
