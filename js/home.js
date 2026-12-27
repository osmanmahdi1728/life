// Homepage: "How I work", five steps on one invented bike shop. The last step, the dial, is in dial.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (label, onClick, className = 'btn') => {
    const node = el('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  };
  const say = (text) => { $('live').textContent = text; };

  const tabs = [...document.querySelectorAll('#acts [role="tab"]')];
  const panels = tabs.map((tab) => $(tab.getAttribute('aria-controls')));

  function choose(tab) {
    tabs.forEach((other, i) => {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => choose(tab));
    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowDown: (i + 1) % tabs.length,
        ArrowUp: (i + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      choose(tabs[next]);
      tabs[next].focus();
    });
  });

  // The first line plays when the section is reached, not while it is still below the screen.
  const acts = $('acts');
  if ('IntersectionObserver' in window) {
    acts.classList.add('waiting');
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      acts.classList.remove('waiting');
      observer.disconnect();
    }, { threshold: 0.35 }).observe(acts);
  }

  // A pair of buttons that switches one picture between two states.
  function pair(name, apply) {
    const buttons = [...document.querySelectorAll(`[data-${name}]`)];
    const set = (state, announce) => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[name] === state)));
      const note = apply(state);
      if (announce) say(note);
    };
    buttons.forEach((b) => b.addEventListener('click', () => set(b.dataset[name], true)));
    set(buttons[0].dataset[name]);
  }

  // 1. The work as written down, and as it is really done
  const WORK = [
    ['The customer writes in', true], ['Find the order in the old system', false], ['Check the order', true], ['Ask Sam, who knows the exceptions', false],
    ['Decide', true], ['Copy it into a spreadsheet', false], ['Wait for the owner’s yes', false], ['Reply', true],
  ];
  pair('work', (state) => {
    const real = state === 'real';
    $('work-map').className = `work-map ${state}`;
    $('work-map').replaceChildren(...WORK.filter(([, written]) => real || written).map(([text, written]) => {
      const li = el('li', written ? '' : 'unwritten', text);
      if (!written) li.append(el('span', 'sr-only', ' (not in the manual)'));
      return li;
    }));
    const note = real ? 'It really takes eight. The four in yellow are in nobody’s manual, and that’s where the time goes.' : 'The manual says a bike return takes four steps. Press Real life.';
    $('work-note').textContent = note;
    return note;
  });

  // 2. Software, AI or a person?
  const KINDS = ['Software', 'AI', 'Person'];
  const STEPS = [
    { ask: 'Find the order in a long, messy email', short: 'Read the email', kind: 'AI', why: 'Everyone words it differently, and AI is good at reading.' },
    { ask: 'Check it was bought in the last 30 days', short: 'Check the date', kind: 'Software', why: 'A date is a date. A simple rule gets it right every time.' },
    { ask: 'Refund $1,240 for a bike', short: 'Large refund', kind: 'Person', why: 'It’s a lot of money and hard to take back, so someone signs.' },
    { ask: 'Write the first draft of the reply', short: 'Draft the reply', kind: 'AI', why: 'It saves the typing, and a person can still change it.' },
    { ask: 'Put the bike back in stock', short: 'Update stock', kind: 'Software', why: 'It’s the same every time. AI would only add a way to fail.' },
  ];
  let at = 0;
  let matched = 0;
  let picked = null;

  function drawJudge(focus) {
    const box = $('judge');
    const step = STEPS[at];
    const parts = [];
    if (step) {
      const options = el('div', 'judge-options');
      KINDS.forEach((kind) => {
        const b = button(kind, () => {
          picked = kind;
          if (kind === step.kind) matched += 1;
          drawJudge(true);
          say($('judge').querySelector('.verdict').textContent);
        }, `btn ${picked === kind ? '' : 'quiet'}`);
        b.disabled = Boolean(picked) && picked !== kind;
        if (picked === kind) b.setAttribute('aria-pressed', 'true');
        options.append(b);
      });
      parts.push(el('p', 'step-count', `Step ${at + 1} of ${STEPS.length}`), el('h3', '', step.ask), options);
      if (picked) {
        const verdict = el('p', 'verdict fresh');
        verdict.append(el('strong', '', picked === step.kind ? 'Same here. ' : `I’d pick ${step.kind === 'Person' ? 'a person' : step.kind === 'AI' ? 'AI' : 'software'}. `), step.why);
        const next = button(at === STEPS.length - 1 ? 'See the result' : 'Next step', () => { at += 1; picked = null; drawJudge(true); }, 'btn');
        next.dataset.next = '';
        parts.push(verdict, next);
      }
    } else {
      parts.push(el('p', 'step-count', 'Done'), el('h3', '', matched === STEPS.length ? 'You matched me on all five' : `You matched me on ${matched} of ${STEPS.length}`),
        el('p', 'verdict', matched === STEPS.length ? 'Only two of the five steps needed AI. That’s normal.' : 'Where we disagree is where I’d want to talk to your team. Only two of the five steps needed AI.'));
      const again = button('Start over', () => { at = 0; matched = 0; picked = null; drawJudge(true); }, 'btn quiet');
      again.dataset.next = '';
      parts.push(again);
      say(parts[1].textContent);
    }
    const settled = STEPS.slice(0, at + (picked ? 1 : 0));
    const lanes = el('div', 'judge-lanes');
    KINDS.forEach((kind) => {
      const lane = el('div');
      lane.append(el('p', '', kind), ...settled.filter((s) => s.kind === kind).map((s) => el('span', s === settled.at(-1) && picked ? 'fresh' : '', s.short)));
      lanes.append(lane);
    });
    const top = el('div', 'judge-top');
    top.append(...parts);
    box.replaceChildren(top, lanes);
    if (focus) (box.querySelector('[data-next]') || box.querySelector('.judge-options button')).focus({ preventScroll: true });
  }
  drawJudge();

  // 3. The form, before and after
  const FIELDS = [
    ['Customer name', 'known'], ['Email', 'known'], ['Order number', 'known'], ['Item', 'known'], ['Price paid', 'known'],
    ['Return category code', 'unused'], ['Reason', 'keep'], ['Refund amount', 'keep'], ['Note to the customer', 'keep'],
  ];
  $('fake-form').append(...FIELDS.map(([label, kind]) => el('span', kind === 'keep' ? 'keep' : 'cut', label)));
  pair('form', (state) => {
    const shown = FIELDS.filter(([, kind]) => state === 'before' || kind === 'keep').map(([label]) => label);
    $('fake-form').className = `fake-form ${state}`;
    $('fake-form').setAttribute('aria-label', `Return form with ${shown.length} fields: ${shown.join(', ')}`);
    const note = state === 'before' ? 'Staff fill in nine boxes for every return. Press After to see what is needed.' : 'Three are left. The order already had five of them, and nobody used the code.';
    $('form-note').textContent = note;
    return note;
  });

  // 4. Twenty past emails with a known right answer. Each has how sure the AI was, and why it was wrong if it was.
  const MIXED = 'mixed up two orders';
  const NONE = 'had no order number';
  const REPAIR = 'was about a repair';
  const PAST = [[98], [97], [89, MIXED], [96], [84], [76, NONE], [95], [90], [71, NONE], [94], [78], [93], [63, NONE], [88], [92], [74], [58, REPAIR], [86], [81], [69]];
  $('past').append(...PAST.map(() => el('i')));
  function test(announce) {
    const bar = Number($('sure').value);
    const seen = { right: 0, wrong: 0, person: 0 };
    const reasons = {};
    PAST.forEach(([sure, why], i) => {
      const result = sure < bar ? 'person' : why ? 'wrong' : 'right';
      seen[result] += 1;
      if (result === 'wrong') reasons[why] = (reasons[why] || 0) + 1;
      $('past').children[i].className = result;
    });
    $('sure-out').textContent = `${bar}% sure`;
    $('n-right').textContent = seen.right;
    $('n-wrong').textContent = seen.wrong;
    $('n-person').textContent = seen.person;
    $('why-wrong').textContent = seen.wrong
      ? `Why it was wrong: ${Object.entries(reasons).map(([why, n]) => `${n} ${n === 1 ? why : why.replace('was about', 'were about')}`).join(', ')}.`
      : `No wrong answers. A person takes ${seen.person}, and that’s where I’d start.`;
    if (announce) say(`${seen.right} right, ${seen.wrong} wrong, ${seen.person} to a person. ${$('why-wrong').textContent}`);
  }
  $('sure').addEventListener('input', () => test());
  $('sure').addEventListener('change', () => test(true));
  test();
})();
