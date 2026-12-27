// Dispatch Desk: checks stuck orders, then groups them by the answer they need. The print shop is invented.
(() => {
  const { $, el, say } = Kit;
  const LANES = ['Order', 'Files', 'Printing', 'Shipped'];
  const DECISIONS = [
    { kind: 'file', title: '5 orders are missing the same cover file', detail: 'One message to Lumen Press:', quote: 'Hi, five of your orders are waiting for the final cover file. Could you send it today?', act: 'Send one message', did: 'Message sent. Waiting for the file', after: 'asked' },
    { kind: 'jam', title: '3 orders stopped on the wrong paper size', detail: 'Change A5 to A4 and print them again:', quote: 'Orders 208, 209 and 210. Same cost, no delay.', act: 'Fix and reprint', did: 'Reprinted and shipped', after: 'ok', lane: 3 },
    { kind: 'late', title: '2 due dates were typed a year too late', detail: 'Change the year on both:', quote: 'Orders 201 and 202: March 2028 becomes March 2027.', act: 'Fix both dates', did: 'Dates fixed. Now printing', after: 'ok', lane: 2 },
  ];
  // The two orders at the end were never stuck.
  const START = ['late', 'late', 'file', 'file', 'file', 'file', 'file', 'jam', 'jam', 'jam', 'ok', 'ok'];
  const HOME = { late: 0, file: 1, jam: 2, ok: 3 };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let orders;
  let phase;
  let run = 0;

  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, still.matches ? 0 : ms); });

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

  function renderDecisions() {
    $('decisions').replaceChildren(...DECISIONS.map((decision) => {
      const li = el('li', 'panel');
      const swatch = el('span', 'swatch');
      swatch.setAttribute('aria-hidden', 'true');
      START.filter((kind) => kind === decision.kind).forEach((kind) => swatch.append(el('i', kind)));
      li.append(swatch, el('h2', '', decision.title), el('p', '', decision.detail), el('blockquote', '', decision.quote));
      li.append(Kit.button(decision.act, (event) => approve(decision, event.currentTarget)));
      return li;
    }));
  }

  function approve(decision, button) {
    orders.filter((order) => order.kind === decision.kind).forEach((order) => {
      order.node.className = `order ${decision.after}`;
      if (decision.lane !== undefined) order.lane = decision.lane;
    });
    decision.done = true;
    place();
    describe();
    button.replaceWith(el('span', 'pill done', decision.did));
    const left = DECISIONS.filter((d) => !d.done).length;
    $('desk-line').textContent = left ? `${left} ${left === 1 ? 'decision' : 'decisions'} left.` : 'Done. Five orders are moving, and five wait for one reply.';
    say(`${decision.did}. ${$('desk-line').textContent}`);
    ($('decisions').querySelector('button') || $('run')).focus();
  }

  function reset() {
    run += 1;
    phase = 'ready';
    DECISIONS.forEach((decision) => { decision.done = false; });
    $('decisions').replaceChildren();
    orders = START.map((kind, i) => ({ kind, lane: HOME[kind], node: el('span', 'order', String(201 + i)) }));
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
    say($('desk-line').textContent);
  }

  LANES.forEach((lane) => $('lanes').append(el('li', '', lane)));
  $('run').addEventListener('click', () => (phase === 'ready' ? check() : reset()));
  reset();
  new ResizeObserver(place).observe($('floor'));
})();
