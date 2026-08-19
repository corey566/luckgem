# Aurora AI · Groq integration · 4.5

Aurora now uses GroqCloud for conversational inference while keeping LuckGem's catalogue and business rules as the source of truth.

## Security

`GROQ_API_KEY` is read only by `server/index.js`. It is never placed in a `VITE_` variable and is never returned by the public API.

## Environment

Add to `.env`:

```env
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_TIMEOUT_MS=12000
```

Restart the API server after changing the key.

## Request architecture

1. The browser sends the shopper message, current route and recent Aurora conversation to `/api/aurora`.
2. LuckGem ranks its own published jewellery, gemstones, journal posts and pages.
3. Only a small set of published candidate records and fixed LuckGem business rules are sent to Groq.
4. Groq returns JSON containing an answer, safe result IDs, action intents and follow-up suggestions.
5. The server maps those IDs back to real LuckGem records. Groq cannot create public product URLs or inventory records.
6. If Groq is unavailable, times out, rate-limits, returns malformed JSON, or is not configured, Aurora falls back to the deterministic local assistant rather than breaking the shopping experience.

## Grounding rules

Aurora is instructed not to invent product availability, prices, certifications, origin, treatments, reviews, policies, or lead times. Custom changes always route toward a studio quote. Gemstone origin/treatment must come from stored records.

## Status

`GET /api/aurora/status` reports whether Groq is configured and which model is active. The same status is shown in Admin → Settings and in the Aurora panel while it is open.

## Model

The default is `llama-3.3-70b-versatile`. Change `GROQ_MODEL` to another supported Groq production model if desired; no frontend change is required.

## Admin connection test

Admin → Settings shows whether a Groq key is configured and includes **Test Groq**. The protected test calls Groq's models endpoint and verifies that the configured `GROQ_MODEL` is available to the account before reporting success.
