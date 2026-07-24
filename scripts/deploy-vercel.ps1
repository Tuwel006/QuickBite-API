# deploy-vercel.ps1
# Run from C:\Users\Karmick-Pc\Tuwel\PP\QuickBite in PowerShell (no admin needed).
#
# What this does:
#   1. Installs the Vercel CLI if missing
#   2. Logs you in (opens browser for OAuth)
#   3. Sets all required env vars on the Vercel project (production)
#   4. Deploys with --prod
#   5. Hits the live URL to verify

$ErrorActionPreference = 'Stop'

# ------------------------------------------------------------------------
# 1. Install Vercel CLI if missing
# ------------------------------------------------------------------------
if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) {
  Write-Host "[1/4] Installing Vercel CLI..." -ForegroundColor Cyan
  npm install -g vercel | Out-Null
}

# ------------------------------------------------------------------------
# 2. Login (browser OAuth)
# ------------------------------------------------------------------------
Write-Host "[2/4] Login to Vercel (browser will open)..." -ForegroundColor Cyan
vercel login --github  # change to --google / --email if you prefer

# ------------------------------------------------------------------------
# 3. Set environment variables (production)
# ------------------------------------------------------------------------
Write-Host "[3/4] Setting environment variables..." -ForegroundColor Cyan

# These come straight from your local .env. Tweak if needed.
$envs = @{
  'NODE_ENV'         = 'production'
  'API_PREFIX'       = 'api/v1'
  'APP_NAME'         = 'QuickBite-API'

  'DB_HOST'          = 'aws-1-ap-south-1.pooler.supabase.com'
  'DB_PORT'          = '6543'
  'DB_USERNAME'      = 'postgres.jrezbwhqqklcglojmadv'
  'DB_PASSWORD'      = $env:QB_DB_PASSWORD   # set this with:  $env:QB_DB_PASSWORD='your-supabase-password'
  'DB_NAME'          = 'postgres'
  'DB_SSL'           = 'true'
  'DB_SYNCHRONIZE'   = 'false'               # ⬅ critical: never alter existing schema
  'DB_LOGGING'       = 'false'

  'JWT_ACCESS_SECRET'  = $env:QB_JWT_ACCESS   # set with:  $env:QB_JWT_ACCESS='...'
  'JWT_REFRESH_SECRET' = $env:QB_JWT_REFRESH  # set with:  $env:QB_JWT_REFRESH='...'
  'JWT_ACCESS_EXPIRES_IN'  = '15m'
  'JWT_REFRESH_EXPIRES_IN' = '7d'

  'APP_SECRET'       = $env:QB_APP_SECRET   # set with:  $env:QB_APP_SECRET='...'

  # Redis is OPTIONAL — OTP service falls back to DB if Redis is unreachable.
  # Skip these three lines if you don't have a managed Redis (e.g. Upstash).
  # 'REDIS_HOST'     = ''
  # 'REDIS_PORT'     = '6379'
  # 'REDIS_PASSWORD' = ''

  'OTP_EXPIRES_IN'   = '300'
  'OTP_LENGTH'       = '6'

  'THROTTLE_TTL'     = '60'
  'THROTTLE_LIMIT'   = '200'

  'BCRYPT_ROUNDS'    = '10'

  'CORS_ORIGIN'      = '*'

  'VERCEL'           = '1'
  'SERVERLESS'       = '1'

  'DB_SSL_REJECT_UNAUTHORIZED' = 'false'
}

foreach ($k in $envs.Keys) {
  $v = $envs[$k]
  if ([string]::IsNullOrEmpty($v)) {
    Write-Host "  · $k  ← empty, please set as env var" -ForegroundColor Yellow
  } else {
    # vercel env add reads via stdin when piped
    $v | vercel env add $k production 2>$null | Out-Null
    Write-Host "  ✓ $k" -ForegroundColor Green
  }
}

# ------------------------------------------------------------------------
# 4. Deploy to production
# ------------------------------------------------------------------------
Write-Host "[4/4] Deploying..." -ForegroundColor Cyan
vercel --prod --yes 2>&1 | Tee-Object -Variable deployOutput | Out-Null

# Capture final URL
$url = ($deployOutput | Select-String -Pattern 'https://[^\s]+\.vercel\.app' | Select-Object -First 1).Matches[0].Value

# ------------------------------------------------------------------------
# Smoke-test the live URL
# ------------------------------------------------------------------------
if ($url) {
  Write-Host ""
  Write-Host "✅ Deployed: $url" -ForegroundColor Green
  Write-Host ""
  Write-Host "Smoke tests:" -ForegroundColor Cyan
  Start-Sleep -Seconds 5
  try {
    $r = Invoke-RestMethod "$url/api/v1/auth/health" -TimeoutSec 15
    Write-Host "  /auth/health → $($r.data.status)" -ForegroundColor Green
  } catch {
    Write-Host "  /auth/health → $($_.Exception.Message)" -ForegroundColor Red
  }
  Write-Host ""
  Write-Host "Try these URLs in your browser:" -ForegroundColor White
  Write-Host "  $url/api/v1/categories" -ForegroundColor White
  Write-Host "  $url/api/v1/restaurants/popular" -ForegroundColor White
  Write-Host "  $url/docs" -ForegroundColor White
}
