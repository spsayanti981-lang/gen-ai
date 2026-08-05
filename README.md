# Living Ledger — DM Proxy Server

A tiny local server that holds your Gemini/Groq API key so it never
touches the browser or your git history.

## Setup

```bash
cd server
npm install
cp .env.example .env
```

Open `.env` and paste your key in:

```
API_PROVIDER=gemini
GEMINI_API_KEY=your-real-key-here
```

(Use `GROQ_API_KEY` instead if `API_PROVIDER=groq`.)

## Run it

```bash
npm start
```

You should see:

```
Living Ledger DM proxy running on http://localhost:3001 (provider: gemini)
```

Leave this running in a terminal while you play.

## Point the game at it

In `Dungeon-Master-2_0.html`, find these two lines near the top of
the `<script>` block:

```js
const USE_BACKEND_PROXY = false;
const BACKEND_URL = "http://localhost:3001/api/dm";
```

Change `USE_BACKEND_PROXY` to `true`. The API Settings modal will
disappear from the app entirely, since the key now lives only in
your server's `.env` file.

## Why this is safe to push to git

- `.env` is listed in `.gitignore`, so `git add .` / `git push` will
  never include your real key.
- `.env.example` is safe to commit — it's just a template with empty
  values.
- The HTML file no longer contains any key at all once
  `USE_BACKEND_PROXY` is `true`.

If you ever *did* commit a real key by accident, rotate/revoke it in
your provider's dashboard — removing it from a later commit doesn't
remove it from git history.
