// Trains the message reader. No packages needed: node model/train.mjs, then node model/test.mjs
// Settings are chosen by five-fold validation on the training messages. This file never opens the test messages.
import fs from 'node:fs';
import vm from 'node:vm';
import { EXAMPLES, FILL, OPENERS, CLOSERS } from './examples.mjs';
import { PRACTICE } from './practice.mjs';

const here = new URL('.', import.meta.url);
const Reader = vm.runInThisContext(`${fs.readFileSync(new URL('../js/reader.js', here), 'utf8')};Reader`);
const { WIDTHS, pairs, rows, softmax, hits, score } = Reader;
const read = (model, text) => Reader.read(model, words, text);
const EACH = 32;
const HITS = WIDTHS.length * EACH;
const NETS = 4; // trained apart, then joined into one
const topics = Object.keys(EXAMPLES);
const lines = (set) => Object.entries(set).flatMap(([topic, text]) => text.split('\n').map((t) => ({ topic, text: t })));

let seed = 11;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (list) => list[Math.floor(random() * list.length)];
const fill = (text) => text.replace(/\{(\w)\}/g, (_, k) => pick(FILL[k]));
function typo(text) {
  const k = 1 + Math.floor(random() * (text.length - 2));
  const r = random();
  if (r < .4) return text.slice(0, k) + text.slice(k + 1);
  if (r < .7) return text.slice(0, k) + text[k + 1] + text[k] + text.slice(k + 2);
  return text.slice(0, k) + text[k] + text.slice(k);
}
// The same message as different people would send it.
function vary(text) {
  let out = fill(text);
  if (random() < .3) out = pick(OPENERS) + out;
  if (random() < .3) out += fill(pick(CLOSERS));
  if (random() < .25) out = typo(out);
  if (random() < .2) { const words = out.split(' '); if (words.length > 5) { words.splice(Math.floor(random() * words.length), 1); out = words.join(' '); } }
  return out;
}

const words = Reader.lexicon(vm.runInThisContext(`${fs.readFileSync(new URL('../js/reader-words.js', here), 'utf8')};READER_WORDS`));

function train(examples, { rounds, rate, drop, decay }) {
  const { dim } = words; const size = HITS + dim;
  const start = (n, by) => Float64Array.from({ length: n }, () => (random() - .5) * by);
  const model = { topics, dim, each: EACH, filters: WIDTHS.map((w) => start(EACH * w * dim, .5)), shift: new Float64Array(HITS), weights: start(topics.length * size, .1), bias: new Float64Array(topics.length), heat: 1 };
  const total = rounds * examples.length;
  for (let n = 0; n < total; n += 1) {
    const { topic, text } = pick(examples);
    const matrix = rows(words, vary(text)).map((row) => (row && random() < .08 ? null : row));
    const { out, where } = hits(model, matrix);
    const keep = out.map(() => (random() < drop ? 0 : 1 / (1 - drop)));
    const fed = out.map((v, k) => v * keep[k]);
    const p = softmax(score(model, fed));
    const step = rate * (1 - n / total);
    const back = new Float64Array(HITS);
    topics.forEach((t, c) => {
      const g = p[c] - (t === topic ? .95 : .05 / (topics.length - 1));
      model.bias[c] -= step * g;
      for (let k = 0; k < size; k += 1) { const at = c * size + k; if (k < HITS) back[k] += g * model.weights[at]; model.weights[at] -= step * (g * fed[k] + decay * model.weights[at]); }
    });
    for (let k = 0; k < HITS; k += 1) {
      if (!out[k] || !keep[k]) continue;
      const w = Math.floor(k / EACH); const width = WIDTHS[w]; const F = model.filters[w]; const g = back[k] * keep[k] * step;
      model.shift[k] -= g;
      for (let j = 0; j < width; j += 1) { const row = matrix[where[k] + j]; const o = ((k % EACH) * width + j) * dim; if (row) for (let d = 0; d < dim; d += 1) F[o + d] -= g * row[d]; }
    }
  }
  return model;
}
// Several networks side by side are one wider network whose last layer takes the average.
function join(nets) {
  const { dim } = nets[0]; const wide = HITS * nets.length + dim; const each = EACH * nets.length;
  const weights = new Float64Array(topics.length * wide); const shift = new Float64Array(HITS * nets.length);
  nets.forEach((net, n) => {
    WIDTHS.forEach((_, w) => { for (let f = 0; f < EACH; f += 1) { const to = w * each + n * EACH + f; shift[to] = net.shift[w * EACH + f]; topics.forEach((__, t) => { weights[t * wide + to] = net.weights[t * (HITS + dim) + w * EACH + f] / nets.length; }); } });
    topics.forEach((_, t) => { for (let d = 0; d < dim; d += 1) weights[t * wide + HITS * nets.length + d] += net.weights[t * (HITS + dim) + HITS + d] / nets.length; });
  });
  return { topics, dim, each, filters: WIDTHS.map((_, w) => Float64Array.from(nets.flatMap((net) => [...net.filters[w]]))), shift, weights, bias: topics.map((_, t) => nets.reduce((s, net) => s + net.bias[t], 0) / nets.length), heat: 1 };
}
// Words and pairs that show up more under one topic than under the others.
function count(examples) {
  const seen = new Map(); const sums = topics.map(() => 0);
  examples.forEach((e) => new Set(pairs(fill(e.text))).forEach((p) => { if (!seen.has(p)) seen.set(p, topics.map(() => 0)); seen.get(p)[topics.indexOf(e.topic)] += 1; sums[topics.indexOf(e.topic)] += 1; }));
  const votes = {};
  seen.forEach((n, p) => { if (n.reduce((a, b) => a + b, 0) < 2) return; const logs = n.map((c, t) => Math.log((c + .3) / (sums[t] + 300))); const mid = logs.reduce((a, b) => a + b, 0) / logs.length; votes[p] = logs.map((l) => Number((l - mid).toFixed(2))); });
  return votes;
}
const build = (examples, options) => ({ ...join(Array.from({ length: NETS }, () => train(examples, options))), votes: count(examples), trust: 0 });
const right = (model, set) => set.filter((e) => read(model, e.text).topic === e.topic).length / set.length;
const loss = (model, set) => set.reduce((s, e) => s - Math.log(Math.max(1e-9, read(model, e.text).shares[topics.indexOf(e.topic)])), 0) / set.length;

const all = [...lines(EXAMPLES), ...lines(PRACTICE)];
const folds = 5;
function validate(options) {
  const parts = [];
  for (let f = 0; f < folds; f += 1) parts.push({ model: build(all.filter((_, i) => i % folds !== f), options), held: all.filter((_, i) => i % folds === f).map((e) => ({ ...e, text: fill(e.text) })) });
  // How much to trust the word counts, and one number that makes "80% sure" mean about 80%.
  const settings = [0, .2, .35, .5, .75, 1].flatMap((trust) => [.6, .8, 1, 1.2, 1.5, 1.8, 2.2].map((heat) => ({ trust, heat })));
  const found = settings.map((x) => ({ ...x, loss: parts.reduce((s, p) => s + loss({ ...p.model, ...x }, p.held), 0) / folds })).sort((a, b) => a.loss - b.loss)[0];
  parts.forEach((p) => Object.assign(p.model, { trust: found.trust, heat: found.heat }));
  if (process.argv.includes('--errors')) parts.forEach((p) => p.held.forEach((e) => { const r = read(p.model, e.text); if (r.topic !== e.topic) console.log(`${e.topic} > ${r.topic} ${r.sure.toFixed(2)} ${e.text}`); }));
  const held = parts.flatMap((p) => p.held.map((e) => ({ ...e, r: read(p.model, e.text) })));
  const bars = [.6, .7, .8].map((bar) => { const alone = held.filter((e) => e.r.sure >= bar); return `${bar}: ${(alone.length / held.length).toFixed(2)} alone, ${(alone.filter((e) => e.r.topic !== e.topic).length / alone.length).toFixed(3)} wrong`; });
  return { score: parts.reduce((s, p) => s + right(p.model, p.held), 0) / folds, ...found, bars };
}
const grid = [{ rounds: 60, rate: .05, drop: .5, decay: 2e-5 }, { rounds: 120, rate: .05, drop: .6, decay: 5e-5 }];
if (process.argv.includes('--errors')) { validate(grid.at(-1)); process.exit(); }
const tried = grid.map((options) => ({ options, ...validate(options) }));
tried.forEach((t) => console.log(JSON.stringify(t)));
const best = [...tried].sort((a, b) => b.score - a.score)[0];
if (process.argv.includes('--validate')) process.exit();

const model = build(all, best.options);
const round = (list) => Array.from(list, (n) => Number(n.toFixed(3)));
const file = { topics, dim: model.dim, each: model.each, heat: best.heat, trust: best.trust, votes: model.votes, validation: Number(best.score.toFixed(3)), examples: all.length, filters: model.filters.map(round), shift: round(model.shift), weights: round(model.weights), bias: round(model.bias) };
fs.writeFileSync(new URL('../js/reader-model.js', here), `// Written by model/train.mjs. Do not edit by hand.\nconst READER_MODEL = ${JSON.stringify(file)};\n`);
