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

### VoIP (in development)
- WebRTC dial pad built into the Teams panel
- Inbound/outbound PSTN calls via SIP trunk (Telnyx)
- Call history and redial
- Microsoft Teams Direct Routing support (use your own PSTN for Teams Phone)
- coturn TURN/STUN server for NAT traversal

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
| VoIP | WebRTC, FreeSWITCH (mod_verto), coturn |
| PSTN | Telnyx SIP trunk |
| Auth | JWT + WebAuthn (FIDO2) |
| Fonts | Plus Jakarta Sans, Inter |

---

## Requirements

- A Matrix homeserver (Synapse recommended for production, Conduit for lightweight)
- An IMAP/SMTP mail account or self-hosted mail stack (Postfix + Dovecot)
- Node.js 20+ for the backend API
- For VoIP: a Telnyx account and DIDs, FreeSWITCH on your server, coturn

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

## VoIP / PSTN Setup

Full guide in [`docs/voip.md`](docs/voip.md) (in progress).

Short version:
1. Install FreeSWITCH with `mod_verto` enabled
2. Configure your Telnyx SIP trunk as an outbound profile
3. Run coturn on port 3478 (UDP/TCP)
4. Set `TURN_SECRET` and `FREESWITCH_*` env vars
5. Assign DIDs to users in the admin panel

For **Microsoft Teams Direct Routing**: configure FreeSWITCH as the SBC, point your Teams tenant's voice routing policy at your domain on port 5061 (TLS). Users get PSTN calling in Teams without a Microsoft Calling Plan.

---

## License

Copyright © 2026 Tarique Khemraj. All rights reserved.  
Proprietary software — not open source.  
See [LICENSE](LICENSE) for terms.

---

## Contact

[t.khemraj@gmail.com](mailto:t.khemraj@gmail.com) · [@tkhemraj](https://github.com/tkhemraj)
