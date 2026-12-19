# Simulate the Contestant ourselves, not with a physics engine

The Table is simulated by our own small fixed-step code (`src/game/sim`): the Contestant is a single round core, the limbs are cosmetic, and Phaser's Matter and Arcade physics are not used. Pinball depends on precise, tunable flippers and no tunnelling at high speed, and a pure simulation can also be run headlessly to check that shots are reachable.

## Considered Options

- Matter physics with a jointed ragdoll: funnier, but hard to aim, and limbs can snag or slip past flippers.

## Consequences

Every new kind of Table element needs its own collision code. Whether the ball-like core feels right still has to be confirmed by playing on a phone.
