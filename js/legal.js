// The small check on the homepage: is this quote really in the contract, and is it complete?
// Two of Second Read's five checks, on one sentence. Everything stays in the page.
(() => {
  const box = document.getElementById('law-quote');
  const passage = document.getElementById('law-passage');
  const out = document.getElementById('law-out');
  const CLAUSE = passage.textContent.trim();
  const split = (text) => [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ word: m[0], key: m[0].toLowerCase(), at: m.index, end: m.index + m[0].length }));
  const real = split(CLAUSE);

  const TRICKS = {
    word: CLAUSE.replace('Agreement will', 'Agreement may'),
    place: CLAUSE.replace('California', 'New York'),
    cut: CLAUSE.slice(0, CLAUSE.indexOf(' without giving')) + '.',
    invent: 'Any dispute shall be settled by binding arbitration in London, and the losing party pays all costs.',
    back: CLAUSE,
  };

  /** Longest run of words both share, in order. Returns the matched positions on each side. */
  function align(a, b) {
    const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
      best[i][j] = a[i].key === b[j].key ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
    const left = new Set(), right = new Set();
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      if (a[i].key === b[j].key) { left.add(i++); right.add(j++); }
      else if (best[i + 1][j] >= best[i][j + 1]) i++;
      else j++;
    }
    return { left, right };
  }

  const say = (words) => `“${words.slice(0, 6).map((w) => w.word).join(' ')}${words.length > 6 ? '…' : ''}”`;

  function check(text) {
    const quote = split(text);
    if (quote.length < 4) return { ok: false, note: 'The quote is too short to check.', mark: [] };
    const { left, right } = align(quote, real);
    if (left.size < quote.length * .6) return { ok: false, note: 'This sentence isn’t in the contract.', mark: [] };
    const extra = quote.filter((_, i) => !left.has(i));
    const last = Math.max(...right), first = Math.min(...right);
    const skipped = real.filter((_, i) => i > first && i < last && !right.has(i));
    if (extra.length && skipped.length) return { ok: false, note: `The quote says ${say(extra)} where the contract says ${say(skipped)}.`, mark: skipped };
    if (extra.length) return { ok: false, note: `The quote adds ${say(extra)}.`, mark: [] };
    if (skipped.length) return { ok: false, note: `The quote leaves out ${say(skipped)}.`, mark: skipped };
    const rest = real.slice(last + 1);
    if (rest.length) return { ok: false, note: `The sentence goes on: ${say(rest)}.`, mark: rest };
    return { ok: true, note: 'The quote matches the contract, to the end of the sentence.', mark: [] };
  }

  function show() {
    const result = check(box.value);
    const parts = [];
    let at = 0;
    // Neighbouring words share one mark, spaces included.
    const spans = [];
    result.mark.forEach((w) => {
      const prev = spans.at(-1);
      if (prev && !/[\p{L}\p{N}]/u.test(CLAUSE.slice(prev.end, w.at))) prev.end = w.end;
      else spans.push({ at: w.at, end: w.end });
    });
    spans.forEach((s) => {
      const mark = document.createElement('mark');
      mark.textContent = CLAUSE.slice(s.at, s.end);
      parts.push(CLAUSE.slice(at, s.at), mark);
      at = s.end;
    });
    passage.replaceChildren(...parts, CLAUSE.slice(at));
    const verdict = document.createElement('strong');
    verdict.textContent = result.ok ? 'Cleared' : 'Needs a look';
    verdict.className = result.ok ? 'ok' : 'look';
    out.replaceChildren(verdict, ` ${result.note}`);
  }

  document.querySelectorAll('[data-trick]').forEach((button) => {
    button.addEventListener('click', () => { box.value = TRICKS[button.dataset.trick]; show(); });
  });
  box.addEventListener('input', show);
  box.value = TRICKS.word;
  show();
})();
