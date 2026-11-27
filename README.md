# Blockade AI — Browser Edition

A static browser implementation of the 9×8 Blockade game.

## Run locally
Open `index.html` in a browser.

## Publish with GitHub Pages
1. Create a **public** GitHub repository named `blockade-ai`.
2. Upload `index.html`, `app.js`, and this README to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose branch `main`, folder `/(root)`, then Save.
6. Wait for GitHub Pages to publish the site. The URL will be shown in Settings → Pages.

## Updating the site
Replace the changed files in the repository and commit the changes. GitHub Pages republishes the site automatically; the URL stays the same. A visitor may need to refresh the page. If an old script remains cached, use a hard refresh (Cmd+Shift+R).

## Current build
Browser rules build v0.6.2. This is a route-aware heuristic opponent; the PyTorch `best.pt` checkpoint is not running in the browser yet.
