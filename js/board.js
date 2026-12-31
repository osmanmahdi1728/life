// Morning Board: a leadership dashboard that opens with the answer. It follows the layout of the real one.
// The channels, platforms and every number are invented, and everything below is worked out from them.
(() => {
  const { $, el, button, say } = Kit;
  const { h, svg, icon, key } = App;

  /* ---------- numbers ---------- */

  const MONTHS = {
    dec: { name: 'December', range: 'Dec 1–24', before: 'Nov 1–24', to: 'Dec 24', end: 85, days: 24, total: 29900, last: 29057, heard: 175, platforms: [8986, 3584, 2753], regions: { 'Canada and US': 2.1, EMEA: 4.6, 'Latin America': 3.8, 'Asia Pacific': 1.2 } },
    nov: { name: 'November', range: 'Nov 1–30', before: 'Oct 1–30', to: 'Nov 30', end: 61, days: 30, total: 29057, last: 29590, heard: 168, platforms: [8520, 3490, 2880], regions: { 'Canada and US': -2.9, EMEA: 1.4, 'Latin America': -1.1, 'Asia Pacific': -0.6 } },
  };
  const LIVE = 247;
  const PLATFORMS = [['Lumo', 'lumo'], ['Skyline TV', 'sky'], ['Vista', 'vista']];
  // name, platform, code, country, hours a day in December, change in December, change in November
  const CHANNELS = [
    ['Sunny Lounge', 'Harbor TV', 'C070', 'US', 1280, -2.8, 1.9], ['Bright Rock', 'Skyline TV', 'C055', 'US', 997, 1.5, -2.2], ['Silver Hits', 'Vista', 'C030', 'FR', 993, 4.1, 0.8],
    ['Velvet Lounge', 'Lumo', 'C017', 'CA', 966, 6.8, 2.4], ['Blue Jazz', 'Lumo', 'C051', 'US', 864, -1.6, -3.1], ['Morning Piano', 'Lumo', 'C003', 'US', 846, 3.2, 3.6],
    ['Quiet Rock', 'Lumo', 'C022', 'CA', 712, 2.2, -1.4], ['Country Road', 'Skyline TV', 'C041', 'US', 688, 0.9, -4.0], ['Harbor Soul', 'Harbor TV', 'C064', 'UK', 641, 5.3, 1.1],
    ['City Beats', 'Vista', 'C029', 'DE', 598, -3.4, -0.7], ['Night Strings', 'Lumo', 'C012', 'CA', 540, 2.7, 0.4], ['Garden Folk', 'Quartz', 'C088', 'UK', 455, 1.8, -2.6],
    ['Kids Karaoke', 'Vista', 'C035', 'FR', 402, 7.4, 1.7], ['Deep Focus', 'Atlas TV', 'C092', 'BR', 371, 4.4, 2.9], ['Opera House', 'Quartz', 'C081', 'DE', 318, -0.8, -1.9], ['Slow Cinema', 'Atlas TV', 'C095', 'BR', 231, 3.9, -0.5],
  ].map(([name, platform, code, country, hours, dec, nov], i) => ({ name, platform, code, country, dec, nov, hours, seed: 37 + i * 13 }));
  const MONEY = [
    { id: 'front', name: 'Frontfill', kind: 'net', value: 415.0, change: 40.9, months: [262, 214, 190, 247, 239, 251, 295, 415] },
    { id: 'back', name: 'Backfill', kind: 'gross', value: 349.6, change: 16.7, months: [271, 224, 262, 301, 282, 318, 300, 350] },
  ];
  const FLAGS = [
    { id: 'quiet', name: 'Quiet Rock', kind: 'Heard outside launch market', tone: 'warn', from: 'Lumo', text: 'The UK is 36% of its listening, and the launch sheet lists only Canada and the US.', channel: 'Quiet Rock' },
    { id: 'silver', name: 'Silver Hits', kind: 'Heard outside launch market', tone: 'warn', from: 'Vista', text: 'Belgium is 12% of listening, and the sheet lists only France.', channel: 'Silver Hits' },
    { id: 'maple', name: 'Maple Channels: usage report', kind: 'Launch overdue', tone: 'bad', from: 'PRJ-1112', text: 'It was due December 15. Nobody has updated it for nine days.' },
    { id: 'harbor', name: 'Harbor Play: move to new playout', kind: 'Launch overdue', tone: 'bad', from: 'PRJ-1211', text: 'It was due December 18. The partner still has to confirm the date.' },
    { id: 'silent', name: 'Live channels not reporting', kind: 'Channels heard', tone: 'warn', from: 'Launch sheet', text: 'They’re live in the launch sheet, but no listening has come in this month.' },
  ];

  // Repeatable noise, so the charts look the same on every visit.
  function wave(seed, days, swing) {
    let s = seed;
    const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    return Array.from({ length: days }, (_, i) => 1 + swing * Math.sin(((i + (seed % 7)) / 7) * Math.PI * 2) + swing * 0.7 * (next() - 0.5));
  }
  const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
  // October 1 to December 24. Each month is scaled so its average is the number shown on the cards.
  function daily(seed, swing, averages) {
    const raw = wave(seed, 85, swing);
    return [[0, 31], [31, 61], [61, 85]].flatMap(([from, to], i) => { const part = raw.slice(from, to); const by = averages[i] / mean(part); return part.map((v) => v * by); });
  }
  const TOTAL = daily(11, 0.085, [29590, 29057, 29900]);
  CHANNELS.forEach((c) => { const nov = c.hours / (1 + c.dec / 100); c.days = daily(c.seed, 0.16, [nov / (1 + c.nov / 100), nov, c.hours]); });

  let month = 'dec';
  let layout = App.recall('layout', ['ledger', 'morning'], 'ledger');
  let view = 'home';
  let platform = 'All platforms';
  let sort = 'heard';
  let find = '';
  let tab = 'listening';
  let said = null;
  let openFlag = 'quiet';
  let dark = false;

  const m = () => MONTHS[month];
  const pct = (now, before) => Math.round((now / before - 1) * 1000) / 10;
  const change = () => pct(m().total, m().last);
  const moved = (v) => `${v < 0 ? 'down' : 'up'} ${Math.abs(v)}%`;
  const short = (n) => `${(n / 1000).toFixed(1)}K`;
  const full = (n) => Math.round(n).toLocaleString('en-CA');
  const until = (series, days) => series.slice(m().end - days, m().end);
  const hours = (c) => (month === 'dec' ? c.hours : c.hours / (1 + c.dec / 100));
  const shift = (c) => c[month];
  const ranked = () => [...CHANNELS].sort((a, b) => hours(b) - hours(a));
  const fastest = () => [...CHANNELS].sort((a, b) => shift(b) - shift(a))[0];
  const regions = () => Object.entries(m().regions);
  const growing = () => regions().filter(([, v]) => v > 0).length;
  const openFlags = () => FLAGS.filter((f) => !f.done);
  const day = (i) => new Date(2026, 9, 1 + i).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  const lead = () => { const now = [...PLATFORMS].map(([name], i) => ({ name, now: m().platforms[i], up: month === 'dec' ? pct(MONTHS.dec.platforms[i], MONTHS.nov.platforms[i]) : [-1.6, 0.4, 2.1][i] })); return now.sort((a, b) => b.up - a.up)[0]; };

  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#mb [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }
  function open(id, message) { view = id; said = null; update('head', message); }

  /* ---------- small parts ---------- */

  const delta = (v) => { const node = el('span', `mb-delta ${v < 0 ? 'down' : 'up'}`); node.append(icon(v < 0 ? 'fall' : 'rise'), `${Math.abs(v)}%`); node.setAttribute('aria-label', moved(v)); return node; };
  const badge = (name, tone = '') => h('span', `mb-badge ${tone}`, icon(name));
  const quiet = (node) => { node.setAttribute('aria-hidden', 'true'); return node; };
  function press(label, name, act, className = 'mb-btn', symbol) { const b = key(button('', act, className), name); if (symbol) b.append(icon(symbol)); b.append(label); return b; }
  function pick(label, options, now, choose, name) {
    const box = h('div', 'mb-seg', ...options.map(([id, text]) => { const b = press(text, `${name}-${id}`, () => choose(id), ''); b.setAttribute('aria-pressed', String(id === now)); return b; }));
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    return box;
  }

  function path(values, width, height, floor) {
    const top = Math.max(...values);
    const low = floor ?? Math.min(...values);
    const points = values.map((v, i) => [(i / (values.length - 1)) * width, height - ((v - low) / (top - low || 1)) * height * 0.92 - height * 0.04]);
    return points.reduce((d, [x, y], i) => {
      if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = points[i - 1];
      const [ax, ay] = points[Math.max(0, i - 2)];
      const [bx, by] = points[Math.min(points.length - 1, i + 1)];
      return `${d}C${[px + (x - ax) / 6, py + (y - ay) / 6, x - (bx - px) / 6, y - (by - py) / 6, x, y].map((n) => n.toFixed(1)).join(' ')}`;
    }, '');
  }
  const spark = (values) => svg('svg', { class: 'mb-spark', viewBox: '0 0 100 24', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: path(values, 100, 24) }));

  function lineChart(values, before) {
    const low = Math.min(...values, ...(before || values)) * 0.8;
    const line = path(values, 600, 150, low);
    const box = h('div', 'mb-line', svg('svg', { viewBox: '0 0 600 150', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
      svg('path', { class: 'area', d: `${line}L600 150L0 150Z` }), before ? svg('path', { class: 'before', d: path(before, 600, 150, low) }) : svg('g', {}), svg('path', { class: 'now', d: line })));
    return hover(box, values);
  }
  // Point at a chart to read one day.
  function hover(box, values) {
    const tip = el('span', 'mb-tip');
    tip.hidden = true;
    box.append(tip);
    box.addEventListener('pointermove', (event) => {
      const area = box.getBoundingClientRect();
      const at = Math.max(0, Math.min(values.length - 1, Math.floor(((event.clientX - area.left) / area.width) * values.length)));
      tip.hidden = false;
      tip.textContent = `${day(m().end - values.length + at)}: ${full(values[at])} h`;
      tip.style.left = `${Math.max(12, Math.min(88, ((at + 0.5) / values.length) * 100))}%`;
    });
    box.addEventListener('pointerleave', () => { tip.hidden = true; });
    return box;
  }
  function dots(values) {
    const most = Math.max(...values);
    const least = Math.min(...values);
    return quiet(h('div', 'mb-dots', ...values.map((v, i) => { const lit = 3 + Math.round(((v - least) / (most - least)) * 5); return h('span', i >= values.length - 7 ? 'hot' : '', ...Array.from({ length: 8 }, (_, row) => el('i', 8 - row <= lit ? 'on' : ''))); })));
  }
  function bars(values, hot = 1, className = 'mb-bars', from = 0.82) {
    const most = Math.max(...values);
    const least = Math.min(...values) * from;
    return quiet(h('div', className, ...values.map((v, i) => { const bar = el('i', i >= values.length - hot ? 'hot' : ''); bar.style.height = `${Math.max(8, ((v - least) / (most - least)) * 100)}%`; return bar; })));
  }
  function ticks(share, n) { return quiet(h('div', 'mb-ticks', ...Array.from({ length: n }, (_, i) => el('i', i < Math.round(share * n) ? 'on' : '')))); }
  const top = (symbol, title, note) => h('div', 'mb-top', symbol ? icon(symbol) : null, el('h3', '', title), note ? el('span', 'mb-note', note) : null);
  const foot = (note, label, act, name) => h('div', 'mb-foot', typeof note === 'string' ? el('span', '', note) : note, label ? press(h('span', '', label, icon('next')), name, act, 'mb-go') : null);

  /* ---------- questions ---------- */

  // Each question is matched to a fixed calculation. Anything else gets an honest no.
  const ASKS = [
    { q: 'What changed?', fits: /chang|up|down|differ|compare|month|total|listen|hour/, show: 'listening', a: () => `TV listening is ${moved(change())} to ${short(m().total)} hours a day. ${growing()} of ${regions().length} regions are growing.` },
    { q: 'Who grew fastest?', fits: /grew|grow|fast|best|top|channel|win/, show: 'listening', a: () => `${fastest().name}, up ${shift(fastest())}% to ${full(hours(fastest()))} hours a day on ${fastest().platform}.` },
    { q: 'Which platform leads?', fits: /platform|lumo|skyline|vista|share|biggest/, show: 'platforms', a: () => `Lumo, with ${full(m().platforms[0])} hours a day. ${lead().name} grew fastest of the big three.` },
    { q: 'How is revenue?', fits: /revenue|money|sales|fill|dollar|earn/, show: 'revenue', a: () => `In November, frontfill was $${MONEY[0].value.toFixed(1)}K net and backfill was $${MONEY[1].value}K gross. One is net and one is gross, so they’re never added.` },
  ];
  function answer(text) {
    const known = ASKS.find((item) => item.q === text) || ASKS.find((item) => item.fits.test(text.toLowerCase()));
    said = { q: text, a: known ? known.a() : 'I can’t answer that from this board. It covers listening, channels, platforms and revenue.' };
    if (known?.show) tab = known.show;
    update('ask', said.a);
  }
  function askBox() {
    const input = key(el('input'), 'ask');
    Object.assign(input, { maxLength: 80, autocomplete: 'off', placeholder: 'Ask Morning Board about TV…' });
    input.setAttribute('aria-label', 'Your question');
    const go = el('button', 'mb-send');
    go.type = 'submit';
    go.setAttribute('aria-label', 'Ask');
    go.append(icon('send'));
    const form = h('form', 'mb-ask', icon('sparkle'), input, go);
    form.addEventListener('submit', (event) => { event.preventDefault(); if (input.value.trim()) answer(input.value.trim()); });
    return form;
  }
  const chips = (n) => h('div', 'mb-chips', ...ASKS.slice(0, n).map((item) => press(item.q, `ask-${item.q}`, () => answer(item.q), '')));
  const reply = () => (said ? h('div', 'mb-reply', el('strong', '', said.q), el('p', '', said.a)) : null);

  /* ---------- cards ---------- */

  const split = () => {
    const other = m().total - m().platforms.reduce((a, b) => a + b, 0);
    const parts = [...PLATFORMS.map(([name, tone], i) => [name, tone, m().platforms[i]]), ['Other', 'other', other]];
    return h('div', 'mb-split', h('div', 'mb-split-bar', ...parts.map(([, tone, v]) => { const share = Math.round((v / m().total) * 100); const part = h('span', `p-${tone}`, el('b', '', `${share}%`), el('i')); part.style.flexGrow = share; return part; })),
      h('ul', 'mb-key', ...parts.map(([name, tone]) => h('li', `p-${tone}`, el('i'), name))));
  };

  function flagCard() {
    const left = openFlags();
    if (!left.some((f) => f.id === openFlag)) openFlag = left[0]?.id;
    const text = (f) => (f.id === 'silent' ? `${LIVE - m().heard} live channels not reporting` : f.name);
    return h('section', 'mb-card mb-needs', h('div', 'mb-top', el('h3', '', 'Needs you'), left.length ? el('span', 'mb-count', String(left.length)) : null),
      h('ul', '', ...FLAGS.map((f) => {
        if (f.done) return h('li', 'done', badge('check', 'good'), h('span', '', el('strong', '', text(f)), el('small', '', 'Reviewed')), press('Undo', `undo-${f.id}`, () => { f.done = false; openFlag = f.id; update(`do-${f.id}`, `${f.name} is back.`); }, 'mb-link'));
        if (f.id !== openFlag) { const b = press('', `flag-${f.id}`, () => { openFlag = f.id; update(`do-${f.id}`, f.text); }, 'mb-flag'); b.append(badge(f.tone === 'bad' ? 'clock' : f.id === 'silent' ? 'target' : 'alert', f.tone), h('span', '', el('strong', '', text(f)), el('small', '', `${f.kind} · ${f.from}`)), icon('next')); return h('li', '', b); }
        return h('li', 'open', h('div', 'mb-flag-top', badge(f.tone === 'bad' ? 'clock' : 'alert', f.tone), el('span', '', f.kind), el('small', '', f.from)), el('strong', '', text(f)), el('p', '', f.text),
          h('div', 'mb-acts', left.length > 1 ? press('Later', `later-${f.id}`, () => { FLAGS.push(FLAGS.splice(FLAGS.indexOf(f), 1)[0]); openFlag = openFlags()[0].id; update(`do-${openFlag}`, `${f.name} moved to the end.`); }, 'mb-link') : null,
            f.channel ? press('Open channel', `ch-${f.id}`, () => open(f.channel, f.channel)) : null, press('Review flag', `do-${f.id}`, () => { f.done = true; update(`undo-${f.id}`, `${f.name} reviewed.`); }, 'mb-btn dark')));
      })));
  }

  function todayPanel() {
    const values = until(TOTAL, 42);
    const average = mean(until(TOTAL, m().days));
    let body;
    if (tab === 'listening') {
      const art = bars(values, 1, 'mb-bars big', 0.72);
      const most = Math.max(...values);
      const least = Math.min(...values) * 0.72;
      const line = h('span', 'mb-avg', el('em', '', `${m().name} average`));
      line.style.bottom = `${((average - least) / (most - least)) * 100}%`;
      art.append(line);
      body = [el('p', 'mb-soft', `All TV listening · ${m().range}`), h('p', 'mb-huge', short(m().total), el('span', '', 'h/day'), delta(change())), el('p', 'mb-soft', `${growing()} of ${regions().length} regions are growing.`), hover(art, values)];
    } else if (tab === 'revenue') {
      body = [el('p', 'mb-soft', 'November 2026'), h('div', 'mb-money big', ...MONEY.map((r) => h('div', '', h('p', 'mb-kind', r.name, el('span', 'mb-pill', r.kind)), h('p', 'mb-huge', `$${r.value.toFixed(1)}K`), delta(r.change), bars(r.months, 1, 'mb-bars tall', 0.3))))];
    } else {
      body = [el('p', 'mb-soft', `Hours a day · ${m().range}`), h('ul', 'mb-rank', ...PLATFORMS.map(([name, tone], i) => { const bar = el('i'); bar.style.width = `${(m().platforms[i] / m().platforms[0]) * 100}%`; const b = press('', `rank-${tone}`, () => { platform = name; open('channels', `${name} channels`); }, ''); b.append(el('span', '', name), h('span', `mb-rank-bar p-${tone}`, bar), el('b', '', full(m().platforms[i]))); return h('li', '', b); }))];
    }
    return h('section', 'mb-card mb-sky', askBox(), chips(4), reply(), h('div', 'mb-row', h('h3', 'mb-h', icon('wave'), 'Today in TV'), pick('Chart', [['listening', 'Listening'], ['revenue', 'Revenue'], ['platforms', 'Platforms']], tab, (id) => { tab = id; said = null; update(`tab-${id}`); }, 'tab')), ...body);
  }

  const goChannels = () => { platform = 'All platforms'; open('channels', 'Channel explorer'); };
  // `size` is out of twelve columns. The Ledger layout lines the numbers up; Morning starts with a sentence.
  const CARDS = {
    listening: { title: 'All TV listening', size: 4, draw: () => h('section', 'mb-card', top('wave', 'All TV listening', m().range), h('p', 'mb-big', short(m().total), el('span', '', 'h/day'), delta(change())), dots(until(TOTAL, 27)), foot(`vs last month (${m().before})`, null)) },
    revenue: { title: 'Revenue', size: 4, draw: () => h('section', 'mb-card', top('dollar', 'Revenue', 'November 2026'), h('div', 'mb-money', ...MONEY.map((r) => h('div', '', h('p', 'mb-kind', r.name, el('span', 'mb-pill', r.kind)), el('p', 'mb-mid', `$${r.value.toFixed(1)}K`), delta(r.change), bars(r.months, 1, 'mb-bars', 0.4)))), foot('Net and gross are never added', null)) },
    heard: { title: 'Channels heard', size: 4, draw: () => h('section', 'mb-card', top('target', 'Channels heard', `${LIVE} live`), h('p', 'mb-big', `${Math.round((m().heard / LIVE) * 100)}%`, el('span', '', `${m().heard} reporting`)), ticks(m().heard / LIVE, 32), foot(`${LIVE - m().heard} not reporting`, 'Channels', goChannels, 'go-heard')) },
    trend: { title: 'Listening trend', size: 8, draw: () => h('section', 'mb-card', h('div', 'mb-top', badge('wave'), el('h3', '', 'Listening trend'), el('span', 'mb-note', 'Last 60 days')), lineChart(until(TOTAL, 60)), split(),
      h('dl', 'mb-facts', h('div', '', el('dt', '', 'Big 3 share'), el('dd', '', `${Math.round((m().platforms.reduce((a, b) => a + b, 0) / m().total) * 100)}%`)), h('div', '', el('dt', '', 'Regions up'), el('dd', growing() > 2 ? 'good' : 'bad', `${growing()} of ${regions().length}`)), h('div', '', el('dt', '', 'Top channel'), el('dd', '', ranked()[0].name))), foot('', 'Open channels', goChannels, 'go-trend')) },
    insight: { title: 'Insight', size: 4, draw: () => h('section', 'mb-card mb-insight', h('div', 'mb-orb-row', h('span', 'mb-orb', icon('sparkle')), h('p', '', el('h3', '', 'Morning Board insight'), el('span', '', m().range))),
      said ? reply() : h('div', 'mb-story', h('div', 'mb-row', badge(change() < 0 ? 'fall' : 'rise', change() < 0 ? 'bad' : 'good'), h('p', '', el('strong', '', `TV listening is ${moved(change())}`), el('small', '', `${short(m().total)} h/day vs last month`))), el('p', '', `${fastest().name} leads the channels (+${shift(fastest())}%). ${lead().name} grows fastest of the big three (${lead().up > 0 ? '+' : ''}${lead().up}%).`)),
      h('div', 'mb-chips', ...ASKS.map((item) => press(item.q, `ask-${item.q}`, () => answer(item.q), ''))), askBox()) },
    needs: { title: 'Needs you', size: 4, draw: flagCard },
    movers: { title: 'Fastest growing', size: 8, draw: () => h('section', 'mb-card', h('div', 'mb-top', badge('rise'), el('h3', '', 'Fastest growing'), el('span', 'mb-note', 'vs last month')), h('ul', 'mb-movers', ...[...CHANNELS].sort((a, b) => shift(b) - shift(a)).slice(0, 5).map((c) => { const b = press('', `mv-${c.code}`, () => open(c.name, c.name), ''); b.append(h('span', '', el('strong', '', c.name), el('small', '', `${c.platform} · ${c.country}`)), spark(until(c.days, 60)), el('b', '', full(hours(c))), delta(shift(c))); return h('li', '', b); })), foot('', 'All channels', goChannels, 'go-movers')) },
    k1: { title: 'All TV listening', size: 3, draw: () => h('section', 'mb-card mb-k', el('h3', '', 'All TV listening'), h('p', 'mb-mid', short(m().total), el('span', '', 'h/day')), h('p', 'mb-under', delta(change()), 'vs last month'), bars(until(TOTAL, 26), 7, 'mb-bars thin')) },
    k2: { title: 'Frontfill', size: 3, draw: () => h('section', 'mb-card mb-k', el('h3', '', 'Frontfill · net'), el('p', 'mb-mid', '$415.0K'), h('p', 'mb-under', delta(40.9), 'November 2026'), bars(MONEY[0].months, 1, 'mb-bars thin', 0.4)) },
    k3: { title: 'Backfill', size: 3, draw: () => h('section', 'mb-card mb-k', el('h3', '', 'Backfill · gross'), el('p', 'mb-mid', '$349.6K'), h('p', 'mb-under', delta(16.7), 'November 2026'), bars(MONEY[1].months, 1, 'mb-bars thin', 0.4)) },
    k4: { title: 'Channels heard', size: 3, draw: () => h('section', 'mb-card mb-k', el('h3', '', 'Channels heard'), el('p', 'mb-mid', `${Math.round((m().heard / LIVE) * 100)}%`), h('p', 'mb-under', `${m().heard} of ${LIVE} live`), ticks(m().heard / LIVE, 24)) },
    today: { title: 'Today in TV', size: 8, draw: todayPanel },
  };

  /* ---------- the board, locked until Edit board ---------- */

  const BOARDS = { ledger: { shown: ['listening', 'revenue', 'heard', 'trend', 'insight', 'needs', 'movers'], hidden: [] }, morning: { shown: ['k1', 'k2', 'k3', 'k4', 'needs', 'today', 'movers'], hidden: [] } };
  let saved = null;
  let dragged = null;
  const board = () => BOARDS[layout];
  const size = (id) => (id === 'movers' && layout === 'morning' ? 12 : CARDS[id].size);
  function move(id, to, focus) {
    const { shown } = board();
    const from = shown.indexOf(id);
    if (from < 0 || to < 0 || to >= shown.length || from === to) return;
    shown.splice(to, 0, shown.splice(from, 1)[0]);
    update(focus, `${CARDS[id].title} is now card ${to + 1} of ${shown.length}.`);
  }
  function cell(id, i) {
    const card = CARDS[id].draw();
    const box = h('div', `mb-cell s${size(id)}`, card);
    if (!saved) return box;
    const { shown, hidden } = board();
    const tool = (symbol, label, act, name, off) => { const b = press('', `${id}-${name}`, act, '', symbol); b.setAttribute('aria-label', `${label} ${CARDS[id].title}`); b.disabled = Boolean(off); return b; };
    card.inert = true;
    box.draggable = true;
    box.prepend(h('div', 'mb-tools', tool('back', 'Move earlier:', () => move(id, i - 1, `${id}-${i > 1 ? 'back' : 'on'}`), 'back', i === 0), tool('next', 'Move later:', () => move(id, i + 1, `${id}-${i + 2 < shown.length ? 'on' : 'back'}`), 'on', i === shown.length - 1), tool('close', 'Hide', () => { shown.splice(i, 1); hidden.push(id); update(`add-${id}`, `${CARDS[id].title} is hidden.`); }, 'hide')));
    box.addEventListener('dragstart', (event) => { dragged = id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id); });
    box.addEventListener('dragover', (event) => { if (dragged) { event.preventDefault(); box.classList.toggle('over', dragged !== id); } });
    box.addEventListener('dragleave', () => box.classList.remove('over'));
    box.addEventListener('drop', (event) => { event.preventDefault(); const from = dragged; dragged = null; move(from, i); });
    box.addEventListener('dragend', () => { dragged = null; });
    return box;
  }
  function tools() {
    if (!saved) return h('div', 'mb-acts', pick('Month', Object.entries(MONTHS).reverse().map(([id, x]) => [id, x.name]), month, (id) => { month = id; said = null; update(`month-${id}`, `TV listening is ${moved(change())} in ${m().name}.`); }, 'month'), press('Edit board', 'edit', () => { saved = structuredClone(board()); update('save', 'Editing. Move or hide cards, then save.'); }, 'mb-btn', 'pencil'));
    return h('div', 'mb-acts', press('Cancel', 'cancel', () => { BOARDS[layout] = saved; saved = null; update('edit', 'The board is as it was.'); }), press('Save board', 'save', () => { saved = null; update('edit', 'Board saved.'); }, 'mb-btn dark'));
  }
  const spare = () => (saved && board().hidden.length ? h('div', 'mb-acts', ...board().hidden.map((id) => press(CARDS[id].title, `add-${id}`, () => { board().hidden = board().hidden.filter((x) => x !== id); board().shown.push(id); update(`${id}-back`, `${CARDS[id].title} is back.`); }, 'mb-btn', 'plus'))) : null);

  /* ---------- pages ---------- */

  const heading = (text) => { const node = key(el('h2', '', text), 'head'); node.tabIndex = -1; return node; };
  function home() {
    const head = layout === 'ledger'
      ? h('div', '', heading('Executive overview'), h('p', 'mb-fresh', el('i'), `Data to ${m().to} · ${m().range} vs ${m().before}`))
      : h('div', '', el('p', 'mb-soft', `Executive · Data to ${m().to}`), (() => { const node = heading('Good morning. '); node.className = 'mb-say'; node.append(el('span', '', `TV is ${moved(change())} this month.`)); return node; })());
    return [h('div', 'mb-head', head, tools()), spare(), h('div', `mb-board${saved ? ' editing' : ''}`, ...board().shown.map(cell))].filter(Boolean);
  }

  function channels() {
    const names = ['All platforms', ...new Set([...PLATFORMS.map(([name]) => name), ...CHANNELS.map((c) => c.platform)])];
    const rows = ranked().filter((c) => (platform === 'All platforms' || c.platform === platform) && `${c.name} ${c.code} ${c.platform} ${c.country}`.toLowerCase().includes(find.toLowerCase()));
    if (sort === 'fast') rows.sort((a, b) => shift(b) - shift(a));
    if (sort === 'slow') rows.sort((a, b) => shift(a) - shift(b));
    if (sort === 'az') rows.sort((a, b) => a.name.localeCompare(b.name));
    const most = hours(ranked()[0]);
    const box = key(el('input'), 'filter');
    Object.assign(box, { type: 'search', value: find, maxLength: 40, autocomplete: 'off', placeholder: 'Search a channel, code or platform…' });
    box.setAttribute('aria-label', 'Search channels');
    box.addEventListener('input', () => { find = box.value; const at = box.selectionStart; update('filter'); document.querySelector('#mb [data-key=filter]').setSelectionRange(at, at); });
    const kpi = (symbol, title, value, unit) => h('section', 'mb-card mb-k2', h('div', 'mb-row', badge(symbol), el('h3', '', title)), h('p', 'mb-mid', value, unit ? el('span', '', unit) : null));
    return [h('div', 'mb-head', h('div', '', el('p', 'mb-soft', m().range), heading('Channel explorer')), tools().firstChild),
      h('div', 'mb-board', ...[kpi('wave', 'Channels heard', String(m().heard), `of ${LIVE}`), kpi('chart', 'Hours a day', short(m().total), 'h/day'), kpi('rise', 'Growing', String(CHANNELS.filter((c) => shift(c) > 0).length), `of the top ${CHANNELS.length}`), kpi('target', 'Top channel', ranked()[0].name)].map((node) => h('div', 'mb-cell s3', node))),
      h('section', 'mb-card mb-filter', h('div', 'mb-row', h('label', 'mb-find', icon('search'), box), pick('Order', [['heard', 'Most heard'], ['fast', 'Fastest growing'], ['slow', 'Slipping'], ['az', 'A–Z']], sort, (id) => { sort = id; update(`sort-${id}`); }, 'sort')),
        h('div', 'mb-chips solid', ...names.map((name) => { const b = press(name, `pf-${name}`, () => { platform = name; update(`pf-${name}`, `${name}`); }, ''); b.setAttribute('aria-pressed', String(name === platform)); return b; }))),
      h('section', 'mb-card mb-table', h('div', 'mb-tr mb-th', el('span', '', ''), el('span', '', 'Channel'), el('span', '', 'Last 60 days'), el('span', '', 'h/day'), el('span', '', 'vs last month'), el('span', '', 'Share')),
        rows.length ? h('ol', '', ...rows.map((c, i) => { const bar = el('i'); bar.style.width = `${(hours(c) / most) * 100}%`; const b = press('', `row-${c.code}`, () => open(c.name, c.name), 'mb-tr'); b.append(el('span', 'n', String(i + 1)), h('span', 'name', el('strong', '', c.name), el('small', '', `${c.platform} · ${c.code} · ${c.country}`)), spark(until(c.days, 60)), el('b', '', full(hours(c))), delta(shift(c)), h('span', 'share', h('span', '', bar), el('em', '', `${((hours(c) / m().total) * 100).toFixed(1)}%`))); return h('li', '', b); })) : el('p', 'mb-none', 'No channel matches. Try “jazz” or “Lumo”.'))];
  }

  function channel(name) {
    const c = CHANNELS.find((x) => x.name === name);
    const from = m().end - m().days;
    const before = c.days.slice(Math.max(0, from - m().days), from);
    const flag = FLAGS.find((f) => f.channel === name && !f.done);
    const others = ranked().filter((x) => x.platform === c.platform && x !== c).slice(0, 4);
    return [h('div', 'mb-head', h('div', '', el('p', 'mb-soft', `${c.platform} · ${c.code} · ${c.country}`), heading(name)), tools().firstChild),
      h('div', 'mb-board',
        h('div', 'mb-cell s8', h('section', 'mb-card', h('div', 'mb-top', badge('wave'), el('h3', '', 'Hours a day'), h('ul', 'mb-key lines', h('li', '', el('i'), m().range), h('li', 'before', el('i'), m().before))), h('p', 'mb-big', full(hours(c)), el('span', '', 'h/day'), delta(shift(c))), lineChart(until(c.days, m().days), before.length === m().days ? before : null),
          h('dl', 'mb-facts', h('div', '', el('dt', '', 'Rank'), el('dd', '', `${ranked().indexOf(c) + 1} of ${m().heard}`)), h('div', '', el('dt', '', 'Share of TV'), el('dd', '', `${((hours(c) / m().total) * 100).toFixed(1)}%`)), h('div', '', el('dt', '', 'Best day'), el('dd', '', (() => { const days = until(c.days, m().days); return day(from + days.indexOf(Math.max(...days))); })()))))),
        h('div', 'mb-cell s4 stack', flag ? h('section', 'mb-card mb-needs', h('ul', '', h('li', 'open', h('div', 'mb-flag-top', badge('alert', 'warn'), el('span', '', flag.kind)), el('p', '', flag.text), h('div', 'mb-acts', press('Review flag', 'review', () => { flag.done = true; update('head', `${name} reviewed.`); }, 'mb-btn dark'))))) : null,
          h('section', 'mb-card', h('div', 'mb-top', el('h3', '', others.length ? `Also on ${c.platform}` : `Only channel on ${c.platform}`)), h('ul', 'mb-movers short', ...others.map((x) => { const b = press('', `also-${x.code}`, () => open(x.name, x.name), ''); b.append(h('span', '', el('strong', '', x.name)), el('b', '', full(hours(x))), delta(shift(x))); return h('li', '', b); }))))) ];
  }

  function flags() { return [h('div', 'mb-head', h('div', '', heading('Flags to review'))), h('div', 'mb-board', h('div', 'mb-cell s8', flagCard()))]; }

  /* ---------- frame ---------- */

  function results(text) {
    const q = text.trim().toLowerCase();
    const pages = [['Executive', 'home'], ['Channel explorer', 'channels'], ['Flags to review', 'flags']].map(([name, id]) => ({ name, note: 'Page', id }));
    return q ? [...pages, ...CHANNELS.map((c) => ({ name: c.name, note: c.platform, id: c.name }))].filter((x) => `${x.name} ${x.note}`.toLowerCase().includes(q)).slice(0, 7) : [];
  }
  function drawFound() {
    const text = $('mb-find').value;
    const hits = results(text);
    $('mb-found').hidden = !text.trim();
    $('mb-found').replaceChildren(...(hits.length ? hits.map((x) => { const b = button('', () => { $('mb-find').value = ''; drawFound(); platform = 'All platforms'; open(x.id, x.name); }, ''); b.append(el('span', '', x.name), el('small', '', x.note)); return h('li', '', b); }) : [el('li', 'none', 'Nothing found. Try “jazz”.')]));
  }

  function item(label, symbol, id, extra) {
    const b = press('', `nav-${id}`, () => { platform = 'All platforms'; view = id; said = null; update(`nav-${id}`, label); }, '');
    b.append(typeof symbol === 'string' ? icon(symbol) : symbol, el('span', '', label));
    if (extra) b.append(extra);
    if (view === id) b.setAttribute('aria-current', 'page');
    return h('li', '', b);
  }
  function render() {
    $('mb').className = `mb ${layout}${dark ? ' dark' : ''}`;
    const isChannel = CHANNELS.some((c) => c.name === view);
    $('mb-nav').replaceChildren(item('Executive', 'chart', 'home'), item('Channel explorer', 'wave', 'channels', el('em', '', String(m().heard))), item('Flags to review', 'alert', 'flags', openFlags().length ? el('em', 'amber', String(openFlags().length)) : null));
    $('mb-platforms').replaceChildren(...PLATFORMS.map(([name, tone], i) => {
      const b = press('', `side-${tone}`, () => { platform = name; view = 'channels'; said = null; update(`side-${tone}`, `${name} channels`); }, '');
      b.append(el('i', `mb-chip p-${tone}`, name[0]), el('span', '', name), el('em', '', full(m().platforms[i])));
      if (view === 'channels' && platform === name) b.setAttribute('aria-current', 'page');
      return h('li', '', b);
    }));
    $('mb-layout').replaceChildren(pick('Layout', [['ledger', 'Ledger'], ['morning', 'Morning']], layout, (id) => { layout = id; saved = null; view = 'home'; said = null; App.remember('layout', id); update(`layout-${id}`, `${id === 'ledger' ? 'Ledger' : 'Morning'} layout`); }, 'layout'));
    const crumb = view === 'home' ? ['Leadership', 'Executive'] : view === 'flags' ? ['Leadership', 'Flags to review'] : isChannel ? ['Channel explorer', view] : ['Drill into', 'Channel explorer'];
    $('mb-crumb').replaceChildren(isChannel ? press(crumb[0], 'crumb', () => open('channels', 'Channel explorer'), 'mb-link') : el('span', '', crumb[0]), el('i', '', '/'), el('strong', '', crumb[1]));
    $('mb-view').replaceChildren(...(view === 'home' ? home() : view === 'channels' ? channels() : view === 'flags' ? flags() : channel(view)));
  }

  $('mb-search-icon').append(icon('search'));
  $('mb-find').addEventListener('input', drawFound);
  $('mb-find').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); $('mb-found').querySelector('button')?.click(); }
    if (event.key === 'ArrowDown') { event.preventDefault(); $('mb-found').querySelector('button')?.focus(); }
    if (event.key === 'Escape') { $('mb-find').value = ''; drawFound(); }
  });
  $('mb-found').addEventListener('keydown', (event) => {
    const hits = [...$('mb-found').querySelectorAll('button')];
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (by) { event.preventDefault(); (hits[hits.indexOf(document.activeElement) + by] || $('mb-find')).focus(); }
    if (event.key === 'Escape') { $('mb-find').value = ''; drawFound(); $('mb-find').focus(); }
  });
  document.addEventListener('click', (event) => { if (!event.target.closest('.mb-search')) $('mb-found').hidden = true; });
  $('mb-askbtn').prepend(icon('sparkle'));
  $('mb-askbtn').addEventListener('click', () => { view = 'home'; saved = null; const need = layout === 'ledger' ? 'insight' : 'today'; if (!board().shown.includes(need)) { board().shown.push(need); board().hidden = board().hidden.filter((x) => x !== need); } update('ask'); document.querySelector('#mb [data-key=ask]').scrollIntoView({ behavior: App.still.matches ? 'auto' : 'smooth', block: 'center' }); });
  $('mb-theme').append(icon('moon'));
  $('mb-theme').addEventListener('click', () => { dark = !dark; $('mb-theme').setAttribute('aria-pressed', String(dark)); render(); });
  render();
})();
