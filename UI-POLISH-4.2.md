# LuckGem UI Polish 4.2

This pass keeps the approved 4.1 public architecture and focuses on media resilience, premium navigation, wider editorial spacing, and a more refined startup state.

## Media resilience

- Added a shared `SmartImage` component across public catalogue, product, gemstone, journal, journey, editorial, Finder and Aurora result imagery.
- Broken or empty image URLs now become a restrained LuckGem placeholder instead of the browser broken-image icon.
- Image-bearing sections now own a fixed/aspect-ratio media frame; the uploaded image no longer controls section height.
- Product/gem detail galleries, cards, journeys, journal tiles, editorial hero media, 4Cs + 3 imagery and Finder/Aurora result images all use the same media contract.
- Admin media previews use `contain` so portrait and oversized uploads remain inspectable without distorting the editor.

## Upload normalization

New image uploads are processed on the server with Sharp:

- EXIF/orientation correction
- maximum 2400 × 2400 pixel canvas, preserving aspect ratio
- no enlargement of small images
- WebP output at quality 88
- saved width/height, original file size and optimized size in the media record
- corrupt/undecodable image files return a readable 400 response instead of entering the media library

Videos remain unchanged and retain MP4/WebM format.

## Navigation

- Replaced the circular brand treatment with the full LuckGem wordmark in a restrained rectangular stationery-style brand area.
- Increased the navigation shell width and refined ivory/gold border/shadow treatment.
- The `Our world` dropdown now uses a compact 2-column layout when only one navigation group exists, removing the blank third column.
- The last dropdown aligns from the right edge of its nav item to avoid awkward overflow.
- Mobile/tablet navigation uses the complete wordmark rather than a tiny logo crop.

## Layout width

- Public editorial shell increased to a maximum of 1760px.
- On a 1920px display this leaves approximately 80px side gutters instead of the previous heavily boxed layout.
- Tablet/mobile gutters remain deliberate and safe for touch content.

## Still content

Automatic public content motion was removed:

- no scroll-entry animation
- no automatic Jewellery marquee drift
- no automatic review-rail movement
- review rail remains horizontally scrollable by the user
- hover/menu/control interactions remain available

## Startup screen

- Larger full LuckGem wordmark
- larger, readable jewellery-house messaging
- ivory/parchment background with a restrained gold glow and rule animation
- no dark debug-looking screen or generic spinner

## Validation performed in the build environment

- runtime data diagnostic passed for products, gems, journeys, stories, posts, pages, reviews, sources and settings
- all 33 non-declaration TS/TSX files syntax-transpiled with zero diagnostics
- `server/index.js` passed `node --check`
- both public CSS files have balanced rule braces

A dependency-backed build could not be completed in this environment because `npm install` timed out. The new dependency is `sharp`, so run a fresh `npm install` before `npm run preflight` on the deployment/development machine.
