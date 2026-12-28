const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const file = path.resolve(root, process.argv[2] || 'data/cards.json');
const errors = [];
let cards;

try {
  cards = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(cards)) throw new Error('The root value must be an array.');
} catch (error) {
  console.error(`Card data could not be read: ${error.message}`);
  process.exit(1);
}

const seen = new Set();
for (const [index, card] of cards.entries()) {
  const problems = [];
  const id = card && card.id;
  if (!id) problems.push('missing id');
  if (id && seen.has(id)) problems.push('duplicate id');
  if (id) seen.add(id);
  if (!card || !String(card.title || '').trim()) problems.push('empty title');
  if (!card || !Array.isArray(card.criteria) || card.criteria.length !== 10) {
    problems.push(`expected 10 criteria, found ${card && Array.isArray(card.criteria) ? card.criteria.length : 0}`);
  } else if (card.criteria.some(item => !String(item || '').trim())) {
    problems.push('one or more criteria are empty');
  }
  if (!card || !Number.isFinite(Number(card.timer)) || Number(card.timer) < 1) problems.push('invalid timer value');
  if (!card || !String(card.image || '').trim()) {
    problems.push('missing image path');
  } else {
    const imagePath = path.resolve(root, card.image);
    if (!fs.existsSync(imagePath)) problems.push('image file not found');
    const expected = `${id}.webp`;
    if (path.basename(card.image) !== expected) problems.push(`image filename should be ${expected}`);
  }
  if (problems.length) {
    errors.push(`${id || `Card ${index + 1}`}: ${problems.join('; ')}`);
    console.log(`FAIL ${errors.at(-1)}`);
  } else {
    console.log(`PASS ${id}`);
  }
}

if (errors.length) {
  console.error(`\n${errors.length} card(s) failed validation.`);
  process.exit(1);
}
console.log(`\nAll ${cards.length} cards passed validation.`);
