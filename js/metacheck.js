// Royalty Checker: a browser version of the real app's rules (validator/rules.py) and estimate (validator/royalty.py).
// The artist, the releases and the music database answers are invented.
(() => {
  const { $, el, button, say, money } = Kit;
  const { h, svg, icon, count, reveal } = App;
  const RATES = { Spotify: 0.000393, 'Apple Music': 0.000456, Audiomack: 0.00012 };
  const SHARE = { Spotify: 0.45, 'Apple Music': 0.25, Audiomack: 0.3 };
  const FIELDS = ['title', 'artist', 'isrc', 'composer', 'publisher', 'streams'];
  const LABELS = { title: 'Title', artist: 'Main artist', isrc: 'Recording code', composer: 'Songwriter', publisher: 'Publisher', streams: 'Expected streams' };
  const COLUMNS = ['artist', 'isrc', 'composer', 'publisher'];
  const song = (...values) => Object.fromEntries(FIELDS.map((field, i) => [field, values[i]]));

  const RELEASES = [
    { name: 'Paper Boats', kind: 'Album', out: 'March 26', art: ['#e4572e', '#f3c969', '#17313b'], songs: [
      song('Harbour Lights', 'Nadia Okoro feat. Teo', 'QZ-ES1-26-0001', '', '', 340000), song('Slow Tide', 'Nadia Okoro', 'QZ-ES1-26-00002', 'Nadia Okoro', '', 120000),
      song('Paper Boats', 'Nadia Okoro', 'QZ-ES1-26-00003', 'Nadia Okoro', 'Nadia Okoro', 90000), song('Kite Weather', 'Nadia Okoro', 'QZ-ES1-26-00004', '', '', 210000),
      song('Last Ferry', 'Nadia Okoro', '', 'Nadia Okoro, Teo Blanc', 'Nadia Okoro', 60000), song('Salt', 'Nadia Okoro', 'QZ-ES1-26-00006', 'Nadia Okoro', 'Nadia Okoro', 150000),
      song('North Window', 'Nadia Okoro', 'QZ-ES1-26-00007', 'Nadia Okoro', 'Nadia Okoro', 80000)] },
    { name: 'Night Bus', kind: 'Single', out: 'April 9', art: ['#2f6b4f', '#bfe3c6', '#101d18'], songs: [song('Night Bus', 'Nadia Okoro', 'QZ-ES1-26-00011', '', 'Nadia Okoro', 420000), song('Night Bus, live', 'Nadia Okoro', 'QZ-ES1-26-00012', '', 'Nadia Okoro', 70000)] },
    { name: 'First Light', kind: 'EP', out: 'Out now', art: ['#7fb2dc', '#fff2d6', '#22405c'], songs: [song('First Light', 'Nadia Okoro', 'QZ-ES1-25-00031', 'Nadia Okoro', 'Nadia Okoro', 260000), song('Low Sun', 'Nadia Okoro', 'QZ-ES1-25-00032', 'Nadia Okoro', 'Nadia Okoro', 110000), song('Even Now', 'Nadia Okoro', 'QZ-ES1-25-00033', 'Nadia Okoro, Teo Blanc', 'Nadia Okoro', 95000)] },
  ];
  // What the music database would answer. A missing song means no record, which proves nothing.
  const DATABASE = { 'Harbour Lights': 'Nadia Okoro, Teo Blanc', 'Night Bus': 'Nadia Okoro, Iris Lund' };
  let release = RELEASES[0];
  let current = 0;
  let field = 'composer';

  /* ---------- the rules ---------- */

  const validIsrc = (value) => /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  function findIssues(track) {
    const issues = [];
    const add = (name, blocking, title, fix, risk = false) => issues.push({ field: name, blocking, title, fix, risk });
    const guest = track.artist.match(/\b(?:feat|ft)\.\s*(.+)$/i)?.[1];
    if (!track.title) add('title', true, 'Title missing', 'Enter the song title.');
    if (!track.artist) add('artist', true, 'Artist missing', 'Enter the main artist.');
    else if (guest) add('artist', false, 'Guest artist in the wrong place', `Move “feat. ${guest}” from the artist to the title.`);
    if (!track.isrc) add('isrc', true, 'Recording code missing', 'Without it, streams can’t be matched to this song.');
    else if (!validIsrc(track.isrc)) add('isrc', true, 'Recording code is the wrong length', 'It needs 12 characters, such as QZ-ES1-26-00001.');
    if (!track.composer) add('composer', true, 'Songwriter missing', 'Enter who wrote the song, so their royalties can be collected.', true);
    if (!track.publisher) add('publisher', false, 'Publisher missing', 'If you publish your own music, enter your own name.', true);
    return issues;
  }
  const perPlatform = (streams) => Object.keys(RATES).map((name) => ({ name, streams: Math.round(streams * SHARE[name]), amount: Math.round(streams * SHARE[name] * RATES[name] * 100) / 100 }));
  const estimate = (streams) => perPlatform(streams).reduce((sum, row) => sum + row.amount, 0);
  const lossOf = (track) => (findIssues(track).some((issue) => issue.risk) ? estimate(track.streams) : 0);
  const atRisk = (r) => r.songs.reduce((sum, track) => sum + lossOf(track), 0);
  const blocking = (r) => r.songs.reduce((sum, track) => sum + findIssues(track).filter((issue) => issue.blocking).length, 0);
  const problems = (r) => r.songs.flatMap((track, i) => findIssues(track).map((issue) => ({ ...issue, song: i })));

  // A value the data itself supports. Without one, the visitor has to ask the artist.
  function suggestion(track, name) {
    const main = track.artist.replace(/\s*\b(feat|ft)\..*$/i, '').trim();
    if (name === 'composer' && DATABASE[track.title.replace(/ \(feat\..*$/, '')]) return { value: DATABASE[track.title.replace(/ \(feat\..*$/, '')], from: 'Found in a public music database' };
    if (name === 'composer') return { none: 'No record in the music database. That doesn’t prove it’s unregistered, so ask the artist.' };
    if (name === 'publisher') return { value: main, from: 'She publishes her other songs herself' };
    if (name === 'artist') return { value: main, title: `${track.title} (feat. ${track.artist.match(/\b(?:feat|ft)\.\s*(.+)$/i)?.[1]})`, from: 'Moves the guest to the title' };
    if (name === 'isrc') {
      const near = release.songs.find((x) => validIsrc(x.isrc));
      return near ? { value: near.isrc.replace(/\d{5}$/, String(Number(near.isrc.slice(-5)) - release.songs.indexOf(near) + release.songs.indexOf(track)).padStart(5, '0')), from: 'Next to the other codes on this release. Check it with your distributor' } : null;
    }
    return null;
  }

  /* ---------- drawing ---------- */

  const key = (node, name) => { node.dataset.key = name; return node; };
  function update(focus, message) {
    render();
    if (focus) document.querySelector(`#mc [data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) say(message);
  }

  // Covers are drawn: a sun, a horizon and waves, in each release's three colors.
  function cover([sun, sky, sea], className) {
    const wave = (y, o) => svg('path', { d: `M0 ${y}q12.500-7 25 0t25 0 25 0 25 0V100H0z`.replace('12.500', '12.5'), fill: sea, opacity: o });
    return svg('svg', { viewBox: '0 0 100 100', class: className, 'aria-hidden': 'true' }, svg('rect', { width: 100, height: 100, fill: sky }), svg('circle', { cx: 62, cy: 44, r: 23, fill: sun }), wave(56, '.35'), wave(66, '.6'), wave(77, '1'));
  }

  function nextProblem() {
    const next = problems(release).sort((a, b) => b.blocking - a.blocking || b.risk - a.risk || a.song - b.song)[0];
    if (next) { current = next.song; field = next.field; }
    return next;
  }

  function fix(track, name, value, title) {
    track[name] = value;
    if (title) track.title = title;
    const line = `${LABELS[name]} saved for ${track.title}. `;
    const next = nextProblem();
    update(next ? 'use' : 'download', `${line}${next ? `${money(atRisk(release), true)} still at risk. Next: ${next.title}.` : `${release.name} is ready to release.`}`);
    if (next && !document.querySelector('#mc [data-key="use"]')) document.querySelector('#mc-value')?.focus({ preventScroll: true });
  }

  function cell(track, i, name) {
    const issue = findIssues(track).find((x) => x.field === name);
    const b = key(button('', () => { current = i; field = name; update(`c-${i}-${name}`, `${track.title}, ${LABELS[name]}. ${issue ? issue.title : track[name]}`); reveal('#mc .mc-edit'); }, `mc-cell${issue ? (issue.blocking ? ' block' : ' soft') : ''}`), `c-${i}-${name}`);
    if (issue) b.append(el('i'), el('span', 'mc-short', issue.title), el('span', 'mc-long', track[name] ? { isrc: 'Wrong length', artist: 'Guest artist' }[name] || track[name] : 'Missing')); else b.append(icon('check'));
    b.setAttribute('aria-label', `${track.title}, ${LABELS[name]}: ${issue ? issue.title : track[name]}`);
    b.setAttribute('aria-pressed', String(i === current && name === field));
    return b;
  }

  function table() {
    const grid = h('div', 'mc-table', h('div', 'mc-row mc-names', el('span', '', 'Song'), ...COLUMNS.map((name) => el('span', '', { artist: 'Artist', isrc: 'Code' }[name] || LABELS[name])), el('span', 'right', 'At risk')));
    release.songs.forEach((track, i) => {
      const loss = lossOf(track);
      grid.append(h('div', `mc-row${i === current ? ' on' : ''}`, h('p', 'mc-song', el('span', '', String(i + 1)), el('strong', '', track.title || 'Untitled')), ...COLUMNS.map((name) => cell(track, i, name)), el('b', loss ? 'right' : 'right none', loss ? money(loss, true) : '$0')));
    });
    return grid;
  }

  function editor() {
    const track = release.songs[current];
    const issue = findIssues(track).find((x) => x.field === field);
    const open = problems(release);
    if (!open.length && !issue) {
      const get = key(button('', download), 'download');
      get.append(icon('download'), 'Download for the distributor');
      return h('section', 'tile-in mc-edit done', h('i', 'mc-tick', icon('check')), el('h3', '', `${release.name} is ready`), el('p', 'calm', `All ${release.songs.length} songs have what they need to be paid.`), get);
    }
    const input = el('input');
    Object.assign(input, { value: track[field], autocomplete: 'off', id: 'mc-value', maxLength: 60 });
    const label = el('label', '', LABELS[field]);
    label.htmlFor = 'mc-value';
    const save = el('button', 'btn quiet', 'Save');
    save.type = 'submit';
    const form = h('form', '', label, h('div', 'ask-line', input, save));
    form.addEventListener('submit', (event) => { event.preventDefault(); if (input.value.trim() || issue) fix(track, field, input.value.trim()); });
    const hint = issue ? suggestion(track, field) : null;
    let found = null;
    if (hint?.value) {
      const use = key(button('Use it', () => fix(track, field, hint.value, hint.title)), 'use');
      found = h('div', 'mc-found', h('p', '', el('span', 'calm', hint.from), el('strong', '', hint.title ? `${hint.value}, “${hint.title}”` : hint.value)), use);
    } else if (hint?.none) found = h('div', 'mc-found none', el('p', '', hint.none));
    return h('section', 'tile-in mc-edit', el('p', 'calm', track.title), el('h3', '', issue ? issue.title : LABELS[field]), el('p', '', issue ? issue.fix : 'Nothing to fix here.'), found, form);
  }

  function royalties() {
    const track = release.songs[current];
    const loss = lossOf(track);
    const out = el('output', '', '');
    const range = el('input');
    Object.assign(range, { type: 'range', min: 10000, max: 1000000, step: 10000, value: track.streams, id: 'mc-streams' });
    const label = h('label', '', LABELS.streams, out);
    label.htmlFor = 'mc-streams';
    const rows = h('ul', 'mc-platforms');
    const fill = () => {
      const parts = perPlatform(track.streams);
      out.textContent = track.streams.toLocaleString('en-CA');
      const most = Math.max(...parts.map((row) => row.amount));
      rows.replaceChildren(...parts.map((row) => { const bar = el('i'); bar.style.width = `${(row.amount / most) * 100}%`; return h('li', '', el('span', '', row.name), h('span', 'track-bar', bar), el('b', '', money(row.amount, true))); }));
    };
    range.addEventListener('input', () => { track.streams = Number(range.value); fill(); header(); const b = document.querySelector('.mc-row.on > b'); const now = lossOf(track); b.textContent = now ? money(now, true) : '$0'; });
    range.addEventListener('change', () => say(`${track.streams.toLocaleString('en-CA')} streams. ${money(estimate(track.streams), true)} in songwriting royalties.`));
    fill();
    return h('section', `tile-in mc-royalty${loss ? ' risk' : ''}`, el('h3', '', loss ? `What “${track.title}” could lose` : `What “${track.title}” can collect`), rows, label, range);
  }

  function header() {
    const total = atRisk(release);
    const stuck = blocking(release);
    const bar = h('div', 'mc-bar', ...release.songs.map((track) => { const loss = lossOf(track); const part = el('i', loss ? 'loss' : ''); part.style.flexGrow = Math.max(1, estimate(track.streams)); return part; }));
    bar.setAttribute('aria-hidden', 'true');
    $('mc-head').replaceChildren(cover(release.art, 'mc-cover'), h('div', 'mc-title', el('p', 'calm', `${release.kind} by Nadia Okoro`), el('h2', '', release.name), el('p', 'calm', release.out === 'Out now' ? release.out : `Out ${release.out}`)),
      h('div', 'mc-risk', el('p', 'calm', total ? 'Royalties at risk' : stuck ? 'No money at risk' : 'Nothing at risk'), el('p', `mc-money${total ? '' : ' safe'}`, money(total, total > 0)), bar, el('p', 'calm', stuck ? `${count(stuck, 'field')} to fix before release` : release.out === 'Out now' ? 'Every song can be paid' : 'Ready to release')));
  }

  // A spreadsheet can run a cell that starts with one of these, so it is stored as plain text.
  const safe = (value) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)).replaceAll('"', '""')}"`;
  function download() {
    const lines = [FIELDS.join(','), ...release.songs.map((track) => FIELDS.map((name) => safe(track[name])).join(','))];
    const link = el('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    link.download = `${release.name.toLowerCase().replaceAll(' ', '-')}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    say('The release was downloaded as a spreadsheet.');
  }

  function render() {
    $('mc-list').replaceChildren(...RELEASES.map((r) => {
      const b = key(button('', () => { release = r; current = 0; field = 'composer'; nextProblem(); update(`r-${r.name}`, `${r.name}. ${atRisk(r) ? `${money(atRisk(r), true)} at risk` : 'Nothing at risk'}`); }, ''), `r-${r.name}`);
      const left = blocking(r);
      b.append(cover(r.art, 'mc-thumb'), h('span', '', el('strong', '', r.name), el('small', left ? 'block' : '', left ? `${left} to fix` : 'Ready')));
      if (r === release) b.setAttribute('aria-current', 'true');
      return h('li', '', b);
    }));
    header();
    const empty = release.songs.filter((track) => !track.publisher).length;
    const all = key(button(`Fill the publisher on ${count(empty, 'song')}`, () => {
      release.songs.forEach((track) => { if (!track.publisher) track.publisher = track.artist.replace(/\s*\b(feat|ft)\..*$/i, '').trim(); });
      nextProblem();
      update('use', `Publisher filled on ${count(empty, 'song')}. ${money(atRisk(release), true)} still at risk.`);
    }, 'btn quiet'), 'fill');
    $('mc-body').replaceChildren(h('section', 'tile-in mc-main', h('div', 'row-top', el('h3', '', count(release.songs.length, 'song')), empty > 1 ? all : null), table()), h('div', 'mc-side', editor(), royalties()));
  }

  nextProblem();
  render();
})();
