# Project context

## Goal

Provide a lightweight English-language browser companion for a paper-and-pencil drawing party game. The website is used by the Art Director to view a secret picture, run the drawing timer, reveal the original image, and score the artists’ drawings.

## Scope

- In scope: static browser interface, picture-card selection, timer controls, hidden picture reveal, fullscreen viewing, and criterion-by-criterion scoring.
- Out of scope: an online drawing canvas, player accounts, multiplayer networking, a database, and an administration backend.

## Constraints

- Keep the project dependency-free and suitable for GitHub Pages.
- Preserve the supplied artwork and translate the supplied Chinese card text faithfully.
- Do not claim the translated deck is official Portrayal, Identik, or Duplik content.

## Data decisions

- `data/cards.json` is the source of truth for the 12-card deck.
- `data/cards.js` mirrors the JSON data so the game can also be opened through `file://`.
- Each card has 10 scoring criteria and uses an image in `assets/cards/`.

## Verification

Run `node scripts/validate-cards.js` to check IDs, titles, criterion counts, and image paths. Run `node --check app.js` to check JavaScript syntax.
