# Pinball People

This is an in-development pinball game with a meta layer, where the ball is replaced by a person (with simple ragdoll physics) and the meta layer involves caring for that person in between games. Occasionally, the person will be launched into an area inside of the table where they discover a new area - perhaps a shop, or a small community of people hiding out in the table that might help to develop the plot.

## Gameplay loop

There are several aspects to the game:

### Pinball

This is the main part of the game. It should be an enjoyable pinball game in its own right. The core difference is that the ball is replaced by a simple ragdoll stick man or woman. There will be a number of predefined characters that you can play with, all with slightly different characteristics, sound effects and simple text dialogue.

### Downtime

You will need to care for the person in between games. You will use points accrued in the game to patch them up after being knocked around the table. Their mood will lower after a few games and you'll need to spend points to cheer them up - different characters will enjoy different things (e.g. buy Dave a beer to cheer him up; Sandra might want some flowers or a steamy romance novel). We may or may not want to work out an exchange rate where points accrued on the table can be swapped for something that sounds like real currency.

### Secret worlds

Most tables will have a secret world (maybe two, in some cases) hidden in the table. You'll need to unlock it by triggering a sequence of events inside the table. Opening up access to the secret world will trigger a scene shift, where you find yourself on a different screen with some dialogue and slightly different mechanics. The purpose of each world is different: some move the plot along, some give you access to new abilities (e.g. passive wealth multipliers, cloning yourself etc).

Ideas for secret worlds:

- Hidden community of ex players
- Sandwich shop
- Cosmetic surgery clinic
- Zoo
- Completely unrelated minigame, e.g. bowling

Accessing secret worlds should, in some cases, allow for some permanent upgrades or progression.

## Plot

This takes place in a sort of dystopian near-future, where violent games are part of the social fabric (think Hunger Games or Running Man). The aim should ultimately be to escape the table. You are the operator/player of the table, but as much a prisoner of the state as the people within it.

## Phaser Mobile Prototype Template

This started as a boilerplate for rapid mobile/web game prototypes with Phaser 4, TypeScript and Vite. Purpose and guidelines: [docs/START_HERE.md](docs/START_HERE.md). Instructions for Claude Code: [CLAUDE.md](CLAUDE.md).

### Commands

Uses [pnpm](https://pnpm.io) (Node 24, see `.nvmrc`).

| Command          | Description                                         |
| ---------------- | --------------------------------------------------- |
| `pnpm install`   | Install dependencies                                |
| `pnpm dev`       | Dev server at `http://localhost:8080`               |
| `pnpm typecheck` | Run `tsc --noEmit`                                  |
| `pnpm build`     | Typecheck, then production build into `dist`        |

### Structure

| Path                      | Description                                              |
| ------------------------- | -------------------------------------------------------- |
| `index.html`, `public/style.css` | Page shell with mobile viewport/touch fixes       |
| `src/game/config.ts`      | Logical resolution (portrait 720x1280) and background    |
| `src/game/main.ts`        | Phaser config; scene list                                |
| `src/game/scenes`         | `Boot` -> `Preload` (all asset loading) -> `Game`        |
| `src/game/util`           | `input.ts` (tap/drag/swipe), `layout.ts`, `audio.ts` stub |
| `public/assets`           | Static assets served at runtime                          |
| `netlify.toml`            | Netlify build config                                     |

### Netlify setup (one-time per site)

Connect the repo in Netlify; `netlify.toml` supplies the build command and publish directory. Then enable branch deploys under Site configuration > Build & deploy > Branches and deploy previews ("All" or the branches you want). Feature branches deploy to `https://<branch>--<site>.netlify.app`.
