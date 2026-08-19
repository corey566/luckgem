# LuckGem 4.1 — Readability, Finder, Aurora and catalogue media ownership

## Public UI scale

The 4.0 composition is retained, but the type system is substantially enlarged across the entire public site:

- desktop navigation and dropdowns
- mobile navigation
- hero copy and supporting card
- proof / product cards
- 4Cs + 3 controls and explanations
- catalogue filters and search
- product and gemstone specifications
- product configurator controls
- editorial / journal pages
- contact forms
- quote pages
- reviews
- footer links and closing wordmark

The new public sizing lives at the end of `src/reference-ui.css` under the 4.1 section.

## Hero

The homepage H1, introduction, CTAs and featured gemstone card now live inside the hero media frame.

For tablet and mobile the hero media becomes full viewport width rather than inheriting the desktop content shell.

The homepage product configurator was removed. Customisation controls now remain inside product / gemstone detail pages where the customer can see the exact reference being changed.

## Jewellery Finder

`src/components/JewelleryFinder.tsx`

Available from the global header and the Contact page. It filters published products using:

- free-text intent
- occasion
- jewellery type
- gemstone
- budget

The result cards route directly to the relevant product where full customisation lives.

## Aurora AI

`src/components/AuroraAI.tsx`
`POST /api/aurora`

Aurora is currently a site-grounded assistant layer. It searches published jewellery, gemstones, articles and site guides, and has dedicated answers for common LuckGem questions such as customisation, treatment, origin, sizing and reviews.

It intentionally does not invent live stone availability, pricing or gemological facts. The response UI reminds customers to confirm those facts with the studio.

The UI and backend boundary are ready for a future external LLM/Aurora provider without changing the public interface.

Admin settings now expose the Aurora name and welcome message. Finder and Aurora also have feature switches under `settings.features`.

## Catalogue media ownership

Product and gemstone media is now treated as record-owned data.

Backend rules:

1. `image` is always added as the first item in the record's `gallery`.
2. duplicate gallery URLs are removed.
3. the gallery is capped to 16 URLs.
4. an Admin save is rejected if a gallery URL is already owned by another product/gem record.
5. competitor-to-product draft conversion passes through the same gallery normaliser.

The seeded product and gemstone galleries were reset to their own primary image because the previous demo data mixed unrelated Pexels jewellery.

Admin labels now explicitly say `same jewellery only` / `same gemstone only` for gallery fields.

## Reviews

Four temporary sample review records are included so the review design is visible now.

They are deliberately marked:

`SAMPLE REVIEW · NOT VERIFIED`

and `isDemo: true` in Admin. They should be unpublished when verified Google / Trustpilot / regional reviews are connected.

Product and gemstone detail pages now also show the reusable customer-experience section.

## Footer

- closing `Luck` typography enlarged
- word is kept inside the footer media boundary rather than dropping below it
- public digital-partner credit added for `Afluma.com`
- partner name / URL are editable in Settings

## Validation performed in this package

- runtime content diagnostic: passed
- owned-gallery diagnostics: passed
- Node backend syntax: passed
- 32 TypeScript / TSX source files syntax-transpiled: passed
- CSS structural brace check: passed

A full dependency-backed `npm run check` / Vite build still needs to run on a machine with npm registry access. The build environment used for this patch could not complete `npm install` before its network timeout.
