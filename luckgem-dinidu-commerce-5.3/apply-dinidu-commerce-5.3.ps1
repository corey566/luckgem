$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
node (Join-Path $root 'apply-dinidu-commerce-5.3.mjs') $PWD
Write-Host ''
Write-Host 'Running checks...' -ForegroundColor Cyan
npm run diagnose
npm run check
