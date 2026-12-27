// MetaCheck: a browser version of the real app's rules (validator/rules.py) and estimate (validator/royalty.py).
(() => {
  const { $, el, money } = Kit;
  const form = $('track');
  const RATES = { Spotify: 0.000393, 'Apple Music': 0.000456, Audiomack: 0.00012 };
  const SHARE = { Spotify: 0.45, 'Apple Music': 0.25, Audiomack: 0.3 };

  const FIELDS = ['title', 'artist', 'isrc', 'composer', 'publisher', 'streams'];
  // An invented album. The first song is the one the page opens with.
  const album = [
    ['Harbour Lights', 'Nadia Okoro feat. Teo', 'QZ-ES1-26-0001', '', '', '340000'],
    ['Slow Tide', 'Nadia Okoro', 'QZ-ES1-26-00002', 'Nadia Okoro', '', '120000'],
    ['Paper Boats', 'Nadia Okoro', 'QZ-ES1-26-00003', 'Nadia Okoro', 'Nadia Okoro', '90000'],
    ['Kite Weather', 'Nadia Okoro', 'QZ-ES1-26-00004', '', '', '210000'],
    ['Last Ferry', 'Nadia Okoro', '', 'Nadia Okoro, Teo Blanc', 'Nadia Okoro', '60000'],
  ].map((values) => Object.fromEntries(FIELDS.map((field, i) => [field, values[i]])));
  let current = 0;

  const validIsrc = (value) => /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(value.toUpperCase().replace(/[^A-Z0-9]/g, ''));

  function findIssues(track) {
    const issues = [];
    const add = (field, blocking, title, fix, risk = false) => issues.push({ field, blocking, title, fix, risk });
    if (!track.title) add('title', true, 'Title missing', 'Enter the song title.');
    if (!track.artist) add('artist', true, 'Artist missing', 'Enter the main artist.');
    else if (/\b(feat|ft)\./i.test(track.artist)) add('artist', false, 'Guest artist in the wrong place', 'Move "feat. Teo" from the artist to the title.');
    if (!track.isrc) add('isrc', true, 'Recording code missing', 'Without it, streams can’t be matched to this song.');
    else if (!validIsrc(track.isrc)) add('isrc', true, 'Recording code is the wrong length', 'It needs 12 characters, such as QZ-ES1-26-00001.');
    if (!track.composer) add('composer', true, 'Songwriter missing', 'Enter who wrote the song, so their royalties can be collected.', true);
    if (!track.publisher) add('publisher', false, 'Publisher missing', 'If you publish your own music, enter your own name.', true);
    return issues;
  }

  const perPlatform = (streams) => Object.keys(RATES)
    .map((name) => ({ name, streams: Math.round(streams * SHARE[name]), amount: Math.round(streams * SHARE[name] * RATES[name] * 100) / 100 }));
  const estimate = (streams) => perPlatform(streams).reduce((sum, row) => sum + row.amount, 0);
  const lossOf = (track) => (findIssues(track).some((issue) => issue.risk) ? estimate(Number(track.streams)) : 0);

  function renderAlbum() {
    const losses = album.map(lossOf);
    const sum = losses.reduce((a, b) => a + b, 0);
    const songs = losses.filter(Boolean).length;
    const blocked = album.filter((track) => findIssues(track).some((issue) => issue.blocking)).length;
    $('album-line').textContent = songs
      ? `${songs} of ${album.length} songs put ${money(sum, true)} at risk`
      : blocked ? `No money at risk. ${blocked} ${blocked === 1 ? 'song still needs' : 'songs still need'} a fix.` : 'All five songs are ready to release';
    $('songs').replaceChildren(...album.map((track, i) => {
      const issues = findIssues(track);
      const blocking = issues.filter((issue) => issue.blocking).length;
      const b = Kit.button('', () => { load(i); $('songs').querySelectorAll('button')[i].focus({ preventScroll: true }); }, 'song');
      b.setAttribute('aria-pressed', String(i === current));
      b.append(el('strong', '', track.title || 'Untitled'), el('span', blocking ? 'bad-text' : '', blocking ? `${blocking} to fix` : issues.length ? 'Can be better' : 'Ready'), el('b', '', losses[i] ? money(losses[i], true) : '$0'));
      const li = el('li');
      li.append(b);
      return li;
    }));
    const empty = album.filter((track) => !track.publisher).length;
    $('fill').hidden = !empty;
    $('fill').textContent = `Fill the publisher on ${empty} ${empty === 1 ? 'song' : 'songs'}`;
  }

  function load(i) {
    current = i;
    FIELDS.forEach((field) => { form.elements[field].value = album[i][field]; });
    render();
  }

  // A spreadsheet can run a cell that starts with one of these, so it is stored as plain text.
  const cell = (value) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

  function download() {
    const lines = [FIELDS.join(','), ...album.map((track) => FIELDS.map((field) => cell(track[field])).join(','))];
    const link = el('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
    link.download = 'album-checked.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    Kit.say('The album was downloaded as a spreadsheet.');
  }

  function render() {
    const track = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    album[current] = track;
    const issues = findIssues(track);
    const streams = Number(track.streams);
    const blocking = issues.filter((issue) => issue.blocking).length;
    const atRisk = issues.some((issue) => issue.risk);

    $('streams-out').textContent = streams.toLocaleString('en-CA');
    $('verdict').className = `pill ${blocking ? 'bad' : 'done'}`;
    $('verdict').textContent = blocking ? `Not ready: ${blocking} to fix` : 'Ready to release';
    $('money').textContent = money(atRisk ? estimate(streams) : 0, atRisk);
    $('money-note').textContent = atRisk
      ? 'in songwriting royalties could go uncollected at this number of streams'
      : 'at risk. The songwriting royalties can be collected.';

    $('platforms').hidden = !atRisk;
    $('platforms').replaceChildren(...perPlatform(streams).map((row) => {
      const line = el('div');
      line.append(el('dt', '', row.name), el('dd', '', `${row.streams.toLocaleString('en-CA')} streams`), el('dd', '', money(row.amount, true)));
      return line;
    }));
    renderAlbum();

    $('issues').replaceChildren(...issues.map((issue) => {
      const li = el('li', issue.blocking ? 'blocking' : '');
      const text = el('div');
      text.append(el('strong', '', issue.title), el('p', '', issue.fix));
      const go = Kit.button('Go to field', () => form.elements[issue.field].focus(), 'btn quiet');
      go.setAttribute('aria-label', `Go to field: ${issue.title}`);
      li.append(text, go);
      return li;
    }));
  }

  form.addEventListener('input', render);
  form.addEventListener('submit', (event) => event.preventDefault());
  // Announce the result once a field is finished, not on every key.
  form.addEventListener('change', () => Kit.say(`${$('verdict').textContent}. ${$('money').textContent} ${$('money-note').textContent}`));
  $('fill').addEventListener('click', () => {
    const count = album.filter((track) => !track.publisher).length;
    // The main artist without the guest, as someone who publishes their own music would enter it.
    album.forEach((track) => { if (!track.publisher) track.publisher = track.artist.replace(/\s*\b(feat|ft)\..*$/i, '').trim(); });
    load(current);
    Kit.say(`Publisher filled on ${count} songs. ${$('album-line').textContent}`);
    $('download').focus({ preventScroll: true });
  });
  $('download').addEventListener('click', download);
  // Browsers can restore typed values on reload, so start from the album.
  load(0);
})();
