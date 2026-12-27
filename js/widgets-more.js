// Eight more small tools, only on widgets.html. They use the helpers from widgets.js.
Object.assign(WIDGETS, {
  // Agents side by side. Move the time to see who is doing what, or fold it into one line.
  lanes(box) {
    const jobs = [
      { who: 'Finder', color: '#f4b63f', steps: [[0, 22, 'Last year', 'Reads last year’s sales'], [44, 16, 'In season', 'Checks what’s in season']] },
      { who: 'Writer', color: '#f3bccb', steps: [[24, 26, 'Six dishes', 'Drafts six dishes'], [72, 14, 'Two fixes', 'Takes the nuts out of two dishes']] },
      { who: 'Checker', color: '#a5dcc2', steps: [[34, 16, 'Allergies', 'Looks up allergies'], [54, 16, 'Nuts found', 'Finds nuts in two dishes']] },
      { who: 'You', color: '#9ccaf5', steps: [[86, 14, 'Your yes', 'Tasting it, then a yes or no']] },
    ];
    const at = (v) => `${Math.floor(v / 20)}:${String(Math.floor((v % 20) * 3)).padStart(2, '0')}`;
    const now = el('p', 'w-answer');
    const wrap = el('div', 'wl');
    const head = el('i', 'wl-head');
    const blocks = [];
    jobs.forEach((job) => {
      const track = el('div', 'wl-track');
      job.steps.forEach(([from, long, name, text]) => { const b = el('span', '', name); b.style.left = pct(from); b.style.width = `calc(${long}% - 3px)`; b.style.background = job.color; blocks.push({ b, from, to: from + long, who: job.who, text }); track.append(b); });
      wrap.append(add(el('div', 'wl-lane'), el('strong', '', job.who), track));
    });
    wrap.append(add(el('div', 'wl-over'), head));
    let v = 62; let timer = null;
    const range = slider('Time', { min: 0, max: 100, value: v, show: (n) => `${at(n)} of 5:00` }, (n) => {
      v = n;
      head.style.left = pct(n);
      const on = blocks.filter((x) => n >= x.from && n < x.to);
      blocks.forEach((x) => { x.b.className = n >= x.to ? 'was' : on.includes(x) ? 'on' : ''; });
      now.textContent = on.length ? on.map((x) => `${x.who}: ${x.text[0].toLowerCase()}${x.text.slice(1)}`).join('. ') : n >= 100 ? 'The menu is ready.' : 'Handing over';
    });
    const input = range.querySelector('input');
    const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; };
    const play = button('Play', () => {
      if (timer) { stop(); return; }
      if (v >= 100) input.value = 0;
      play.textContent = 'Pause';
      timer = setInterval(() => { input.value = Number(input.value) + 1; input.dispatchEvent(new Event('input')); if (Number(input.value) >= 100) { stop(); say('The menu is ready.'); } }, 90);
    });
    const fold = button('Fold', () => { const shut = wrap.classList.toggle('shut'); fold.textContent = shut ? 'Unfold' : 'Fold'; fold.setAttribute('aria-expanded', String(!shut)); }, 'btn quiet');
    fold.setAttribute('aria-expanded', 'true');
    add(box, now, wrap, add(el('div', 'wl-foot'), play, fold, range));
  },

  // Each sentence of an answer points to the line it came from. One of them has no line.
  source(box) {
    const page = ['The lease runs for three years from 1 May.', 'Either side may end it with 60 days’ notice in writing.', 'Rent is due on the first day of each month.', 'The deposit is returned within 30 days of leaving.', 'The tenant looks after the shop window.'];
    const answer = [['You can leave with 60 days’ notice.', 1], ['Your deposit comes back within 30 days.', 3], ['You’re allowed to paint the walls.', -1]];
    const lines = page.map((t) => el('li', '', t));
    const note = el('p', 'w-note');
    const list = el('div', 'ws-answer');
    const all = answer.map(([text, line], i) => button(text, () => pick(i), line < 0 ? 'none' : ''));
    const pick = (i, quiet) => {
      all.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
      lines.forEach((l, n) => l.classList.toggle('on', n === answer[i][1]));
      note.textContent = answer[i][1] < 0 ? 'The lease doesn’t say this. Ask the landlord.' : `Line ${answer[i][1] + 1} of the lease says so.`;
      note.classList.toggle('down', answer[i][1] < 0);
      if (!quiet) say(note.textContent);
    };
    add(box, el('p', 'ws-ask', 'Can I leave early, and what do I owe?'), add(list, ...all), add(el('ol', 'ws-page'), ...lines), note);
    pick(0, true);
  },

  // Type a date the way you'd say it. It answers with the full date, and asks when there are two ways to read it.
  dates(box) {
    const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
    const plus = (n) => { const d = today(); d.setDate(d.getDate() + n); return d; };
    // A day and month in this year, or next year if it has passed. Impossible dates give null.
    const dated = (day, month) => { for (const year of [today().getFullYear(), today().getFullYear() + 1]) { const d = new Date(year, month, day); if (d.getMonth() === month && d >= today()) return d; } return null; };
    const month = (word) => MONTHS.findIndex((m) => m.startsWith(word.slice(0, 3)));
    function read(text) {
      const t = text.toLowerCase();
      const found = [];
      let days = null;
      const take = (pattern, use) => { if (days) return; const m = t.match(pattern); if (!m) return; const d = use(m); if (d?.some(Boolean)) { days = d.filter(Boolean); found.push([m.index, m.index + m[0].length]); } };
      take(/\b(\d{1,2})[/-](\d{1,2})\b/, (m) => { const [a, b] = [Number(m[1]), Number(m[2])]; return a === b ? [dated(a, b - 1)] : [b <= 12 ? dated(a, b - 1) : null, a <= 12 ? dated(b, a - 1) : null]; });
      take(/\bin (\d{1,2}|a|two|three) (day|week)s?\b/, (m) => [plus(({ a: 1, two: 2, three: 3 }[m[1]] || Number(m[1])) * (m[2] === 'week' ? 7 : 1))]);
      take(/\b(today|tonight|tomorrow)\b/, (m) => [plus(m[1] === 'tomorrow' ? 1 : 0)]);
      take(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})\b/, (m) => [dated(Number(m[2]), month(m[1]))]);
      take(/\b(\d{1,2}) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/, (m) => [dated(Number(m[1]), month(m[2]))]);
      take(/\b(next )?(sun|mon|tue|wed|thu|fri|sat)(day|sday|s|nesday|rsday|rs|r|urday)?\b/, (m) => {
        const want = DAYS.findIndex((d) => d.startsWith(m[2])); const now = today().getDay();
        // "Next Friday" is the Friday of next week, and weeks start on Monday.
        return [plus(m[1] ? 7 - ((now + 6) % 7) + ((want + 6) % 7) : ((want - now + 7) % 7) || 7)];
      });
      let time = '';
      const h = t.match(/\b(?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm|a\.m\.|p\.m\.)|\b(?:at )?([01]?\d|2[0-3]):([0-5]\d)\b|\b(?:at )?(noon|midnight)\b/);
      if (h) {
        let hour = h[6] ? (h[6] === 'noon' ? 12 : 0) : Number(h[1] ?? h[4]); const min = Number(h[2] ?? h[5] ?? 0);
        if (h[3]) hour = (hour % 12) + (h[3][0] === 'p' ? 12 : 0);
        if (hour < 24 && min < 60) { time = new Date(2026, 0, 1, hour, min).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }); found.push([h.index, h.index + h[0].length]); }
        if (!days && time) days = [today()];
      }
      return { days, time, found: found.sort((a, b) => a[0] - b[0]) };
    }
    const full = (d) => d.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
    const away = (d) => { const n = Math.round((d - today()) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 14 ? `In ${n} days` : `In ${Math.round(n / 7)} weeks`; };
    const label = el('label', 'ww-field', 'What and when');
    const input = el('input'); input.type = 'text'; input.autocomplete = 'off'; input.maxLength = 60;
    const echo = el('p', 'ww-echo');
    const out = el('div', 'ww-out');
    let chosen = null;
    const draw = (quiet) => {
      const { days, time, found } = read(input.value);
      echo.replaceChildren();
      let from = 0;
      found.forEach(([a, b]) => { if (a < from) return; echo.append(input.value.slice(from, a), el('mark', '', input.value.slice(a, b))); from = b; });
      echo.append(input.value.slice(from));
      if (!days) { out.replaceChildren(el('strong', '', 'No date yet'), el('p', '', 'Try “tomorrow”, “next Friday” or “5 June”.')); return; }
      if (days.length > 1 && chosen === null) { out.replaceChildren(el('strong', '', 'Which one?'), add(el('div', 'ww-two'), ...days.map((d, i) => button(d.toLocaleDateString('en-CA', { month: 'long', day: 'numeric' }), () => { chosen = i; draw(); input.focus(); })))); return; }
      const d = days[chosen ?? 0] || days[0];
      out.replaceChildren(el('strong', '', full(d)), el('p', '', time ? `${time}, ${away(d).toLowerCase()}` : away(d)));
      if (!quiet) say(`${full(d)} ${time}`);
    };
    input.addEventListener('input', () => { chosen = null; draw(true); });
    const tries = add(el('div', 'ww-tries'), ...['Call Ada next Fri at 3pm', 'Dentist 03/04', 'Rent in 2 weeks'].map((t) => button(t, () => { input.value = t; chosen = null; draw(); }, '')));
    label.append(input); input.value = 'Call Ada next Fri at 3pm';
    add(box, label, echo, out, tries); draw(true);
  },

  // Drag across the nights you want. A night that's taken stops the drag.
  range(box) {
    const taken = [14, 15, 24];
    const price = (d) => ([5, 6].includes((d + 3) % 7) ? 160 : 120); // 1 October 2026 is a Thursday
    const big = el('p', 'w-big small'); const note = el('p', 'w-note');
    const grid = el('div', 'wr-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'October 2026');
    let from = 7; let to = 10; let anchor = null; let down = false;
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d) => { const n = el('span', '', d); n.setAttribute('aria-hidden', 'true'); grid.append(n); });
    const cells = Array.from({ length: 31 }, (_, i) => { const d = i + 1; const b = button(String(d), () => {}, ''); b.dataset.d = d; if (i === 0) b.style.gridColumn = '4'; b.disabled = taken.includes(d); b.setAttribute('aria-label', `October ${d}${b.disabled ? ', taken' : ''}`); grid.append(b); return b; });
    const reach = (a, b) => { let end = a; const dir = Math.sign(b - a); while (end !== b && !taken.includes(end + dir)) end += dir; return end; };
    const draw = (blocked) => {
      cells.forEach((b, i) => { const d = i + 1; b.className = d >= from && d <= to ? `on${d === from ? ' first' : ''}${d === to ? ' last' : ''}` : ''; b.setAttribute('aria-pressed', String(d >= from && d <= to)); });
      const nights = to - from + 1;
      const cost = Array.from({ length: nights }, (_, i) => price(from + i)).reduce((a, b) => a + b, 0);
      big.textContent = `${nights} ${nights === 1 ? 'night' : 'nights'}, ${money(cost)}`;
      note.textContent = blocked ? 'It stops there, because the next night is taken.' : nights === 1 ? 'Pick another day to stay longer.' : `October ${from} to ${to + 1}`;
    };
    const span = (d) => { const end = reach(anchor, d); [from, to] = [Math.min(anchor, end), Math.max(anchor, end)]; draw(end !== d); };
    grid.addEventListener('pointerdown', (e) => { const d = Number(e.target.dataset?.d); if (!d || e.target.disabled) return; if (anchor === null || down) { anchor = d; span(d); } down = true; e.target.releasePointerCapture?.(e.pointerId); });
    grid.addEventListener('pointerover', (e) => { const d = Number(e.target.closest?.('[data-d]')?.dataset.d); if (down && d && anchor !== null) { span(d); moved = moved || d !== anchor; } });
    let moved = false;
    grid.addEventListener('click', (e) => {
      const d = Number(e.target.dataset?.d); if (!d) return;
      // The first press starts a stay and the second ends it. A drag does both.
      if (moved) { anchor = null; } else if (e.detail === 0 && anchor === null) { anchor = d; span(d); } else if (d !== anchor) { span(d); anchor = null; }
      moved = false; down = false; say(`${big.textContent}. ${note.textContent}`);
    });
    addEventListener('pointerup', () => { if (down && moved) { anchor = null; setTimeout(() => { moved = false; }); say(big.textContent); } down = false; });
    const preset = (name, a, b) => button(name, () => { from = a; to = b; anchor = null; draw(); say(big.textContent); }, '');
    add(box, big, note, grid, add(el('div', 'ww-tries'), preset('Next weekend', 9, 11), preset('A full week', 5, 11), preset('Midweek', 27, 29)));
    draw();
  },

  // One meeting, four clocks. Night is dark, and it says who would be asleep.
  zones(box) {
    const cities = [['Montréal', 'America/Toronto'], ['Paris', 'Europe/Paris'], ['Djibouti', 'Africa/Djibouti'], ['Singapore', 'Asia/Singapore']];
    // The meeting is on 7 October 2026. Midnight in Montréal is 4:00 UTC that day.
    const moment = (half) => new Date(Date.UTC(2026, 9, 7, 4, half * 30));
    const parts = (d, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', minute: '2-digit', day: 'numeric', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value])); return { hour: Number(p.hour), min: p.minute, day: Number(p.day) }; };
    const awake = (h) => h >= 8 && h < 21;
    const big = el('p', 'w-big small');
    const mark = el('i', 'wz-mark');
    const rows = cities.map(([name, tz]) => {
      const bar = el('div', 'wz-bar');
      for (let h = 0; h < 24; h += 1) { const local = parts(moment(h * 2), tz).hour; bar.append(el('i', local < 6 || local >= 22 ? 'night' : awake(local) ? 'day' : 'edge')); }
      const time = el('strong'); const day = el('small');
      return { name, tz, time, day, row: add(el('div', 'wz-row'), add(el('p'), el('span', '', name), time, day), bar) };
    });
    const draw = (half) => {
      const asleep = [];
      rows.forEach((r) => { const p = parts(moment(half), r.tz); r.time.textContent = `${((p.hour + 11) % 12) + 1}:${p.min} ${p.hour < 12 ? 'a.m.' : 'p.m.'}`; r.day.textContent = p.day > 7 ? 'Next day' : ''; const ok = awake(p.hour); r.row.classList.toggle('off', !ok); if (!ok) asleep.push(r.name); });
      mark.style.left = pct((half / 48) * 100);
      big.textContent = asleep.length === 0 ? 'Good for everyone' : asleep.length === 4 ? 'Bad for everyone' : `Bad for ${asleep.length > 1 ? `${asleep.slice(0, -1).join(', ')} and ${asleep.at(-1)}` : asleep[0]}`;
      big.classList.toggle('down', asleep.length > 0);
    };
    const range = slider('Time in Montréal', { min: 0, max: 47, value: 22, show: (v) => `${((Math.floor(v / 2) + 11) % 12) + 1}:${v % 2 ? '30' : '00'} ${v < 24 ? 'a.m.' : 'p.m.'}` }, draw);
    const input = range.querySelector('input');
    const find = button('Find a fair time', () => {
      const cost = (half) => cities.reduce((sum, [, tz]) => { const h = parts(moment(half), tz).hour; return sum + (awake(h) ? Math.abs(h - 14) : 100); }, 0);
      input.value = Array.from({ length: 48 }, (_, i) => i).sort((a, b) => cost(a) - cost(b))[0];
      input.dispatchEvent(new Event('input')); say(`${big.textContent} at ${range.querySelector('output').textContent} in Montréal.`);
    });
    add(box, big, add(el('div', 'wz'), ...rows.map((r) => r.row), add(el('div', 'wz-over'), mark)), add(el('div', 'wz-foot'), range, find));
  },

  // The order looks like the box you'll carry home. Take one out to change it.
  box(box) {
    const make = (tag, attrs, ...kids) => { const n = svg(tag, attrs); n.append(...kids); return n; };
    const dots = (list, r, fill) => list.map(([cx, cy]) => svg('circle', { cx, cy, r, fill }));
    const CAKES = {
      Croissant: { price: 3.5, nuts: false, art: () => [svg('path', { d: 'M9 58C8 30 30 11 52 12s40 20 39 46c-1 9-13 9-15 1-3-13-12-20-25-20s-23 8-26 20c-2 8-15 8-16-1Z', fill: '#d98e3f' }), svg('path', { d: 'M27 24l9 17M42 14l4 25M59 14l-4 25M75 25l-10 16M13 43l14 9M87 43l-14 9', fill: 'none', stroke: '#a9622a', 'stroke-width': 3, 'stroke-linecap': 'round' })] },
      Doughnut: { price: 3.25, nuts: false, art: () => [svg('circle', { cx: 50, cy: 50, r: 26, fill: 'none', stroke: '#d9a05b', 'stroke-width': 29 }), svg('circle', { cx: 50, cy: 49, r: 26, fill: 'none', stroke: '#e9879c', 'stroke-width': 22 }), svg('path', { d: 'M30 32l5 3M50 20l0 6M68 34l5-3M76 52l-6 1M65 70l4 4M46 75l1 6M28 62l-5 3M24 46l6 0', stroke: '#fffaf0', 'stroke-width': 3.6, 'stroke-linecap': 'round' })] },
      Cookie: { price: 2.75, nuts: true, art: () => [svg('circle', { cx: 50, cy: 50, r: 38, fill: '#c98a4b' }), svg('circle', { cx: 48, cy: 47, r: 33, fill: '#dba163' }), ...dots([[36, 34], [58, 30], [68, 50], [46, 54], [30, 56], [57, 70], [40, 73]], 5.2, '#4a2a1c')] },
      'Berry tart': { price: 5, nuts: true, art: () => [svg('circle', { cx: 50, cy: 50, r: 39, fill: '#c88943', stroke: '#e3b06d', 'stroke-width': 5, 'stroke-dasharray': '6 5' }), svg('circle', { cx: 50, cy: 50, r: 30, fill: '#fbe9bd' }), ...dots([[50, 32], [66, 41], [66, 59], [50, 68], [34, 59], [34, 41]], 8.4, '#c22f3d'), ...dots([[50, 50]], 9, '#35457f')] },
      'Cinnamon roll': { price: 4.25, nuts: false, art: () => [svg('circle', { cx: 50, cy: 50, r: 38, fill: '#dba466' }), svg('path', { d: 'M50 50c5-5 13 0 11 8s-17 10-23 1 0-26 14-27 28 12 25 29-23 24-38 17', fill: 'none', stroke: '#9a5527', 'stroke-width': 5, 'stroke-linecap': 'round' }), svg('path', { d: 'M22 38c18 6 28-8 52 2M20 58c20 8 38-6 60 2', fill: 'none', stroke: '#fff8e8', 'stroke-width': 5, 'stroke-linecap': 'round' })] },
    };
    const names = Object.keys(CAKES);
    const picture = (name) => make('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, ...CAKES[name].art());
    const order = ['Croissant', 'Doughnut', 'Berry tart', 'Cookie', 'Cinnamon roll', 'Croissant'];
    let out = -1; let nuts = false;
    const total = el('p', 'w-big small');
    const tray = el('div', 'wb-tray'); const pick = el('div', 'wb-pick');
    const check = el('label', 'wb-check'); const input = el('input'); input.type = 'checkbox';
    input.addEventListener('change', () => { nuts = input.checked; draw(); say(nuts ? `${order.filter((n) => CAKES[n].nuts).length} of these have nuts.` : 'All right.'); });
    add(check, input, el('span', '', 'Someone can’t eat nuts'));
    const draw = (focus) => {
      const bad = nuts ? order.filter((n) => CAKES[n].nuts).length : 0;
      total.textContent = `Box of six, ${money(order.reduce((s, n) => s + CAKES[n].price, 0), true)}`;
      tray.replaceChildren(...order.map((name, i) => { const b = button('', () => { out = out === i ? -1 : i; draw(`t${i}`); }, nuts && CAKES[name].nuts ? 'bad' : ''); b.dataset.f = `t${i}`; b.setAttribute('aria-pressed', String(out === i)); b.setAttribute('aria-label', `${name}${nuts && CAKES[name].nuts ? ', has nuts' : ''}. Change it`); b.append(picture(name)); return b; }));
      if (out >= 0) pick.replaceChildren(el('p', '', `Change the ${order[out].toLowerCase()} for`), add(el('div', 'wb-row'), ...names.filter((n) => n !== order[out]).map((n) => { const b = button('', () => { const i = out; say(`${order[i]} changed for ${n.toLowerCase()}`); order[i] = n; out = -1; draw(`t${i}`); }, ''); b.disabled = nuts && CAKES[n].nuts; b.setAttribute('aria-label', n); b.append(picture(n)); return b; })));
      else if (bad) pick.replaceChildren(el('p', '', `${bad} of these ${bad === 1 ? 'has' : 'have'} nuts.`), button('Swap them for me', () => { order.forEach((n, i) => { if (CAKES[n].nuts) order[i] = i % 2 ? 'Doughnut' : 'Cinnamon roll'; }); draw('t0'); say('Swapped. No nuts in the box.'); }, 'btn wide'));
      else pick.replaceChildren(el('p', '', nuts ? 'No nuts in this box.' : 'Tap one to take it out.'));
      if (focus) tray.querySelector(`[data-f="${focus}"]`)?.focus({ preventScroll: true });
    };
    add(box, total, tray, pick, check); draw();
  },

  // An address isn't a door. Drag the pin to the one you mean.
  pin(box) {
    const DOORS = [{ name: 'Front door', x: 148, y: 128, text: 'On Linden Row. Ring the top bell.' }, { name: 'Side gate', x: 226, y: 84, text: 'Through the alley. The code goes to the driver only.' }, { name: 'Loading dock', x: 172, y: 40, text: 'Behind the building. Trucks fit here.' }];
    const make = (tag, attrs, ...kids) => { const n = svg(tag, attrs); n.append(...kids); return n; };
    const rect = (x, y, w, h, c) => svg('rect', { x, y, width: w, height: h, rx: 4, class: c });
    const map = svg('svg', { viewBox: '0 0 340 190', class: 'wp-map', 'aria-hidden': 'true' });
    const word = (x, y, t, turn = 0) => { const n = svg('text', { x, y, transform: `rotate(${turn} ${x} ${y})` }); n.textContent = t; return n; };
    const link = svg('line', { class: 'wp-link' });
    const pin = make('g', { class: 'wp-pin' }, svg('ellipse', { cx: 0, cy: 1, rx: 8, ry: 3.4, class: 'shade' }), svg('path', { d: 'M0 0c-4-10-14-15-14-26a14 14 0 0 1 28 0c0 11-10 16-14 26Z' }), svg('circle', { cx: 0, cy: -26, r: 5.4 }));
    map.append(rect(0, 0, 340, 190, 'land'), svg('path', { d: 'M-10 146H350M262-10V200M-10 14H350', class: 'road' }), svg('path', { d: 'M236 14V146', class: 'alley' }), rect(8, 30, 74, 98, 'house'), rect(284, 30, 50, 98, 'house'), rect(20, 164, 90, 40, 'house'), rect(124, 164, 116, 40, 'park'), rect(284, 164, 60, 40, 'house'), rect(96, 48, 122, 74, 'house mine'), ...[[92, 40], [90, 134], [232, 134], [246, 132], [276, 24], [140, 174], [168, 180], [196, 172], [222, 181]].map(([cx, cy]) => svg('circle', { cx, cy, r: 6.5, class: 'tree' })), word(112, 76, '14 Linden Row'), word(14, 150, 'Linden Row'), word(266, 118, 'Quay St', -90));
    DOORS.forEach((d) => map.append(svg('circle', { cx: d.x, cy: d.y, r: 6, class: 'door' })));
    map.append(link, pin);
    const name = el('p', 'w-big small'); const note = el('p', 'w-note');
    let at = 0;
    const put = (x, y) => pin.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    const near = (x, y) => DOORS.map((d, i) => [Math.hypot(d.x - x, d.y - y), i]).sort((a, b) => a[0] - b[0])[0][1];
    const show = (i) => { at = i; name.textContent = DOORS[i].name; note.textContent = DOORS[i].text; [...chips.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); };
    const chips = add(el('div', 'w-chips'), ...DOORS.map((d, i) => button(d.name, () => { show(i); put(d.x, d.y); say(`${d.name}. ${d.text}`); }, '')));
    const spot = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse()); return [Math.min(334, Math.max(6, p.x)), Math.min(186, Math.max(30, p.y + 14))]; };
    let held = false;
    pin.addEventListener('pointerdown', (e) => { held = true; pin.setPointerCapture(e.pointerId); pin.classList.add('held'); e.preventDefault(); });
    pin.addEventListener('pointermove', (e) => { if (!held) return; const [x, y] = spot(e); put(x, y); const i = near(x, y); Object.entries({ x1: x, y1: y, x2: DOORS[i].x, y2: DOORS[i].y }).forEach(([k, v]) => link.setAttribute(k, v)); show(i); });
    const drop = () => { if (!held) return; held = false; pin.classList.remove('held'); ['x1', 'y1', 'x2', 'y2'].forEach((k) => link.setAttribute(k, 0)); put(DOORS[at].x, DOORS[at].y); say(`${DOORS[at].name}. ${DOORS[at].text}`); };
    pin.addEventListener('pointerup', drop); pin.addEventListener('pointercancel', drop);
    add(box, name, note, map, chips); show(0); put(DOORS[0].x, DOORS[0].y);
  },

  // Put a receipt on the charge it belongs to. It shows what matched, and explains what didn't.
  receipt(box) {
    const receipts = [{ id: 'a', shop: 'Bistro Orme', day: '3 Oct', sum: 42.5, lines: ['Soup', 'Trout', 'Coffee'] }, { id: 'b', shop: 'North Rail', day: '4 Oct', sum: 88, lines: ['Return ticket'] }, { id: 'c', shop: 'Paper & Pin', day: '4 Oct', sum: 17.2, lines: ['Notebooks', 'Tape'] }];
    const charges = [{ id: 'b', shop: 'NORTH RAIL 0042', day: '4 Oct', sum: 88 }, { id: 'a', shop: 'BISTRO ORME MTL', day: '3 Oct', sum: 49 }, { id: 'c', shop: 'PAPER PIN SHOP', day: '5 Oct', sum: 17.2 }];
    const done = new Set();
    let held = null; let wrong = '';
    const pile = el('div', 'wc-pile'); const list = el('ul', 'wc-list'); const note = el('p', 'w-note');
    const drop = (c) => {
      const r = receipts.find((x) => x.id === held);
      if (!r) { note.textContent = 'Pick a receipt first.'; say(note.textContent); return; }
      held = null; wrong = '';
      if (r.id !== c.id) { wrong = c.id; note.textContent = `Not a match. ${r.shop} isn’t this shop, and it’s ${money(Math.abs(r.sum - c.sum), true)} apart.`; } else {
        done.add(r.id);
        note.textContent = c.sum !== r.sum ? `Matched. ${money(c.sum - r.sum, true)} more than the receipt, so probably the tip.` : c.day !== r.day ? 'Matched. The bank wrote it down a day later.' : 'Matched on shop, day and amount.';
      }
      draw(); say(note.textContent);
      (pile.querySelector('button') || list.querySelector('button') || again).focus({ preventScroll: true });
    };
    const again = button('Start again', () => { done.clear(); held = null; draw(); note.textContent = 'Drag a receipt to its charge. Or tap one, then the other.'; pile.querySelector('button').focus({ preventScroll: true }); }, 'btn quiet');
    const draw = () => {
      const left = receipts.filter((r) => !done.has(r.id));
      pile.replaceChildren(...left.map((r) => {
        const b = button('', () => { held = held === r.id ? null : r.id; wrong = ''; draw(); pile.querySelector(`[data-r="${r.id}"]`).focus({ preventScroll: true }); if (held) note.textContent = 'Now pick its charge.'; }, 'wc-paper');
        b.dataset.r = r.id; b.draggable = true; b.setAttribute('aria-pressed', String(held === r.id));
        b.addEventListener('dragstart', (e) => { held = r.id; e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'move'; });
        return add(b, el('strong', '', r.shop), el('small', '', r.day), ...r.lines.map((t) => el('span', '', t)), el('b', '', money(r.sum, true)));
      }), ...(left.length ? [] : [add(el('div', 'wc-all'), el('strong', '', 'All three match'), again)]));
      list.replaceChildren(...charges.map((c) => {
        const r = receipts.find((x) => x.id === c.id); const ok = done.has(c.id);
        const bit = (text, same) => el('span', ok ? (same ? 'same' : 'near') : '', text);
        const b = button('', () => drop(c), `${ok ? 'ok' : ''}${wrong === c.id ? ' no' : ''}`); b.disabled = ok;
        add(b, bit(c.shop, true), bit(c.day, c.day === r.day), bit(money(c.sum, true), c.sum === r.sum));
        b.addEventListener('dragover', (e) => { if (held && !ok) { e.preventDefault(); b.classList.add('over'); } });
        b.addEventListener('dragleave', () => b.classList.remove('over'));
        b.addEventListener('drop', (e) => { e.preventDefault(); drop(c); });
        return add(el('li'), b);
      }));
    };
    draw(); note.textContent = 'Drag a receipt to its charge. Or tap one, then the other.';
    add(box, pile, list, note);
  },
});

// The filter above the grid.
(() => {
  const grid = document.querySelector('.w-grid');
  const buttons = [...document.querySelectorAll('.w-filter button')];
  const pick = (group) => {
    grid.dataset.group = group;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.group === group)));
    grid.querySelectorAll('.w').forEach((w) => { w.hidden = group !== 'all' && w.dataset.in !== group; });
  };
  const asked = new URLSearchParams(location.search).get('group');
  if (buttons.some((b) => b.dataset.group === asked)) pick(asked);
  buttons.forEach((b) => b.addEventListener('click', () => { pick(b.dataset.group); const url = new URL(location.href); url.searchParams.set('group', b.dataset.group); history.replaceState(null, '', url); Kit.say(`${grid.querySelectorAll('.w:not([hidden])').length} widgets`); }));
})();
