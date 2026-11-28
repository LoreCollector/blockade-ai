# Blockade AI — Browser Edition v0.9

This is a static GitHub Pages website. The standard game remains 9×8 with 8 walls per player.

## v0.9 update
- Added board flip control.
- Added show/hide control for the analysis panel.
- Remaining wall counts are now displayed directly on each pawn.
- Configured the existing Render neural-engine address automatically; no manual URL entry is needed.
- Analysis refreshes automatically after completed moves.
- Kept the existing 9×8 rules, New Game, Undo, and game modes.

## Engine notes
The browser still calls the companion Python neural MCTS service at `https://blockade-neural-engine.onrender.com`. The service's simulation settings are configured separately on Render. This release does not change the neural model, MCTS implementation, or board rules.

## Publish
GitHub Pages publishes these repository changes automatically. If the old version remains cached, hard-refresh with Cmd+Shift+R.

## v0.9 follow-up
- Added AI vs AI self-play mode.
- Neural `/move` responses now include the ranked candidates from the same MCTS search.
- The API reuses the root value produced by MCTS rather than running an extra neural-network inference.
- The browser displays the move-analysis results returned with the AI decision instead of immediately launching another full search.
