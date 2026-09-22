# FaraDayMail

**Secure, self-hosted communications platform.**  
Mail · Calendar · Rules · Files · Teams · VoIP

Built by [Tarique Khemraj](https://github.com/tkhemraj)

---

## What it is

FaraDayMail is a full-stack communications suite designed to be self-hosted. It replaces Google Workspace or Microsoft 365 with infrastructure you control — your server, your domain, your data.

One interface for everything: email, calendar, file management, real-time federated messaging (Matrix), and PSTN calling via WebRTC.

---

## Features

### Mail
- IMAP/SMTP with any provider (Fastmail, Proton Bridge, Postfix, etc.)
- Folder tree, search, compose with rich text
- Attachment handling
- Per-folder read/unread tracking

### Calendar
- Event creation and management
- CalDAV-compatible backend

### Rules
- Server-side mail filtering rules
- Route, label, auto-reply, and discard

### Files
- Secure file storage and sharing
- Upload, download, organize

### Teams (FaraDayConnect)
- **Matrix federation** — rooms, DMs, cross-server messaging
- **Bridge support** — Microsoft Teams, Discord, Slack (via Matterbridge or matrix-appservice)
- Real-time sync with long-polling fallback

### VoIP (FaraDayConnect)
- WebRTC dial pad built into the Teams panel — no app install required
- Per-user PJSIP endpoint auto-provisioned on first call (SIP.js → Asterisk WSS:8089)
- Inbound/outbound PSTN calls via SIP trunk (Telnyx or any SIP provider)
- Call history and redial
- Microsoft Teams Direct Routing support (use your own PSTN for Teams Phone)
- coturn TURN/STUN server for NAT traversal (DTLS-SRTP media)

### Security & Compliance
- **Immutable audit log** — SHA-256 hash-chained event log; every auth, admin, and file action recorded with user, IP, timestamp, and chain hash for tamper detection
- **CMMC 2.0 compliance posture** — live `GET /api/audit/cmmc` returns Level 1/2 control status, evidence citations, and compliance percentage
- **Forensics export** — `GET /api/audit/export?fmt=json|csv` dumps the full signed audit trail for SIEM ingestion or legal hold
- **Hash chain verification** — `GET /api/audit/verify` replays the chain and flags any tampered entries
- WebAuthn/FIDO2 passkey auth (hardware keys, Touch ID, Face ID, Windows Hello)
- TOTP (RFC 6238) two-factor authentication

### Themes
50 built-in themes across light, dark, OLED, neon, pastel, and high-contrast variants. Persisted per user.

### Auth
- JWT-based session auth
- WebAuthn / Passkey support (hardware keys, Touch ID, Face ID, Windows Hello)

---

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router |
| Messaging | Matrix Client-Server API (any homeserver — Synapse, Conduit, Dendrite) |
| VoIP | WebRTC, SIP.js, Asterisk 6 + PJSIP, coturn |
| PSTN | Telnyx SIP trunk |
| Auth | JWT + WebAuthn (FIDO2) |
| Fonts | Plus Jakarta Sans, Inter |

---

## Requirements

- A Matrix homeserver (Synapse recommended for production, Conduit for lightweight)
- An IMAP/SMTP mail account or self-hosted mail stack (Postfix + Dovecot)
- Node.js 20+ for the backend API
- For VoIP: Asterisk 6+ with PJSIP + WSS transport, coturn on port 3478, optional Telnyx SIP trunk for PSTN

---

## Self-Hosting

### 1. Clone and install

```bash
git clone https://github.com/tkhemraj/faradaymailproject.git
cd faradaymailproject
npm install
```

### 2. Configure environment

Create `.env`:

```env
# Backend API
PORT=3000
JWT_SECRET=<generate a strong secret>

# Matrix
MATRIX_HOMESERVER=https://matrix.yourdomain.com
MATRIX_ADMIN_TOKEN=<your admin token>

# Mail (IMAP/SMTP)
IMAP_HOST=imap.yourdomain.com
IMAP_PORT=993
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587

# VoIP (optional)
TELNYX_API_KEY=<your telnyx key>
FREESWITCH_ESL_HOST=127.0.0.1
FREESWITCH_ESL_PORT=8021
FREESWITCH_ESL_PASSWORD=<esl password>
TURN_SECRET=<coturn static-auth-secret>
```

### 3. Build

```bash
npm run build
```

Serve `dist/` behind nginx or caddy, proxying `/api/*` to your backend.

### 4. Nginx example

```nginx
server {
    listen 443 ssl;
    server_name mail.yourdomain.com;

    root /var/www/faradaymail/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

### VoIP / PSTN Setup

Full guide in [`docs/voip.md`](docs/voip.md) (in progress).

Short version:
1. Deploy Asterisk 6 with the `voip` docker-compose profile (includes coturn)
2. Place TLS certs at `/certs/fullchain.pem` and `/certs/privkey.pem`
3. Set `ARI_USER` and `ARI_PASS` in `.env` (default: `faraday:faraday`)
4. Optionally set `TELNYX_API_KEY` for PSTN number management
5. Set `SIP_DOMAIN` to your public FQDN
6. Each user's PJSIP endpoint is auto-provisioned on first call — no manual config

For **Microsoft Teams Direct Routing**: configure Asterisk as the SBC on port 5061 (TLS), point your Teams tenant's voice routing policy at your domain. Users get PSTN calling in Teams without a Microsoft Calling Plan.

---

## Security & Compliance

FaraDayMail ships with a built-in CMMC 2.0 compliance layer:

```bash
# Live compliance posture (admin token required)
curl -H "Authorization: Bearer $TOKEN" https://mail.yourdomain.com/api/audit/cmmc

# Export signed audit log for SIEM / legal hold
curl -H "Authorization: Bearer $TOKEN" "https://mail.yourdomain.com/api/audit/export?fmt=csv" -o audit.csv

# Verify hash chain integrity
curl -H "Authorization: Bearer $TOKEN" https://mail.yourdomain.com/api/audit/verify
```

Every event in the audit log is SHA-256 hash-chained to the previous entry. Tampering with any record breaks the chain and is detected instantly by `/api/audit/verify`.

---

## License

Copyright © 2026 Tarique Khemraj. All rights reserved.  
Proprietary software — not open source.  
See [LICENSE](LICENSE) for terms.

---

## Contact

[t.khemraj@gmail.com](mailto:t.khemraj@gmail.com) · [@tkhemraj](https://github.com/tkhemraj)
