# Video Reference Audit — Homepage 3.1

Source recording: 121.706646 seconds, 1914×1036, H.264, 30 fps, 3,647 decoded video frames.

## Analysis method

Every video frame was decoded and compared at a reduced analysis resolution to detect motion/scene changes. 81 representative and transition frames were then manually inspected across the entire timeline. The earlier user-supplied Framer HTML was used only where it could reveal implementation details that a video cannot reveal (Framer runtime, React/Motion modules, generated CSS, animation configuration, image references, search-index links, and form honeypots).

A video cannot expose arbitrary hidden JavaScript or original unreferenced source assets. Those claims are intentionally not made.

## Timeline / architecture

- 00–23s — pale editorial hero, compact left headline and CTA, small intelligence/product card on right, large cinematic media field below, customer/logo rail.
- 23–39s — large brand statement and small metric/proof cards.
- 39–54s — oversized repeating “Our Works” title with structured project cards and technical metadata.
- 54–66s — dark capability/product system using restrained diagrams, tabs/cards and strong contrast.
- 66–74s — pale “Experiences” marquee with compact review/testimonial cards.
- 74–81s — cinematic black video/product moment with controls kept visually minimal.
- 81–90s — dark process/deployment section, then large human/collective statement.
- 90–97s — team portrait grid transitioning into pricing.
- 97–105s — pale pricing cards followed by two-column FAQ/accordion.
- 105–115s — oversized “Insights” title and modular editorial cards.
- 115–121.7s — green/photographic footer field with very large cropped wordmark and dense utility navigation.

## Interaction language observed

- Floating compact pill navigation rather than a traditional full-width bar.
- Very small utility typography and controls.
- Repeated oversized section words used as visual separators.
- Alternating pale and near-black panels with 20–30px rounded edges.
- Subtle opacity/position entrances, not exaggerated parallax.
- Small spring-like hover motion on cards/buttons.
- Product/capability interfaces presented as tools rather than marketing cards.
- Horizontal review/experience rows.
- FAQ accordion with compact dark rows.
- Large media is clipped into rounded containers and paired with tiny metadata.

## Luck Gem translation implemented

- Rebuilt the opening composition as pale editorial content + a gemstone intelligence card + large jewellery film rather than an oversized full-screen title over dark media.
- Added source-style trust marker rail under the media.
- Added restrained intersection-observer reveal behavior with reduced-motion support.
- Added oversized repeated section-word treatments for Jewellery, Experiences and Journal.
- Reduced heading scale in standard content sections while preserving the intentional oversized separator typography.
- Preserved Luck Gem CMS/backend data flow; the visual layer reads real products, gems, journeys, stories, reviews and posts.
- Rebuilt the desktop dropdown so it is anchored directly to the hovered navigation pill instead of opening as a detached full-width mega menu.

## Assets / JavaScript boundary

The earlier source audit already records 53 canonical public image/SVG asset references, 34 Framer module preloads, 14 script elements, 28 design tokens, 92 inline SVGs and the internal route map. Third-party font binaries are not included in this project package.
