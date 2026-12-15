import { readFile, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { readPackage } from './anki.mjs';

const [prototypePath, deckPath, weekPath] = process.argv.slice(2);
if (!weekPath) throw new Error('Pass the offline HTML, the German A1 package and the Week 1 TSV.');
const html = await readFile(prototypePath, 'utf8');
// Evaluate only the known prototype data and sentence helpers from the supplied file.
const start = html.indexOf('const deck = [[');
const end = html.indexOf('function displayCard(');
if (start < 0 || end < start) throw new Error('The prototype data format is unrecognized.');
const pairs = runInNewContext(html.slice(start, end) + `
  deck.map(([id, section, front, back, detail, source, tag]) => {
    const card = { id, section, front, back, detail, source, tag };
    const word = vocab(card);
    let example;
    try { example = examples(card); } catch {}
    return { id, section, front, back, word, example };
  })
`, {}, { timeout: 1000 });
const key = (section, front, back) => [section, front, back].join('\u001f').normalize('NFC');
const index = new Map(pairs.map(card => [key(card.section, card.front, card.back), card]));
const { cards } = await readPackage(deckPath);
const seed = cards.map(card => {
  const match = index.get(key(card.section, card.front, card.back));
  if (match?.example?.en.includes('undefined') || match?.example?.de.includes('undefined')) delete match.example;
  return { ...card, id: card.guid, legacy: match?.id, word: match?.word, example: match?.example };
});
const week = (await readFile(weekPath, 'utf8')).replace(/^\ufeff/, '').trim().split(/\r?\n/).map(line => {
  const [en, de, sound, deSentence, enSentence, tags] = line.split('\t');
  return { en, de, sound, deSentence, enSentence, day: Number(tags?.match(/Day(\d+)/)?.[1]) || 1 };
}).filter(card => card.de && card.en);
await writeFile(new URL('../docs/content.js', import.meta.url), `// Study material from the supplied German A1 exports and prototype.\nglobalThis.DD_CONTENT = ${JSON.stringify({ cards: seed, week })};\n`);
console.log(`Prepared ${seed.length} cards, ${seed.filter(card => card.example).length} card examples, and ${week.length} Week 1 notes.`);
