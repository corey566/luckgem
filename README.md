# LuckGem Boutique — Production-Ready React + CMS

LuckGem Boutique is a self-hosted React/Vite website with a lightweight Express content-management backend. It does not require Replit, Shopify, WordPress, Supabase, or another paid application builder.

## What is included

### Public website

- Modern editorial bento-style homepage
- Supplied LuckGem logo in light and dark header treatments
- Local looping gemstone hero film with poster fallback
- GSAP reveals, parallax, and scroll-linked storytelling with reduced-motion support
- Separate jewellery-design, gemstone, itinerary, journal, craft, aftercare, about, and contact sections
- Twelve detailed made-to-order jewellery directions
- Ten gemstone sourcing profiles with treatment, dimensions, origin wording, cut, colour, clarity, and certification fields
- Seven editable Sri Lankan gem itineraries with USD and LKR planning estimates
- Eight long-form educational journal articles
- Short WhatsApp-first enquiry flow instead of a complicated checkout
- No public jewellery or gemstone pricing
- Responsive layouts for mobile, tablet, laptop, desktop, and ultrawide screens

### Content studio

Open `/admin` to manage the full website without editing JSON or source code.

- Dashboard and content-health overview
- Create, edit, publish, unpublish, and delete jewellery designs
- Create and maintain gemstone profiles
- Create and price gem journeys
- Enable or disable the entire itinerary section
- Edit customer stories, journal articles, and static pages
- Upload images and short MP4/WebM videos
- Edit hero text, hero video, footer, WhatsApp, email, SEO, currency rate, and announcement bar
- View and manage website enquiries
- Private research importer for configured supplier or competitor pages
- Automatic JSON backups before content changes

### Research importer

The server can extract publicly visible technical metadata from configured domains:

- Product title and description
- Product image URL
- SKU or design number
- Gemstone variety
- Carat references
- Shape
- Treatment wording
- Dimensions
- Metal and karatage
- Source availability and structured offer metadata

Imported records remain in the private content studio. Conversion to a public LuckGem draft is blocked until an authorised media-rights status is selected and explicitly confirmed.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- Windows, macOS, or Linux

Check versions:

```bat
node -v
npm -v
```

## Fastest Windows setup

1. Extract the project.
2. Double-click `start-dev.bat`.
3. Wait for package installation and both services to start.
4. Open:

```text
Website:       http://localhost:5173
Content studio: http://localhost:5173/admin
API health:    http://localhost:8787/api/health
```

`start-dev.bat` always runs `npm install`, so it also repairs missing command-line packages such as `concurrently`.

## Manual development setup

Open Command Prompt inside the project folder:

```bat
npm install
copy .env.example .env
npm run dev
```

The React website runs on port `5173`, while the API runs on port `8787`.

## Production mode

First edit `.env` and replace the example values. Then:

```bat
npm install
npm run verify
npm start
```

Or double-click:

```text
start-production.bat
```

Production serves the built React application and API from one address:

```text
http://localhost:8787
http://localhost:8787/admin
```

## Local-network access

Find the computer’s local IPv4 address:

```bat
ipconfig
```

From another device on the same Wi-Fi, open:

```text
http://YOUR-IP:5173
```

For production mode:

```text
http://YOUR-IP:8787
```

Allow the selected port through Windows Firewall only when needed.

## Environment settings

Copy `.env.example` to `.env` and change every production value:

```env
PORT=8787
NODE_ENV=development
ADMIN_PASSWORD=use-a-new-strong-password
ADMIN_SECRET=replace-with-a-long-random-secret-at-least-32-characters
WHATSAPP_NUMBER=94770000000
USD_TO_LKR=325
```

- `WHATSAPP_NUMBER` must use international format without `+`, spaces, or dashes.
- `ADMIN_SECRET` should be a long random value.
- The admin password can later be changed from Content Studio → Settings.
- `CLIENT_ORIGIN` is only needed when the frontend and API use separate domains.

## Content-studio login

Development default from `.env.example`:

```text
change-this-password
```

Change this before exposing the website publicly.

## Enable or disable itineraries

Open:

```text
/admin → Settings → Feature switches
```

Turn **Journeys** off and save. This removes:

- Header and footer journey links
- Homepage journey modules
- Mobile journey action
- Public `/journeys` routes
- Journey data from the public content API

The journey records stay safely stored and return when the switch is enabled again.

## Media library

Content Studio → Media accepts:

- JPG
- PNG
- WebP
- GIF
- MP4
- WebM

Maximum upload size is 30 MB. Uploaded files are stored in `server/uploads` and registered in `server/data/media.json`.

The project also includes:

- 14 coordinated editorial placeholder visuals under `public/assets/editorial`
- One local hero film under `public/assets/hero-editorial.mp4`

These are visual production placeholders. Replace them with client-owned photography, licensed media, or approved supplier media before making factual claims about a specific stone, product, mine, person, or workshop.

## Source and import workflow

1. Open Content Studio → Sources.
2. Add or edit a configured source domain.
3. Add approved product-page URLs when available.
4. Use Imports → Import URL for a private metadata record.
5. Review all extracted specifications manually.
6. Select the correct media-rights status.
7. Confirm that the rights are documented.
8. Create an unpublished LuckGem draft.
9. Rewrite and verify the product details before publication.

Automatic source sync only checks sources marked as authorised. It honours `robots.txt`, uses request timeouts and low request frequency, and does not bypass login pages, CAPTCHA, rate limits, or anti-bot controls.

## Data and backups

Primary content files:

```text
server/data/products.json
server/data/gems.json
server/data/journeys.json
server/data/stories.json
server/data/posts.json
server/data/pages.json
server/data/settings.json
server/data/inquiries.json
server/data/sources.json
server/data/imports.json
server/data/media.json
```

Before a write, the backend creates a timestamped backup under `server/data/backups`. It keeps the most recent 20 backups for each collection.

For a live business deployment, back up `server/data` and `server/uploads` daily. A future migration to PostgreSQL can preserve the same API and content model.

## Verification commands

```bat
npm run check
npm run build
npm run test:smoke
```

Or run all checks:

```bat
npm run verify
```

The smoke test verifies:

- Server startup
- Health endpoint
- Public content endpoint
- Admin login
- Admin snapshot
- React route fallback

## Troubleshooting `concurrently is not recognized`

Use either option:

```bat
start-dev.bat
```

or:

```bat
npm install
npm run dev
```

For a corrupted installation, double-click `repair-install.bat`.

## Deployment notes

For public production use:

- Run behind HTTPS using Nginx, Caddy, Cloudflare, or a managed host
- Use a process manager such as PM2 or systemd
- Set a strong admin password and secret
- Restrict admin access where practical
- Back up data and uploads
- Replace placeholder contact details
- Review all journey estimates
- Verify licences, guide arrangements, insurance, export procedures, and gemstone claims with the client
- Never invent certificates, origins, treatments, licences, reviews, or product availability

## Main structure

```text
src/                    React application
src/pages/              Public pages and form-driven content studio
src/components/         Header, footer, and inquiry UI
server/index.js         Express API, authentication, CMS, uploads, importer
server/data/            Editable JSON content and backups
server/uploads/         Uploaded media
public/assets/          Logos, hero film, and editorial assets
scripts/smoke-test.mjs  Automated production smoke test
dist/                   Production frontend build
```

## July UI refinement

The public-facing visual system was rebuilt after QA:

- Vector-style jewellery placeholders were removed.
- Product, gemstone, journey and editorial content now uses photographic demo media.
- The hero uses a photographic jewellery-workshop film with an image fallback.
- The product gallery, bento introduction, header and footer were rebuilt for alignment and responsive behaviour.
- The footer no longer contains the previous image collage.

See `UI-FIX-REPORT.md` for the completed checks.
"# luckgem" 
"# luckgem" 

## Aurora AI / Groq

Aurora uses GroqCloud when `GROQ_API_KEY` is configured in `.env`; otherwise the deterministic LuckGem fallback remains available. See `AURORA-GROQ-4.5.md` for setup and grounding details.
