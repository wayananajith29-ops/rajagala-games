# Rajagala Play · Heritage Gaming Arcade

**Version 3.2.0** · Discover History. Play the Adventure.

Rajagala Play is a static mobile-first arcade with 18 original mini-games inspired by the heritage of Rajagala, Sri Lanka. Visitors can play as guests. The app keeps profiles, progress, personal bests and rankings in browser storage on the current device.

## Run locally (V3.2 repair)

1. Extract the entire ZIP into a new folder.
2. Open `rajagala-play/Rajagala_Play_Offline.html` in Chrome or Edge. Alternatively, double-click `START.bat` or `index.html`.
3. No Node.js, Python, internet connection or installation is required for local single-file play.

Do not open the HTML from inside the ZIP or from the Google Drive preview. Download and extract it first. The offline HTML includes all 18 games and their assets. Local browser storage availability varies. The hosted website is intended to use a service worker for repeat offline visits.

## Publish the static website

Use the contents of the extracted `rajagala-play` folder as the source. Keep `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `css/`, `data/`, and `js/` and `games/` in the same layout. The README, scripts, and test evidence are optional on the host.

### GitHub Pages

1. Create a GitHub repository such as `rajagala-play`. Upload the extracted folder's **contents** so `index.html` is at the repository root. Commit to `main`.
2. In **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**. Save.
3. Use the HTTPS URL shown by GitHub when deployment completes. The repository subdirectory is part of the URL, including its trailing slash. Relative paths keep resources and the service worker inside that directory.
4. Open at least one game and confirm the Settings page eventually reports **Offline ready**.

### Cloudflare Pages

1. In the Cloudflare dashboard, go to **Workers & Pages → Create application → Pages**.
2. Connect the Git repository, choose `main`, and select **None** for the framework preset.
3. Leave the build command empty and use the project root as the output directory. Confirm that the deployment root contains `index.html`. If your Pages configuration expects a named folder, place the runtime files and folders listed above into a folder named `public` and select `public` as the output directory.
4. Alternatively, use Pages **Direct Upload** and upload a folder containing the runtime files at its root. Open the HTTPS URL Cloudflare displays.

### Netlify

1. Use Netlify's manual site deployment and drop the folder containing the website files, or import the Git repository.
2. For a Git deployment, leave the build command empty and set the publish directory to the folder containing `index.html`, usually the repository root.
3. Open Netlify's assigned HTTPS URL and verify the home page and a game.

## Exhibition setup

1. Open the published HTTPS page on your kiosk or display computer.
2. Open **Exhibition mode** in the footer. Enable exhibition mode and select an idle period. **Kiosk fullscreen** appears when supported.
3. Paste your published public URL into **Exhibition QR code**. Generate and download the PNG. The code is generated locally.
4. Scan the code on a guest phone using cellular data or exhibition Wi-Fi. The QR URL must be accessible to visitors. A private review link requires the owner's sign-in and is unsuitable for visitor signage.
5. Test short games at the venue. Use exhibition quick play, the pause/restart toolbar, and the volume slider. Idle redirection protects active or paused rounds.

## Install and verify offline play

- **Android:** Open the published page in Chrome. Use **Install arcade** in Settings when offered, or open Chrome’s menu and select **Install app** or **Add to Home screen**.
- **iPhone or iPad:** Open the page in Safari, open **Share**, and select **Add to Home Screen**. Then launch it from the Home Screen.
- **Verify:** While online, open Settings and wait for **Offline ready**. Use **Check download** to reverify. Turn off connectivity, reopen the same installed app or URL, and start a game. Keep the same address and browser profile used during download.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Blank page when opening the source index | Start the local server or open the single-file edition. |
| Assets load at the origin but fail under a repository subdirectory | Deploy all website folders at the same level as the index. Open the project URL with its trailing slash. |
| Offline downloads remain incomplete | Use localhost or HTTPS, ensure all runtime assets are deployed, reload while online, and check Settings. |
| An old release is still visible | Reload after the new service worker activates. If necessary, clear the site's cache and reopen online. Clearing all site data also erases local progress. |
| Audio is silent | Interact with the page once and check master and effects volume. Browser autoplay restrictions apply. |
| Data does not follow a visitor to another phone | Scores are saved in each browser's local profile. |
| A QR code fails from a phone | Verify the HTTPS URL without your signed-in browser session and regenerate the code from the correct address. |

## Develop and test

The production site is buildless. Browser tests and regeneration tools use Node.js 22 or newer.

```sh
npm install
npx playwright install chromium
npm test
npm run dev
```

In a second terminal run `npm run test:browser`. It uses the local server by default. Set `RAJAGALA_URL` to a different preview URL. For a repository-style path, start the server with `RAJAGALA_PREFIX=/arcade` and set the URL to `http://localhost:4173/arcade/`. `RAJAGALA_CHROMIUM` and `RAJAGALA_PLAYWRIGHT` can select existing Chromium and Playwright installations. Use `node tests/browser-extra.cjs` for supplementary touch tests. Set `RAJAGALA_STANDALONE` to the optional HTML file to include offline single-file validation.

After source edits, run `python scripts/standalone.py` to rebuild both self-contained entry points, then `npm run build:cache` to refresh the service worker.

- `js/game-engine.js` owns lifecycle, input, animation timing, score and pause. Each module in `games/` exports `create(api)`.
- `js/progression.js` owns the versioned profile schema, experience, daily challenge and ranking data.
- `data/` contains game metadata, translations, Brahmi letters and the heritage notes with references.
- `docs/TESTING.md`, `docs/LIMITATIONS.md`, `docs/ATTRIBUTION.md`, and `docs/screenshots/` contain release evidence and references.
