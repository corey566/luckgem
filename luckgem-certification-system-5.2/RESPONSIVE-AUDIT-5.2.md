# Public UI responsive audit — 5.2

This is a static source/CSS audit of the public React UI. A dependency-backed visual browser run could not be completed in the build environment because npm registry access was unavailable, so final pixel verification should still be run locally with `npm run dev`.

## Breakpoints / layout intent

- Wide desktop: `>= 1200px` — editorial shell expands up to the existing ~1760px canvas rather than behaving like a narrow WordPress container.
- Tablet: approximately `721–1180px` — complex multi-column sections collapse before text or media can overlap.
- Mobile: `<= 720px` — catalogues and details become single-column; horizontally useful logo/filter sets scroll instead of shrinking.
- Narrow phone: `<= 390px` — tighter padding, card widths and typography limits prevent overflow.

## Public surfaces reviewed

- `/` — homepage shell, trust/review surfaces, certification/footer boundary.
- `/designs` — jewellery catalogue card grid and filtering.
- `/designs/:id` — product gallery, specifications, configurator, lab-report block.
- `/gemstones` — gemstone catalogue and cards.
- `/gemstones/:id` — gemstone detail, report data and customization handoff.
- `/create` — custom commission content and forms.
- `/occasions` — discovery cards / sales navigation.
- `/learn` — 4Cs + 3 and laboratory directory.
- `/learn/certification` — 50-topic hub, category filters and search.
- `/learn/certification/:slug` — article body, key points, lab references and related reading.
- `/journeys` and `/journeys/:id` — editorial media/content layouts.
- `/journal` and `/journal/:id` — article grids and article content.
- `/about`, `/craft`, `/aftercare` — editorial/CMS pages.
- `/contact` — contact/finder/enquiry surfaces.
- `/quote/:token` — private quote content.
- Header, dropdowns, mobile navigation, bottom sales controls and footer.

## Global safeguards added

- Grid/flex children use `min-width: 0` where required so long headings do not force overflow.
- Media is constrained to its container; certification logos use `object-fit: contain`.
- Multi-column layouts collapse at tablet widths rather than being compressed.
- Logo and category collections become horizontally scrollable on mobile instead of becoming tiny.
- Long URLs, report numbers and text can wrap without widening the viewport.
- Page shells expand on wide screens while retaining safe gutters.
- Certification cards have independent heights and do not position text absolutely over logos.

## Local visual QA checklist

After applying the patch, test at 1920px, 1440px, 1024px, 768px, 430px, 390px and 360px widths. Check the header dropdowns, product gallery, configurator, Aurora popup, certification logo wall, topic filters, article detail, footer and bottom sales controls.
