// Dot: a guide that flies to a control, circles it and waits for the visitor to act.
// Answers come from what the visitor taught first, then from the written guide. It never guesses.
(() => {
  const { $, el, say } = Kit;
  const stage = $('stage');
  const classes = [{ name: 'Beginner basics', time: '6:00 PM' }, { name: 'Overhang practice', time: '7:30 PM' }];
  const members = [{ name: 'Jules' }, { name: 'Mei' }, { name: 'Omar' }];
  const VIEW_NAMES = { today: 'Today', classes: 'Classes', members: 'Members' };
  const UNKNOWN = 'I don’t know that one, so I won’t guess. You can teach me below.';
  let view = 'today';
  let formOpen = false;
  let steps = [];
  let target = null;
  let taught = [];
  let lesson = null;

  // `until` is the event on the target that moves the guide to its next step.
  const GUIDE = [
    {
      q: 'How do I add a class?',
      fits: (t) => /\bclass/.test(t) && /\b(add|new|creat|make|publish|schedul|start)/.test(t),
      steps: [
        { find: '[data-view="classes"]', text: 'Classes live here. Click it.', until: 'click' },
        { find: '#new-class', text: 'Now click New class.', until: 'click' },
        { find: '#class-name', text: 'Give it a name, then press Tab.', until: 'change' },
        { find: '#publish', text: 'Members will see this right away, so check the name first. Then publish.', until: 'click' },
        { text: 'Done. You added a class yourself.' },
      ],
    },
    {
      q: 'Mei is injured. Can I pause her payments?',
      fits: (t) => /\b(freez|paus|hold|stop|injur)/.test(t) && /\b(member|pay|mei|jules|omar|account)/.test(t),
      steps: [
        { find: '[data-view="members"]', text: 'Memberships are under Members. Click it.', until: 'click' },
        { find: '[data-member="Mei"]', text: 'This stops the payments, so check it’s the right person. Then click Pause.', until: 'click', skip: () => members[1].paused },
        { text: 'Mei is paused. The same button starts her payments again.' },
      ],
    },
    {
      q: 'Who is coming tonight?',
      fits: (t) => /\b(who|list|book|attend)/.test(t) && /\b(tonight|today|coming|book|class|evening)/.test(t),
      steps: [
        { find: '[data-view="today"]', text: 'Tonight’s list is under Today. Click it.', until: 'click', skip: () => view === 'today' },
        { find: '#tonight', text: 'Here. Three people have booked for tonight.' },
      ],
    },
    {
      q: 'Can you do it for me?',
      fits: (t) => /\b(for me|do it|yourself|automatic)/.test(t),
      steps: [{ text: 'I point and you click. You’ll know how next time, and nothing happens by surprise.' }],
    },
  ];
  // These stay as suggestions because Dot has no answer: it says so and offers to learn.
  const NO_ANSWER = 'Where do I change the opening hours?';

  function renderView() {
    const box = $('view');
    stage.querySelectorAll('[data-view]').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (view === 'today') {
      const list = el('ul', 'plain');
      list.id = 'tonight';
      ['Jules, 6:00 PM', 'Mei, 6:00 PM', 'Omar, 7:30 PM'].forEach((line) => list.append(el('li', '', line)));
      const hours = Kit.button('Open until 10 PM', () => say('In this demo the hours don’t change.'), 'btn quiet');
      hours.id = 'hours';
      box.replaceChildren(el('h2', '', 'Tonight'), list, hours);
      return;
    }
    if (view === 'members') {
      const list = el('ul', 'plain members');
      members.forEach((member) => {
        const li = el('li');
        const b = Kit.button(member.paused ? 'Start again' : 'Pause', () => {
          member.paused = !member.paused;
          renderView();
          $('view').querySelector(`[data-member="${member.name}"]`).focus();
          place();
        }, 'btn quiet');
        b.dataset.member = member.name;
        b.setAttribute('aria-label', `${b.textContent} ${member.name}’s membership`);
        li.append(el('span', '', member.paused ? `${member.name}, paused` : member.name), b);
        list.append(li);
      });
      box.replaceChildren(el('h2', '', 'Members'), list);
      return;
    }
    const list = el('ul', 'plain');
    classes.forEach((item) => list.append(el('li', '', `${item.name}, ${item.time}`)));
    const parts = [el('h2', '', 'Classes'), list];
    if (formOpen) {
      const form = el('div', 'mini-form');
      const label = el('label', 'field', 'Class name');
      const input = el('input');
      input.id = 'class-name';
      input.maxLength = 28;
      input.autocomplete = 'off';
      label.append(input);
      const publish = Kit.button('Publish', () => {
        classes.push({ name: input.value.trim() || 'New class', time: '8:30 PM' });
        formOpen = false;
        renderView();
        $('new-class').focus();
      });
      publish.id = 'publish';
      form.append(label, publish);
      parts.push(form);
    } else {
      const add = Kit.button('New class', () => { formOpen = true; renderView(); $('class-name').focus(); });
      add.id = 'new-class';
      parts.push(add);
    }
    box.replaceChildren(...parts);
  }

  function place() {
    const area = stage.getBoundingClientRect();
    const dot = $('dot');
    const ring = $('ring');
    const bubble = $('bubble');
    let x = area.width - 76;
    let y = area.height - 76;
    ring.hidden = !target;
    if (target) {
      const box = target.getBoundingClientRect();
      const left = box.left - area.left;
      const top = box.top - area.top;
      Object.assign(ring.style, { left: `${left - 7}px`, top: `${top - 7}px`, width: `${box.width + 14}px`, height: `${box.height + 14}px` });
      x = Math.min(left + Math.min(box.width, 220) + 8, area.width - 56);
      y = Math.min(top + box.height + 6, area.height - 60);
    }
    dot.style.transform = `translate(${x}px, ${y}px)`;
    const width = Math.min(270, area.width - 24);
    bubble.style.width = `${width}px`;
    const roomRight = x + 54 + width < area.width;
    const bubbleX = roomRight ? x + 52 : Math.max(12, Math.min(x - width + 36, area.width - width - 12));
    const below = roomRight ? y + 6 : y + 52;
    const bubbleY = below + bubble.offsetHeight < area.height ? below : Math.max(8, y - bubble.offsetHeight - 8);
    bubble.style.transform = `translate(${bubbleX}px, ${bubbleY}px)`;
  }

  function tell(text) {
    $('bubble').textContent = text;
    say(text);
    place();
  }

  function show() {
    while (steps[0] && steps[0].skip && steps[0].skip()) steps.shift();
    const step = steps[0];
    if (!step) return;
    target = step.find ? stage.querySelector(step.find) : null;
    tell(step.text);
    if (step.until && target) {
      target.addEventListener(step.until, () => {
        // Ignore a leftover listener from a question the visitor has since replaced.
        if (steps[0] !== step) return;
        steps.shift();
        setTimeout(show, 0);
      }, { once: true });
    }
  }

  stage.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    view = b.dataset.view;
    formOpen = false;
    renderView();
    // If the visitor wanders off mid-tour, stop pointing at something that has gone.
    if (target && !target.isConnected) { target = null; steps = []; $('bubble').textContent = 'You moved on, so I stopped. Ask me again any time.'; }
    place();
  }));

  // Asking
  const SMALL_WORDS = new Set(['the', 'how', 'can', 'you', 'what', 'where', 'why', 'who', 'does', 'did', 'was', 'are', 'for', 'and', 'our', 'your', 'from', 'with', 'there']);
  const keyWords = (text) => (text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => w.length > 2 && !SMALL_WORDS.has(w)).map((w) => w.replace(/(ing|es|s)$/, ''));

  function lookUp(question) {
    const asked = keyWords(question);
    const known = taught.find((item) => {
      const words = keyWords(item.q);
      const shared = words.filter((w) => asked.includes(w)).length;
      return item.q.toLowerCase() === question.toLowerCase() || (words.length > 0 && shared >= Math.ceil(words.length / 2));
    });
    if (known) {
      return [
        { find: `[data-view="${known.view}"]`, text: `It’s under ${VIEW_NAMES[known.view]}. Click it.`, until: 'click', skip: () => view === known.view },
        { find: known.find, text: known.say },
      ];
    }
    const entry = GUIDE.find((item) => item.fits(question.toLowerCase()));
    return entry ? [...entry.steps] : null;
  }

  function ask(question) {
    endLesson();
    formOpen = false;
    renderView();
    const found = lookUp(question);
    if (found) { steps = found; show(); return; }
    steps = [];
    target = null;
    tell(UNKNOWN);
    lesson = { q: question };
    $('teach').hidden = false;
    $('teach-title').textContent = `Teach Dot: “${question}”`;
    $('teach-say').value = '';
  }

  // Teaching: say what Dot should say, then click the thing it should point at.
  function endLesson() {
    lesson = null;
    stage.classList.remove('picking');
    $('teach').hidden = true;
    $('teach-note').textContent = '';
    $('teach-go').textContent = 'Pick what to point at';
  }

  function selectorFor(node) {
    if (node.dataset.member) return `[data-member="${node.dataset.member}"]`;
    if (node.dataset.view) return `[data-view="${node.dataset.view}"]`;
    return node.id ? `#${node.id}` : null;
  }

  $('teach').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!$('teach-say').value.trim()) { $('teach-say').focus(); return; }
    lesson.say = $('teach-say').value.trim();
    stage.classList.add('picking');
    $('teach-go').textContent = 'Waiting for your click';
    $('teach-note').textContent = 'Now click the button in the app that Dot should circle. The menu still opens pages.';
    target = null;
    tell('Show me. Click what I should point at.');
    stage.scrollIntoView({ block: 'nearest' });
  });

  stage.addEventListener('click', (event) => {
    if (!lesson || !lesson.say) return;
    const node = event.target.closest('button, #tonight');
    // Menu items keep working, so the visitor can reach another page first.
    if (!node || node.dataset.view) return;
    const find = selectorFor(node);
    if (!find) return;
    event.preventDefault();
    event.stopPropagation();
    const item = { q: lesson.q, say: lesson.say, find, view };
    taught = [item, ...taught.filter((x) => x.q !== item.q)];
    endLesson();
    renderAsks();
    target = null;
    tell('Got it. Ask me that again.');
  }, true);

  $('teach-cancel').addEventListener('click', () => { endLesson(); tell('No problem. Ask me something else.'); $('ask-text').focus(); });

  $('ask-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const question = $('ask-text').value.trim();
    if (!question) { $('ask-text').focus(); return; }
    ask(question);
  });

  function renderAsks() {
    const mine = taught.map((item) => item.q);
    const all = [...GUIDE.map((item) => item.q), ...(mine.includes(NO_ANSWER) ? [] : [NO_ANSWER])];
    $('asks').replaceChildren(
      ...all.map((q) => Kit.button(q, () => ask(q), 'btn quiet')),
      ...mine.map((q) => Kit.button(`${q} (you taught this)`, () => ask(q))),
    );
  }

  renderAsks();
  renderView();
  $('bubble').textContent = 'Hi, I’m Dot. Pick a question above, or type your own.';
  place();
  document.fonts.ready.then(place);
  new ResizeObserver(place).observe(stage);
})();
