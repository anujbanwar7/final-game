# Snooze Monster — Midnight Debugger

A five-level original retro purple arcade platformer based on the supplied Snooze Monster concept art. Jump through a bedroom, collect optional stars, avoid roaming monsters and distractions, and reach a glowing computer to repair a short C++ program.

## Run locally (Node.js + Express)
Requirements: Node.js 22.13+ (Node 24 recommended) and npm.

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000. Express serves the game and validates repairs through POST /api/check. The static hosted version uses the identical challenge validator in the browser and requires no Node server.

```bash
npm test
```

## Controls
- Move: A/D or Left/Right arrow
- Jump: Space, W or Up arrow; tap again in the air for a double jump
- Interact: E / Enter (the computer also opens automatically)
- Pause: Escape or the pause icon
- Touch: on-screen move/jump/interact buttons

Each level starts with three hearts and a countdown. Stars are optional (100 points each). Touching a bed costs 15 seconds, a phone costs 10 seconds, and a controller costs one life. Each distraction can penalize once per level and dims after contact. Collect clock power-ups (+20 seconds), shield power-ups (block one life loss), or heart power-ups (+1 life, or 100 points at full health). Gold flags save a checkpoint. The five platform arrangements have different paths and optional alternate routes; the timer stops during the code challenge. Correcting the bug unlocks the next level. Hints, reset, and immediate feedback are available. Your best score and sound preference are stored locally.

## Stack
- HTML5 and CSS: responsive retro arcade interface
- Vanilla JavaScript: Canvas 2D rendering, physics, input, scoring and UI
- TypeScript: five puzzles and token-based answer validation in src/puzzles.ts
- Node.js + Express.js: local static server and JSON validation API
- No React or Vue required, so the game is simple to run and modify

## Project structure
- dist/index.html — UI
- dist/style.css — styling and responsive layouts
- dist/game.js — platform engine and interface
- dist/puzzles.js — built TypeScript puzzle module
- dist/assets/ — original student, monster, furniture sprite PNGs
- src/puzzles.ts — puzzle source and checking logic
- scripts/build.mjs — translates TypeScript into JavaScript
- tests/puzzles.test.mjs — answer validation tests
- server.mjs — Express server

## Challenges
1. Missing semicolon
2. Incorrect output operator
3. Misspelled return keyword
4. Assignment instead of equality comparison
5. Off-by-one loop condition

This is an educational prototype, not a C++ compiler. The checker validates the intended minimal changes, tolerating formatting and comments; it does not execute arbitrary code or accept every mathematically equivalent implementation. The actual output displayed is the expected result for a successful repair.
