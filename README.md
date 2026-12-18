# CineWorld

A responsive movie discovery website powered by the TMDB API.

## Files
- `index.html` — page structure
- `style.css` — responsive dark cinematic design
- `app.js` — TMDB search, trending, upcoming and movie details

## Run locally
Open `index.html` in a browser. For best results, use a local static server (for example VS Code Live Server).

## Connect TMDB
1. Open the website.
2. Select the ⚙ settings button.
3. Paste your TMDB API Key (v3 auth) and save.
4. Trending, upcoming and search results will load.

The key is stored in this browser's local storage, not in the repository. This is convenient for a personal prototype but **not secure for a public production website**: browser users can inspect requests and recover the key. For public deployment, put TMDB requests behind a backend/serverless proxy and follow TMDB's branding and API terms.

This product uses the TMDB API but is not endorsed or certified by TMDB.
