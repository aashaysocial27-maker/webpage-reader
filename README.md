# Webpage Reader

Paste a link → get a clean, distraction-free reading view → optionally have it read aloud.

## Run
    npm install
    npm start        # open http://localhost:3000

You can also open `http://localhost:3000/?url=<article-url>` directly.

## Deploy to Vercel
1. Go to https://vercel.com/new and import this GitHub repo.
2. Leave the settings as detected (Framework: Other) and click **Deploy**.

`public/` is served as the site and `api/read.js` runs as a serverless function. Every push to `main` redeploys automatically.

## Features
- Extracts the main article (Mozilla Readability — same engine as Firefox Reader View)
- Read aloud with the browser's built-in voices; current paragraph is highlighted and auto-scrolled
- Click any paragraph to start reading from there; pause / resume / stop
- Voice and speed picker, font size A−/A+, light / sepia / dark themes (remembered)
