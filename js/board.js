// Morning Board: a dashboard that opens with the answer. The bakery chain and its numbers are invented.
(() => {
  const { $, el, button, say, money } = Kit;
  const { h, svg, icon, columns, count } = App;

  // Every sentence, card and answer below is worked out from these numbers.
  const DAYS = {
    today: {
      label: 'Today', date: 'Saturday, March 6', against: 'last Saturday', before: 12500, orders: 1390, ordersBefore: 1344,
      shops: [['Plateau', 4180, 4000], ['Mile End', 3620, 3500], ['Verdun', 2240, 3000], ['Laval', 2960, 2900]],
      hours: [['7', 900], ['8', 1900], ['9', 2300], ['10', 1800], ['11', 1600], ['12', 2100], ['1', 1500], ['2', 900]],
      sold: [['Croissants', 3900], ['Sourdough', 3120], ['Coffee', 2990], ['Sandwiches', 2990]],
      tasks: [
        { text: 'Verdun’s flour order, $640', from: 'Same as last week', act: 'Approve', did: 'Approved', icon: 'orders' },
        { text: 'Wedding cake for June 12', from: 'Mile End, 80 guests', act: 'Accept', did: 'Accepted', icon: 'date' },
        { text: 'Tomorrow’s 6 a.m. shift is empty', from: 'Laval, Nadia offered', act: 'Give it to Nadia', did: 'Nadia has it', icon: 'member' },
        { text: 'The big oven is due for service', from: 'Plateau, last done in January', act: 'Book it', did: 'Booked', icon: 'gear' },
      ],
      // The hours of the shop that is behind. The other shops share the rest.
      odd: { shop: 'Verdun', hours: [0, 130, 430, 420, 370, 440, 280, 170] },
      why: { Verdun: { text: 'It opened 90 minutes late. After that it kept pace with the others.', task: { text: 'Ask Verdun why it opened late', from: 'Message to the shop', act: 'Send', did: 'Sent', icon: 'message' } } },
    },
    rain: {
      label: 'Rainy Tuesday', date: 'Tuesday, March 9', against: 'last Tuesday', before: 9900, orders: 1012, ordersBefore: 1064,
      shops: [['Plateau', 2450, 3000], ['Mile End', 2380, 2600], ['Verdun', 1900, 2100], ['Laval', 2310, 2200]],
      hours: [['7', 600], ['8', 1700], ['9', 1500], ['10', 1000], ['11', 900], ['12', 1740], ['1', 1000], ['2', 600]],
      sold: [['Coffee', 3200], ['Croissants', 2600], ['Sandwiches', 1900], ['Sourdough', 1340]],
      tasks: [{ text: 'Bake fewer croissants tomorrow', from: 'More rain is coming', act: 'Approve', did: 'Approved', icon: 'clock' },
        { text: 'Two staff could go home early', from: 'Verdun, after 1 p.m.', act: 'Offer it', did: 'Offered', icon: 'member' },
        { text: 'Milk delivery moved to noon', from: 'Mile End', act: 'Confirm', did: 'Confirmed', icon: 'orders' }],
      odd: { shop: 'Plateau', hours: [160, 480, 420, 250, 200, 540, 260, 140] },
      why: { Plateau: { text: 'The terrace was closed all day. Sales inside were normal.', task: { text: 'Offer delivery from Plateau tomorrow', from: 'While the terrace is closed', act: 'Approve', did: 'Approved', icon: 'shop' } } },
    },
    fair: {
      label: 'Street fair', date: 'Sunday, March 14', against: 'last Sunday', before: 14000, orders: 1815, ordersBefore: 1520,
      shops: [['Plateau', 5200, 4200], ['Mile End', 4700, 3900], ['Verdun', 3400, 3100], ['Laval', 3500, 3000]],
      hours: [['7', 900], ['8', 2200], ['9', 2900], ['10', 3100], ['11', 2800], ['12', 2400], ['1', 1600], ['2', 900]],
      sold: [['Croissants', 5400], ['Coffee', 4700], ['Sandwiches', 3700], ['Sourdough', 3000]],
      tasks: [], odd: null, why: {},
    },
  };
  // The four weeks before the day, as a share of the same weekday a week earlier.
  const SHAPE = [.71, .74, .78, .8, .92, .97, .86, .72, .76, .77, .83, .93, .96, .88, .74, .75, .81, .84, .95, .98, .9, 1, .78, .82, .8, .86, .97];
  const HUES = { Plateau: 'f1', 'Mile End': 'f3', Verdun: 'f5', Laval: 'f4' };
  let day = DAYS.today;
  let view = 'today';
  let layout = 'morning';
  let chart = 'days';
  let openTask = 0;
  let answered = null;

  const total = () => day.shops.reduce((sum, shop) => sum + shop[1], 0);
  const percent = (now, before) => Math.round((now / before - 1) * 100);
  const change = () => percent(total(), day.before);
  const moved = () => (change() < 0 ? `down ${-change()}%` : `up ${change()}%`);
  const behind = () => day.shops.filter(([, sold, goal]) => sold < goal * 0.9);
  const history = () => [...SHAPE.map((share, i) => (i === 21 ? day.before : Math.round((day.before * share) / 10) * 10)), total()];
  const peak = () => day.hours.reduce((a, b) => (b[1] > a[1] ? b : a));
  const peakTime = () => { const at = day.hours.indexOf(peak()); return `${peak()[0]} to ${day.hours[at + 1][0]} ${at < 4 ? 'a.m.' : 'p.m.'}`; };
  const left = () => day.tasks.filter((task) => !task.done);

  function shopHours(name) {
    if (day.odd?.shop === name) return day.odd.hours;
    const rest = day.shops.filter((shop) => shop[0] !== day.odd?.shop);
    const share = day.shops.find((shop) => shop[0] === name)[1] / rest.reduce((sum, shop) => sum + shop[1], 0);
    return day.hours.map(([, value], i) => (value - (day.odd ? day.odd.hours[i] : 0)) * share);
  }
  // A normal day at this shop: its goal, spread like the hours of the whole chain.
  const usualHours = (goal) => day.hours.map(([, value]) => (value / total()) * goal);

  const key = (node, name) => { node.dataset.key = name; return node; };
  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#mb [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  const delta = (value) => el('span', `tag ${value < 0 ? 'bad' : 'good'}`, `${value < 0 ? '−' : '+'}${Math.abs(value)}%`);

  /* ---------- parts ---------- */

  function kpi(title, value, extra, art) { return h('section', 'tile-in mb-kpi', el('h3', '', title), h('p', 'mb-value', el('strong', 'big-number', value), extra), art); }

  function goalBar() {
    const passed = day.shops.length - behind().length;
    const bar = h('div', 'mb-goal', ...day.shops.map((shop) => el('i', behind().includes(shop) ? 'miss' : '')));
    return kpi('Shops on goal', `${passed} of ${day.shops.length}`, null, bar);
  }

  // The last four weeks as columns of dots, the way the figures-first people like them.
  function dots(values) {
    const most = Math.max(...values);
    const box = h('div', 'mb-dots', ...values.map((value, i) => h('span', i === values.length - 1 ? 'now' : '', ...Array.from({ length: 8 }, (_, row) => el('i', (8 - row) / 8 <= value / most + .06 ? 'on' : '')))));
    box.setAttribute('aria-hidden', 'true');
    return box;
  }

  function lineChart(series, usual) {
    const most = Math.max(...series, ...usual) * 1.1;
    const point = (value, i, all) => `${(i / (all.length - 1)) * 600} ${160 - (value / most) * 150}`;
    const line = (values) => `M${values.map(point).join('L')}`;
    const box = h('div', 'mb-line', svg('svg', { viewBox: '0 0 600 160', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      svg('path', { class: 'area', d: `${line(series)}L600 160L0 160Z` }), svg('path', { class: 'usual', d: line(usual) }), svg('path', { class: 'real-line', d: line(series) })),
    h('div', 'mb-hours', ...day.hours.map(([hour]) => el('span', '', hour))));
    return box;
  }

  function chartPanel() {
    const kinds = [['days', 'Four weeks'], ['hours', 'By hour'], ['sold', 'Best sellers']];
    const tabs = h('div', 'mb-tabs', ...kinds.map(([id, name]) => {
      const b = key(button(name, () => { chart = id; answered = null; update(`chart-${id}`, name); }, ''), `chart-${id}`);
      b.setAttribute('aria-pressed', String(chart === id));
      return b;
    }));
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Chart');
    const say1 = {
      days: [money(total()), `${change() < 0 ? 'Down' : 'Up'} ${Math.abs(change())}% on ${day.against}, when it was ${money(day.before)}.`],
      hours: [money(peak()[1]), `The busiest hour was ${peakTime()}`],
      sold: [day.sold[0][0], `${money(day.sold[0][1])}, or ${Math.round((day.sold[0][1] / total()) * 100)}% of the day’s sales.`],
    }[chart];
    let art;
    if (chart === 'days') {
      art = columns(history(), 'cols mb-big');
      art.children[21].className = 'before';
      art.append(el('em', 'mb-mark', 'A week ago'));
    } else {
      const items = chart === 'hours' ? day.hours : day.sold;
      const most = Math.max(...items.map((item) => item[1]));
      art = h('div', `mb-bars ${chart}`, ...items.map((item) => { const bar = el('i', item[1] === most ? 'now' : ''); bar.style.setProperty('--v', item[1] / most); return h('div', '', el('b', '', money(item[1])), bar, el('span', '', item[0])); }));
    }
    const form = h('form', 'mb-ask');
    const input = el('input');
    Object.assign(input, { maxLength: 80, autocomplete: 'off', placeholder: 'Ask about the day' });
    input.dataset.key = 'ask';
    input.setAttribute('aria-label', 'Your question about the day');
    const go = el('button', 'mb-go');
    go.type = 'submit';
    go.setAttribute('aria-label', 'Ask');
    go.append(icon('send'));
    form.append(input, go);
    form.addEventListener('submit', (event) => { event.preventDefault(); const text = input.value.trim(); if (text) answer(ASKS.find((ask) => ask.fits.test(text.toLowerCase())), text); });
    const tries = h('div', 'mb-tries', ...ASKS.slice(0, 3).map((ask) => key(button(ask.q, () => answer(ask, ask.q), ''), ask.q)));
    return h('section', 'mb-sky', form, tries, answered ? h('div', 'mb-answer fresh', h('p', '', answered.text), key(button('Close', () => { answered = null; update('ask'); }, 'link'), 'close')) : null,
      h('div', 'row-top', h('div', '', el('p', 'mb-huge', say1[0]), el('p', '', say1[1])), tabs), art);
  }

  function needs() {
    const open = left();
    const list = h('ul', 'mb-needs', ...day.tasks.map((task, i) => {
      if (task.done) return h('li', 'done', h('div', 'mb-task', el('span', 'mb-ico'), h('span', '', el('strong', '', task.text), el('small', '', task.did)), key(button('Undo', () => { task.done = false; openTask = i; update(`do-${i}`, `Undone: ${task.text}`); }, 'link'), `undo-${i}`)));
      const active = i === openTask || open.length === 1;
      const top = button('', () => { openTask = i; update(`do-${i}`); }, 'mb-task');
      top.append(h('span', 'mb-ico', icon(task.icon)), h('span', '', el('strong', '', task.text), el('small', '', task.from)));
      const b = key(button(task.act, () => { task.done = true; openTask = Math.max(0, day.tasks.findIndex((x) => !x.done)); update(`undo-${i}`, `${task.did}: ${task.text}`); }), `do-${i}`);
      b.setAttribute('aria-label', `${task.act}: ${task.text}`);
      if (active) { top.setAttribute('aria-expanded', 'true'); return h('li', 'open', top, b); }
      top.setAttribute('aria-expanded', 'false');
      top.append(icon('down'));
      return h('li', '', top);
    }));
    return h('section', 'tile-in', h('div', 'tile-top', el('h3', '', 'Needs you'), open.length ? el('span', 'tag', String(open.length)) : null), day.tasks.length ? list : el('p', 'mb-none', 'Nothing today. Enjoy the coffee.'));
  }

  function shopTable() {
    return h('section', 'tile-in', el('h3', '', 'Shops'), h('ul', 'mb-shops', ...day.shops.map((shop) => {
      const [name, sold, goal] = shop;
      const late = behind().includes(shop);
      const b = key(button('', () => { view = name; update('back', name); }, ''), `shop-${name}`);
      const bar = el('i');
      bar.style.width = `${Math.min(100, (sold / goal) * 100)}%`;
      b.append(el('i', `face square ${HUES[name]}`, name[0]), el('strong', '', name), columns(shopHours(name), 'cols', -1), h('span', `track-bar${late ? ' miss' : ''}`, bar), el('b', '', money(sold)),
        el('span', late ? 'tag bad' : 'mb-over', late ? `${money(goal - sold)} short` : sold >= goal ? `${money(sold - goal)} over` : 'Close to goal'), icon('next'));
      return h('li', '', b);
    })));
  }

  // The cards someone can move or hide. `wide` ones take the whole row in the Morning layout.
  const CARDS = {
    sales: { title: 'Sales', size: 'fourth', draw: () => (layout === 'ledger' ? h('section', 'tile-in mb-ledger', h('div', '', el('h3', '', 'Sales'), h('p', 'mb-value', el('strong', 'big-number', money(total())), delta(change())), el('p', 'calm', `${money(day.before)} ${day.against}`)), dots(history())) : kpi('Sales', money(total()), delta(change()), columns(history().slice(-14)))) },
    orders: { title: 'Orders', size: 'fourth', draw: () => kpi('Orders', day.orders.toLocaleString('en-CA'), delta(percent(day.orders, day.ordersBefore)), columns(history().slice(-14).map((v, i, all) => (i === 13 ? v : v * (.96 + (i % 3) * .02)) / all[13]))) },
    basket: { title: 'Average order', size: 'fourth', draw: () => kpi('Average order', money(total() / day.orders, true), null, el('p', 'calm', `${money(day.before / day.ordersBefore, true)} ${day.against}`)) },
    goals: { title: 'Shops on goal', size: 'fourth', draw: goalBar },
    needs: { title: 'Needs you', size: 'third', draw: needs },
    chart: { title: 'Sales chart', size: 'two-thirds', draw: chartPanel },
    shops: { title: 'Shops', size: 'full', draw: shopTable },
  };

  // Each question is matched to a fixed calculation. Anything else gets an honest no.
  const ASKS = [
    { q: 'Which shop is behind?', show: null, fits: /behind|worst|goal|short|weak|missed|late/, a() {
      const [shop] = behind();
      if (!shop) return 'None of them. Every shop passed its goal.';
      const others = day.shops.filter((x) => x !== shop);
      return `${shop[0]} is ${money(shop[2] - shop[1])} short of its goal. ${others.every((x) => x[1] >= x[2]) ? 'The other three are ahead.' : 'The others are close to theirs or ahead.'}`;
    } },
    { q: 'When were we busiest?', show: 'hours', fits: /busy|busiest|hour|peak|rush|when/, a: () => `From ${peakTime()}, with ${money(peak()[1])} in sales.` },
    { q: 'What sold best?', show: 'sold', fits: /sold|seller|best|popular|croissant|coffee|product/, a: () => `${day.sold[0][0]}, at ${money(day.sold[0][1])}. That’s ${Math.round((day.sold[0][1] / total()) * 100)}% of the day’s sales.` },
    { q: 'How much did we sell?', show: 'days', fits: /sales|much|total|money|revenue|sell|doing|compare/, a: () => `${money(total())}, which is ${moved()} on ${day.against}.` },
  ];
  function answer(ask) {
    answered = { text: ask ? ask.a() : 'I can’t answer that from this board. It knows about sales, shops, hours and best sellers.' };
    if (ask?.show) chart = ask.show;
    view = 'today';
    update('close', answered.text);
  }

  /* ---------- editing ---------- */

  let order = Object.keys(CARDS);
  let hidden = [];
  let saved = null;
  let dragged = null;

  function move(id, to, focus) {
    const from = order.indexOf(id);
    if (from < 0 || to < 0 || to >= order.length || from === to) return;
    order.splice(to, 0, order.splice(from, 1)[0]);
    update(focus, `${CARDS[id].title} is now card ${to + 1} of ${order.length}.`);
  }

  function tools(id, i) {
    const tool = (name, label, action, name2, off) => {
      const b = key(button('', action, ''), `${id}-${name2}`);
      b.append(icon(name));
      b.setAttribute('aria-label', `${label} ${CARDS[id].title}`);
      b.disabled = Boolean(off);
      return b;
    };
    return h('div', 'mb-tools', el('span', '', CARDS[id].title),
      tool('back', 'Move earlier:', () => move(id, i - 1, i - 1 ? `${id}-back` : `${id}-on`), 'back', i === 0),
      tool('next', 'Move later:', () => move(id, i + 1, i + 2 < order.length ? `${id}-on` : `${id}-back`), 'on', i === order.length - 1),
      tool('hide', 'Hide', () => { order = order.filter((x) => x !== id); hidden.push(id); update(`add-${id}`, `${CARDS[id].title} is hidden.`); }, 'hide'));
  }

  function board() {
    return h('div', `mb-board${saved ? ' editing' : ''}`, ...order.map((id, i) => {
      const card = CARDS[id].draw();
      const box = h('div', `mb-cell ${CARDS[id].size}`, card);
      if (saved) {
        card.inert = true;
        box.draggable = true;
        box.prepend(tools(id, i));
        box.addEventListener('dragstart', (event) => { dragged = id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id); });
        box.addEventListener('dragover', (event) => { if (dragged) { event.preventDefault(); box.classList.toggle('over', dragged !== id); } });
        box.addEventListener('dragleave', () => box.classList.remove('over'));
        box.addEventListener('drop', (event) => { event.preventDefault(); const from = dragged; dragged = null; move(from, i); });
        box.addEventListener('dragend', () => { dragged = null; });
      }
      return box;
    }));
  }

  function editBar() {
    if (!saved) { const b = key(button('Edit board', () => { saved = { order: [...order], hidden: [...hidden] }; update('save', 'Editing. Move or hide cards, then save.'); }, 'btn quiet'), 'edit'); return h('div', 'mb-edit', b); }
    return h('div', 'mb-edit',
      key(button('Cancel', () => { ({ order, hidden } = saved); saved = null; update('edit', 'Changes cancelled. The board is as it was.'); }, 'btn quiet'), 'cancel'), key(button('Save board', () => { saved = null; update('edit', 'Board saved.'); }), 'save'));
  }

  function hiddenBar() {
    if (!saved || !hidden.length) return null;
    return h('div', 'mb-edit', ...hidden.map((id) => {
      const b = key(button('', () => { hidden = hidden.filter((x) => x !== id); order.push(id); update(`${id}-back`, `${CARDS[id].title} is back.`); }, 'btn quiet'), `add-${id}`);
      b.append(icon('plus'), CARDS[id].title);
      return b;
    }));
  }

  /* ---------- pages ---------- */

  function today() {
    const late = behind()[0];
    const need = left().length;
    const head = layout === 'morning'
      ? h('h2', 'mb-say', `Sales are ${moved()}. `, el('span', '', `${late ? `${late[0]} is behind.` : 'Every shop passed its goal.'} ${need ? `${count(need, 'thing needs', 'things need')} you.` : 'Nothing needs you.'}`))
      : el('h2', '', 'All shops');
    return [h('div', 'mb-head', h('div', '', el('p', 'calm', day.date), head), editBar()), hiddenBar(), board()].filter(Boolean);
  }

  function shopPage(name) {
    const shop = day.shops.find((x) => x[0] === name);
    const [, sold, goal] = shop;
    const hours = shopHours(name);
    const late = behind().includes(shop);
    const why = day.why[name];
    const best = hours.indexOf(Math.max(...hours));
    const back = key(button('', () => { view = 'today'; update(`shop-${name}`, 'All shops'); }, 'mb-back'), 'back');
    back.append(icon('back'), 'All shops');
    const added = why && day.tasks.includes(why.task);
    return [h('div', '', back, h('div', 'mb-shop-head', el('i', `face square ${HUES[name]}`, name[0]), el('h2', '', name), late ? el('span', 'tag bad', `${money(goal - sold)} short of its goal`) : null)),
      h('div', 'mb-shop', h('section', 'tile-in', h('div', 'row-top', h('div', '', el('h3', '', 'Sales by hour'), el('p', 'big-number', money(sold))), h('ul', 'mb-key', h('li', '', el('i'), day.label), h('li', '', el('i', 'usual'), 'Goal for each hour'))), lineChart(hours, usualHours(goal))),
        h('div', 'mb-side', late ? h('section', 'mb-sky mb-why', el('h3', '', `Why is ${name} behind?`), el('p', '', why.text), added ? h('p', 'mb-added', icon('check'), 'Added to Needs you') : key(button(why.task.text, () => { day.tasks.push(why.task); openTask = day.tasks.length - 1; update('back', `Added to Needs you: ${why.task.text}`); }), 'why'))
          : h('section', 'mb-sky mb-why', el('h3', '', sold >= goal ? 'Ahead of its goal' : 'Close to its goal'), el('p', '', `${name} sold ${money(sold)} against a goal of ${money(goal)}. Its best hour started at ${day.hours[best][0]}.`)),
        h('section', 'tile-in', el('h3', '', 'Best sellers'), h('ul', 'mb-sold', ...day.sold.map(([item, value]) => { const bar = el('i'); bar.style.width = `${(value / day.sold[0][1]) * 100}%`; return h('li', '', el('span', '', item), el('b', '', money((value / total()) * sold)), h('span', 'track-bar', bar)); })))))];
  }

  function render() {
    App.nav($('mb-nav'), [{ id: 'today', label: 'All shops', icon: 'today', badge: left().length || null, hot: true }], view, () => { view = 'today'; update(null, 'All shops'); });
    $('mb-shops').replaceChildren(...day.shops.map((shop) => {
      const b = key(button('', () => { view = shop[0]; update(`side-${shop[0]}`, shop[0]); }, ''), `side-${shop[0]}`);
      b.append(el('i', `face square ${HUES[shop[0]]}`, shop[0][0]), el('span', '', shop[0]), el('b', behind().includes(shop) ? 'miss' : '', money(shop[1])));
      if (view === shop[0]) b.setAttribute('aria-current', 'page');
      return h('li', '', b);
    }));
    $('mb-days').replaceChildren(...Object.entries(DAYS).map(([id, option]) => {
      const b = key(button(option.label, () => { day = option; openTask = 0; answered = null; view = view === 'today' ? view : 'today'; update(`day-${id}`, document.querySelector('#mb-view h2').textContent); say(document.querySelector('#mb-view h2').textContent); }, ''), `day-${id}`);
      b.setAttribute('aria-pressed', String(option === day));
      return b;
    }));
    $('mb-layouts').replaceChildren(...[['morning', 'Morning'], ['ledger', 'Ledger']].map(([id, name]) => {
      const b = key(button(name, () => { layout = id; view = 'today'; update(`layout-${id}`, `${name} layout`); }, ''), `layout-${id}`);
      b.setAttribute('aria-pressed', String(layout === id));
      return b;
    }));
    $('mb').classList.toggle('ledger', layout === 'ledger');
    $('mb-view').replaceChildren(...(view === 'today' ? today() : shopPage(view)));
  }

  render();
})();
