# LuckGem 4.3 — Brand identity and adaptive ambient loader

## Brand assets

The supplied LuckGem artwork is now the actual site identity rather than a placeholder SVG/circle:

- `public/assets/brand/luckgem-wordmark.webp` — complete gold LuckGem wordmark used in the public header, mobile menu, footer, loader, recovery screen, and Admin branding.
- `public/assets/brand/luckgem-mark.webp` — gemstone-only brand mark.
- `luckgem-icon-32.png`, `64`, `180`, `192`, `512` — favicon/app-icon sizes generated from the supplied gemstone mark.

The source PNGs remain user-provided source material; optimized web derivatives are what the application ships.

## Loading film

Source: the user-provided 15-second portrait jewellery film.

The loader does **not** ship only the original 4.5 MB video. It has two delivery paths:

1. `loader-bootstrap.mp4`
   - 360×640
   - H.264
   - muted/no audio
   - fast-start enabled
   - roughly 0.5 MB
   - used by the pre-React HTML loader, Save-Data mode, and as a universal playback fallback.

2. `public/assets/loader/hls/`
   - adaptive HLS master playlist
   - 360×640 low stream (~300 kbps average)
   - 540×960 mid stream (~620 kbps average)
   - 720×1280 high stream (~1.13 Mbps average)
   - 2-second independent segments
   - no audio payload

Native-HLS browsers play the master playlist directly. Other modern MSE browsers use `hls.js`, configured to start on the lowest rendition and cap quality to the player size. If HLS cannot initialize, the loader automatically falls back to the small progressive MP4.

## Loader behavior

- The HTML shell already displays the film + real wordmark before React hydrates.
- React takes over with the same visual language, avoiding the former plain-loader flash.
- The logo uses a slow opacity / micro-scale “breathing” animation rather than rapid blinking.
- The film is muted, looped, and darkened so the logo remains calm and readable.
- The loader has a short minimum presence but a hard maximum, so a failed video never blocks the website.
- `prefers-reduced-motion` disables both the video and breathing animation.
- `Save-Data` deliberately skips adaptive HLS initialization and uses the small bootstrap stream.

## Runtime dependency

`hls.js` is included in `package.json` so Chrome/Edge/Firefox can consume the segmented HLS stream through MediaSource. Safari/native-HLS browsers do not need that JS path.
