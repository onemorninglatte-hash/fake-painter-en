# Project instructions

## Project overview

This is a static, dependency-free web companion for an offline drawing party game. Players draw on paper; the website manages the picture cards, timer, reveal, and scoring.

## Project commands

- Validate the card deck: `node scripts/validate-cards.js`
- Run locally: `python -m http.server 8000`
- Open: `http://localhost:8000`

## Data conventions

- `data/cards.json` is the source of truth.
- `data/cards.js` must contain the same deck for `file://` usage.
- Every card must have a unique `id`, a title, an existing `.webp` image, a timer value, and exactly 10 non-empty criteria.
- Keep the English interface and all user-facing messages in English.
- Do not describe translated cards as official Portrayal, Identik, or Duplik content.

## Delivery

Keep the project dependency-free and compatible with GitHub Pages. Verify card data, JavaScript syntax, asset paths, and the main game flow before publishing.
