# LuckGem Homepage 3.0 — structural translation

This homepage translates the compositional system observed in the supplied Spartan/Framer HTML into the LuckGem React/CMS codebase.

## What was deliberately carried across

- Framed full-viewport opening media
- Narrow trust / proof rail immediately after the hero
- Large pale editorial container with paired introduction content
- Four contrasting capability cards using dark, outline, media and paper treatments
- Portfolio-style selected-work rows with image, index, metadata and commercial status
- Dark technical showcase where the product behaves like an interactive tool
- Numbered capability/knowledge index paired with a sticky visual
- Large case-study/customer-story split
- Visible numbered operating process
- Full-width editorial media story
- Horizontally moving small proof/review cards
- Three-card editorial/insights block
- Two-column FAQ/decision area
- Oversized but restrained final CTA panel

## LuckGem substitutions

The original AI-agency subject matter has been replaced with:

- jewellery catalogue
- product customization
- gemstone profiles
- fixed-price vs quote-required commercial logic
- the LuckGem 4Cs + 3 education system
- bespoke customer stories
- Sri Lankan gem journeys
- source-linked review platforms
- enquiry-to-production workflow
- journal/education content

## Asset policy

The supplied template's proprietary photography, logos, commercial font binaries and brand assets are not bundled into this project. The structural roles are filled with LuckGem CMS media and existing site assets. This keeps the visual/interaction study useful without making publication rights ambiguous.

## CMS / Admin behavior

The new homepage does not hard-code catalogue records. Products, gemstones, journeys, stories, journal posts, reviews and hero settings still come from `useContent()`, so changes made through the existing CMS/Admin data layer continue to flow into the homepage.

The configurator preview reads the same per-product options used by the full product configurator: metal, carat and setting. The full product page remains the source of truth for submitting a custom quotation request.

## Validation performed in this package

- Home.tsx TypeScript syntax/transpile check: passed
- CSS brace/integrity check: passed
- server/index.js syntax check: passed
- runtime data diagnostic: passed (products, gems, journeys, stories, posts, pages, reviews, sources, settings)

A full dependency-backed `npm run preflight` should still be run after `npm install` on the target machine.
