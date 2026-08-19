# LuckGem public UI reset 4.0

This build replaces the previous public UI layer while preserving the CMS, Admin, enquiry, quote, review and competitor-research backend work.

## What was wrong in 3.1

- Desktop composition was being compressed into mobile instead of redesigned for mobile.
- The desktop mega menu and mobile menu did not share the same visual language.
- Large headings, serif typography, card sizes and section spacing did not match the supplied video reference.
- Multiple public pages still used older visual systems, so the site felt assembled from unrelated prototypes.
- Motion existed as isolated reveal code instead of a coherent page-level system.

## What 4.0 changes

- New fixed floating-pill navigation matching the supplied reference architecture.
- Compact dropdowns are anchored to the actual hovered nav item instead of the viewport.
- Mobile uses a dedicated full-screen navigation composition; no raw mega-menu links or bottom action bar.
- Homepage follows the reference sequence: hero, proof cards, marquee work section, dark capability/configurator, manifesto, education, experiences, cinematic media, process, world, pricing-style starting paths, FAQ, insights and oversized footer.
- All major public routes now use one shared visual system: Jewellery, Product Detail, Gemstones, Gem Detail, Create, Learn, Occasions, Journeys, Journey Detail, Journal, Journal Detail, About, Craft/Aftercare pages, Contact, Quote, 404.
- Product and gem customization remains connected to the existing enquiry and Admin data models.
- Motion uses IntersectionObserver, marquee movement, hover image movement, interactive 4Cs + 3 states, configurable product controls, process accordions and review rail motion.
- Reduced-motion preferences are respected.
- The public UI uses system/browser fonts and does not bundle third-party template font binaries.

## Validation performed in this environment

- All TS/TSX files parse/transpile for syntax using TypeScript 5.8.3 (excluding the declaration-only vite-env file).
- `node --check server/index.js` passes.
- Runtime content diagnostics pass for products, gems, journeys, stories, posts, pages, reviews, competitor sources and settings.
- `reference-ui.css` has balanced braces.

A dependency-backed Vite build could not be run in this container because npm registry access timed out. Run `npm install`, `npm run preflight`, and `npm run dev` on the target machine.
