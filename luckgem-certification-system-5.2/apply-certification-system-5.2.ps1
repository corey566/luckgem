$ErrorActionPreference = 'Stop'
$patch = Split-Path -Parent $MyInvocation.MyCommand.Path
node (Join-Path $patch 'apply-certification-system-5.2.mjs') $PWD
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "`nRunning LuckGem checks..." -ForegroundColor Cyan
npm run check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run diagnose
