// Ready Check: what is missing before a project can start, and who can answer it.
// Replies are invented. A reply only fills an answer when it is clear, and the words it came from are kept.
(() => {
  const { $, el, say } = Kit;
  // In each list, `good` answers count as ready. Everything else leaves a gap.
  const QUESTIONS = [
    { id: 'owner', must: true, who: 'Priya', ask: 'Who decides when it’s finished?', good: ['Priya, head of visits'], other: ['Not decided'], value: 'Priya, head of visits',
      replies: [{ text: 'I decide when it’s finished.', value: 'Priya, head of visits' }] },
    { id: 'date', must: true, who: 'Priya', ask: 'When does it open?', good: ['May 12', 'June 2'], other: ['Not decided'], value: 'May 12',
      replies: [{ text: 'Probably early June.', why: '“Probably” isn’t a date, so this stays open.' }, { text: 'It’s June 2. The board said yes.', value: 'June 2' }] },
    { id: 'languages', must: true, who: 'Marc', ask: 'Which languages?', good: ['English and French', 'English, French and Spanish'], other: ['Not decided'], value: 'Not decided',
      replies: [{ text: 'English and French for the opening.', value: 'English and French' }] },
    { id: 'scripts', must: true, who: 'Marc', ask: 'Are the scripts final?', good: ['Yes, approved'], other: ['Still in review'], value: 'Still in review',
      replies: [{ text: 'The scripts are nearly there.', why: '“Nearly” isn’t approved, so this stays open.' }, { text: 'I read the last two. All scripts are approved.', value: 'Yes, approved' }] },
    { id: 'phones', must: false, who: 'Lin', ask: 'Which phones must it work on?', good: ['Any from the last five years'], other: ['Not decided'], value: 'Any from the last five years',
      replies: [{ text: 'Anything from the last five years.', value: 'Any from the last five years' }] },
    { id: 'success', must: false, who: 'Priya', ask: 'How will you know it worked?', good: ['Half of visitors use it'], other: ['Not decided'], value: 'Half of visitors use it',
      replies: [{ text: 'If half of our visitors use it, it worked.', value: 'Half of visitors use it' }] },
  ];
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.value]));
  const proof = {};
  const round = {};
  let openMessage = null;
  let reply = null;
  let editing = false;

  const isReady = (q) => q.good.includes(answers[q.id]);
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
  const status = () => `${$('score').textContent} of 100 ready. ${$('gate-note').textContent}`;

  QUESTIONS.forEach((q) => {
    const row = el('div', 'question');
    const label = el('label', '', q.ask);
    label.htmlFor = `q-${q.id}`;
    const note = el('small');
    const select = el('select');
    select.id = `q-${q.id}`;
    [...q.good, ...q.other].forEach((option) => select.append(new Option(option, option, false, option === q.value)));
    // Browsers can restore an earlier choice on reload, so set the starting answer.
    select.value = q.value;
    select.addEventListener('change', () => {
      answers[q.id] = select.value;
      delete proof[q.id];
      openMessage = null;
      $('result').hidden = true;
      render();
      say(status());
    });
    const text = el('div');
    const rule = el('label', 'rule-check');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = q.must;
    box.addEventListener('change', () => {
      q.must = box.checked;
      $('result').hidden = true;
      render();
      say(status());
    });
    rule.append(box, 'Needed to start');
    text.append(label, note, rule);
    row.append(text, select);
    Object.assign(q, { row, note, select, rule });
    $('questions').append(row);
  });

  function finish(text) {
    $('result').textContent = text;
    $('result').hidden = false;
    $('risk').hidden = true;
    say(text);
  }

  function send(who, theirs) {
    reply = {
      who,
      items: theirs.map((q) => {
        const turn = Math.min(round[q.id] || 0, q.replies.length - 1);
        round[q.id] = turn + 1;
        return { q, ...q.replies[turn] };
      }),
    };
    openMessage = null;
    render();
    say(`${who} replied. ${reply.items.map((item) => item.text).join(' ')}`);
    $('reply').querySelector('button').focus({ preventScroll: true });
  }

  function renderReply() {
    $('reply').hidden = !reply;
    if (!reply) return;
    const close = () => { reply = null; render(); $('owes').querySelector('button')?.focus({ preventScroll: true }); };
    const clear = reply.items.filter((item) => item.value);
    const rows = reply.items.map((item) => {
      const li = el('li');
      li.append(el('p', 'said', `“${item.text}”`), el('p', '', item.value ? `${item.q.ask} ${item.value}.` : item.why));
      li.append(el('span', `pill ${item.value ? 'done' : 'held'}`, item.value ? 'Clear answer' : 'Still open'));
      return li;
    });
    const found = el('ul', 'found');
    found.append(...rows);
    const use = clear.length
      ? Kit.button(clear.length === 1 ? 'Use this answer' : `Use these ${clear.length} answers`, () => {
        clear.forEach((item) => {
          answers[item.q.id] = item.value;
          item.q.select.value = item.value;
          proof[item.q.id] = `${reply.who}: “${item.text}”`;
        });
        close();
        say(status());
      })
      : Kit.button('Keep it open', close);
    $('reply').replaceChildren(el('h3', '', `${reply.who} replied`), found, use);
  }

  function render() {
    const gaps = QUESTIONS.filter((q) => !isReady(q));
    const blockers = gaps.filter((q) => q.must);
    // An answer needed to start counts twice as much as one that is good to have.
    const weight = (q) => (q.must ? 2 : 1);
    const sum = (items) => items.reduce((total, q) => total + weight(q), 0);
    const score = Math.round((sum(QUESTIONS.filter(isReady)) / sum(QUESTIONS)) * 100);
    QUESTIONS.forEach((q) => {
      q.row.classList.toggle('gap', !isReady(q));
      q.note.textContent = proof[q.id] || (q.must ? 'Needed to start' : 'Good to have');
      q.note.hidden = editing;
      q.rule.hidden = !editing;
    });
    $('rules').textContent = editing ? 'Done' : 'Change the rules';
    $('rules').setAttribute('aria-pressed', String(editing));
    $('score').textContent = score;
    $('meter').style.width = `${score}%`;
    $('gate-note').textContent = blockers.length
      ? `${blockers.length} ${blockers.length === 1 ? 'answer is' : 'answers are'} needed before work starts.`
      : 'Everything needed is agreed. Work can start.';
    $('start').disabled = blockers.length > 0;
    $('risk').hidden = blockers.length === 0 || Boolean(reply);
    renderReply();

    const people = [...new Set(gaps.map((q) => q.who))];
    $('owes').replaceChildren(...(people.length ? people.map((who) => {
      const theirs = gaps.filter((q) => q.who === who);
      const li = el('li');
      const line = el('p');
      line.append(el('strong', '', who), ` can answer ${theirs.length}`);
      li.append(line);
      if (openMessage === who) {
        const go = Kit.button('Send and see the reply', () => send(who, theirs));
        go.dataset.send = who;
        li.append(el('blockquote', 'fresh', `Hi ${who}, before we start the audio guide, could you confirm: ${list(theirs.map((q) => q.ask.toLowerCase().replace('?', '')))}? A short reply is enough.`), go);
      } else {
        const asked = theirs.some((q) => round[q.id]);
        li.append(Kit.button(asked ? `Ask ${who} again` : `Write to ${who}`, () => {
          openMessage = who;
          reply = null;
          render();
          say(`Message to ${who} written.`);
          $('owes').querySelector(`[data-send="${who}"]`).focus({ preventScroll: true });
        }, 'btn quiet'));
      }
      return li;
    }) : [el('li', '', 'Nobody. Every question has an answer.')]));
  }

  $('rules').addEventListener('click', () => { editing = !editing; render(); });
  $('start').addEventListener('click', () => finish('Project started with every needed answer in place.'));
  $('risk').addEventListener('submit', (event) => {
    event.preventDefault();
    const reason = $('reason').value.trim();
    if (!reason) {
      $('reason').focus();
      say('Enter a reason first.');
      return;
    }
    const open = QUESTIONS.filter((q) => q.must && !isReady(q)).length;
    finish(`Started with ${open} ${open === 1 ? 'gap' : 'gaps'}. Reason on record: "${reason}"`);
  });

  render();
})();
