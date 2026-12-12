# Whisper Atelier v3 — whisperselling.xyz

Light Translucent Frosted-Grey UI with Animated Water Waves, Floating Sailboat & Water-Boat Page Transitions — Mobile-First + Desktop Premium Dashboard.

Direct Telegram: [@Be5ng](https://t.me/Be5ng)

## Highlights (v3)
- **Frosted Translucent Grey + Animated Water & Boat Theme**: Calm misty-grey glassmorphism with multi-layer undulating water waves, a sailing boat gliding across the horizon, and smooth water-boat page transitions.
- **Mobile-First App Experience**: Native bottom navigation dock (`Home`, `Timer`, `Vaults`, `Profile`), safe-area padding, `100dvh` chat layout, and thumb-friendly controls.
- **3 Featured Room Cards on Dashboard -> Dedicated Pages**:
  1. **Couple & Vault Room** -> Tap to open dedicated page with **Instant Couple Room** (zero-log) + **Permanent Couple Vault** (PIN-locked saved chats + `.txt` backup export).
  2. **Timer & No-SS Room** -> Tap to open dedicated page with **Countdown Timer Room** (5m / 15m / 30m / 60m / custom up to 180m, live `MM:SS` header clock, `+5m` extend, auto-destruct at `00:00`) + **1-Time No-SS Vanish Room** (passcode, Anti-Screenshot Shield, watermark, instant Burn 🔥).
  3. **Random Match** -> Tap to open dedicated live matchmaking page with instant Next/Skip.
- **Full Media & Calls Everywhere**: 1x View-Once photos, normal photos, voice notes, and WebRTC P2P HD Voice & Video calls.
- **Mandatory Profile + Live Dashboard**: Users create their name/avatar/vibe first; live online users, active rooms, saved vaults, and queue counts update in real time.

## Quick Deploy (Heroku + Vercel)
1. **Heroku**: Push this folder to GitHub & deploy on Heroku (`Procfile` ready). Attach **Heroku Postgres** add-on so Permanent Couple Vault chats persist across dyno restarts.
2. **Vercel**: Import the same GitHub repo (`vercel.json` points to `public/`), attach `whisperselling.xyz`, and verify `HEROKU_BACKEND_URL` in `public/config.js` matches your Heroku backend URL (e.g. `https://api.whisperselling.xyz`).
