# MemoryBeat

A multiplayer name-that-song game. A 30-second clip plays and you type the title
before anyone else — the faster you are, the more points you get.

**Play it at [beat.jt314.dev](https://beat.jt314.dev).**

- **Solo** — play on your own, and share a link to your settings.
- **Multiplayer** — create a room, share the four-letter code, and play together.
- **Daily challenge** — the same five songs for everyone, once a day, with
  daily, weekly and all-time leaderboards. Needs Discord sign-in.
- **Settings** — song packs or an imported Deezer playlist, difficulty, round
  count, typed answers or multiple choice, and a hardcore mode with no hints.

## Running it

Requires Node 22 or later.

```bash
npm install
npm run build-packs   # fill the song database (needed once on a fresh clone)
npm run build         # build the client
npm start             # http://localhost:3000
```

For client development, run the server and Vite side by side:

```bash
npm start             # game server on :3000
npm run dev           # client with hot reload on :5173
```

Optionally, pre-resolve the most popular songs so games start instantly:

```bash
npm run warm
```

## Configuration

Everything is optional. Put it in `.env` (see `.env.example`).

| Variable | What it does |
| --- | --- |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Turns on the daily challenge |
| `PUBLIC_URL`, `SESSION_SECRET` | Public origin and cookie secret for sign-in |
| `DAILY_SALT` | Keeps the daily schedule from being computed from the source |
| `LASTFM_API_KEY` | Builds the genre packs and improves popularity ranking |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Spotify playlist import (needs Premium; off by default) |
| `PORT` | Server port, default 3000 |

## Where the music comes from

Songs are matched to 30-second previews from the public
[iTunes Search API](https://performance-partners.apple.com/search-api). No audio
is stored in the repo: clips are fetched at runtime and served through the game
server, so the answer is never visible in the browser's network tab.

## Song packs

Packs are generated into `data/memorybeat.db` by `npm run build-packs`.

| Pack | Source |
| --- | --- |
| All Time | the best-known 150 of each decade |
| 70s – 20s | Billboard Year-End Hot 100 lists, via Wikipedia |
| Pop, Rap, K-Pop, Classical, EDM | Last.fm tags (needs `LASTFM_API_KEY`) |

Useful flags: `--decades`, `--genres`, `--enrich`, `--score`. Restart the server
after a rebuild. To add a pack, add an entry to `DECADES` or `GENRES` in
`scripts/build-packs.js`.

## Layout

```
server/       Express + Socket.IO: rooms, rounds, scoring, daily, iTunes lookups
  playlists/  playlist import (Deezer, Spotify)
scripts/      build-packs and its data sources
client/       React app, built by Vite into client/dist
shared/       data used by both, like the FAQ
data/         song database, iTunes cache, runtime state (mostly gitignored)
```

Rooms live in memory, so restarting the server ends any game in progress.

Made by Nisc_ and jt314.
