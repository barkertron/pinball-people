# Handoff (2026-12-20)

Where work stands, for a new session. Design is in [GAME_DESIGN.md](GAME_DESIGN.md), vocabulary in [GLOSSARY.md](../GLOSSARY.md), and the ball simulation decision in [adr/0001](adr/0001-own-ball-simulation.md). Delete this file once it is out of date.

## State

The first prototype is built. The docs and first version are in `main`. The fixes from the first playtest (full-screen Table, stuck Contestant, one line per Game) are on `feat/pinball-people` in [PR #3](https://github.com/barkertron/pinball-people/pull/3), open when this was written.

## Playtest feedback

The game "plays well". The three fixes above answer the feedback and have not been tried on a phone yet.

## Open question

The request was for the Table to use more of the screen, citing the iOS game "Pinball Deluxe". We stretched the Table to the screen height and kept it all visible. Still to confirm: is that enough, or is a zoomed camera that follows the Contestant wanted? The latter would change the design doc.

## Still to check

- Holding the flippers by touch has not been tested by an agent.
- Flipper feel after the longer flippers and taller Table.
- Whether the open space between bumpers and slingshots on tall screens needs more Table elements.
- Damage rate and the price of beer and patching up are first guesses.
- Dave still speaks on the Downtime screen; remove if that is also too much.

## Testing without a phone

`src/game/sim` has no Phaser dependency, so Node 24 can import it directly to drop the ball around the Table (stuck spots) or run a simple flipping bot (reachability). The throwaway scripts used so far were not kept.

`Phaser` is not a global at runtime, though the types allow it: import what you use (`Math as PMath`). `pnpm build` does not catch this.
