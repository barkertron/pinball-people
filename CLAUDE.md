# Phaser mobile prototype template

Purpose: see `docs/START_HERE.md`. This repo is a GitHub template; each game idea gets its own repo created from it.

This repo's game is Pinball People. Before working on it, read `docs/GAME_DESIGN.md` for the design and `GLOSSARY.md` for the vocabulary.

## Workflow when given a game idea

1. Create a feature branch (e.g. `feat/<game-name>`). **Never push to `main`** (also denied in `.claude/settings.json`).
2. Build the game in `src/game/scenes`, replacing the tap-to-score demo in `Game.ts`. Keep mechanics simple but fun; design for portrait phones.
3. Run `pnpm build` (typecheck + production build). It must pass cleanly before any push.
4. Commit and push the feature branch to origin without asking. This is standing authorisation, for non-main branches only.
5. Report the Netlify deploy preview URL for the PR, `https://deploy-preview-<PR number>--pinball-people.netlify.app/`, and how to play.

## Conventions

- Package manager is **pnpm** (`pnpm dev` on port 8080, `pnpm build`). Don't use npm or yarn.
- Phaser 4. Logical resolution lives in `src/game/config.ts` (portrait 720x1280, `Scale.FIT`).
- Use placeholder graphics drawn in code (shapes, text). Audio is optional; call `playSfx` from `src/game/util/audio.ts` (a no-op until sounds are added).
- All asset loading goes in `Preload.ts` (files in `public/assets`) so real assets are easy to drop in later.
- Helpers: `util/input.ts` (tap/drag/swipe), `util/layout.ts` (safe-area coordinates).
- Prefer speed over polish. No tests or linter; `pnpm build` is the only gate.
