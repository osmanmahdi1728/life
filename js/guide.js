// Dot: a guide that flies to a control, circles it and waits for the visitor to act.
(() => {
  const { $, el, say } = Kit;
  const stage = $('stage');
  const classes = [{ name: 'Beginner basics', time: '6:00 PM' }, { name: 'Overhang practice', time: '7:30 PM' }];
  let view = 'today';
  let formOpen = false;
  let steps = [];
  let target = null;

  // `until` is the event on the target that moves the guide to its next step.
  const ANSWERS = {
    'How do I add a class?': [
      { find: '[data-view="classes"]', text: 'Classes live here. Click it.', until: 'click' },
      { find: '#new-class', text: 'Now click New class.', until: 'click' },
      { find: '#class-name', text: 'Give it a name, then press Tab.', until: 'change' },
      { find: '#publish', text: 'Members will see this right away, so check the name first. Then publish.', until: 'click' },
      { text: 'Done. You added a class yourself.' },
    ],
    'Who is coming tonight?': [
      { find: '[data-view="today"]', text: 'Tonight’s list is under Today. Click it.', until: 'click', skip: () => view === 'today' },
      { find: '#tonight', text: 'Here. Three people have booked for tonight.' },
    ],
    'Can you do it for me?': [{ text: 'I point and you click. You’ll know how next time, and nothing happens by surprise.' }],
    'Why was my pay late?': [{ text: 'I don’t know that one. I only know this app, so ask your manager.' }],
  };

  function renderView() {
    const box = $('view');
    stage.querySelectorAll('[data-view]').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (view === 'today') {
      const list = el('ul', 'plain');
      list.id = 'tonight';
      ['Jules, 6:00 PM', 'Mei, 6:00 PM', 'Omar, 7:30 PM'].forEach((line) => list.append(el('li', '', line)));
      box.replaceChildren(el('h2', '', 'Tonight'), list);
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

  function show() {
    while (steps[0] && steps[0].skip && steps[0].skip()) steps.shift();
    const step = steps[0];
    if (!step) return;
    target = step.find ? stage.querySelector(step.find) : null;
    $('bubble').textContent = step.text;
    say(step.text);
    place();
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

  Object.keys(ANSWERS).forEach((question) => $('asks').append(Kit.button(question, () => {
    formOpen = false;
    renderView();
    steps = [...ANSWERS[question]];
    show();
  }, 'btn quiet')));

  renderView();
  $('bubble').textContent = 'Hi, I’m Dot. Pick a question above.';
  place();
  document.fonts.ready.then(place);
  new ResizeObserver(place).observe(stage);
})();
