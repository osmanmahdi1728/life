// Homepage: pick a topic and the wheel turns to the three projects that answer it.
// Every line here is also on the project's own page, so change both together.
(() => {
  const { $, el, say } = Kit;
  const NAMES = { desk: 'Dispatch Desk', guide: 'Dot', ready: 'Ready Check', board: 'Morning Board', keeps: 'Keeps', meta: 'MetaCheck', waz: 'Wazihealth', read: 'Second Read', sync: 'Matter Sync', mail: 'Message Desk' };
  const TOPICS = [
    ['Finding the problem', [
      ['desk', 'Checking one delivery meant opening three systems.', 'desk.html#real-title'],
      ['ready', 'Projects started with answers missing, and the gaps came back as delays.', 'ready.html#story-title'],
      ['meta', 'One empty field can cost an artist part of the money.', 'metacheck.html#story-title']]],
    ['Where AI belongs', [
      ['waz', 'A model suggests how urgent the symptoms are. A person decides on the insurance.', 'wazihealth.html#story-title'],
      ['board', 'No AI in the answers, so the same question always gets the same number.', 'board.html#story-title'],
      ['mail', 'It names the topic of a message. Ordinary code does the rest.', 'messages.html#story-title']]],
    ['Keeping people in charge', [
      ['desk', 'Every change is shown word for word before a yes.', 'desk.html#notes-title'],
      ['sync', 'Out of 2,412 matters, 14 wait for a person.', 'matter-sync.html#real-title'],
      ['mail', 'Damage, medicine and anything over $100 always go to a person.', 'messages.html#story-title']]],
    ['Testing it', [
      ['read', 'It caught 95% of the mistakes I planted, in contracts it had never seen.', 'second-read.html#story-title'],
      ['mail', 'The first version got 69 of 120 messages right. The last one got 99 of 120 new ones.', 'messages.html#story-title'],
      ['desk', 'Each rule change is replayed on past tickets a person already reviewed.', 'desk.html#story-title']]],
    ['When things go wrong', [
      ['waz', 'What broke in the pilot, and what I changed.', 'wazihealth.html#deployment'],
      ['sync', 'If half the file is missing, it stops and sends nothing.', 'matter-sync.html#story-title'],
      ['desk', 'Switch a system off and see what it does.', 'desk-system.html']]],
    ['Design', [
      ['ready', 'Color only means a gap, a date or an owner.', 'ready.html#real-title'],
      ['board', 'Two layouts with the same numbers, for people who read differently.', 'board.html#notes-title'],
      ['keeps', 'If a card is hard to read, the studio offers a one-click fix.', 'keeps.html#notes-title']]],
    ['Getting people to use it', [
      ['guide', 'It points at the right button and waits for your click.', 'guide.html#notes-title'],
      ['keeps', 'No app to install. A customer scans a code.', 'keeps.html#notes-title'],
      ['waz', 'Patients ask by WhatsApp or by voice.', 'wazihealth.html#deployment']]],
    ['Privacy', [
      ['sync', 'For a restricted matter, it sends the number and never the name.', 'matter-sync.html#story-title'],
      ['read', 'It runs in the browser and sends nothing.', 'second-read.html#notes-title'],
      ['guide', 'It hides passwords when it reads the screen.', 'guide.html#story-title']]],
  ];
  const STEP = 360 / TOPICS.length;
  const svg = (tag, attrs = {}, ...kids) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    node.append(...kids);
    return node;
  };
  // Angles start at the top and go clockwise.
  const at = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map((n) => n.toFixed(1)).join(' ');
  const slice = (inner, outer, from, to) => `M${at(inner, from)}L${at(outer, from)}A${outer} ${outer} 0 0 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 0 0 ${at(inner, from)}Z`;
  const icon = (id) => {
    const tile = document.querySelector(`.chip.p-${id} svg`);
    if (tile) return tile.cloneNode(true);
    return svg('svg', { viewBox: '0 0 56 56', 'aria-hidden': 'true' }, svg('path', { d: 'M2 10h52L28 32zM2 17l26 22 26-22v29H2z' }));
  };

  const wheel = $('know-wheel'); const turn = svg('g', { class: 'turn' });
  const links = svg('g', { class: 'links' }); turn.append(links);
  TOPICS.forEach(([, items], a) => TOPICS.forEach(([, others], b) => {
    if (b <= a || !items.some(([id]) => others.some(([other]) => other === id))) return;
    links.append(svg('path', { d: `M${at(212, a * STEP)}Q0 0 ${at(212, b * STEP)}`, 'data-ends': `${a} ${b}` }));
  }));
  const parts = TOPICS.map(([name, items], i) => {
    const mid = i * STEP; const part = svg('g', { class: 'part' });
    part.append(svg('path', { class: 'hit', d: slice(190, 490, mid - STEP / 2, mid + STEP / 2) }));
    items.forEach(([id], k) => {
      const deg = mid + (k - 1) * 12.5; const [x, y] = at(372, deg).split(' ');
      const mark = icon(id); for (const [key, value] of Object.entries({ x: -21, y: -21, width: 42, height: 42 })) mark.setAttribute(key, value);
      part.append(
        svg('path', { class: 'stem', d: `M${at(212, mid)}Q${at(236, deg)} ${at(262, deg)}` }),
        svg('g', { class: `wedge p-${id}` }, svg('path', { d: slice(268, 412, deg - 4.7, deg + 4.7) }), svg('g', { transform: `translate(${x} ${y}) rotate(${deg})` }, mark)));
    });
    const words = svg('textPath', { href: `#know-arc-${i}`, startOffset: '50%' }); words.textContent = name;
    part.append(svg('circle', { class: 'node', cx: at(212, mid).split(' ')[0], cy: at(212, mid).split(' ')[1], r: 9 }),
      svg('path', { id: `know-arc-${i}`, class: 'arc', d: `M${at(446, mid - STEP / 2 + 1)}A446 446 0 0 1 ${at(446, mid + STEP / 2 - 1)}` }), svg('text', {}, words));
    part.addEventListener('click', () => pick(i));
    turn.append(part);
    return part;
  });
  wheel.append(svg('circle', { class: 'rim', r: 480 }), turn, svg('path', { class: 'rim now', d: `M${at(480, -STEP / 2 + 2)}A480 480 0 0 1 ${at(480, STEP / 2 - 2)}` }));

  const buttons = TOPICS.map(([name], i) => Kit.button(name, () => pick(i), 'btn quiet'));
  $('know-topics').append(...buttons.map((button) => { const li = el('li'); li.append(button); return li; }));

  let angle = 0;
  function pick(i, quiet) {
    // Turn the short way round.
    const want = -i * STEP; angle += ((want - angle) % 360 + 540) % 360 - 180;
    turn.style.transform = `rotate(${angle}deg)`;
    parts.forEach((part, k) => part.classList.toggle('on', k === i));
    buttons.forEach((button, k) => button.setAttribute('aria-pressed', String(k === i)));
    for (const line of links.children) line.classList.toggle('on', line.dataset.ends.split(' ').includes(String(i)));
    const [name, items] = TOPICS[i];
    $('know-answers').replaceChildren(...items.map(([id, text, href]) => {
      const li = el('li'); const link = el('a'); link.href = href;
      const tile = el('span', `know-tile p-${id}`); tile.append(icon(id));
      const words = el('span'); words.append(el('strong', '', NAMES[id]), el('span', '', text));
      link.append(tile, words); li.append(link); return li;
    }));
    if (!quiet) say(`${name}: ${items.map(([id]) => NAMES[id]).join(', ')}`);
  }
  pick(0, true);
  $('know').hidden = false;
})();
