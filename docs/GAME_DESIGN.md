# Pinball People: game design

Vocabulary is defined in [GLOSSARY.md](../GLOSSARY.md).

## Premise

A dystopian near-future where violent games are part of the social fabric. The Operator and the Contestants are both prisoners, and the aim is for them to escape together. Contestants who trust the Operator reveal secrets and help with the escape, so looking after them is how the plot advances.

## Tone

Darkly comic against a bleak backdrop. Injuries are slapstick (bruises, bandages, dizziness), with no gore.

## Loop

1. **Game**: one Contestant, three Drains. Damage builds up across all three.
2. **Downtime**: follows every Game. The Operator spends what was earned to patch up and cheer up the Contestant, and can skip it.
3. **Secret Worlds**: reached from inside a Table.

Contestants cannot die or be lost for good. Neglect makes them worse to play (sluggish, sulky, lower scoring) and is always recoverable.

## Pinball

It should be enjoyable pinball in its own right, with a person as the ball.

- The whole Table fits on one portrait screen, with no camera scrolling. It fills the screen, stretching to the phone's height.
- Holding the left or right half of the screen raises that flipper. Pull down and release to launch. No nudge or tilt yet.
- The Contestant is a round, ball-like core that does all the colliding, with limbs that trail for show. This keeps shots aimable; impacts and limp poses sell the ragdoll. The prototype has to confirm it feels right.

## Care and economy

- Each Contestant has two care stats, Health and Mood.
- Trust is separate and slow-moving: good care raises it, neglect only stalls it, and reaching thresholds unlocks that Contestant's story.
- Scrip is shared by the Operator across all Contestants.
- Low Health makes them sluggish. Low Mood makes them sulky and lowers scoring.
- Points convert into Scrip after each Game. Points can be huge while prices stay small (a beer costs 3 Scrip).
- A Contestant recovers a little by themselves each Downtime, so being broke is never a dead end.

## Contestants

A set of predefined people, each with slightly different handling, sounds, lines of text and tastes. For example, Dave is cheered up by a beer, and Sandra by flowers or a steamy romance novel.

The Operator starts with one Contestant and unlocks others through the Table and its Secret Worlds. Each keeps their own Health, Mood and Trust.

## Secret Worlds

Most Tables hide one, sometimes two. Some advance the plot, some grant abilities (passive wealth multipliers, cloning), and some give permanent upgrades.

Ideas: a hidden community of ex-Contestants, a sandwich shop, a cosmetic surgery clinic, a zoo, an unrelated mini-game such as bowling.

A Secret World's trigger sequence must be completed within a single Game: it survives Drains and resets when the Game ends. Each visit needs the sequence again.

Permanent upgrades belong to the Operator and apply to every Contestant.

The first Secret World to build, after the first prototype, is the ex-Contestant community. It carries the plot and doubles as the first shop.

## Ending

Enough Trust plus key discoveries, spread over several Tables, lets the Operator and Contestants break out. Plot beats stay unwritten until the pinball is proven fun.

## First prototype

One Table, Dave as the only Contestant, and one simple Downtime screen. It tests whether a ragdoll makes enjoyable pinball, and whether caring for the person adds anything.

**Table**: two flippers, a launcher, three bumpers, a pair of slingshots, a bank of three drop targets and one ramp or loop. No theme art yet.

**Dave**: beer is his favourite thing, and during a Game he says just one line, at the final Drain. More chatter than that is annoying.

**Rules**:

- At zero Health the Game carries on, with Dave at his most sluggish.
- Health, Mood, Scrip and high score survive closing the browser.

**Left out**: Trust, other Contestants, Secret Worlds, upgrades and audio files. Sound calls still go in, ready for real files.

**Success**: on a phone, you can hit a target you're aiming at more often than not, and you want another Game after Downtime. If aiming fails, revisit the ragdoll physics before adding anything else.

## Open items

To settle in a later round of work:

- **Table design**: four prototype Tables (Beginner, Flow, Chaotic, Brutal) sit beside the first one, chosen from a picker. Each is built round one kind of table from the pattern library. Round 1 playtests (`docs/pinball/playtests/round-1.md`) decide which direction to take further.
- **Table size**: the Table fills the screen height and stays fully visible. Still to decide: is that enough, or do we want a zoomed camera that follows the Contestant, as in Pinball Deluxe?
- **Economy numbers**: the damage rate and the prices of beer and patching up are first guesses.
- **Downtime chatter**: Dave still speaks on the Downtime screen. Remove that if it is also too much.
