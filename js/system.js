// How the Delivery Tracker is built: pick a stuck delivery, watch where it goes, and switch a system off.
(() => {
  const { $, el, button } = Kit;
  const { h, icon, key, updater, recall, remember } = App;
  const root = $('sy');
  const SYSTEMS = { tickets: 'Tickets', orders: 'Order list', log: 'File log', rules: 'Rules', model: 'Model', people: 'People list' };
  const STEPS = [
    { id: 'collect', name: 'Collect', uses: ['tickets'] }, { id: 'trace', name: 'Trace', uses: ['orders', 'log'] }, { id: 'decide', name: 'Decide', uses: ['rules', 'model'] },
    { id: 'draft', name: 'Draft', uses: ['people'] }, { id: 'approve', name: 'Approve', uses: [] }, { id: 'write', name: 'Write', uses: ['tickets'] },
  ];
  // What each step finds for each case. `needs` lists the systems this case depends on.
  const CASES = {
    missing: { name: 'A rating is missing', needs: ['tickets', 'orders', 'rules', 'people'], says: ['DEL-335 is late', 'The order shows no rating', 'Content has to add it', 'A message asking for the rating', 'You read it and say yes', 'The message is on the ticket'] },
    known: { name: 'The client refused a file', needs: ['tickets', 'orders', 'log', 'rules', 'people'], says: ['DEL-493 is due today', '“Wrong frame rate”', 'A rule knows this error: Media', 'A note to Media with the file', 'You read it and say yes', 'The note is on the ticket'] },
    fresh: { name: 'An error nobody has seen', needs: ['tickets', 'orders', 'log', 'model', 'people'], says: ['DEL-388 is due tomorrow', '“Unexpected end of stream”', 'No rule fits. The model suggests Media', 'A question to Media', 'You see that it’s a suggestion', 'The question is on the ticket'] },
    many: { name: 'Five deliveries, one cause', needs: ['tickets', 'orders', 'log', 'rules', 'people'], says: ['Five deliveries are stuck', 'All five miss a rating or a cue', 'One rule, one owner: Content', 'One message for all five', 'You say yes once', 'Five tickets point to one answer'] },
  };
  const OFF = {
    tickets: 'Nothing new comes in. The last check stays on screen, with the time it was made.',
    orders: 'It can’t see the order, so it says the order list didn’t answer and drafts nothing.',
    log: 'It can’t see the error, so it says the file log didn’t answer and drafts nothing.',
    rules: 'Without the rules nobody is named as the owner. The delivery goes to you as it is.',
    model: 'It has no suggestion for a new error, so the delivery is marked “unsure” and you choose.',
    people: 'It knows which team but can’t find the person, so the draft waits without a name.',
  };
  let chosen = recall('case', Object.keys(CASES), 'missing');
  const off = new Set();

  function render() {
    const c = CASES[chosen];
    const broken = STEPS.findIndex((s) => s.uses.some((u) => off.has(u) && c.needs.includes(u)));
    const picks = h('div', 'sy-cases', ...Object.entries(CASES).map(([id, x]) => { const b = key(button(x.name, () => { chosen = id; remember('case', id); update(`c-${id}`, `${x.name}. ${result()}`); }, ''), `c-${id}`); b.setAttribute('aria-pressed', String(id === chosen)); return b; }));
    picks.setAttribute('role', 'group'); picks.setAttribute('aria-label', 'Stuck delivery');
    const path = h('ol', 'sy-path', ...STEPS.map((s, i) => {
      const state = broken < 0 || i < broken ? 'ok' : i === broken ? 'stop' : 'wait';
      const uses = s.uses.map((u) => { const b = key(button('', () => { if (off.has(u)) off.delete(u); else off.add(u); update(`${s.id}-${u}`, `${SYSTEMS[u]} is ${off.has(u) ? 'off' : 'on'}. ${result()}`); }, 'sy-switch'), `${s.id}-${u}`); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!off.has(u))); b.append(el('span', '', SYSTEMS[u]), el('i')); return b; });
      return h('li', state, h('div', 'sy-uses', ...(uses.length ? uses : [h('p', 'sy-you', icon('member'), 'You')])), h('div', 'sy-step', el('h3', '', s.name), el('p', '', state === 'ok' ? c.says[i] : state === 'stop' ? 'Stops here' : 'Not reached')));
    }));
    root.replaceChildren(h('div', 'app-view', picks, path, h('p', `sy-result ${broken < 0 ? '' : 'bad'}`, broken < 0 ? null : icon('alert'), result())));
  }
  function result() {
    const c = CASES[chosen];
    const u = STEPS.flatMap((s) => s.uses).find((x) => off.has(x) && c.needs.includes(x));
    if (u) return OFF[u];
    return off.size ? `This delivery doesn’t need the ${[...off].map((x) => SYSTEMS[x].toLowerCase()).join(' or the ')}, so it still goes through.` : 'Nothing was sent before the yes.';
  }
  const update = updater(root, render);
  render();
})();
