# Paws at home

A cozy 3D dog and cat game you play in your browser, free. Adopt pets, care for them, dress them up, decorate, and take them to the beach, the park, the woods, the mountains, a farm, a café and a zoo.

**Play:** https://tarahhutchinson93-alt.github.io/pawsathome/

## How the site is published

There is no build step. GitHub Pages serves this folder as it is, so whatever is on the `main` branch is what players get a few minutes later.

## Working on it

You need [Node.js](https://nodejs.org) 20 or newer.

| Command                     | What it does                                                       |
| --------------------------- | ------------------------------------------------------------------ |
| `npm install`               | Installs the tools below (once)                                    |
| `npm start`                 | Runs the game at http://localhost:8080                             |
| `npm run lint`              | Finds mistakes, unused code and new unexplained numbers            |
| `npm test`                  | Quick checks of the core rules                                     |
| `npm run test:browser`      | Plays every activity in a real browser, then checks saving         |
| `npm run format`            | Tidies the formatting                                              |
| `npm run build:single-file` | Packs everything into one `dist/index.html`, for a Claude artifact |

`npm run test:browser` needs a browser once: `npx playwright install chromium`.

How the code is organised, and how to add a breed, a hat, an activity or a place, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
