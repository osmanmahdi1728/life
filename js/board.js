// Morning Board: a dashboard that opens with the answer. The bakery chain and its numbers are invented.
(() => {
  const { $, el, say, money } = Kit;
  const SHOPS = [
    { name: 'Plateau', today: 4180, goal: 4000 },
    { name: 'Mile End', today: 3620, goal: 3500 },
    { name: 'Verdun', today: 2240, goal: 3000 },
    { name: 'Laval', today: 2960, goal: 2900 },
  ];
  const HOURS = [['7', 900], ['8', 1900], ['9', 2300], ['10', 1800], ['11', 1600], ['12', 2100], ['1', 1500], ['2', 900]];
  const SOLD = [['Croissants', 3900], ['Sourdough', 3120], ['Coffee', 2990], ['Sandwiches', 2990]];
  const LAST_WEEK = 12500;
  const total = SHOPS.reduce((sum, shop) => sum + shop.today, 0);
  const change = Math.round((total / LAST_WEEK - 1) * 100);
  const behind = SHOPS.filter((shop) => shop.today < shop.goal * 0.9);
  const peak = HOURS.reduce((a, b) => (b[1] > a[1] ? b : a));
  const tasks = [{ text: 'Verdun’s flour order, $640', act: 'Approve', did: 'Approved' }, { text: 'Wedding cake request for June', act: 'Accept', did: 'Accepted' }];

  function rows(items) {
    const list = el('ul', 'bars');
    const most = Math.max(...items.map((item) => item[1]));
    items.forEach(([label, value, note]) => {
      const li = el('li');
      const bar = el('i');
      bar.style.width = `${(value / most) * 100}%`;
      li.append(el('span', '', label), el('b', '', money(value)), bar);
      if (note) li.append(el('em', '', note));
      list.append(li);
    });
    return list;
  }

  const CARDS = {
    needs: { title: 'Needs you', draw() {
      const list = el('ul', 'tasks');
      tasks.forEach((task) => {
        const li = el('li');
        li.append(el('span', '', task.text));
        if (task.done) li.append(el('span', 'pill done', task.did));
        else {
          const b = Kit.button(task.act, () => { task.done = true; render(); say(`${task.did}: ${task.text}`); });
          b.setAttribute('aria-label', `${task.act}: ${task.text}`);
          b.disabled = editing;
          li.append(b);
        }
        list.append(li);
      });
      return [list];
    } },
    sales: { title: 'Sales today', draw: () => [el('p', 'big', money(total)), el('p', '', `${change}% more than last Saturday`)] },
    shops: { title: 'Sales by shop', draw: () => [rows(SHOPS.map((shop) => [shop.name, shop.today, behind.includes(shop) ? `${money(shop.goal - shop.today)} behind goal` : '']))] },
    hours: { title: 'Sales by hour', draw() {
      const chart = el('div', 'columns');
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-label', `Sales by hour. The busiest hour started at ${peak[0]} AM with ${money(peak[1])}.`);
      HOURS.forEach((hour) => {
        const col = el('span', hour === peak ? 'peak' : '');
        const bar = el('i');
        bar.style.height = `${(hour[1] / peak[1]) * 100}%`;
        col.append(bar, el('b', '', hour[0]));
        chart.append(col);
      });
      return [chart];
    } },
    sold: { title: 'Best sellers', draw: () => [rows(SOLD)] },
  };

  const ASKS = [
    { q: 'Which shop is behind?', a: `${behind[0].name} is ${money(behind[0].goal - behind[0].today)} short of its goal. The other three are ahead.`, from: 'shops' },
    { q: 'When were we busiest?', a: `From ${peak[0]} to 10 AM, with ${money(peak[1])} in sales.`, from: 'hours' },
    { q: 'What sold best?', a: `${SOLD[0][0]}, at ${money(SOLD[0][1])}. That's ${Math.round((SOLD[0][1] / total) * 100)}% of today's sales.`, from: 'sold' },
  ];

  let order = ['needs', 'sales', 'shops', 'hours', 'sold'];
  let hidden = [];
  let saved = null;
  let editing = false;
  let layout = 'morning';
  let dragged = null;

  function move(id, to) {
    const from = order.indexOf(id);
    if (from < 0 || to < 0 || to >= order.length || from === to) return;
    order.splice(to, 0, order.splice(from, 1)[0]);
    render();
    say(`${CARDS[id].title} is now card ${to + 1} of ${order.length}.`);
  }

  function editTools(id, index) {
    const tools = el('div', 'tools');
    const tool = (text, label, action, key) => {
      const b = Kit.button(text, () => {
        action();
        const again = $('board').querySelector(`[data-card="${id}"] [data-tool="${key}"]:not(:disabled)`) || $('board').querySelector('.tools button:not(:disabled)') || $('save');
        again.focus();
      }, 'btn quiet');
      b.dataset.tool = key;
      b.setAttribute('aria-label', `${label} ${CARDS[id].title}`);
      tools.append(b);
      return b;
    };
    tool('←', 'Move earlier:', () => move(id, index - 1), 'back').disabled = index === 0;
    tool('→', 'Move later:', () => move(id, index + 1), 'on').disabled = index === order.length - 1;
    tool('Hide', 'Hide', () => { order = order.filter((x) => x !== id); hidden.push(id); render(); say(`${CARDS[id].title} is hidden.`); }, 'hide');
    return tools;
  }

  function render() {
    $('board').className = `board ${layout}${editing ? ' editing' : ''}`;
    $('board').replaceChildren(...order.map((id, index) => {
      const card = el('section', `tile panel tile-${id}`);
      card.dataset.card = id;
      card.setAttribute('aria-label', CARDS[id].title);
      card.append(el('h2', '', CARDS[id].title), ...CARDS[id].draw());
      if (editing) {
        card.draggable = true;
        card.append(editTools(id, index));
        card.addEventListener('dragstart', (event) => { dragged = id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id); });
        card.addEventListener('dragover', (event) => { if (dragged) { event.preventDefault(); card.classList.toggle('over', dragged !== id); } });
        card.addEventListener('dragleave', () => card.classList.remove('over'));
        card.addEventListener('drop', (event) => { event.preventDefault(); const id2 = dragged; dragged = null; move(id2, index); card.classList.remove('over'); });
        card.addEventListener('dragend', () => { dragged = null; });
      }
      return card;
    }));

    $('hidden-list').hidden = !editing || !hidden.length;
    $('hidden-list').replaceChildren(el('p', '', 'Hidden cards'), ...hidden.map((id) => Kit.button(`Add ${CARDS[id].title}`, () => {
      hidden = hidden.filter((x) => x !== id);
      order.push(id);
      render();
      $('board').querySelector(`[data-card="${id}"] .tools button`).focus();
    }, 'btn quiet')));

    const left = tasks.filter((task) => !task.done).length;
    $('headline').hidden = layout !== 'morning';
    $('headline').textContent = `Sales are up ${change}% on last Saturday. ${behind[0].name} is behind. ${left ? `${left} ${left === 1 ? 'thing needs' : 'things need'} you.` : 'Nothing needs you.'}`;
  }

  function renderActions(focusId) {
    const stop = (text) => { editing = false; saved = null; render(); renderActions('edit'); say(text); };
    const make = (id, label, action, quiet) => { const b = Kit.button(label, action, quiet ? 'btn quiet' : 'btn'); b.id = id; return b; };
    $('board-actions').replaceChildren(...(editing
      ? [make('cancel', 'Cancel', () => { ({ order, hidden } = saved); stop('Changes cancelled. The board is as it was.'); }, true), make('save', 'Save board', () => stop('Board saved.'))]
      : [make('edit', 'Edit board', () => { saved = { order: [...order], hidden: [...hidden] }; editing = true; render(); renderActions('save'); say('Editing. Move or hide cards, then save.'); }, true)]));
    if (focusId) $(focusId).focus();
  }

  $('layouts').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    layout = b.dataset.layout;
    $('layouts').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));

  ASKS.forEach((ask) => $('board-asks').append(Kit.button(ask.q, () => {
    $('answer').hidden = false;
    $('answer').replaceChildren(ask.a, el('span', 'source', `From ${CARDS[ask.from].title}`));
    document.querySelectorAll('.tile.lit').forEach((tile) => tile.classList.remove('lit'));
    const tile = $('board').querySelector(`[data-card="${ask.from}"]`);
    if (tile) tile.classList.add('lit');
    say(ask.a);
  }, 'btn quiet')));

  render();
  renderActions();
})();
