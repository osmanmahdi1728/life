// Homepage: the business on one side, the software on the other. Pick a word to see the projects behind it.
// Every line here is also on the project's own page, so change both together.
(() => {
  const { $, el, button, say } = Kit;
  const NAMES = { desk: 'Delivery Tracker', guide: 'Desktop Assistant', platform: 'Internal Platform', ready: 'Launch Checklist', board: 'Executive Dashboard', keeps: 'Loyalty Cards', meta: 'Royalty Checker', waz: 'Wazihealth', read: 'Contract Checker', sync: 'Legal Data Sync' };
  const SIDES = {
    biz: [
      ['Workflows', ['desk', 'Checking one delivery meant opening three systems.', 'desk.html#real-title'], ['ready', 'Projects started with answers missing, and the gaps came back as delays.', 'ready.html#story-title']],
      ['Cost', ['meta', 'One empty field can cost an artist part of the money.', 'metacheck.html#story-title'], ['platform', 'Each agent shows what it spent this month, next to its budget.', 'platform.html']],
      ['Incentives', ['keeps', 'The café gets its regulars back, and they get a reward.', 'keeps.html#story-title'], ['waz', 'The patient, the doctor and the insurer each held part of the answer.', 'wazihealth.html#story-title']],
      ['Risk', ['sync', 'Out of 2,412 matters, 14 wait for a person.', 'matter-sync.html#real-title'], ['guide', 'Sending, deleting and paying always wait for your yes.', 'guide.html#story-title']],
      ['Adoption', ['waz', 'More than 50 people tried it in a lab in Djibouti.', 'wazihealth.html#deployment'], ['guide', 'It points at the right button and waits for your click.', 'guide.html?show=show#as']],
      ['Business value', ['read', 'A lawyer reads 28 answers instead of 112.', 'second-read.html#real-title'], ['board', 'Leaders see what changed in one sentence at the top.', 'board.html#story-title']],
    ],
    tech: [
      ['Models', ['read', 'Rules and a small model I trained on 388 contracts check each answer.', 'second-read.html#notes-title'], ['waz', 'A model suggests how urgent the symptoms are. A person decides on the insurance.', 'wazihealth.html#story-title']],
      ['Systems', ['desk', 'It follows each error back to the system it came from.', 'desk.html#story-title'], ['platform', 'Watch an agent work, do one step yourself, then hand it back.', 'platform.html#notes-title']],
      ['APIs', ['sync', 'Tested against a stand-in I wrote from Legora’s public API docs.', 'matter-sync.html#story-title'], ['desk', 'Switch a connected system off and see what it does.', 'desk-system.html']],
      ['Data', ['board', 'It checks each number against last time and its goal.', 'board.html#story-title'], ['sync', 'It sorts every matter into new, renamed, closed, reopened or unclear.', 'matter-sync.html#story-title']],
      ['Code', ['board', 'No AI in the answers, so the same question always gets the same number.', 'board.html#story-title'], ['guide', 'Code decides what’s risky. That isn’t left to the AI.', 'guide.html#notes-title']],
      ['Reliability', ['read', 'It caught 95% of the mistakes I planted, in contracts it had never seen.', 'second-read.html#story-title'], ['sync', 'If half the file is missing, it stops and sends nothing.', 'matter-sync.html#story-title']],
    ],
  };
  const map = $('both-map');
  const lines = $('both-lines');
  const me = map.querySelector('.me');
  const line = (name) => { const node = document.createElementNS('http://www.w3.org/2000/svg', 'line'); if (name) node.setAttribute('class', name); return node; };
  const lit = line('now');
  lit.setAttribute('pathLength', '1');
  const words = Object.entries(SIDES).flatMap(([side, list]) => list.map(([name, ...projects]) => {
    const word = { name, side, projects, line: line(), button: button(name, () => pick(word), '') };
    const li = el('li');
    li.append(word.button);
    map.querySelector(`.${side} ul`).append(li);
    word.button.addEventListener('pointerenter', () => word.line.setAttribute('class', 'near'));
    word.button.addEventListener('pointerleave', () => word.line.removeAttribute('class'));
    return word;
  }));
  lines.append(...words.map((word) => word.line), lit);
  let now = null;

  // Each line goes from the edge of the word to the edge of the photo.
  function draw() {
    const box = map.getBoundingClientRect();
    const face = me.getBoundingClientRect();
    const [x, y, r] = [face.left - box.left + face.width / 2, face.top - box.top + face.height / 2, face.width / 2 + 5];
    for (const word of words) {
      const at = word.button.getBoundingClientRect();
      const from = [(word.side === 'biz' ? at.right + 4 : at.left - 4) - box.left, at.top - box.top + at.height / 2];
      const far = Math.hypot(from[0] - x, from[1] - y);
      word.ends = { x1: from[0], y1: from[1], x2: x + (from[0] - x) * r / far, y2: y + (from[1] - y) * r / far };
      for (const [key, value] of Object.entries(word.ends)) word.line.setAttribute(key, value.toFixed(1));
    }
    if (now) for (const [key, value] of Object.entries(now.ends)) lit.setAttribute(key, value.toFixed(1));
  }
  function pick(word, quiet) {
    now = word;
    for (const other of words) other.button.setAttribute('aria-pressed', String(other === word));
    me.className = `me p-${word.projects[0][0]}`;
    $('both-answers').replaceChildren(...word.projects.map(([id, text, href]) => {
      const li = el('li');
      const link = el('a', `p-${id}`);
      const mark = document.querySelector(`.card.p-${id} .mark`).cloneNode(true);
      const said = el('span');
      link.href = href;
      said.append(el('strong', '', NAMES[id]), el('span', '', text));
      link.append(mark, said);
      li.append(link);
      return li;
    }));
    draw();
    lit.replaceWith(lit); // starts the line's animation again
    if (!quiet) say(`${word.name}: ${word.projects.map(([id, text]) => `${NAMES[id]}. ${text}`).join(' ')}`);
  }
  $('know').hidden = false;
  pick(words[0], true);
  new ResizeObserver(draw).observe(map);
  document.fonts?.ready.then(draw);
})();
