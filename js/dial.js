// Demo 1: how much should the agent do alone? All names and orders are invented.
(() => {
  const NOTES = {
    suggest: 'The agent drafts everything and does nothing. Safe, but all the work is still yours.',
    ask: 'The agent handles simple replies and brings you anything that costs money.',
    act: 'The agent does the work and you can undo it. Refunds over $500 always wait for you.',
  };

  // `alone` lists the levels at which the agent finishes the item without asking.
  const ITEMS = [
    { id: 'track', title: 'Nora asks where her order is', plan: 'Reply with the tracking link', did: 'Sent the tracking link', button: 'Send reply', alone: ['ask', 'act'] },
    { id: 'helmet', title: 'Sam wants to return a helmet', plan: 'Refund $84', did: 'Refunded $84', button: 'Refund $84', alone: ['act'] },
    { id: 'bike', title: 'Lena cancels a new bike', plan: 'Refund $1,240', did: 'Refunded $1,240', button: 'Refund $1,240', alone: [] },
  ];

  const queue = document.getElementById('queue');
  const waiting = document.getElementById('waiting');
  const note = document.getElementById('level-note');
  const live = document.getElementById('live');
  const radios = [...document.querySelectorAll('input[name="level"]')];
  let level = 'ask';
  let states = {};

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const reset = () => {
    states = Object.fromEntries(ITEMS.map((item) => [item.id, item.alone.includes(level) ? 'agent' : 'waiting']));
  };

  function row(item, fresh) {
    const state = states[item.id];
    const li = el('li', fresh ? 'fresh' : '');
    const text = el('div');
    text.append(el('strong', '', item.title));
    const lines = {
      waiting: `${level === 'suggest' ? 'Draft' : 'Ready'}: ${item.plan.toLowerCase()}`,
      agent: `${item.did}. The agent did this alone.`,
      you: `${item.did}. You approved it.`,
      held: 'On hold. Nothing was sent.',
    };
    text.append(el('p', 'what', lines[state]));

    const actions = el('div', 'actions');
    const button = (label, next, quiet) => {
      const b = el('button', quiet ? 'btn quiet' : 'btn', label);
      b.type = 'button';
      b.setAttribute('aria-label', `${label}: ${item.title}`);
      b.addEventListener('click', () => change(item, next));
      actions.append(b);
    };
    if (state === 'waiting') {
      button('Hold', 'held', true);
      button(item.button, 'you');
    } else if (state === 'held') {
      actions.append(el('span', 'pill held', 'On hold'));
      button('Reopen', 'waiting', true);
    } else {
      actions.append(el('span', 'pill done', 'Done'));
      if (item.id !== 'track') button('Undo', 'waiting', true);
    }
    li.append(text, actions);
    return li;
  }

  function render(changedId) {
    note.textContent = NOTES[level];
    const count = Object.values(states).filter((s) => s === 'waiting').length;
    waiting.textContent = count ? `${count} waiting for you` : 'Nothing waiting for you';
    queue.replaceChildren(...ITEMS.map((item) => row(item, !changedId || changedId === item.id)));
  }

  function change(item, next) {
    states[item.id] = next;
    render(item.id);
    const index = ITEMS.indexOf(item);
    const target = queue.children[index].querySelector('button') || queue.querySelector('button');
    if (target) target.focus();
    const said = { you: `${item.did}.`, held: 'On hold. Nothing was sent.', waiting: 'Back in your list.' };
    live.textContent = `${said[next]} ${waiting.textContent}.`;
  }

  radios.forEach((radio) => radio.addEventListener('change', () => {
    level = radio.value;
    reset();
    render();
    live.textContent = `${NOTES[level]} ${waiting.textContent}.`;
  }));

  // Browsers can restore an earlier choice on reload, so read it instead of assuming the default.
  level = (radios.find((radio) => radio.checked) || radios[1]).value;
  reset();
  render();
})();
