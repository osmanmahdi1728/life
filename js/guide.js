// Dot: a small stingray that flies to a control on Dispatch Desk, circles it and waits for the visitor to act.
// Answers come from what the visitor taught first, then from the written guide. It never guesses.
(() => {
  const { $, el, button, say } = Kit;
  const { h, icon, still } = App;
  const stage = $('stage');
  const page = () => stage.querySelector('#dk-nav [aria-current]').dataset.view;
  const PAGES = { today: 'today', crew: 'crew', orders: 'deliveries', owes: 'who owes what', activity: 'activity' };
  const onPage = (id) => ({ find: `#dk-nav [data-view="${id}"]`, text: `it’s under ${PAGES[id]}. click it.`, until: 'click', skip: () => page() === id });
  const HELLO = 'hi, i’m dot. ask me how something works here.';
  let steps = [];
  let step = 0;
  let finding = null;
  let taught = [];
  let lesson = null;

  // `until` moves the guide on: a click on the target, or the target leaving the page.
  const GUIDE = [
    {
      q: 'Where do I start?',
      fits: (t) => /\b(start|first|begin|priorit)/.test(t),
      steps: [
        onPage('today'),
        { find: '#d-file', text: 'start here. this one is a day late, and one answer clears five deliveries. click it.', until: 'click', skip: () => !Desk.waiting('file').length || $('d-file')?.getAttribute('aria-expanded') === 'true' },
        { find: '[data-act="file"]', text: 'this opens the message. nothing goes out until you say yes.', until: 'gone', skip: () => !Desk.waiting('file').length },
        { find: '.inbox', text: 'that one is answered. the rest of the list is ready when you are.' },
      ],
    },
    {
      q: 'Who are we waiting on?',
      fits: (t) => /\b(who|wait|owe|chas)/.test(t) && !/\bcover/.test(t),
      steps: [onPage('today'), { find: '.w-owes', text: 'here. it lists every person we are waiting on, and what each one owes.' }],
    },
    {
      q: 'Is anything late?',
      fits: (t) => /\b(late|overdue|due|urgent)/.test(t),
      steps: [onPage('orders'), { find: '.table li', text: 'the most urgent one is always on top. click it to see what’s wrong.' }],
    },
    {
      q: 'How do I check everything?',
      fits: (t) => /\b(check|refresh|update|status|run)/.test(t),
      steps: [{ find: '#check', text: 'click play. it reads every ticket, its files and its client.', until: 'click' }, { find: '.dk-flow-top', text: 'it’s checking now. the time here changes when it’s done.' }],
    },
    { q: 'Can you do it for me?', fits: (t) => /\b(for me|do it|yourself|automatic)/.test(t), steps: [{ text: 'i point and you click. you’ll know how next time, and nothing happens by surprise.' }] },
  ];
  // Dot has no answer for this one: it says so and offers to learn.
  const NO_ANSWER = 'Who covers for Maya?';
  // What a lesson can point at.
  const PICKS = ['button[id]', '[data-act]', '[data-widget]', '.next-up', '.inbox', '.table', '.owe-lanes .card'];
  const current = () => (finding ? stage.querySelector(finding) : null);

  // ——— Pointing ———
  function place() {
    const target = current();
    const dot = $('dot');
    const area = stage.getBoundingClientRect();
    [$('ring'), $('bubble')].forEach((node) => { node.hidden = !target; });
    dot.classList.toggle('home', !target);
    $('launch').classList.toggle('away', Boolean(target));
    if (!target) {
      const home = $('launch').getBoundingClientRect();
      dot.style.transform = `translate(${home.left - area.left + 5}px, ${home.top - area.top + 5}px)`;
      return;
    }
    const box = target.getBoundingClientRect();
    const left = box.left - area.left;
    const top = box.top - area.top;
    Object.assign($('ring').style, { left: `${left - 4}px`, top: `${top - 4}px`, width: `${box.width + 8}px`, height: `${box.height + 8}px` });
    const x = Math.max(8, Math.min(left + Math.min(box.width * 0.72, 420), area.width - 52));
    const y = top + Math.min(box.height - 6, 76);
    dot.style.transform = `translate(${x}px, ${y}px)`;
    const bubble = $('bubble');
    const width = Math.min(268, area.width - 24);
    bubble.style.width = `${width}px`;
    const right = x + 46 + width < area.width - 8;
    bubble.style.transform = `translate(${right ? x + 44 : Math.max(12, x - width - 6)}px, ${right || x - width - 6 > 12 ? y + 4 : y + 48}px)`;
  }

  function show() {
    while (steps[step]?.skip?.()) step += 1;
    const now = steps[step];
    if (!now) return;
    finding = now.find || null;
    const target = current();
    if (!target) { finding = null; panel(true, now.text); return; }
    panel(false);
    const left = steps.filter((s, i) => i >= step || !s.skip).length;
    $('bubble').replaceChildren(el('span', '', now.text));
    if (left > 1) $('bubble').append(h('span', 'g-dots', ...Array.from({ length: left }, (_, i) => el('i', i <= left - (steps.length - step) ? 'on' : ''))));
    const box = target.getBoundingClientRect();
    if (box.top < 70 || box.bottom > innerHeight - 90) target.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
    say(now.text);
    place();
  }

  function stop(text) { steps = []; finding = null; panel(true, text); }

  // ——— The launcher and its panel ———
  function panel(open, text) {
    $('panel').hidden = !open;
    $('launch').setAttribute('aria-expanded', String(open));
    if (text) { $('dot-says').textContent = text; say(text); }
    place();
  }
  $('launch').addEventListener('click', () => {
    const open = $('panel').hidden;
    if (open) { steps = []; finding = null; endLesson(); }
    panel(open, open ? 'what do you need?' : null);
    if (open) $('ask-text').focus({ preventScroll: true });
  });

  // ——— Asking ———
  const SMALL_WORDS = new Set(['the', 'how', 'can', 'you', 'what', 'where', 'why', 'who', 'does', 'did', 'was', 'are', 'for', 'and', 'our', 'your', 'from', 'with', 'there']);
  const keyWords = (text) => (text.toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => w.length > 2 && !SMALL_WORDS.has(w)).map((w) => w.replace(/(ing|es|s)$/, ''));

  function lookUp(question) {
    const asked = keyWords(question);
    const known = taught.find((item) => {
      const words = keyWords(item.q);
      return item.q.toLowerCase() === question.toLowerCase() || (words.length > 0 && words.filter((w) => asked.includes(w)).length >= Math.ceil(words.length / 2));
    });
    if (known) return [onPage(known.page), { find: known.find, text: known.say }];
    return GUIDE.find((item) => item.fits(question.toLowerCase()))?.steps || null;
  }

  function ask(question) {
    endLesson();
    $('ask-text').value = '';
    step = 0;
    const found = lookUp(question);
    if (found) {
      steps = found;
      show();
      // The panel has closed, so the keyboard moves to what Dot points at.
      if (finding) (current().matches('button') ? current() : $('launch')).focus({ preventScroll: true });
      return;
    }
    stop('i don’t know that one, so i won’t guess. you can teach me.');
    lesson = { q: question };
    $('ask-box').hidden = true;
    $('teach').hidden = false;
    $('teach-title').textContent = question;
    $('teach-say').value = '';
    $('teach-say').focus({ preventScroll: true });
  }

  // ——— Teaching: write the answer, then click the thing Dot should point at ———
  function endLesson() {
    lesson = null;
    stage.classList.remove('picking');
    $('teach').hidden = true;
    $('ask-box').hidden = false;
    $('teach-go').disabled = false;
    $('teach-go').textContent = 'Pick what to point at';
  }

  $('teach').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!$('teach-say').value.trim()) { $('teach-say').focus(); return; }
    lesson.say = $('teach-say').value.trim();
    stage.classList.add('picking');
    $('teach-go').textContent = 'Waiting for your click';
    $('teach-go').disabled = true;
    panel(true, 'show me. open the right page, then click what i should point at.');
  });
  $('teach-cancel').addEventListener('click', () => { endLesson(); panel(true, 'no problem. ask me something else.'); $('ask-text').focus(); });

  function pick(event) {
    const node = event.target.closest(PICKS.join());
    event.preventDefault();
    event.stopPropagation();
    if (!node) return;
    const { act, widget } = node.dataset;
    const find = node.id ? `#${node.id}` : act ? `[data-act="${act}"]` : widget ? `[data-widget="${widget}"]` : PICKS.find((p) => node.matches(p));
    const item = { q: lesson.q, say: lesson.say, find, page: page() };
    taught = [item, ...taught.filter((x) => x.q !== item.q)];
    endLesson();
    renderAsks();
    stop('got it. ask me that again.');
    $('asks').querySelector('.mine').focus({ preventScroll: true });
  }

  stage.addEventListener('click', (event) => {
    if (event.target.closest('.g-dock')) return;
    const menu = event.target.closest('#dk-nav [data-view]');
    // Menu items keep working, so the visitor can reach another page first.
    if (lesson?.say && !menu) { pick(event); return; }
    const now = steps[step];
    if (!now) return;
    if (now.until === 'click' && event.target.closest(now.find)) { step += 1; setTimeout(show, 0); return; }
    // If the visitor wanders off, stop pointing at something that has gone.
    if (menu) setTimeout(() => { if (finding && !current()) stop('you moved on, so i stopped. ask me again any time.'); }, 0);
  }, true);

  // The desk redraws itself after each answer, so Dot finds its target again.
  new MutationObserver(() => {
    const now = steps[step];
    if (now?.until === 'gone' && !current() && !Desk.waiting('file').length) { step += 1; show(); return; }
    place();
  }).observe(stage.querySelector('.dk'), { childList: true, subtree: true });

  $('ask-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const question = $('ask-text').value.trim();
    if (question) ask(question); else $('ask-text').focus();
  });

  function renderAsks() {
    const mine = taught.map((item) => item.q);
    const all = [...GUIDE.map((item) => item.q), NO_ANSWER].filter((q) => !mine.includes(q));
    $('asks').replaceChildren(...mine.map((q) => { const b = button('', () => ask(q), 'mine'); b.append(icon('check'), q); b.setAttribute('aria-label', `${q} You taught this.`); return b; }), ...all.map((q) => button(q, () => ask(q), '')));
  }

  renderAsks();
  $('ask-go').append(icon('up'));
  $('dot-says').textContent = HELLO;
  place();
  document.fonts.ready.then(place);
  new ResizeObserver(place).observe(stage);
})();
