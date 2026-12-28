# Fake Painter — English Edition

A lightweight browser companion for an offline, paper-and-pencil drawing party game. One player (the Art Director) privately studies a picture and describes it while the other players draw on paper. The website handles the card deck, timer, picture reveal, and scoring.

## Play

Open `index.html` in a modern browser. For the most reliable experience, serve this folder with a local static web server or publish it with GitHub Pages.

1. Choose an Art Director and pass them the screen.
2. The Art Director draws a card and starts the timer. The picture is visible only to the Art Director.
3. The Art Director describes the picture while everyone else draws on paper.
4. When time runs out, reveal the original picture and score the 10 criteria one at a time. A criterion earns 1 point if at least one artist included it.

## Included

- English interface and instructions
- 12 translated picture cards, each with 10 scoring criteria
- Original picture-card artwork from the supplied project
- 60-, 90-, and 120-second presets, plus custom timing
- Timer pause, resume, and reset controls
- Card skipping and deck reset
- Fullscreen picture viewing with zoom support
- One-point-per-criterion scoring

## Translation note

The 12 card titles and 120 criteria in this edition were translated from the Chinese content supplied with the project. The historical English rules for *Portrayal* (later published as *Identik* and *Duplik*) informed terminology and gameplay references. These translated cards are not represented as official Portrayal, Identik, or Duplik card text.

## Run locally

You can open `index.html` directly in a modern browser. If local file access is restricted, run a static server from this folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Card data

- `data/cards.json` is the source of truth for the card deck.
- `data/cards.js` provides the same data for browsers opened directly from the file system.
- Picture assets are stored in `assets/cards/`.
- Run `node scripts/validate-cards.js` to validate the deck.
