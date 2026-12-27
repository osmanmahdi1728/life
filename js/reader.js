// Reads a message and says what it is about. A small trained network: every word becomes 40 numbers,
// filters slide over the words looking for phrases, and the strongest hits decide between eight topics.
// A list of telling words and pairs of words, counted from the training messages, adds its own vote.
// It runs in the browser and sends nothing. model/train.mjs uses this same file, so training and reading agree.
const Reader = (() => {
  const WIDTHS = [1, 2, 3];

  function lexicon(file) {
    const raw = atob(file.table); const table = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) table[i] = ((raw.charCodeAt(i) << 24) >> 24) / 127;
    return { dim: file.dim, table, index: new Map(file.words.split(' ').map((w, i) => [w, i])) };
  }
  const SHORT = [[/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/n't\b/g, ' not'], [/\b(dont|didnt|doesnt|isnt|cant|wont)\b/g, (w) => `${w.slice(0, -2).replace(/n$/, '')} not`], [/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'], [/'s\b/g, ' '], [/\bu\b/g, 'you'], [/\bpls\b/g, 'please']];
  // An order number, an amount and any other number each become one word: which number it is says nothing about the topic.
  function tokens(text) {
    let out = text.toLowerCase().replace(/[’‘`]/g, "'").replace(/#?\bnl[- ]?\d+/g, ' shipment ').replace(/\$\s?\d[\d.,]*|\d[\d.,]*\s?\$/g, ' dollars ');
    SHORT.forEach(([find, put]) => { out = out.replace(find, put); });
    return out.replace(/\d+/g, ' number ').replace(/\?/g, ' question ').replace(/[^a-zà-ÿ]+/g, ' ').trim().split(' ').filter(Boolean);
  }
  // A word it doesn't know is tried with one letter changed, added, dropped or swapped.
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const fixed = new Map();
  function lookup(words, word) {
    if (words.index.has(word)) return words.index.get(word);
    if (word.length < 4) return -1;
    if (fixed.has(word)) return fixed.get(word);
    let best = Infinity;
    const attempt = (w) => { const i = words.index.get(w); if (i !== undefined && i < best) best = i; };
    for (let k = 0; k <= word.length; k += 1) {
      const [a, b] = [word.slice(0, k), word.slice(k)];
      if (b) attempt(a + b.slice(1));
      if (b.length > 1) attempt(a + b[1] + b[0] + b.slice(2));
      for (const c of LETTERS) { attempt(a + c + b); if (b) attempt(a + c + b.slice(1)); }
    }
    const found = best === Infinity ? -1 : best;
    fixed.set(word, found);
    return found;
  }
  // One row of numbers per word, with an empty row at each end so short messages still fit the widest filter.
  function rows(words, text) {
    const ids = [-1, ...tokens(text).slice(0, 60).map((w) => lookup(words, w)), -1, -1];
    return ids.map((id) => (id < 0 ? null : words.table.subarray(id * words.dim, (id + 1) * words.dim)));
  }
  function softmax(scores) {
    const top = Math.max(...scores);
    const e = Array.from(scores, (s) => Math.exp(s - top));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  }
  // model: { topics, dim, each (filters per width), filters: [per width], shift, weights, bias, votes, trust, heat }
  function hits(model, matrix) {
    const { dim, each: EACH } = model; const HITS = WIDTHS.length * EACH; const out = new Float64Array(HITS + dim); const where = new Int32Array(HITS);
    WIDTHS.forEach((width, w) => {
      const F = model.filters[w];
      for (let f = 0; f < EACH; f += 1) {
        const n = w * EACH + f; let best = -Infinity;
        for (let p = 0; p + width <= matrix.length; p += 1) {
          let s = model.shift[n];
          for (let j = 0; j < width; j += 1) { const row = matrix[p + j]; if (row) { const o = (f * width + j) * dim; for (let d = 0; d < dim; d += 1) s += F[o + d] * row[d]; } }
          if (s > best) { best = s; where[n] = p; }
        }
        out[n] = Math.max(0, best);
      }
    });
    // The average word as well, for the general subject.
    let known = 0;
    matrix.forEach((row) => { if (row) { known += 1; for (let d = 0; d < dim; d += 1) out[HITS + d] += row[d]; } });
    if (known) for (let d = 0; d < dim; d += 1) out[HITS + d] /= known;
    return { out, where };
  }
  function score(model, out) {
    const size = out.length;
    return model.topics.map((_, t) => { let s = model.bias[t]; for (let k = 0; k < size; k += 1) s += model.weights[t * size + k] * out[k]; return s; });
  }
  const pairs = (text) => { const list = tokens(text); return [...list, ...list.slice(1).map((w, i) => `${list[i]} ${w}`)]; };
  function votes(model, text) {
    const sum = model.topics.map(() => 0);
    if (model.votes) pairs(text).forEach((p) => { if (Object.hasOwn(model.votes, p)) model.votes[p].forEach((v, t) => { sum[t] += v * model.trust; }); });
    return sum;
  }
  const total = (model, out, extra) => score(model, out).map((s, t) => (s + extra[t]) / model.heat);
  function read(model, words, text) {
    const shares = softmax(total(model, hits(model, rows(words, text)).out, votes(model, text)));
    const best = shares.indexOf(Math.max(...shares));
    return { topic: model.topics[best], sure: shares[best], shares };
  }
  // Which words mattered: leave each one out and see how much less sure it gets.
  function reasons(model, words, text) {
    const whole = read(model, words, text); const t = model.topics.indexOf(whole.topic);
    const parts = text.split(/(\s+)/);
    return parts.map((word, i) => ({ word, pull: /[\p{L}\d]/u.test(word) ? whole.shares[t] - read(model, words, parts.filter((_, k) => k !== i).join('')).shares[t] : 0 }));
  }
  // Learns one corrected message: a few small steps on the last layer only. Returns a new model.
  function teach(model, words, text, topic, enough = .75) {
    const next = { ...model, weights: Float64Array.from(model.weights), bias: Float64Array.from(model.bias) };
    const { out } = hits(model, rows(words, text)); const extra = votes(model, text); const goal = model.topics.indexOf(topic); const size = out.length;
    for (let i = 0; i < 200; i += 1) {
      const p = softmax(total(next, out, extra));
      if (p[goal] > enough) break;
      next.topics.forEach((_, t) => { const g = p[t] - (t === goal ? 1 : 0); for (let k = 0; k < size; k += 1) next.weights[t * size + k] -= .02 * g * out[k]; });
    }
    return next;
  }
  return { WIDTHS, lexicon, rows, pairs, softmax, hits, score, read, reasons, teach };
})();
