# LuckGem runtime fix

This pass addresses the white-screen / recovery-card failure visible after `npm run dev`.

## Changes

- The public site renders its packaged content immediately instead of blocking behind the CMS request.
- Removed GSAP/ScrollTrigger from the homepage render path; public entrance motion is now CSS-only.
- Deeply normalizes API content and filters malformed/null collection records before React sees them.
- Normalizes every public settings field and all feature flags.
- `whatsappUrl()` is now safe when a CMS phone value is missing or has the wrong type.
- Scroll restoration has a browser-compatible fallback.
- Error boundary now exposes the exact exception message only in local development.
- Startup experience is reduced to the tiny ivory/gold HTML loader that exists only until React mounts; there is no forced 1.1-second blocking screen.

If a local-only problem remains, the recovery screen now prints the exact runtime exception under the explanatory text, and the full stack remains in DevTools Console.
