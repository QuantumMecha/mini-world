# Mini World

A cosy 2.5D town-rebuilding puzzle, inspired by Dark Cloud's Georama.
Level 1: **Hushwood Hollow**, a forest island with 10 villagers to make happy.

Design: [DESIGN.md](DESIGN.md)

## Play

No build step. Serve the folder and open it:

```
python3 -m http.server 8765
# then open http://localhost:8765
```

Progress saves in the browser (localStorage). "New game" on the title screen wipes it.

## Files

- `js/data.js` — map, pieces, villagers, wish text, start pieces (`START`) and each villager's `gift`. Most tweaks happen here.
- `js/rules.js` — the wish and secret-wish rules.
- `js/game.js` — state, undo, talking to villagers, gifts, saving.
- `js/world.js`, `js/models.js` — the 3D island and models (Three.js, in `vendor/`).
- `js/ui.js`, `js/main.js` — screens and controls.

## How it plays

Click a villager to hear how they feel. The first time someone is happy, they give you
new pieces (their `gift`). You start with only a few pieces and 3 homes, so you unlock the
town bit by bit, borrowing pieces (and homes) from villagers who've already given their gift.
Secret wishes give decorations. Goal: everyone happy at the same time.

## Checking the level is solvable

```
node tools/solve.mjs [runs] [main|tidy|all] [steps]
node tools/chain.mjs
```

`solve.mjs` searches for final layouts using every piece you can own: everyone happy (`main`),
plus every door on a path (`tidy`), plus every secret wish (`all`).
`chain.mjs` checks the gifts unlock everyone, round by round, starting from `START`.
Run both after changing wishes, gifts or piece counts.
