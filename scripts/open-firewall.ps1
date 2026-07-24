# open-firewall.ps1
# Run as Administrator (right-click → "Run as administrator")
# Adds an inbound firewall rule for the QuickBite API port so that
# other machines on your LAN (Mac laptop, phone, other PCs) can reach it.

$port = if ($args.Count -gt 0) { $args[0] } else { 3000 }
$name = "QuickBite API (TCP $port)"

# Detect existing rule
$existing = Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host "[i] Rule '$name' already exists — removing it first..." -ForegroundColor Yellow
  Remove-NetFirewallRule -DisplayName $name
}

# Add new inbound rule (allow TCP on the chosen port, any profile)
New-NetFirewallRule -DisplayName $name `
                    -Direction Inbound `
                    -Action Allow `
                    -Protocol TCP `
                    -LocalPort $port `
                    -Profile Any `
                    -Description "Allow inbound TCP traffic to QuickBite NestJS dev server" | Out-Null

Write-Host "[OK] Firewall rule added: $name" -ForegroundColor Green
Write-Host ""
Write-Host "Now from your Mac / phone / another PC, test connectivity:" -ForegroundColor Cyan
Write-Host "    curl http://<your-PC-LAN-IP>:$port/api/v1/categories" -ForegroundColor White
Write-Host ""
Write-Host "Find your LAN IP with:" -ForegroundColor Cyan
Write-Host "    ipconfig          (Windows)" -ForegroundColor White
Write-Host "    ifconfig | grep inet   (Mac)" -ForegroundColor White
