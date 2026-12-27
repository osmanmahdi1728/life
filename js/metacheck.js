// MetaCheck: a browser version of the real app's rules (validator/rules.py) and estimate (validator/royalty.py).
(() => {
  const { $, el, money } = Kit;
  const form = $('track');
  const RATES = { Spotify: 0.000393, 'Apple Music': 0.000456, Audiomack: 0.00012 };
  const SHARE = { Spotify: 0.45, 'Apple Music': 0.25, Audiomack: 0.3 };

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

  const estimate = (streams) => Object.keys(RATES)
    .reduce((sum, name) => sum + Math.round(streams * SHARE[name] * RATES[name] * 100) / 100, 0);

  function render() {
    const track = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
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
  render();
})();
