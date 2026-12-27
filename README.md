# LootPulse — Every Free Game. Every Launcher. Anytime.

A fast, zero-dependency Progressive Web App (PWA) that aggregates live free games, giveaways, DLCs, beta keys, and free-game news across every major gaming launcher and storefront.

## Supported Launchers & Sources
- **Epic Games Store** — Direct weekly *Free Now* & *Coming Soon* drops with live countdowns
- **GamerPower API** — Active giveaways across **Steam, GOG, PlayStation, Xbox, Nintendo Switch, Itch.io, Ubisoft Connect, EA App, Battle.net, Prime Gaming, Mobile (Android/iOS)**, and **DRM-Free**
- **CheapShark API** — Live 100%-off PC deals across Steam, GOG, Epic, Humble, Fanatical, GreenManGaming & more
- **Gaming News RSS** — Real-time headlines from **PC Gamer**, **Eurogamer**, **Rock Paper Shotgun**, and **IGN**, automatically tagged for freebies, deals, and launchers

## Features
- **Instant Filtering & Search**: Filter by launcher, device (PC / Console / Mobile / Web), type (Full Games / DLC / Beta / Loot), sort by ending soonest / highest value / newest / popular, plus `/` search shortcut
- **Spotlight Hero**: Highlights the top active freebie with live countdown and direct claim link
- **Saved & Claimed Tracker**: Bookmark offers for later and mark games as claimed to track your total USD savings (persisted in `localStorage` with JSON export)
- **Coming Soon View**: Preview upcoming free weekly drops ahead of time
- **Alerts & Feed Health**: Opt-in browser notifications for your selected launchers plus live status of every upstream API/RSS source
- **Installable PWA + Offline Snapshot**: Install on desktop or phone for anytime access, with automatic offline fallback caching via Service Worker

## Quick Start
Requires Node.js 20+. No `npm install` needed.

```bash
cd lootpulse
npm start
```

Open `http://127.0.0.1:4173` in your browser.

## Safe Auto-Claim Companion Watcher
No passwords are ever stored or requested. Instead, the local companion script watches your LootPulse feed and automatically opens the official store claim page in your default browser whenever a new free game drops on your selected launchers:

```bash
node auto-claim-watcher.mjs
```

Customize with env vars (`LAUNCHERS=steam,epic,gog`, `MIN_WORTH=5`, `TYPE=all`, `POLL_MINUTES=5`).
