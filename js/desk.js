// Dispatch Desk: checks stuck orders, groups them by the answer they need, and learns rules from the visitor.
// The print shop is invented. Nothing is sent or saved.
(() => {
  const { $, el, say } = Kit;
  const LANES = ['Order', 'Files', 'Printing', 'Shipped'];
  const HOME = { late: 0, file: 1, jam: 2, ok: 3, odd: 0 };
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
  const orderWord = (n) => (n === 1 ? 'order' : 'orders');
  // The two orders at the end were never stuck.
  const START = ['late', 'late', 'file', 'file', 'file', 'file', 'file', 'jam', 'jam', 'jam', 'ok', 'ok'];
  const DECISIONS = [
    {
      kind: 'file', name: 'Missing file', after: 'asked',
      title: (n) => `${n} ${orderWord(n)} ${n === 1 ? 'is' : 'are'} missing the cover file`,
      detail: () => 'One message to Lumen Press:',
      draft: (ids) => `Hi, ${ids.length === 1 ? 'one of your orders is' : `${ids.length} of your orders are`} waiting for the final cover file (${list(ids)}). Could you send it today?`,
      act: () => 'Send one message',
      did: (n) => `Message sent for ${n} ${orderWord(n)}`,
      next: 'Lumen Press has the list. These orders start moving when the file arrives.',
    },
    {
      kind: 'jam', name: 'Wrong paper size', after: 'ok', lane: 3,
      title: (n) => `${n} ${orderWord(n)} stopped on the wrong paper size`,
      detail: () => 'Change A5 to A4 and print again:',
      quote: (ids) => `${ids.length === 1 ? 'Order' : 'Orders'} ${list(ids)}. Same cost, no delay.`,
      act: () => 'Fix and reprint',
      did: (n) => `${n} reprinted and shipped`,
      next: 'They printed on the right paper and left the shop.',
    },
    {
      kind: 'late', name: 'Wrong date', after: 'ok', lane: 2,
      title: (n) => `${n} due ${n === 1 ? 'date was' : 'dates were'} typed a year too late`,
      detail: () => 'Change the year:',
      quote: (ids) => `${ids.length === 1 ? 'Order' : 'Orders'} ${list(ids)}: March 2028 becomes March 2027.`,
      act: (n) => (n === 2 ? 'Fix both dates' : n === 1 ? 'Fix the date' : `Fix ${n} dates`),
      did: (n) => `${n} ${n === 1 ? 'date' : 'dates'} fixed, now printing`,
      next: 'With the right year, they show up as urgent and go to the printer.',
    },
  ];
  const BUILT_IN = [
    { words: ['cover', 'file', 'pdf', 'artwork', 'logo', 'image'], kind: 'file' },
    { words: ['paper', 'size', 'a4', 'a5', 'trim'], kind: 'jam' },
    { words: ['date', 'year', 'deadline', 'due'], kind: 'late' },
  ];
  const SMALL_WORDS = new Set(['the', 'and', 'was', 'were', 'with', 'that', 'this', 'from', 'have', 'has', 'not', 'wrong', 'order', 'customer', 'client', 'they', 'their', 'needs', 'wants', 'came', 'very', 'been', 'about', 'after', 'before', 'didn', 'doesn', 'isn']);
  const MOST_ORDERS = 18;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let orders;
  let phase;
  let run = 0;
  let rules = [];

  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, still.matches ? 0 : ms); });
  const decisionFor = (kind) => DECISIONS.find((d) => d.kind === kind);
  const waiting = (decision) => orders.filter((o) => o.kind === decision.kind && !o.done);
  const chosen = (decision) => waiting(decision).filter((o) => !o.out);

  function place() {
    const floor = $('floor');
    const laneWidth = floor.clientWidth / LANES.length;
    const size = Math.min(76, (laneWidth - 22) / 2);
    const seen = LANES.map(() => 0);
    orders.forEach((order) => {
      const spot = seen[order.lane];
      seen[order.lane] += 1;
      const x = order.lane * laneWidth + 8 + (spot % 2) * (size + 6);
      const y = 12 + Math.floor(spot / 2) * (size + 8);
      Object.assign(order.node.style, { width: `${size}px`, height: `${size}px`, transform: `translate(${x}px, ${y}px)` });
    });
    const tallest = Math.ceil(Math.max(...seen) / 2);
    floor.style.height = `${Math.max(tallest, 3) * (size + 8) + 24}px`;
  }

  function describe() {
    $('floor').setAttribute('aria-label', LANES.map((lane, i) => `${lane}: ${orders.filter((order) => order.lane === i).length} orders`).join('. '));
  }

  function updateLine() {
    const left = DECISIONS.filter((d) => waiting(d).length).length;
    const asked = orders.filter((o) => o.done && o.kind === 'file').length;
    const moving = orders.filter((o) => o.done && o.kind !== 'file').length;
    $('desk-line').textContent = left
      ? `${left} ${left === 1 ? 'decision' : 'decisions'} left.`
      : `Done. ${moving} orders are moving, and ${asked} wait for one reply.`;
  }

  function drawCard(decision) {
    const li = decision.node;
    const open = waiting(decision);
    const picked = chosen(decision);
    const parts = [];
    if (open.length) {
      const chips = el('div', 'order-chips');
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Orders included. Press one to leave it out.');
      open.forEach((order) => {
        const chip = Kit.button(String(order.id), () => {
          order.out = !order.out;
          drawCard(decision);
          li.querySelector(`[data-order="${order.id}"]`).focus();
          say(`Order ${order.id} ${order.out ? 'left out' : 'included'}.`);
        }, `order-chip ${decision.kind}`);
        chip.dataset.order = order.id;
        chip.setAttribute('aria-pressed', String(!order.out));
        chips.append(chip);
      });
      const ids = picked.map((o) => o.id);
      parts.push(chips, el('h2', '', picked.length ? decision.title(picked.length) : 'No orders picked'), el('p', '', picked.length ? decision.detail() : 'Press a number to include it again.'));
      if (picked.length && decision.draft) {
        const text = el('textarea');
        text.rows = 4;
        text.maxLength = 300;
        text.setAttribute('aria-label', 'Message to Lumen Press');
        text.value = decision.edited ?? decision.draft(ids);
        text.addEventListener('input', () => { decision.edited = text.value; });
        parts.push(text);
      } else if (picked.length) parts.push(el('blockquote', '', decision.quote(ids)));
      const act = Kit.button(decision.act(picked.length), () => approve(decision));
      act.dataset.act = 'yes';
      act.disabled = !picked.length;
      parts.push(act);
    }
    if (decision.last) {
      const row = el('div', 'did');
      row.append(el('span', 'pill done', decision.did(decision.last.length)), Kit.button('Undo', () => undo(decision), 'link'));
      if (!open.length) parts.push(el('h2', '', decision.name), el('p', '', decision.next));
      parts.push(row);
    }
    li.hidden = !parts.length;
    li.replaceChildren(...parts);
  }

  function renderDecisions() {
    $('decisions').replaceChildren(...DECISIONS.map((decision) => {
      decision.node = el('li', 'panel');
      drawCard(decision);
      return decision.node;
    }));
  }

  function settle(decision, message) {
    place();
    describe();
    updateLine();
    drawCard(decision);
    say(`${message}. ${$('desk-line').textContent}`);
  }

  function approve(decision) {
    const batch = chosen(decision);
    batch.forEach((order) => {
      order.done = true;
      order.node.className = `order ${decision.after}`;
      if (decision.lane !== undefined) order.lane = decision.lane;
    });
    // What was left out stays in the card as the next thing to decide.
    waiting(decision).forEach((order) => { order.out = false; });
    decision.last = batch;
    decision.edited = undefined;
    settle(decision, decision.did(batch.length));
    ($('decisions').querySelector('[data-act]') || $('own-text')).focus({ preventScroll: true });
  }

  function undo(decision) {
    decision.last.forEach((order) => {
      order.done = false;
      order.lane = HOME[order.kind];
      order.node.className = `order ${order.kind}`;
    });
    decision.last = null;
    settle(decision, 'Undone');
    decision.node.querySelector('[data-act]').focus({ preventScroll: true });
  }

  // The visitor's own order
  const wordsIn = (text) => text.toLowerCase().match(/[a-zà-ÿ0-9]+/g) || [];

  function findRule(text) {
    const words = wordsIn(text);
    // What the visitor taught beats what was built in.
    const taught = rules.find((rule) => words.includes(rule.word));
    if (taught) return { ...taught, taught: true };
    for (const rule of BUILT_IN) {
      const word = words.find((w) => rule.words.some((known) => w === known || w === `${known}s`));
      if (word) return { word, kind: rule.kind };
    }
    return null;
  }

  function addOrder(kind) {
    const order = { id: 201 + orders.length, kind, lane: HOME[kind], node: null };
    order.node = el('span', `order ${kind}`, String(order.id));
    orders.push(order);
    $('floor').append(order.node);
    place();
    describe();
    const decision = decisionFor(kind);
    if (decision) { decision.edited = undefined; drawCard(decision); }
    updateLine();
    return order;
  }

  function resetOwn(note) {
    $('own-text').value = '';
    const full = orders.length >= MOST_ORDERS;
    $('own-text').disabled = full;
    $('own-go').disabled = full;
    $('own-label').textContent = full ? 'The floor is full. Start over to add more.' : `What’s wrong with order ${201 + orders.length}?`;
    $('own-answer').replaceChildren(...note);
  }

  function renderRules() {
    $('own-rules').hidden = !rules.length;
    $('own-rules').replaceChildren(el('h3', '', 'What you taught it'), ...rules.map((rule) => {
      const row = el('p', 'rule');
      row.append(el('span', '', `“${rule.word}” goes to ${decisionFor(rule.kind).name}`), Kit.button('Forget', () => {
        rules = rules.filter((r) => r !== rule);
        renderRules();
        say(`Forgot the rule for ${rule.word}.`);
        $('own-text').focus();
      }, 'link'));
      return row;
    }));
  }

  function offerRule(text, kind, order) {
    const word = wordsIn(text).filter((w) => w.length > 2 && !SMALL_WORDS.has(w)).sort((a, b) => b.length - a.length)[0];
    const name = decisionFor(kind).name;
    const done = `Order ${order.id} is in ${name}.`;
    if (!word) { resetOwn([el('p', '', done)]); return; }
    const buttons = el('div', 'asks');
    buttons.append(
      Kit.button('Remember it', () => {
        rules = [{ word, kind }, ...rules.filter((r) => r.word !== word)];
        renderRules();
        resetOwn([el('p', '', `Saved. Try another order with “${word}” in it.`)]);
        say('Rule saved.');
        $('own-text').focus();
      }),
      Kit.button('Just this once', () => { resetOwn([el('p', '', `${done} Nothing was saved.`)]); $('own-text').focus(); }, 'btn quiet'),
    );
    resetOwn([el('p', '', `${done} Next time, should “${word}” go there too?`), buttons]);
    say($('own-answer').textContent);
    buttons.firstChild.focus();
  }

  function askWhere(text) {
    const buttons = el('div', 'asks');
    DECISIONS.forEach((d) => buttons.append(Kit.button(d.name, () => offerRule(text, d.kind, addOrder(d.kind)), 'btn quiet')));
    buttons.append(Kit.button('None of these', () => {
      const order = addOrder('odd');
      resetOwn([el('p', '', `Order ${order.id} stays with you. It wasn’t put in a group it doesn’t fit.`)]);
      say($('own-answer').textContent);
      $('own-text').focus();
    }, 'btn quiet'));
    $('own-answer').replaceChildren(el('p', '', 'No rule covers this, so it won’t guess. Where does it belong?'), buttons);
    say('No rule covers this. Choose where it belongs.');
    buttons.firstChild.focus();
  }

  $('own').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('own-text').value.trim();
    if (!text) { $('own-text').focus(); return; }
    const rule = findRule(text);
    if (!rule) { askWhere(text); return; }
    const order = addOrder(rule.kind);
    resetOwn([el('p', '', `“${rule.word}” put order ${order.id} in ${decisionFor(rule.kind).name}${rule.taught ? ', the rule you taught it' : ''}.`)]);
    say($('own-answer').textContent);
    $('own-text').focus();
  });

  function reset() {
    run += 1;
    phase = 'ready';
    DECISIONS.forEach((decision) => { decision.last = null; decision.edited = undefined; });
    $('decisions').replaceChildren();
    $('own').hidden = true;
    orders = START.map((kind, i) => ({ id: 201 + i, kind, lane: HOME[kind], node: el('span', 'order', String(201 + i)) }));
    $('floor').replaceChildren(...orders.map((order) => order.node));
    $('desk-line').textContent = '12 orders. Some are stuck, but which ones, and why?';
    $('run').textContent = 'Check all 12 orders';
    $('run').disabled = false;
    place();
    describe();
  }

  async function check() {
    const mine = run;
    phase = 'checking';
    $('run').disabled = true;
    $('run').textContent = 'Checking';
    for (const [i, order] of orders.entries()) {
      order.node.classList.add('reading');
      $('desk-line').textContent = `Reading order ${201 + i}`;
      await wait(190);
      if (mine !== run) return;
      order.node.className = `order ${order.kind}`;
    }
    await wait(350);
    phase = 'done';
    $('desk-line').textContent = '10 are stuck, but they only need 3 decisions.';
    $('run').disabled = false;
    $('run').textContent = 'Start over';
    renderDecisions();
    $('own').hidden = false;
    resetOwn([el('p', '', 'Try “the logo is blurry”, then “the glue came off”.')]);
    renderRules();
    say($('desk-line').textContent);
  }

  LANES.forEach((lane) => $('lanes').append(el('li', '', lane)));
  $('run').addEventListener('click', () => (phase === 'ready' ? check() : reset()));
  reset();
  new ResizeObserver(place).observe($('floor'));
})();
