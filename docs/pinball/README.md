# Pinball design library

Rules for what makes a table fun, with the evidence behind them. These files are the master copy. The original Claude sheet is a snapshot from 20 December 2026.

| File | ID | What it holds |
|---|---|---|
| `patterns.csv` | PT | Design rules: what to do, how to measure it, and the tables it suits. Start here. |
| `targets.json` | PT | Minimum and maximum values for each pattern, for tests and tuning |
| `components.csv` | CO | Table parts, their risks, and notes for phone screens |
| `goals.csv` | GO | What the player should feel |
| `claims.csv` | CL | The evidence: source, kind and trust rating |
| `gaps.csv` | GA | What the sources do not cover |
| `sources.csv` | | Where the claims came from |
| `playtests/` | | One checklist per round of prototype Tables, with results |

## How the files link

Each pattern lists the components, goals and claims it uses, by ID. `components.csv` and `goals.csv` also list the claims behind them. The `Source` column in `claims.csv` matches `sources.csv`.

To find every pattern that uses ramps, search `patterns.csv` for `CO09`.

## What is evidence and what is not

- **Claims** are paraphrased from five sources. They were taken from detailed extracts, so check the source before quoting one. Most are opinion or criticism, not tested findings.
- **Design rules, measures, phone notes and trust ratings** are judgement built on the claims.
- **Every number in `targets.json` is a starting guess.** Replace them with playtest results.

## Targets

Each target has a `check` field:

- `simulation`: can be measured by firing many balls at a table automatically
- `playtest_log`: needs logs from real players
- `human_playtest`: needs someone to watch or ask

A target suits only the tables named in the pattern's `Suits` column. Do not apply all 26 patterns to one table.

## Changing things

- Never reuse or renumber an ID. Add new ones at the end, and mark unwanted patterns `Drop`.
- `Status` is one of `Untested`, `Testing`, `Keep`, `Revise` or `Drop`.
- When a number changes, say in the commit what result prompted it.
- Wrap any CSV cell that contains a comma in double quotes.
