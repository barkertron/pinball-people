# Phaser Mobile Prototype Template

Boilerplate for rapid mobile/web game prototypes with Phaser 4, TypeScript and Vite. Purpose and guidelines: [docs/START_HERE.md](docs/START_HERE.md). Instructions for Claude Code: [CLAUDE.md](CLAUDE.md).

## Commands

Uses [pnpm](https://pnpm.io) (Node 24, see `.nvmrc`).

| Command          | Description                                         |
| ---------------- | --------------------------------------------------- |
| `pnpm install`   | Install dependencies                                |
| `pnpm dev`       | Dev server at `http://localhost:8080`               |
| `pnpm typecheck` | Run `tsc --noEmit`                                  |
| `pnpm build`     | Typecheck, then production build into `dist`        |

## Structure

| Path                      | Description                                              |
| ------------------------- | -------------------------------------------------------- |
| `index.html`, `public/style.css` | Page shell with mobile viewport/touch fixes       |
| `src/game/config.ts`      | Logical resolution (portrait 720x1280) and background    |
| `src/game/main.ts`        | Phaser config; scene list                                |
| `src/game/scenes`         | `Boot` -> `Preload` (all asset loading) -> `Game`        |
| `src/game/util`           | `input.ts` (tap/drag/swipe), `layout.ts`, `audio.ts` stub |
| `public/assets`           | Static assets served at runtime                          |
| `netlify.toml`            | Netlify build config                                     |

## Netlify setup (one-time per site)

Connect the repo in Netlify; `netlify.toml` supplies the build command and publish directory. Then enable branch deploys under Site configuration > Build & deploy > Branches and deploy previews ("All" or the branches you want). Feature branches deploy to `https://<branch>--<site>.netlify.app`.
