// The Contestant's round core, simulated in small fixed steps. Pure logic, no
// Phaser, so it can be run headlessly. See docs/adr/0001.

import {
    BALL_RADIUS, BUMPERS, DRAIN_Y, FLIPPERS, FLIPPER_BASE_RADIUS, FLIPPER_TIP_RADIUS, GRAVITY,
    PLUNGER_REST, RAMP_EXIT_SPEED, RAMP_MIN_SPEED, RAMP_MOUTH, RAMP_PATH, SLINGS, TARGETS, WALLS
} from './table.ts';
import type { Point, Wall } from './table.ts';

export type SimEvent =
    | { type: 'bumper'; index: number }
    | { type: 'sling'; index: number }
    | { type: 'target'; index: number }
    | { type: 'bank' }
    | { type: 'ramp' }
    | { type: 'impact'; speed: number }
    | { type: 'drain' };

export const STEP = 1 / 600;

const MAX_SPEED = 2600;
const FLIPPER_SPEED = 15;           // radians per second
const BUMPER_KICK = 750;
const SLING_KICK = 650;
const RAMP_TIME = 1.1;              // seconds spent riding the ramp
const BANK_RESET = 1.2;

export interface Flipper { angle: number; velocity: number; held: boolean }

export class Pinball
{
    x = PLUNGER_REST.x;
    y = PLUNGER_REST.y;
    vx = 0;
    vy = 0;
    // 0 (fresh) to 1 (battered): adds drag and weakens bumper kicks.
    sluggishness = 0;
    drained = false;
    rampTime = -1;
    readonly flippers: Flipper[] = FLIPPERS.map(f => ({ angle: f.rest, velocity: 0, held: false }));
    readonly targetsDown = TARGETS.map(() => false);
    private bankTimer = 0;
    private stillTime = 0;
    private events: SimEvent[] = [];

    reset ()
    {
        this.x = PLUNGER_REST.x;
        this.y = PLUNGER_REST.y;
        this.vx = this.vy = 0;
        this.drained = false;
        this.rampTime = -1;
        this.stillTime = 0;
    }

    get onPlunger ()
    {
        return this.x > 630 && this.y > PLUNGER_REST.y - 4 && Math.abs(this.vy) < 60;
    }

    // power: 0 to 1
    launch (power: number)
    {
        if (!this.onPlunger) return;
        this.vy = -(1500 + 750 * Math.max(0, Math.min(1, power)));
    }

    // Advances by one STEP and returns what happened.
    step (): SimEvent[]
    {
        this.events = [];
        this.moveFlippers();
        this.tickBank();
        if (this.drained) return this.events;

        if (this.rampTime >= 0) {
            this.rideRamp();
            return this.events;
        }

        this.vy += GRAVITY * STEP;
        const drag = 1 - (0.08 + 0.3 * this.sluggishness) * STEP;
        this.vx *= drag;
        this.vy *= drag;
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > MAX_SPEED) {
            this.vx *= MAX_SPEED / speed;
            this.vy *= MAX_SPEED / speed;
        }
        this.x += this.vx * STEP;
        this.y += this.vy * STEP;

        for (const wall of WALLS) this.hitWall(wall);
        SLINGS.forEach((_, i) => this.hitSling(i));
        BUMPERS.forEach((_, i) => this.hitBumper(i));
        TARGETS.forEach((_, i) => this.hitTarget(i));
        this.flippers.forEach((_, i) => this.hitFlipper(i));
        this.enterRamp();
        this.unstick();

        if (this.y > DRAIN_Y) {
            this.drained = true;
            this.events.push({ type: 'drain' });
        }
        return this.events;
    }

    flipperTip (i: number): Point
    {
        const def = FLIPPERS[i];
        const { angle } = this.flippers[i];
        return { x: def.pivot.x + Math.cos(angle) * def.length, y: def.pivot.y + Math.sin(angle) * def.length };
    }

    private moveFlippers ()
    {
        this.flippers.forEach((f, i) => {
            const def = FLIPPERS[i];
            const goal = f.held ? def.up : def.rest;
            const max = FLIPPER_SPEED * STEP;
            const delta = Math.max(-max, Math.min(max, goal - f.angle));
            f.angle += delta;
            f.velocity = delta / STEP;
        });
    }

    // Pushes the Contestant out of a surface and bounces them off it. Returns
    // the speed of the impact, or -1 if there was no contact.
    private collide (
        cx: number, cy: number, radius: number, bounce: number,
        surfaceVx = 0, surfaceVy = 0, kick = 0
    ): number
    {
        const dx = this.x - cx;
        const dy = this.y - cy;
        const dist = Math.hypot(dx, dy);
        const min = BALL_RADIUS + radius;
        if (dist >= min || dist === 0) return -1;

        const nx = dx / dist;
        const ny = dy / dist;
        this.x = cx + nx * min;
        this.y = cy + ny * min;

        const into = (this.vx - surfaceVx) * nx + (this.vy - surfaceVy) * ny;
        if (into >= 0) return 0;

        // Slow contacts don't bounce, so the Contestant can roll and rest.
        const e = -into < 90 ? 0 : bounce;
        this.vx -= (1 + e) * into * nx;
        this.vy -= (1 + e) * into * ny;

        if (kick) {
            const out = this.vx * nx + this.vy * ny;
            if (out < kick) {
                this.vx += (kick - out) * nx;
                this.vy += (kick - out) * ny;
            }
        }
        if (-into > 500) this.events.push({ type: 'impact', speed: -into });
        return -into;
    }

    private closest (a: Point, b: Point)
    {
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((this.x - a.x) * abx + (this.y - a.y) * aby) / (abx * abx + aby * aby)));
        return { x: a.x + abx * t, y: a.y + aby * t, t };
    }

    private hitWall (wall: Wall)
    {
        const c = this.closest(wall.a, wall.b);
        const n = wall.oneWay;
        if (n) {
            const side = (this.x - c.x) * n.x + (this.y - c.y) * n.y;
            if (side < 0 || this.vx * n.x + this.vy * n.y >= 0) return;
        }
        this.collide(c.x, c.y, 0, wall.bounce ?? 0.4);
    }

    private hitSling (index: number)
    {
        const [top, corner, bottom] = SLINGS[index].points;
        this.hitWall({ a: top, b: corner });
        this.hitWall({ a: corner, b: bottom });

        const c = this.closest(top, bottom);
        // Only a firm hit on the middle of the face fires the sling.
        const nx = this.x - c.x;
        const ny = this.y - c.y;
        const approach = -(this.vx * nx + this.vy * ny) / (Math.hypot(nx, ny) || 1);
        const fires = c.t > 0.15 && c.t < 0.85 && approach > 220;
        if (this.collide(c.x, c.y, 0, 0.4, 0, 0, fires ? SLING_KICK : 0) > 0 && fires) {
            this.events.push({ type: 'sling', index });
        }
    }

    private hitBumper (index: number)
    {
        const b = BUMPERS[index];
        const kick = BUMPER_KICK * (1 - 0.25 * this.sluggishness);
        if (this.collide(b.x, b.y, b.r, 0.5, 0, 0, kick) > 0) {
            this.events.push({ type: 'bumper', index });
        }
    }

    private hitTarget (index: number)
    {
        if (this.targetsDown[index]) return;
        const t = TARGETS[index];
        const c = this.closest(t.a, t.b);
        if (this.collide(c.x, c.y, 4, 0.5) > 60) {
            this.targetsDown[index] = true;
            this.events.push({ type: 'target', index });
            if (this.targetsDown.every(Boolean)) {
                this.bankTimer = BANK_RESET;
                this.events.push({ type: 'bank' });
            }
        }
    }

    private tickBank ()
    {
        if (this.bankTimer <= 0) return;
        this.bankTimer -= STEP;
        if (this.bankTimer <= 0) this.targetsDown.fill(false);
    }

    private hitFlipper (index: number)
    {
        const def = FLIPPERS[index];
        const f = this.flippers[index];
        const c = this.closest(def.pivot, this.flipperTip(index));
        const radius = FLIPPER_BASE_RADIUS + (FLIPPER_TIP_RADIUS - FLIPPER_BASE_RADIUS) * c.t;
        // Velocity of the flipper surface at the contact point.
        const rx = c.x - def.pivot.x;
        const ry = c.y - def.pivot.y;
        this.collide(c.x, c.y, radius, 0.25, -f.velocity * ry, f.velocity * rx);
    }

    private enterRamp ()
    {
        const near = Math.hypot(this.x - RAMP_MOUTH.x, this.y - RAMP_MOUTH.y) < RAMP_MOUTH.r;
        if (near && this.vy < -RAMP_MIN_SPEED) {
            this.rampTime = 0;
            this.events.push({ type: 'ramp' });
        }
    }

    private rideRamp ()
    {
        this.rampTime += STEP;
        const progress = Math.min(1, this.rampTime / RAMP_TIME) * (RAMP_PATH.length - 1);
        const i = Math.min(RAMP_PATH.length - 2, Math.floor(progress));
        const a = RAMP_PATH[i];
        const b = RAMP_PATH[i + 1];
        this.x = a.x + (b.x - a.x) * (progress - i);
        this.y = a.y + (b.y - a.y) * (progress - i);
        if (this.rampTime >= RAMP_TIME) {
            this.rampTime = -1;
            this.vx = 0;
            this.vy = RAMP_EXIT_SPEED;
        }
    }

    // Kicks a Contestant who has come to rest somewhere they shouldn't.
    private unstick ()
    {
        const resting = Math.hypot(this.vx, this.vy) < 25 && !this.onPlunger && !this.flippers.some(f => f.held);
        this.stillTime = resting ? this.stillTime + STEP : 0;
        if (this.stillTime > 2) {
            this.stillTime = 0;
            this.vx = this.x < 330 ? 200 : -200;
            this.vy = -500;
        }
    }
}
