// Morning Board: a dashboard that opens with the answer. The bakery chain and its numbers are invented.
(() => {
  const { $, el, say, money } = Kit;
  // Every sentence, card and answer below is worked out from these numbers.
  const DAYS = {
    today: {
      label: 'Today', against: 'last Saturday', before: 12500,
      shops: [['Plateau', 4180, 4000], ['Mile End', 3620, 3500], ['Verdun', 2240, 3000], ['Laval', 2960, 2900]],
      hours: [['7', 900], ['8', 1900], ['9', 2300], ['10', 1800], ['11', 1600], ['12', 2100], ['1', 1500], ['2', 900]],
      sold: [['Croissants', 3900], ['Sourdough', 3120], ['Coffee', 2990], ['Sandwiches', 2990]],
      tasks: [{ text: 'Verdun’s flour order, $640', act: 'Approve', did: 'Approved' }, { text: 'Wedding cake request for June', act: 'Accept', did: 'Accepted' }],
      why: { Verdun: { text: 'It opened 90 minutes late. After that it kept pace with the others.', task: { text: 'Ask Verdun why it opened late', act: 'Send', did: 'Sent' } } },
    },
    rain: {
      label: 'Rainy Tuesday', against: 'last Tuesday', before: 9900,
      shops: [['Plateau', 2450, 3000], ['Mile End', 2380, 2600], ['Verdun', 1900, 2100], ['Laval', 2310, 2200]],
      hours: [['7', 600], ['8', 1700], ['9', 1500], ['10', 1000], ['11', 900], ['12', 1740], ['1', 1000], ['2', 600]],
      sold: [['Coffee', 3200], ['Croissants', 2600], ['Sandwiches', 1900], ['Sourdough', 1340]],
      tasks: [{ text: 'Bake fewer croissants tomorrow, more rain is coming', act: 'Approve', did: 'Approved' }],
      why: { Plateau: { text: 'The terrace was closed all day. Sales inside were normal.', task: { text: 'Offer delivery from Plateau tomorrow', act: 'Approve', did: 'Approved' } } },
    },
    fair: {
      label: 'Street fair', against: 'last Sunday', before: 14000,
      shops: [['Plateau', 5200, 4200], ['Mile End', 4700, 3900], ['Verdun', 3400, 3100], ['Laval', 3500, 3000]],
      hours: [['7', 900], ['8', 2200], ['9', 2900], ['10', 3100], ['11', 2800], ['12', 2400], ['1', 1600], ['2', 900]],
      sold: [['Croissants', 5400], ['Coffee', 4700], ['Sandwiches', 3700], ['Sourdough', 3000]],
      tasks: [],
      why: {},
    },
  };
  let day = DAYS.today;
  let openWhy = null;
  const total = () => day.shops.reduce((sum, shop) => sum + shop[1], 0);
  const change = () => Math.round((total() / day.before - 1) * 100);
  const moved = () => (change() < 0 ? `down ${-change()}%` : `up ${change()}%`);
  const behind = () => day.shops.filter(([, sold, goal]) => sold < goal * 0.9);
  const peak = () => day.hours.reduce((a, b) => (b[1] > a[1] ? b : a));
  const peakTime = () => {
    const at = day.hours.indexOf(peak());
    return `${peak()[0]} to ${day.hours[at + 1][0]} ${at < 4 ? 'AM' : 'PM'}`;
  };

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
      if (!day.tasks.length) return [el('p', 'calm', 'Nothing. Enjoy the coffee.')];
      day.tasks.forEach((task) => {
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
    sales: { title: 'Sales', draw: () => [el('p', 'big', money(total())), el('p', '', `${Math.abs(change())}% ${change() < 0 ? 'less' : 'more'} than ${day.against}`)] },
    shops: { title: 'Sales by shop', draw() {
      const list = rows(day.shops.map((shop) => [shop[0], shop[1], behind().includes(shop) ? `${money(shop[2] - shop[1])} behind goal` : '']));
      const found = behind()[0];
      if (!found) return [list];
      const [name] = found;
      const reason = day.why[name];
      if (openWhy !== name) {
        const ask = Kit.button(`Why is ${name} behind?`, () => { openWhy = name; render(); say(reason.text); $('board').querySelector('.why button')?.focus(); }, 'btn quiet');
        ask.disabled = editing;
        return [list, ask];
      }
      const box = el('div', 'why fresh');
      box.append(el('p', '', reason.text));
      if (day.tasks.includes(reason.task)) box.append(el('p', 'calm', 'Added to Needs you.'));
      else {
        const add = Kit.button(reason.task.text, () => { day.tasks.push(reason.task); render(); say(`Added to Needs you: ${reason.task.text}`); $('board').querySelector('[data-card="needs"] li:last-child button')?.focus(); });
        add.disabled = editing;
        box.append(add);
      }
      return [list, box];
    } },
    hours: { title: 'Sales by hour', draw() {
      const chart = el('div', 'columns');
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-label', `Sales by hour. The busiest was ${peakTime()} with ${money(peak()[1])}.`);
      day.hours.forEach((hour) => {
        const col = el('span', hour === peak() ? 'peak' : '');
        const bar = el('i');
        bar.style.height = `${(hour[1] / peak()[1]) * 100}%`;
        col.append(bar, el('b', '', hour[0]));
        chart.append(col);
      });
      return [chart];
    } },
    sold: { title: 'Best sellers', draw: () => [rows(day.sold)] },
  };

  // Each question is matched to a fixed calculation. Anything else gets an honest no.
  const ASKS = [
    { q: 'Which shop is behind?', from: 'shops', fits: /behind|worst|goal|short|weak|missed/, a() {
      const [shop] = behind();
      if (!shop) return 'None of them. Every shop passed its goal.';
      const others = day.shops.filter((x) => x !== shop);
      return `${shop[0]} is ${money(shop[2] - shop[1])} short of its goal. ${others.every((x) => x[1] >= x[2]) ? 'The other three are ahead.' : 'The others are close to theirs or ahead.'}`;
    } },
    { q: 'When were we busiest?', from: 'hours', fits: /busy|busiest|hour|peak|rush|when/, a: () => `From ${peakTime()}, with ${money(peak()[1])} in sales.` },
    { q: 'What sold best?', from: 'sold', fits: /sold|seller|best|popular|croissant|coffee|product/, a: () => `${day.sold[0][0]}, at ${money(day.sold[0][1])}. That’s ${Math.round((day.sold[0][1] / total()) * 100)}% of the day’s sales.` },
    { q: 'How much did we sell?', from: 'sales', extra: true, fits: /sales|much|total|money|revenue|sell|doing|compare/, a: () => `${money(total())}, which is ${moved()} on ${day.against}.` },
  ];

  function answer(ask) {
    $('answer').hidden = false;
    document.querySelectorAll('.tile.lit').forEach((tile) => tile.classList.remove('lit'));
    const text = ask ? ask.a() : 'I can’t answer that from this board. It knows about sales, shops, hours and best sellers.';
    $('answer').replaceChildren(text);
    if (ask) {
      $('answer').append(el('span', 'source', `From ${CARDS[ask.from].title}`));
      $('board').querySelector(`[data-card="${ask.from}"]`)?.classList.add('lit');
    }
    say(text);
  }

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

    const left = day.tasks.filter((task) => !task.done).length;
    $('headline').hidden = layout !== 'morning';
    const shops = behind().length ? `${behind()[0][0]} is behind.` : 'Every shop passed its goal.';
    $('headline').textContent = `Sales are ${moved()} on ${day.against}. ${shops} ${left ? `${left} ${left === 1 ? 'thing needs' : 'things need'} you.` : 'Nothing needs you.'}`;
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

  ASKS.filter((ask) => !ask.extra).forEach((ask) => $('board-asks').append(Kit.button(ask.q, () => answer(ask), 'btn quiet')));
  $('board-ask').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('board-text').value.trim().toLowerCase();
    if (!text) { $('board-text').focus(); return; }
    answer(ASKS.find((ask) => ask.fits.test(text)));
  });

  Object.values(DAYS).forEach((option, i) => {
    const label = el('label');
    const input = el('input');
    input.type = 'radio';
    input.name = 'day';
    input.checked = i === 0;
    input.addEventListener('change', () => {
      day = option;
      openWhy = null;
      $('answer').hidden = true;
      render();
      say(document.querySelector('#headline').textContent);
    });
    label.append(input, el('span', '', option.label));
    $('days').append(label);
  });

  render();
  renderActions();
})();
