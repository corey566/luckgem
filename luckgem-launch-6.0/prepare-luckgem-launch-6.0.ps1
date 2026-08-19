$ErrorActionPreference = 'Stop'

$project = (Get-Location).Path
$serverPath = Join-Path $project 'server\index.js'
$packagePath = Join-Path $project 'package.json'
$gitignorePath = Join-Path $project '.gitignore'
$renderPath = Join-Path $project 'render.yaml'

if (-not (Test-Path $serverPath)) { throw "Run this from the LuckGem project root. Missing server/index.js" }
if (-not (Test-Path $packagePath)) { throw "Run this from the LuckGem project root. Missing package.json" }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backup = Join-Path $project ".launch-6.0-backup-$stamp"
New-Item -ItemType Directory -Force -Path (Join-Path $backup 'server') | Out-Null
Copy-Item $serverPath (Join-Path $backup 'server\index.js') -Force
if (Test-Path $renderPath) { Copy-Item $renderPath (Join-Path $backup 'render.yaml') -Force }
if (Test-Path $gitignorePath) { Copy-Item $gitignorePath (Join-Path $backup '.gitignore') -Force }

$server = Get-Content $serverPath -Raw

if ($server -notmatch 'PERSIST_ROOT') {
  $old = @"
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'uploads');
const backupDir = path.join(dataDir, 'backups');
"@

  $new = @"
const seedDataDir = path.join(__dirname, 'data');
const seedUploadsDir = path.join(__dirname, 'uploads');
const persistentRoot = process.env.PERSIST_ROOT ? path.resolve(process.env.PERSIST_ROOT) : null;
const dataDir = persistentRoot ? path.join(persistentRoot, 'data') : seedDataDir;
const uploadsDir = persistentRoot ? path.join(persistentRoot, 'uploads') : seedUploadsDir;
const backupDir = path.join(dataDir, 'backups');
"@

  if (-not $server.Contains($old)) {
    throw "Could not find the expected data/uploads directory block in server/index.js. Nothing changed."
  }
  $server = $server.Replace($old, $new)

  $mkdirBlock = @"
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(uploadsDir, { recursive: true });
await fs.mkdir(backupDir, { recursive: true });
"@

  $seedBlock = @"
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(uploadsDir, { recursive: true });
await fs.mkdir(backupDir, { recursive: true });

// On the first production boot, seed the persistent disk from the versioned CMS data.
// Existing persistent files are never overwritten by a deploy.
if (persistentRoot) {
  const seedFiles = await fs.readdir(seedDataDir).catch(() => []);
  for (const filename of seedFiles.filter((name) => name.endsWith('.json'))) {
    const source = path.join(seedDataDir, filename);
    const destination = path.join(dataDir, filename);
    try { await fs.access(destination); }
    catch { await fs.copyFile(source, destination); }
  }

  const seedUploads = await fs.readdir(seedUploadsDir).catch(() => []);
  for (const filename of seedUploads.filter((name) => name !== '.gitkeep')) {
    const source = path.join(seedUploadsDir, filename);
    const destination = path.join(uploadsDir, filename);
    try { await fs.access(destination); }
    catch { await fs.copyFile(source, destination).catch(() => {}); }
  }
}
"@

  if (-not $server.Contains($mkdirBlock)) {
    throw "Could not find the startup directory block in server/index.js. Nothing changed."
  }
  $server = $server.Replace($mkdirBlock, $seedBlock)
  Set-Content $serverPath $server -Encoding UTF8
}

$render = @'
services:
  - type: web
    name: luckgem
    runtime: node
    plan: starter
    buildCommand: npm ci && npm run build
    startCommand: npm start
    healthCheckPath: /api/health
    autoDeploy: true
    disk:
      name: luckgem-data
      mountPath: /var/data
      sizeGB: 1
    envVars:
      - key: NODE_ENV
        value: production
      - key: PERSIST_ROOT
        value: /var/data
      - key: ADMIN_SECRET
        generateValue: true
      - key: ADMIN_PASSWORD
        sync: false
      - key: GROQ_API_KEY
        sync: false
      - key: GROQ_MODEL
        value: qwen/qwen3.6-27b
      - key: CLIENT_ORIGIN
        sync: false
'@
Set-Content $renderPath $render -Encoding UTF8

if (-not (Test-Path $gitignorePath)) { New-Item -ItemType File $gitignorePath | Out-Null }
$ignore = Get-Content $gitignorePath -Raw
foreach ($entry in @('.env', '.env.*', '!.env.example', 'node_modules', 'dist')) {
  if ($ignore -notmatch "(?m)^$([regex]::Escape($entry))$") {
    Add-Content $gitignorePath "`n$entry"
    $ignore += "`n$entry"
  }
}

Write-Host "LuckGem production launch prep applied." -ForegroundColor Green
Write-Host "Backup: $backup"
Write-Host "Created render.yaml with a paid Starter web service and a 1 GB persistent disk."
Write-Host "Persistent CMS data/uploads will use PERSIST_ROOT=/var/data in production."
Write-Host ""
Write-Host "Running checks..." -ForegroundColor Cyan
npm run check
npm run diagnose
npm run build
Write-Host ""
Write-Host "Launch prep passed. Next: run npm audit --omit=dev, then push this exact folder to GitHub." -ForegroundColor Green
