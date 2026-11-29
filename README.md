# ewmew11.github.io

Portfolio site for Mew (ewmew11), served at **https://ewmew11.github.io**.

Plain HTML, CSS and a little JavaScript. No framework, no build step, no cookies or tracking, and self-hosted fonts.

## Run it locally

```bash
git clone https://github.com/ewmew11/ewmew11.github.io && cd ewmew11.github.io
bun install
bun run dev      # http://localhost:8000
bun test         # site integrity checks
```

## How it deploys

Every push to `main` runs `.github/workflows/pages.yml`:

1. `bun test` checks that every referenced file exists, in-page links have targets, icons resolve, structured data parses, and the share image is 1200×630.
2. External links are checked.
3. Only if both pass, the public files are deployed to GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All content |
| `tokens.css` | Design tokens: colours, type, spacing, motion |
| `styles.css` | Layout, components and the print stylesheet |
| `main.js` | Hero type-in, copy buttons and the ⌘K command palette |
| `404.html` | Not-found page |
| `fonts/` | Self-hosted Geist, JetBrains Mono and Playpen Sans (sticky notes), all OFL |
| `og.png`, icons, `site.webmanifest` | Share preview and app icons |
| `.assets-src/` | HTML sources the share image and icons were rendered from |

To regenerate `og.png` after changing the headline, render `.assets-src/og.html` at 1200×630, for example with headless Chrome's `--screenshot`.
