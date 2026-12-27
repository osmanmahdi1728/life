// Makes the small word table: node model/words.mjs path/to/wink-embeddings-sg-100d.json
// The vectors are GloVe (public domain, Stanford). This keeps common words and squeezes 100 numbers into 40.
import fs from 'node:fs';
import { EXAMPLES, FILL } from './examples.mjs';
import { PRACTICE } from './practice.mjs';

const COUNT = 9000;
const DIM = 40;
const source = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const ours = new Set(JSON.stringify([EXAMPLES, FILL, PRACTICE]).toLowerCase().match(/[a-z]+/g));
const words = source.words.filter((w) => /^[a-z]+$/.test(w));
const kept = [...words.slice(0, COUNT), ...words.slice(COUNT).filter((w) => ours.has(w))];
const rows = kept.map((w) => source.vectors[w].slice(0, 100));
const mean = Array.from({ length: 100 }, (_, d) => rows.reduce((s, r) => s + r[d], 0) / rows.length);
const flat = rows.map((r) => r.map((n, d) => n - mean[d]));
// The 40 directions that keep the most difference between words, found one at a time.
const cov = Array.from({ length: 100 }, (_, a) => Array.from({ length: 100 }, (_, b) => flat.reduce((s, r) => s + r[a] * r[b], 0) / flat.length));
const axes = [];
for (let k = 0; k < DIM; k += 1) {
  let v = Array.from({ length: 100 }, (_, d) => Math.sin(d * 7.3 + k + 1));
  for (let i = 0; i < 300; i += 1) {
    const next = cov.map((row) => row.reduce((s, n, d) => s + n * v[d], 0));
    const size = Math.hypot(...next); v = next.map((n) => n / size);
  }
  const power = cov.reduce((s, row, a) => s + v[a] * row.reduce((t, n, b) => t + n * v[b], 0), 0);
  cov.forEach((row, a) => row.forEach((_, b) => { row[b] -= power * v[a] * v[b]; }));
  axes.push(v);
}
const small = flat.map((r) => { const p = axes.map((a) => a.reduce((s, n, d) => s + n * r[d], 0)); const size = Math.hypot(...p) || 1; return p.map((n) => n / size); });
const bytes = Int8Array.from(small.flat(), (n) => Math.round(Math.max(-1, Math.min(1, n)) * 127));
fs.writeFileSync(new URL('../js/reader-words.js', import.meta.url), `// Written by model/words.mjs. GloVe word vectors (public domain), ${kept.length} words by ${DIM} numbers.\nconst READER_WORDS = ${JSON.stringify({ dim: DIM, words: kept.join(' '), table: Buffer.from(bytes.buffer).toString('base64') })};\n`);
console.log(kept.length, 'words');
