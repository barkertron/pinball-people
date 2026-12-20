# Playtest round 1: five prototype Tables

Pick a Table from the picker, play a few Games on a phone, and note what you find under each Table. Results here are what justify changing a pattern's `Status` in `patterns.csv` or a number in `targets.json`. Until then, nothing in those files changes.

Limits for each metric are in `targets.json`, under the pattern ID. They are starting guesses.

## Every Table except Original

These "All tables" patterns are on Beginner, Flow, Chaotic and Brutal:

| Pattern | What's on the Table | Check |
|---|---|---|
| PT01 Catch the miss | Standing targets either side of the main ramp (Flow: of the left ramp) | Does a near miss still feel rewarded? |
| PT02 No return fire | Targets angled away from the drain | Any target that fires you straight down the middle? |
| PT03 Open middle | Bumpers kept to the upper third; only sensors (spinner, ramp mouths) in the middle | Do flipper shots get blocked on the way up? |
| PT09 Contestable drain | Return guide on the left wall (not on Brutal); outlanes sized per Table | Count drains where you had no chance to flip |
| PT12 Meaningful launch | One of three top lanes blinks white at launch. Light pull reaches the right lane, medium the middle and a near-full pull the left; a full pull goes round the dome | `skill_shot_success_rate` after ten tries |
| PT16 Score and finish | Lamps under the score; lighting them all pays a JACKPOT that grows each time | Did you chase the score, the lamps, or both? |
| PT18 Small and large payouts | Bumpers, slings, spinner and rollovers pay small; jackpot pays large | `small_reward_interval`, `large_reward_interval` |
| PT19 Feedback ladder | Under 1,000 points: a small grey number. 1,000 to 9,999: yellow text, an edge flash and a short buzz. 10,000 and up: a banner, shake and a long buzz. Buzz is Android only | Could you rank rewards by feedback alone? |

## Original (control)

Layout, physics and scoring as before. Only the PT19 feedback (point pops, flashes, buzz) is new. Compare everything else against this.

## Beginner: PT04, PT08, PT10, PT13, PT26

- **Ball save** for 4 s after each launch ("BALL SAVE" shows at the bottom). The length is a placeholder: no target covers it.
- **Kickbacks** (the arrows at the bottom of each outlane) light when all three top lanes are lit (PT10). Count Games where you earned one.
- **Lower top speed** (PT26): does the Contestant ever arrive at the flippers too fast to react? `top_to_flipper_time`.
- **First 30 s** (PT13): `time_to_first_reward`, `scoring_hits_first_30s`.
- **Fan of shots** (PT04): bank on the left, bumper nest in the centre, ramp on the right. Is the centre easier than the edges? `middle_to_edge_success_ratio`.

## Flow: PT05, PT06

- **Upper flipper** rises with the right half of the screen, together with the lower right flipper. Does sharing the touch zone work, or does it need its own?
- **Loops**: the orbit (blue, left) drops onto the upper flipper; the upper flipper aims at the left ramp; the left ramp returns to the right inlane; the right ramp returns to the left inlane.
- **Combo** = entering a ramp or orbit within 4 s of leaving the last one. The 4 s is a placeholder. `two_shot_combos_per_game`.
- **Smooth return** (PT05): does each ramp and orbit come back somewhere you can play it? `ramp_return_playable_rate`.

## Chaotic: PT08

- **Five-bumper nest** with a spinner on the way in. `bumper_nest_dwell`, `bumper_exit_drain_rate`.
- Is the chaos fun, or does it feel like you lose control (CO11)?

## Brutal: PT11

- **Wide outlanes, no guard, shorter flippers, faster ball.**
- **The PIT** (red target above the striped left outlane) pays 10,000 but rebounds towards the drain. Once you know that, do you still go for it? `risk_shot_attempt_rate`.
- Do drains here feel like your fault (GO04), or like cheating?

## Across the set

- Which Table did you want to play again first (GO11)?
- Gap GA12 says the sources cover single tables, never a set: did these feel different enough from each other?

## Not covered by any pattern

Recorded here rather than invented as rules (see `gaps.csv`):

- Ball save length (CO07) and combo window (PT06 has no time limit): GA04.
- Launch speed range and top-lane positions: set by firing launches in a headless sim so each lane is reachable. GA01 shot geometry.
- Shared touch side for the upper flipper: GA03.

## Results

| Date | Tester | Table | Notes |
|---|---|---|---|
| | | | |
