LuckGem Business Trust + Certification Patch 5.0

Apply this patch to your CURRENT LuckGem project so your latest Aurora/Groq files are preserved.

PowerShell:
  Set-ExecutionPolicy -Scope Process Bypass
  .\apply-business-trust-5.0.ps1
  npm run dev

What it adds/updates:
- real business identity: Hikkaduwa address, phone, hours, WhatsApp, Instagram, Facebook and Google Maps profile
- removes sample/demo review cards
- Google aggregate card: 3.5/5 from 6 public Google reviews at patch build time
- Facebook Recommendations aggregate: 84% recommend from 9 public Facebook reviews at patch build time
- Trustpilot remains hidden unless a verified LuckGem Trustpilot profile is connected
- Sri Lanka laboratory references: GIC Colombo and GGTL
- international lab references: GIA, Gubelin Gem Lab, SSEF and GRS
- report fields per gemstone/product: lab name, report number, official verification URL and report scan
- certification references in Learn and Footer
- business actions in Contact/mobile navigation
- Aurora gets the same business/lab knowledge if server/aurora-engine.js exists

Important:
- GIC's published terms restrict third-party use of GIC logos/trademarks, so this patch uses a text lab mark and official links rather than redistributing the logo.
- No fake Trustpilot score, fake customer name, fake review quote, fake email, or fake founding date is added.
- Individual stones/products only show a laboratory report when that record actually contains report metadata.
