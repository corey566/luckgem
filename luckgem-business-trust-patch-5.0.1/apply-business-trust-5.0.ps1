$ErrorActionPreference = 'Stop'
Write-Host "Applying LuckGem Business Trust 5.0.1..." -ForegroundColor Cyan
node "$PSScriptRoot\apply-business-trust-5.0.mjs"
Write-Host "Running TypeScript check..." -ForegroundColor Cyan
npm run check
Write-Host "Running runtime preflight..." -ForegroundColor Cyan
npm run diagnose
Write-Host "Done. Start with: npm run dev" -ForegroundColor Green
