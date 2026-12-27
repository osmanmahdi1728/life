// Ready Check: what is missing before a project can start, and who can answer it.
(() => {
  const { $, el, say } = Kit;
  // In each list, `good` answers count as ready. Everything else leaves a gap.
  const QUESTIONS = [
    { id: 'owner', must: true, who: 'Priya', ask: 'Who decides when it’s finished?', good: ['Priya, head of visits'], other: ['Not decided'], value: 'Priya, head of visits' },
    { id: 'date', must: true, who: 'Priya', ask: 'When does it open?', good: ['May 12', 'June 2'], other: ['Not decided'], value: 'May 12' },
    { id: 'languages', must: true, who: 'Marc', ask: 'Which languages?', good: ['English and French', 'English, French and Spanish'], other: ['Not decided'], value: 'Not decided' },
    { id: 'scripts', must: true, who: 'Marc', ask: 'Are the scripts final?', good: ['Yes, approved'], other: ['Still in review'], value: 'Still in review' },
    { id: 'phones', must: false, who: 'Lin', ask: 'Which phones must it work on?', good: ['Any from the last five years'], other: ['Not decided'], value: 'Any from the last five years' },
    { id: 'success', must: false, who: 'Priya', ask: 'How will you know it worked?', good: ['Half of visitors use it'], other: ['Not decided'], value: 'Half of visitors use it' },
  ];
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.value]));
  let openMessage = null;

  const isReady = (q) => q.good.includes(answers[q.id]);
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

  QUESTIONS.forEach((q) => {
    const row = el('label', 'question');
    const text = el('span', '', q.ask);
    text.append(el('small', '', q.must ? 'Needed to start' : 'Good to have'));
    const select = el('select');
    [...q.good, ...q.other].forEach((option) => select.append(new Option(option, option, false, option === q.value)));
    // Browsers can restore an earlier choice on reload, so set the starting answer.
    select.value = q.value;
    select.addEventListener('change', () => {
      answers[q.id] = select.value;
      openMessage = null;
      $('result').hidden = true;
      render();
      say(`${$('score').textContent} of 100 ready. ${$('gate-note').textContent}`);
    });
    row.append(text, select);
    q.row = row;
    $('questions').append(row);
  });

  function finish(text) {
    $('result').textContent = text;
    $('result').hidden = false;
    $('risk').hidden = true;
    say(text);
  }

  function render() {
    const gaps = QUESTIONS.filter((q) => !isReady(q));
    const blockers = gaps.filter((q) => q.must);
    const score = QUESTIONS.filter(isReady).reduce((sum, q) => sum + (q.must ? 20 : 10), 0);
    QUESTIONS.forEach((q) => q.row.classList.toggle('gap', !isReady(q)));
    $('score').textContent = score;
    $('meter').style.width = `${score}%`;
    $('gate-note').textContent = blockers.length
      ? `${blockers.length} ${blockers.length === 1 ? 'answer is' : 'answers are'} needed before work starts.`
      : 'Everything needed is agreed. Work can start.';
    $('start').disabled = blockers.length > 0;
    $('risk').hidden = blockers.length === 0;

    const people = [...new Set(gaps.map((q) => q.who))];
    $('owes').replaceChildren(...(people.length ? people.map((who) => {
      const theirs = gaps.filter((q) => q.who === who);
      const li = el('li');
      const line = el('p');
      line.append(el('strong', '', who), ` can answer ${theirs.length}`);
      li.append(line);
      if (openMessage === who) {
        li.append(el('blockquote', 'fresh', `Hi ${who}, before we start the audio guide, could you confirm: ${list(theirs.map((q) => q.ask.toLowerCase().replace('?', '')))}? A short reply is enough.`));
      } else {
        li.append(Kit.button(`Write to ${who}`, () => { openMessage = who; render(); say(`Message to ${who} written. Nothing was sent.`); }, 'btn quiet'));
      }
      return li;
    }) : [el('li', '', 'Nobody. Every question has an answer.')]));
  }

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
