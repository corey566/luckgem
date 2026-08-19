# LuckGem 4.4 — Aurora Companion + Mobile Sales Navigation

## What changed

### Aurora companion
- Conversation persists locally across page navigation.
- Current route is sent to the grounded Aurora endpoint so the assistant knows whether the shopper is browsing jewellery, gemstones, Learn, or a product page.
- Supports shopping-oriented quick intents: find a piece, choose a stone, customize, studio help.
- Understands common budget language and basic occasion/product/colour/gemstone intent when ranking published LuckGem catalogue records.
- Returns grounded catalogue/gem/guide matches, follow-up suggestions, and direct actions into Finder, enquiry, product pages, or customization.
- Does not invent unavailable products, prices, or gemological claims.
- The current engine is a grounded site companion. The UI/backend contract is intentionally provider-ready if a separate LLM service is connected later.

### Mobile sales dock
Persistent mobile navigation:
1. Shop
2. Find
3. Aurora
4. Enquire

The dock uses the existing global Finder/Aurora/Inquiry event system rather than duplicating modal state.

### Mobile header
- Full LuckGem wordmark remains visible.
- Header becomes a true two-part layout: brand + menu.
- Removed the large unused center area on mobile.
- Mobile menu keeps the sales tools at the top and primary site sections underneath.

### Hero
- Featured stone profile is hidden on mobile so it does not compete with the headline.
- Copy is positioned above the fixed sales dock.
- Primary CTA becomes `Find your piece`.
- Secondary CTA becomes `Ask Aurora`.
- Mobile overlay is strengthened at the bottom for legibility without obscuring the jewellery film.

## Backend
`POST /api/aurora` now accepts optional route context and short conversation history and returns:
- `answer`
- grounded `matches`
- `actions`
- suggested follow-up prompts

Budget/product/gem/colour/occasion signals are used only to rank existing published records.
