// Small working tools. Each one fills the .w-body of its [data-widget] block.
// All data is invented and everything runs on fixed rules in the browser.
const { el, button, say, money } = Kit;

const add = (parent, ...kids) => { parent.append(...kids.filter(Boolean)); return parent; };
const pct = (n) => `${Math.round(n)}%`;

// Buttons that act as one choice out of several.
function choices(labels, onPick, first = 0, className = 'w-chips') {
  const row = el('div', className);
  const all = labels.map((label, i) => button(label, () => pick(i), ''));
  const pick = (i, quiet) => {
    all.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    onPick(i, quiet);
  };
  add(row, ...all);
  queueMicrotask(() => pick(first, true));
  return row;
}

let sliders = 0;
function slider(label, { min, max, step = 1, value, show }, onInput) {
  const wrap = el('label', 'w-slider');
  const out = el('output');
  const input = el('input');
  Object.assign(input, { type: 'range', min, max, step, value, autocomplete: 'off' });
  // The label holds an output too, so it has to name its slider.
  input.id = `slider-${sliders += 1}`;
  wrap.htmlFor = input.id;
  const update = () => {
    out.textContent = show(Number(input.value));
    input.setAttribute('aria-valuetext', out.textContent);
    onInput(Number(input.value));
  };
  input.addEventListener('input', update);
  const text = el('span', '', label);
  add(wrap, text, out, input);
  queueMicrotask(update);
  return wrap;
}

function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

const WIDGETS = {
  // One line over time. Drag to read any day against the same day a week before.
  trend(box) {
    const days = Array.from({ length: 42 }, (_, i) => Math.round(210 + i * 2.1 + [0, -18, -22, -6, 14, 62, 40][i % 7] + ((i * 37) % 23) - (i === 30 ? 95 : 0)));
    const max = Math.max(...days) * 1.06;
    const x = (i) => (i / (days.length - 1)) * 600;
    const y = (v) => 170 - (v / max) * 160;
    const line = days.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const chart = svg('svg', { viewBox: '0 0 600 172', preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'w-line' });
    const mark = svg('line', { y1: 0, y2: 172, class: 'w-mark' });
    chart.append(svg('polygon', { points: `0,172 ${line} 600,172`, class: 'w-area' }), svg('polyline', { points: line, class: 'w-stroke' }), mark);
    const big = el('p', 'w-big');
    const note = el('p', 'w-note');
    const start = new Date(2026, 4, 4);
    add(box, big, note, chart, slider('Day', {
      min: 7, max: 41, value: 30,
      show: (i) => new Date(start.getTime() + i * 864e5 + 432e5).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }),
    }, (i) => {
      const change = Math.round((days[i] / days[i - 7] - 1) * 100);
      big.textContent = `${days[i]} visits`;
      note.textContent = i === 30 ? `Down ${-change}% on last Wednesday. The road was closed.` : change === 0 ? 'Same as a week before' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)}% on the same day a week before`;
      mark.setAttribute('x1', x(i)); mark.setAttribute('x2', x(i));
    }));
  },

  // The same line in two languages: words, dates and money all change.
  language(box) {
    const day = new Date(2026, 8, 3, 14, 30);
    const copy = [
      { lang: 'en-CA', title: 'Your booking is confirmed', people: '2 people', pay: 'To pay at the door', btn: 'Change it' },
      { lang: 'fr-CA', title: 'Votre réservation est confirmée', people: '2 personnes', pay: 'À payer sur place', btn: 'La modifier' },
    ];
    const card = el('div', 'w-ticket');
    add(box, choices(['English', 'Français'], (i) => {
      const c = copy[i];
      card.lang = c.lang;
      card.replaceChildren(
        el('strong', '', c.title),
        el('p', '', day.toLocaleDateString(c.lang, { weekday: 'long', day: 'numeric', month: 'long' })),
        el('p', '', `${day.toLocaleTimeString(c.lang, { hour: 'numeric', minute: '2-digit' })}, ${c.people}`),
        el('p', 'w-pay', `${c.pay}: ${(1248.5).toLocaleString(c.lang, { style: 'currency', currency: 'CAD' })}`),
        el('span', 'w-fake', c.btn),
      );
    }), card);
  },

  // A week of hours. Pick a day and read the answer, no chart reading needed.
  hours(box) {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const full = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const load = [[2, 5, 4, 3, 6, 4, 2, 1], [2, 4, 3, 3, 6, 5, 2, 1], [3, 5, 4, 4, 7, 5, 3, 1], [2, 4, 4, 4, 7, 6, 4, 2], [3, 6, 5, 5, 8, 7, 6, 4], [4, 8, 10, 9, 8, 6, 4, 2], [2, 6, 9, 8, 6, 4, 2, 1]];
    const grid = el('div', 'w-heat');
    grid.setAttribute('aria-hidden', 'true');
    const rows = load.map((row) => {
      const line = el('div');
      row.forEach((v) => { const cell = el('i'); cell.style.opacity = String(0.08 + (v / 10) * 0.92); line.append(cell); });
      grid.append(line);
      return line;
    });
    const note = el('p', 'w-answer');
    add(box, note, grid, choices(names, (i) => {
      const peak = load[i].indexOf(Math.max(...load[i]));
      const hour = 9 + peak;
      rows.forEach((r, n) => r.classList.toggle('on', n === i));
      const people = Math.ceil(load[i][peak] / 2.5);
      note.textContent = `${full[i]} peaks at ${hour > 12 ? hour - 12 : hour} ${hour >= 12 ? 'p.m.' : 'a.m.'} Plan ${people} ${people === 1 ? 'person' : 'people'} at the counter.`;
    }, 5, 'w-chips seven'));
  },

  // Where work waits, and who can move it.
  stuck(box) {
    const steps = [['Asked', 40, 0, 'Everything has been read.'], ['Priced', 36, 4, 'Four wait on a supplier’s price.'], ['Approved', 21, 15, 'Fifteen wait on one person. Start here.'], ['Booked', 19, 2, 'Two wait on a delivery date.'], ['Done', 17, 0, 'Nothing is waiting.']];
    const note = el('p', 'w-answer');
    const list = el('div', 'w-bars');
    const rows = steps.map(([name, passed, waiting, text], i) => {
      const row = button('', () => pick(i), 'w-bar');
      const bar = el('span', 'w-track');
      const ok = el('i'); const bad = el('i', 'bad');
      ok.style.width = pct((passed / 40) * 100); bad.style.width = pct((waiting / 40) * 100);
      add(bar, ok, bad);
      return add(row, el('span', '', name), bar, el('span', 'w-num', waiting ? `${waiting} stuck` : String(passed))) && Object.assign(row, { why: text });
    });
    const pick = (i) => { rows.forEach((r, n) => r.setAttribute('aria-pressed', String(n === i))); note.textContent = rows[i].why; };
    add(list, ...rows); add(box, note, list); pick(2);
  },

  // Change a price and see the cost of it before anyone commits.
  whatif(box) {
    const big = el('p', 'w-big');
    const note = el('p', 'w-note');
    const draw = () => {
      const lost = Math.max(0, (price - 4) * loss);
      const cups = Math.round(300 * (1 - lost / 100));
      const change = Math.round(cups * (price - 1.4) - 300 * 2.6);
      big.textContent = `${change >= 0 ? '+' : '−'}${money(Math.abs(change))} a day`;
      big.classList.toggle('down', change < 0);
      note.textContent = change < 0 ? 'Too many people leave. Don’t do it.' : price === 4 ? 'This is today’s price.' : `${cups} cups instead of 300, and still worth it.`;
    };
    let price = 4.5; let loss = 12;
    add(box, big, note, add(el('div'),
      slider('Price of a coffee', { min: 4, max: 6, step: 0.25, value: 4.5, show: (v) => money(v, true) }, (v) => { price = v; draw(); }),
      slider('Customers lost per extra $1', { min: 0, max: 60, step: 2, value: 12, show: pct }, (v) => { loss = v; draw(); })));
  },

  // Shares that must add up before anyone can sign.
  split(box) {
    const people = [['Ada', 50], ['Noor', 30], ['Theo', 10]].map(([name, share]) => ({ name, share }));
    const bar = el('div', 'w-shares'); bar.setAttribute('aria-hidden', 'true');
    const list = el('ul', 'w-people');
    const note = el('p', 'w-note');
    const sign = button('Send to sign', () => { sign.textContent = 'Sent to all three'; sign.disabled = true; say('Sent to all three to sign.'); }, 'btn wide');
    const parts = people.map((p) => {
      const part = el('i'); bar.append(part);
      const out = el('span', 'w-share');
      const step = (by) => { p.share = Math.min(100, Math.max(0, p.share + by)); draw(); say(`${p.name}, ${p.share}%. ${note.textContent}`); };
      const less = button('−', () => step(-5), 'w-step'); less.setAttribute('aria-label', `5% less for ${p.name}`);
      const more = button('+', () => step(5), 'w-step'); more.setAttribute('aria-label', `5% more for ${p.name}`);
      list.append(add(el('li'), el('strong', '', p.name), less, out, more));
      return { part, out };
    });
    const draw = () => {
      const total = people.reduce((s, p) => s + p.share, 0);
      parts.forEach(({ part, out }, i) => { part.style.flexGrow = String(people[i].share); out.textContent = `${people[i].share}%`; });
      bar.style.width = pct(Math.min(100, total));
      note.textContent = total === 100 ? 'It adds up to 100%.' : total < 100 ? `${100 - total}% belongs to nobody yet.` : `${total - 100}% too much.`;
      note.classList.toggle('down', total !== 100);
      sign.disabled = total !== 100; sign.textContent = 'Send to sign';
    };
    add(box, bar, list, note, sign); draw();
  },

  // A messy email becomes a ticket, and each field shows where it came from.
  email(box) {
    const text = [['Hi, it’s '], ['Clara from Fern & Co', 'Customer'], ['. The '], ['blue banners', 'Item'], [' came with '], ['the logo cut off', 'Problem'], [' and we open '], ['this Friday', 'Needed by'], ['. Sorry to be a pain! Can somebody help?']];
    const mail = el('p', 'w-mail');
    const marks = [];
    text.forEach(([words, field]) => {
      const span = el(field ? 'mark' : 'span', '', words);
      if (field) marks.push([span, field, words]);
      mail.append(span);
    });
    const ticket = el('dl', 'w-fields');
    const go = button('Make the ticket', () => {
      ticket.replaceChildren();
      const all = [...marks.map(([span, field, words]) => [field, words[0].toUpperCase() + words.slice(1), span]), ['Order number', 'Not in the email. Ask Clara.', null]];
      go.disabled = true;
      all.forEach(([field, words, span], i) => setTimeout(() => {
        span?.classList.add('on');
        const row = add(el('div', span ? 'fresh' : 'fresh gap'), el('dt', '', field), el('dd', '', words));
        ticket.append(row);
        if (i === all.length - 1) { go.disabled = false; go.textContent = 'Do it again'; say('Ticket ready. The order number is missing.'); }
      }, i * 380));
      marks.forEach(([span]) => span.classList.remove('on'));
    });
    const left = add(el('div'), mail, go);
    ticket.append(...['Customer', 'Item', 'Problem', 'Needed by', 'Order number'].map((name) => add(el('div', 'blank'), el('dt', '', name), add(el('dd'), el('i')))));
    add(box, left, ticket);
  },

  // The amount decides who has to say yes.
  approval(box) {
    const who = el('p', 'w-big small');
    const note = el('p', 'w-note');
    const act = button('', () => { act.disabled = true; act.textContent = 'Done'; say('Done.'); }, 'btn wide');
    add(box, who, note, slider('Refund', { min: 10, max: 500, step: 10, value: 120, show: (v) => money(v) }, (v) => {
      const level = v <= 50 ? 0 : v <= 300 ? 1 : 2;
      who.textContent = ['Goes out by itself', 'Needs your yes', 'Needs two people'][level];
      note.textContent = ['Small, and easy to undo.', 'You see the message before it goes.', 'You, then finance. It can’t be undone.'][level];
      act.disabled = level === 0; act.textContent = ['Nothing to approve', `Approve ${money(v)}`, 'Ask finance'][level];
    }), act);
  },

  // Teach a rule, and see what it would have done to past work first.
  rule(box) {
    const past = [['Café Nord', 80, 2], ['Atlas Gym', 640, 9], ['Fern & Co', 210, 1], ['Harbor Museum', 900, 4], ['Lumen Press', 150, 12], ['Pine School', 420, 6]];
    const tests = [['the order is over $400', (p) => p[1] > 400], ['they’ve waited over 5 days', (p) => p[2] > 5], ['the order is under $100', (p) => p[1] < 100]];
    const list = el('ul', 'w-past');
    const note = el('p', 'w-note');
    const label = el('label', 'w-when');
    const select = el('select');
    tests.forEach(([text], i) => { const o = el('option', '', text); o.value = i; select.append(o); });
    const save = button('Save the rule', () => { save.disabled = true; save.textContent = 'Saved'; say('Rule saved.'); }, 'btn wide');
    const draw = () => {
      const hits = past.filter(tests[select.value][1]);
      list.replaceChildren(...past.map((p) => add(el('li', hits.includes(p) ? 'on' : ''), el('span', '', p[0]), el('span', '', hits.includes(p) ? 'Calls you' : 'Waits in line'))));
      note.textContent = `On last week’s orders, it would have called you ${hits.length} ${hits.length === 1 ? 'time' : 'times'}.`;
      save.disabled = false; save.textContent = 'Save the rule';
    };
    select.addEventListener('change', draw);
    add(label, el('span', '', 'Call me when'), select);
    add(box, label, list, note, save); draw();
  },

  // One request, every shop. A failure stops nothing and can be tried again.
  takedown(box) {
    const shops = ['Northside', 'Harbor', 'Old Port', 'Airport', 'Online'];
    const list = el('ul', 'w-past');
    const note = el('p', 'w-note', 'The poster has the wrong date. It’s up in five places.');
    const rows = shops.map((name) => { const state = el('span', '', 'Up'); const row = add(el('li'), el('span', '', name), state); list.append(row); return { row, state }; });
    const set = (i, text, cls) => { rows[i].state.textContent = text; rows[i].row.className = cls; };
    let step = 0;
    const go = button('Take it down everywhere', () => {
      if (step === 2) { step = 0; rows.forEach((_, i) => set(i, 'Up', '')); go.textContent = 'Take it down everywhere'; note.textContent = 'The poster has the wrong date. It’s up in five places.'; return; }
      go.disabled = true;
      const todo = step === 0 ? [0, 1, 2, 3, 4] : [3];
      todo.forEach((i, n) => {
        set(i, 'Checking', '');
        setTimeout(() => {
          const failed = step === 0 && i === 3;
          set(i, failed ? 'No answer' : 'Down, checked', failed ? 'bad' : 'on');
          if (n === todo.length - 1) {
            step += 1; go.disabled = false;
            go.textContent = step === 1 ? 'Try the airport again' : 'Start over';
            note.textContent = step === 1 ? 'Four are down. The airport didn’t answer.' : 'All five are down, and each one was checked.';
            say(note.textContent);
          }
        }, 450 * (n + 1));
      });
    }, 'btn wide');
    add(box, note, list, go);
  },

  // Talk for ten seconds and get tasks with a name and a date.
  voice(box) {
    const words = 'OK so Priya can you call the printer today, and Hugo, the invoice for the museum has to go out by Thursday. Oh, and somebody should water the plants.'.split(' ');
    const tasks = [['Call the printer', 'Priya, today'], ['Send the museum invoice', 'Hugo, by Thursday'], ['Water the plants', 'Nobody yet. Who?']];
    const said = el('p', 'w-said', 'Press play. The words appear as they’re said.');
    const list = el('ul', 'w-tasks');
    const wave = el('div', 'w-wave'); wave.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 28; i += 1) { const b = el('i'); b.style.height = pct(25 + Math.abs(Math.sin(i * 1.7) * 60) + (i % 3) * 5); wave.append(b); }
    const play = button('Play the voice note', () => {
      play.disabled = true; list.replaceChildren(); said.textContent = '';
      words.forEach((w, i) => setTimeout(() => {
        said.textContent += `${i ? ' ' : ''}${w}`;
        [...wave.children].forEach((b, n) => b.classList.toggle('on', n / 28 <= (i + 1) / words.length));
        const at = [9, 21, 27].indexOf(i);
        if (at >= 0) list.append(add(el('li', at === 2 ? 'fresh gap' : 'fresh'), el('strong', '', tasks[at][0]), el('span', '', tasks[at][1])));
        if (i === words.length - 1) { play.disabled = false; play.textContent = 'Play it again'; say('Three tasks found. One has no owner.'); }
      }, i * 150));
    }, 'btn wide');
    list.append(...tasks.map(() => { const slot = el('li', 'blank'); slot.setAttribute('aria-hidden', 'true'); return slot; }));
    add(box, wave, said, list, play);
  },

  // Cards you can drag, or move with a button if you can't.
  board(box) {
    const cols = ['To do', 'Doing', 'Done'];
    const cards = [['Pick the paper', 0], ['Send the proof', 0], ['Print the menus', 1], ['Quote for the gym', 2]].map(([title, at]) => ({ title, at }));
    let held = null;
    const wrap = el('div', 'w-cols');
    const move = (card, to, focus) => {
      card.at = to; cards.push(cards.splice(cards.indexOf(card), 1)[0]);
      draw(card); say(`${card.title} moved to ${cols[to]}.`);
      if (focus) wrap.querySelector('.moved .w-step')?.focus();
    };
    const draw = (moved) => wrap.replaceChildren(...cols.map((name, at) => {
      const list = el('ul');
      const col = add(el('div', 'w-col'), add(el('h3', '', name), el('span', '', ` ${cards.filter((c) => c.at === at).length}`)), list);
      col.addEventListener('dragover', (e) => { if (held) { e.preventDefault(); col.classList.add('over'); } });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', (e) => { e.preventDefault(); const c = held; held = null; if (c) move(c, at); });
      cards.filter((c) => c.at === at).forEach((c) => {
        const item = el('li', c === moved ? 'moved' : '');
        item.draggable = true;
        item.addEventListener('dragstart', (e) => { held = c; e.dataTransfer.setData('text/plain', c.title); e.dataTransfer.effectAllowed = 'move'; });
        item.addEventListener('dragend', () => { held = null; });
        const next = (at + 1) % 3;
        const go = button(next ? '→' : '↺', () => move(c, next, true), 'w-step');
        go.setAttribute('aria-label', `Move ${c.title} to ${cols[next]}`);
        list.append(add(item, el('span', '', c.title), go));
      });
      return col;
    }));
    add(box, wrap); draw();
  },
};

// Waits for every script, because widgets.html adds eight more.
document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-widget]').forEach((block) => WIDGETS[block.dataset.widget](block.querySelector('.w-body'))));
