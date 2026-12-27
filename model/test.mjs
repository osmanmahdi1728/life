// Scores the trained model on messages it has never seen: node model/test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { TESTS } from './tests.mjs';

const load = (name, value) => vm.runInThisContext(`${fs.readFileSync(new URL(`../js/${name}.js`, import.meta.url), 'utf8')};${value}`);
const Reader = load('reader', 'Reader');
const words = Reader.lexicon(load('reader-words', 'READER_WORDS'));
const model = load('reader-model', 'READER_MODEL');
const tests = Object.entries(TESTS).flatMap(([topic, text]) => text.split('\n').map((line) => [topic, line]));
const results = tests.map(([topic, text]) => ({ topic, text, ...{ read: Reader.read(model, words, text) } }));
const wrong = (list) => list.filter((r) => r.read.topic !== r.topic);
console.log('right', results.length - wrong(results).length, 'of', results.length);
model.topics.forEach((t) => { const mine = results.filter((r) => r.topic === t); console.log(' ', t, mine.length - wrong(mine).length, 'of', mine.length); });
[.5, .6, .7, .8, .9].forEach((bar) => { const alone = results.filter((r) => r.read.sure >= bar); console.log('sure', bar, 'alone', alone.length, 'wrong', wrong(alone).length); });
if (process.argv.includes('--wrong')) wrong(results).forEach((r) => console.log(r.topic, '>', r.read.topic, r.read.sure.toFixed(2), r.text));
fs.writeFileSync(new URL('../js/reader-tests.js', import.meta.url), `// Written by model/test.mjs from model/tests.mjs.\nconst READER_TESTS = ${JSON.stringify(tests)};\n`);
