# Network Access — Connect your Mac laptop to the QuickBite API

> Goal: let your Mac laptop (or phone, or any other device on the same Wi-Fi / LAN) hit the QuickBite NestJS backend that's running on your PC.

---

## TL;DR

1. PC: run `npm run start:dev` — server now binds to `0.0.0.0` (all interfaces).
2. PC: find your LAN IP — `ipconfig` → `192.168.1.121` (or similar).
3. PC (once, as Admin): open the firewall for port 3000 → run `scripts\open-firewall.ps1`.
4. Mac: `curl http://192.168.1.121:3000/api/v1/categories` → should return JSON.

---

## Step 1 — Make the API listen on all interfaces

Already done in `src/main.ts`:

```typescript
const host = process.env.HOST || '0.0.0.0';
await app.listen(config.port, host);
```

> `0.0.0.0` means "any IPv4 interface" — the server now accepts connections from `localhost`, your LAN IP (`192.168.x.x`), and even mobile devices on the same Wi-Fi. You can override the bind address with `HOST=127.0.0.1 npm run start:dev` if you want to lock it back down.

After restarting, you'll see this in the logs:

```
🚀 QuickBite API running on:
   • http://localhost:3000/api/v1
   • http://127.0.0.1:3000/api/v1
📘 Swagger UI: http://localhost:3000/docs
🌐 Listening on 0.0.0.0:3000 — accessible from other devices on this network
```

---

## Step 2 — Find your PC's LAN IP

**On Windows (this PC):**
```powershell
ipconfig
```
Look for `IPv4 Address` under your active adapter (Wi-Fi or Ethernet):
```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.121
```

**On Mac (sanity check your own IP):**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
# or
ipconfig getifaddr en0     # Wi-Fi on macOS
```

---

## Step 3 — Allow port 3000 through Windows Firewall

The server is now reachable on the network — but Windows Defender Firewall blocks inbound traffic by default. Open it:

### Option A — One-liner (PowerShell as Administrator)
Right-click **PowerShell → Run as administrator**, then:
```powershell
cd C:\Users\Karmick-Pc\Tuwel\PP\QuickBite
powershell -ExecutionPolicy Bypass -File .\scripts\open-firewall.ps1
```

Or paste directly:
```powershell
New-NetFirewallRule -DisplayName "QuickBite API (TCP 3000)" `
                    -Direction Inbound -Action Allow `
                    -Protocol TCP -LocalPort 3000 -Profile Any
```

### Option B — GUI (Windows Settings)
1. `Win + R` → `wf.msc` → Enter (or search "Windows Defender Firewall with Advanced Security").
2. Left pane → **Inbound Rules** → right pane → **New Rule…**
3. Rule Type: **Port** → Next
4. Protocols and Ports: **TCP**, Specific local ports: `3000` → Next
5. Action: **Allow the connection** → Next
6. Profile: tick Domain, Private, Public → Next
7. Name: `QuickBite API (TCP 3000)` → Finish

### Option C — Quick command-line
```cmd
netsh advfirewall firewall add rule name="QuickBite API" dir=in action=allow protocol=TCP localport=3000
```
(Requires **cmd.exe run as Administrator**.)

---

## Step 4 — Test from your Mac

On the Mac, open Terminal and run:

```bash
# Plain connectivity check
ping -c 4 192.168.1.121

# API health check
curl http://192.168.1.121:3000/api/v1/categories
```

You should see JSON similar to:
```json
{ "success": true, "message": "Success", "data": [{"id":"…","name":"Pizza",…}, …] }
```

---

## Step 5 — From a mobile app / Postman

Use the same LAN IP as the base URL:

| Tool | Base URL |
|------|----------|
| Postman / Insomnia | `http://192.168.1.121:3000/api/v1` |
| Swagger (UI on Mac) | `http://192.168.1.121:3000/docs` |
| iOS SwiftUI app | `http://192.168.1.121:3000/api/v1` (allow HTTP via NSAppTransportSecurity in Info.plist during dev) |
| Android (cleartext) | add `android:usesCleartextTraffic="true"` for debug builds |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Mac can't reach the PC at all | Different network (e.g. PC on Ethernet wired to router, Mac on guest Wi-Fi) | Connect both to the **same SSID / VLAN** |
| Connection refused | Firewall blocking | Re-run `open-firewall.ps1` or add the inbound rule |
| Connection timed out | Wrong IP | Confirm with `ipconfig` and try again |
| Response, but CORS error in browser | Browser-only — mobile apps & curl ignore CORS | Not an issue for native apps |
| Mac on Ethernet, PC on Wi-Fi (different NICs) | Your router may have AP isolation enabled | Disable AP isolation in router settings |
| PC IP keeps changing | DHCP lease expiry | Set a static IP in router, or use `netsh` to reserve it |

### Make the PC's IP static (so the Mac config doesn't break every day)

In your router's admin page (usually `192.168.1.1`), find "DHCP reservation" and bind your PC's MAC address to `192.168.1.121`.

Or on Windows directly:
```powershell
# Requires admin
New-NetIPAddress -InterfaceAlias "Wi-Fi" -IPAddress 192.168.1.121 -PrefixLength 24 -DefaultGateway 192.168.1.1
Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi" -ServerAddresses 1.1.1.1, 8.8.8.8
```

---

## Production note

`0.0.0.0` is fine for local dev on a trusted home network. For production you'll want to:

1. Run behind a reverse proxy (nginx / Caddy) on the host
2. Lock the firewall to specific subnets
3. Enable HTTPS via Let's Encrypt or a tunnel (Cloudflare / ngrok)
4. Use Docker Compose / systemd to manage restarts

A production-ready Docker setup can be added on top of this — it's intentionally omitted from the mobile-app-focused MVP to keep the surface small.
