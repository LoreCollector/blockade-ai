# Blockade AI — Browser Edition v0.7

This is a static GitHub Pages website. Replace the repository's `index.html` and `app.js` with these files and commit the changes. Keep the same repository and Pages URL.

## Changes in v0.7
- Reworked two-segment wall-edge collision checks and verified both halves of horizontal and vertical walls in both movement directions.
- Added a mode selector: Play against AI or Two players (local).
- Added Top 5 move analysis for the player whose turn it is.
- Candidate ratings use a Blue-positive / Red-negative scale. Win percentages and percentage-point changes are heuristic estimates derived from route distances and remaining walls; they are not calibrated or measured win rates.
- Wall suggestions now name the two exact squares spanned, using row/column coordinates counted from the top-left of the visible board.
- Clicking a candidate plays that move. Best-move suggestions highlight the destination or wall.
- Undo in local two-player mode undoes one move; in AI mode it undoes the previous player/AI turn pair.

## Publish updates
In the existing GitHub repository, upload/replace `index.html`, `app.js`, and `README.md` in the repository root, then commit. GitHub Pages will publish the update at the same URL. If the old version remains cached, hard-refresh with Cmd+Shift+R.

## Important limitation
This browser build still uses a route-distance heuristic, not the PyTorch `best.pt` neural checkpoint or the MCTS implementation. The win-rate display is explicitly an estimate and should not be treated as an actual calibrated probability.
