# LuckGem stability and UI refinement pass

## What changed

### White-screen and loading resilience
- The public React app no longer waits for `/api/content` before it can render.
- A build-time public content snapshot is bundled with the frontend and is used if the CMS API is slow or temporarily unavailable.
- Live CMS data still replaces the bundled snapshot as soon as it is available.
- API content is normalized before entering the UI so missing arrays/settings do not crash public routes.
- Added a top-level React error boundary with a customer-facing recovery state instead of an empty screen.
- Added a lightweight ivory/gold loader directly in `index.html` so there is a designed loading state even before React boots.
- Added a matching React startup transition for the first second of the experience.
- Removed technical/backend error copy from the public loading path.
- Hardened journey currency formatting so missing or malformed `lkr` values no longer crash the page.

### Visual direction
- Preserved the cinematic home hero direction.
- Reworked the rest of the site toward warm ivory, parchment, pearl, restrained gold, clay and muted mineral/sage accents.
- Removed the moving stock-photo conveyor beneath the hero because it read as a template effect rather than an authored jewellery experience.
- Replaced the large black process block with a warm editorial process section.
- Removed dark treatment from the closing CTA, footer, contact page, generic page heroes and public error states.
- Reduced oversized headings outside the hero and tightened copy width.
- Reduced section vertical spacing and card padding.
- Standardized product and catalogue image aspect ratios and object fitting.
- Reduced card shadows in favour of subtle borders and material-like surfaces.
- Rebalanced mobile and tablet layouts for cards, page heroes, journey rows and product detail sections.
- Removed the public-facing Admin/Content Studio link from the footer.

### Content tone
- Rewrote key homepage, jewellery, gemstone, journey, journal, about and contact introductions to feel more personal and specific.
- Removed several generic/template phrases and replaced them with language built around stones, memories, heirloom pieces, saved references and real client questions.
- Updated jewellery catalogue language to support the intended model: current product/design specification first, then customization and private quotation.

## Files added
- `src/components/StartupScreen.tsx`
- `src/components/SiteErrorBoundary.tsx`
- `src/fallbackContent.ts`
- `STABILITY-AND-UI-REFINEMENT.md`

## Main files updated
- `index.html`
- `src/App.tsx`
- `src/pages/Home.tsx`
- `src/pages/Products.tsx`
- `src/pages/Gems.tsx`
- `src/pages/Journeys.tsx`
- `src/pages/JourneyDetail.tsx`
- `src/pages/Journal.tsx`
- `src/pages/About.tsx`
- `src/pages/Contact.tsx`
- `src/components/Footer.tsx`
- `src/components/Layout.tsx`
- `src/styles.css`

## Validation performed in this environment
- TypeScript/TSX syntax transpilation: PASS
- CSS parser: PASS
- Server JavaScript syntax: PASS
- JSON content stores: PASS

A full `npm ci`/Vite production build could not be completed in this environment because the runtime cannot currently resolve `registry.npmjs.org` (`EAI_AGAIN`) and the uploaded archive does not include `node_modules`. The source-level checks above do not depend on package installation.
