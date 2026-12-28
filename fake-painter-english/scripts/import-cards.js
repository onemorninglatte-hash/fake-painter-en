const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const batchFile = path.resolve(root, process.argv[2] || 'data/cards_batch.json');
const cardsFile = path.resolve(root, 'data/cards.json');
const cardsJsFile = path.resolve(root, 'data/cards.js');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

if (!fs.existsSync(batchFile)) {
  console.error(`Batch file not found: ${path.relative(root, batchFile)}`);
  process.exit(1);
}

let batch;
try {
  batch = readJson(batchFile);
} catch (error) {
  console.error(`Unable to read batch JSON: ${error.message}`);
  process.exit(1);
}
if (!Array.isArray(batch) || batch.length === 0) {
  console.error('The batch file must contain a non-empty array.');
  process.exit(1);
}

const validation = spawnSync(
  process.execPath,
  [path.join(__dirname, 'validate-cards.js'), path.relative(root, batchFile)],
  { cwd: root, encoding: 'utf8' }
);
process.stdout.write(validation.stdout || '');
process.stderr.write(validation.stderr || '');
if (validation.status !== 0) {
  console.error('Validation failed. The main card deck was not changed.');
  process.exit(validation.status || 1);
}

const cards = readJson(cardsFile);
const existing = new Set(cards.map(card => card.id));
const duplicates = batch.filter(card => existing.has(card.id));
const added = batch.filter(card => !existing.has(card.id));
const updatedCards = [...cards, ...added];

if (duplicates.length) {
  console.log(`Skipped existing card IDs: ${duplicates.map(card => card.id).join(', ')}`);
}
if (added.length) {
  fs.writeFileSync(cardsFile, `${JSON.stringify(updatedCards, null, 2)}\n`, 'utf8');
  fs.writeFileSync(cardsJsFile, `window.FAKE_PAINTER_CARDS = ${JSON.stringify(updatedCards)};\n`, 'utf8');
}
console.log(`Added ${added.length} card(s); skipped ${duplicates.length} duplicate(s).`);
