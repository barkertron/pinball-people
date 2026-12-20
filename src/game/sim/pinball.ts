// The Contestant's round core, simulated in small fixed steps. Pure logic, no
// Phaser, so it can be run headlessly. See docs/adr/0001.

import { BALL_RADIUS, BASE_HEIGHT, FLIPPER_BASE_RADIUS, FLIPPER_TIP_RADIUS, GRAVITY, RAMP_MIN_SPEED } from './table.ts';
import type { Point, Table, Wall } from './table.ts';

export type SimEvent =
    | { type: 'bumper'; index: number }
    | { type: 'sling'; index: number }
    | { type: 'target'; bank: number; index: number }
    | { type: 'bank'; bank: number }
    | { type: 'standup'; index: number }
    | { type: 'path'; index: number }
    | { type: 'pathExit'; index: number }
    | { type: 'rollover'; index: number }
    | { type: 'lanes'; group: number }
    | { type: 'spin'; index: number }
    | { type: 'kickback'; index: number }
    | { type: 'impact'; speed: number }
    | { type: 'drain' };

export const STEP = 1 / 600;

const BANK_RESET = 1.2;
const KICKBACK_SPEED = 1900;
const SPIN_DECAY = 14;              // turns per second, per second

export interface Flipper { angle: number; velocity: number; held: boolean }

export class Pinball
{
    x = 0;
    y = 0;
    vx = 0;
    vy = 0;
    // 0 (fresh) to 1 (battered): adds drag and weakens bumper kicks.
    sluggishness = 0;
    drained = false;
    // Path being ridden, or -1.
    riding = -1;
    rideTime = 0;
    readonly table: Table;
    readonly flippers: Flipper[];
    readonly banksDown: boolean[][];
    readonly lit: boolean[];                     // rollovers
    readonly kickbackLit: boolean[];
    readonly spinners: { angle: number; speed: number }[];
    readonly standupFlash: number[];
    private bankTimers: number[];
    private inside: boolean[];                   // rollovers the Contestant is over
    private stillTime = 0;
    private px = 0;
    private py = 0;
    private events: SimEvent[] = [];

    constructor (table: Table)
    {
        this.table = table;
        this.flippers = table.flippers.map(f => ({ angle: f.rest, velocity: 0, held: false }));
        this.banksDown = table.banks.map(bank => bank.map(() => false));
        this.bankTimers = table.banks.map(() => 0);
        this.lit = table.rollovers.map(() => false);
        this.inside = table.rollovers.map(() => false);
        this.kickbackLit = table.kickbacks.map(() => false);
        this.spinners = table.spinners.map(() => ({ angle: 0, speed: 0 }));
        this.standupFlash = table.standups.map(() => 0);
        this.reset();
    }

    reset ()
    {
        this.x = this.px = this.table.plungerRest.x;
        this.y = this.py = this.table.plungerRest.y;
        this.vx = this.vy = 0;
        this.drained = false;
        this.riding = -1;
        this.stillTime = 0;
    }

    get onPlunger ()
    {
        return this.x > this.table.lane && this.y > this.table.plungerRest.y - 4 && Math.abs(this.vy) < 60;
    }

    // power: 0 to 1
    launch (power: number)
    {
        if (!this.onPlunger) return;
        // A taller Table needs a harder launch.
        const offset = this.table.physics.reachOffset;
        const reach = Math.sqrt((this.table.height - offset) / (BASE_HEIGHT - offset));
        const [min, max] = this.table.physics.launch;
        this.vy = -(min + (max - min) * Math.max(0, Math.min(1, power))) * reach;
    }

    // Advances by one STEP and returns what happened.
    step (): SimEvent[]
    {
        this.events = [];
        this.moveFlippers();
        this.tickTimers();
        if (this.drained) return this.events;

        if (this.riding >= 0) {
            this.ride();
            return this.events;
        }

        const physics = this.table.physics;
        this.vy += GRAVITY * STEP;
        const drag = 1 - (0.08 + 0.3 * this.sluggishness) * STEP;
        this.vx *= drag;
        this.vy *= drag;
        const speed = Math.hypot(this.vx, this.vy);
        // The cap leaves the launch lane alone, so a slow Table can still launch.
        if (speed > physics.maxSpeed && this.x < this.table.lane) {
            this.vx *= physics.maxSpeed / speed;
            this.vy *= physics.maxSpeed / speed;
        }
        this.px = this.x;
        this.py = this.y;
        this.x += this.vx * STEP;
        this.y += this.vy * STEP;

        const t = this.table;
        for (const wall of t.walls) this.hitWall(wall);
        t.slings.forEach((_, i) => this.hitSling(i));
        t.bumpers.forEach((_, i) => this.hitBumper(i));
        t.banks.forEach((_, i) => this.hitBank(i));
        t.standups.forEach((_, i) => this.hitStandup(i));
        this.flippers.forEach((_, i) => this.hitFlipper(i));
        t.rollovers.forEach((_, i) => this.crossRollover(i));
        t.spinners.forEach((_, i) => this.crossSpinner(i));
        t.kickbacks.forEach((_, i) => this.fireKickback(i));
        this.enterPath();
        this.unstick();

        if (this.y > t.drainY) {
            this.drained = true;
            this.events.push({ type: 'drain' });
        }
        return this.events;
    }

    flipperTip (i: number): Point
    {
        const def = this.table.flippers[i];
        const { angle } = this.flippers[i];
        return { x: def.pivot.x + Math.cos(angle) * def.length, y: def.pivot.y + Math.sin(angle) * def.length };
    }

    private moveFlippers ()
    {
        this.flippers.forEach((f, i) => {
            const def = this.table.flippers[i];
            const goal = f.held ? def.up : def.rest;
            const max = this.table.physics.flipperSpeed * STEP;
            const delta = Math.max(-max, Math.min(max, goal - f.angle));
            f.angle += delta;
            f.velocity = delta / STEP;
        });
    }

    private tickTimers ()
    {
        this.bankTimers.forEach((timer, i) => {
            if (timer <= 0) return;
            this.bankTimers[i] = timer - STEP;
            if (this.bankTimers[i] <= 0) this.banksDown[i].fill(false);
        });
        this.spinners.forEach((s, i) => {
            if (s.speed <= 0) return;
            const before = Math.floor(s.angle);
            s.angle += s.speed * STEP;
            s.speed = Math.max(0, s.speed - SPIN_DECAY * STEP);
            if (Math.floor(s.angle) > before) this.events.push({ type: 'spin', index: i });
        });
        for (let i = 0; i < this.standupFlash.length; i++) this.standupFlash[i] = Math.max(0, this.standupFlash[i] - STEP);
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
        const [top, corner, bottom] = this.table.slings[index].points;
        this.hitWall({ a: top, b: corner });
        this.hitWall({ a: corner, b: bottom });

        const c = this.closest(top, bottom);
        // Only a firm hit on the middle of the face fires the sling.
        const nx = this.x - c.x;
        const ny = this.y - c.y;
        const approach = -(this.vx * nx + this.vy * ny) / (Math.hypot(nx, ny) || 1);
        const fires = c.t > 0.15 && c.t < 0.85 && approach > 220;
        const kick = fires ? this.table.physics.slingKick : 0;
        if (this.collide(c.x, c.y, 0, 0.4, 0, 0, kick) > 0 && fires) {
            this.events.push({ type: 'sling', index });
        }
    }

    private hitBumper (index: number)
    {
        const b = this.table.bumpers[index];
        const kick = this.table.physics.bumperKick * (1 - 0.25 * this.sluggishness);
        if (this.collide(b.x, b.y, b.r, 0.5, 0, 0, kick) > 0) {
            this.events.push({ type: 'bumper', index });
        }
    }

    private hitBank (bank: number)
    {
        const down = this.banksDown[bank];
        this.table.banks[bank].forEach((t, index) => {
            if (down[index]) return;
            const c = this.closest(t.a, t.b);
            if (this.collide(c.x, c.y, 4, 0.5) > 60) {
                down[index] = true;
                this.events.push({ type: 'target', bank, index });
                if (down.every(Boolean)) {
                    this.bankTimers[bank] = BANK_RESET;
                    this.events.push({ type: 'bank', bank });
                }
            }
        });
    }

    private hitStandup (index: number)
    {
        const s = this.table.standups[index];
        const c = this.closest(s.a, s.b);
        if (this.collide(c.x, c.y, 5, 0.55) > 120 && this.standupFlash[index] <= 0) {
            this.standupFlash[index] = 0.25;
            this.events.push({ type: 'standup', index });
        }
    }

    private hitFlipper (index: number)
    {
        const def = this.table.flippers[index];
        const f = this.flippers[index];
        const c = this.closest(def.pivot, this.flipperTip(index));
        const radius = FLIPPER_BASE_RADIUS + (FLIPPER_TIP_RADIUS - FLIPPER_BASE_RADIUS) * c.t;
        // Velocity of the flipper surface at the contact point.
        const rx = c.x - def.pivot.x;
        const ry = c.y - def.pivot.y;
        this.collide(c.x, c.y, radius, 0.25, -f.velocity * ry, f.velocity * rx);
    }

    private crossRollover (index: number)
    {
        const r = this.table.rollovers[index];
        const over = Math.hypot(this.x - r.x, this.y - r.y) < r.r + BALL_RADIUS * 0.5;
        if (over && !this.inside[index]) {
            this.events.push({ type: 'rollover', index });
            if (!this.lit[index]) {
                this.lit[index] = true;
                const group = this.table.rollovers.map((_, i) => i).filter(i => this.table.rollovers[i].group === r.group);
                if (group.every(i => this.lit[i])) {
                    group.forEach(i => { this.lit[i] = false; });
                    this.events.push({ type: 'lanes', group: r.group });
                }
            }
        }
        this.inside[index] = over;
    }

    private crossSpinner (index: number)
    {
        const { a, b } = this.table.spinners[index];
        const side = (q: Point) => (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x);
        const before = side({ x: this.px, y: this.py });
        const after = side(this);
        if (before === 0 || Math.sign(before) === Math.sign(after)) return;
        const t = this.closest(a, b).t;
        if (t <= 0 || t >= 1) return;
        const s = this.spinners[index];
        s.speed = Math.min(14, s.speed + Math.hypot(this.vx, this.vy) / 120);
    }

    private fireKickback (index: number)
    {
        if (!this.kickbackLit[index]) return;
        const k = this.table.kickbacks[index];
        if (this.x > k.x0 && this.x < k.x1 && this.y > k.y && this.vy > 0) {
            this.kickbackLit[index] = false;
            this.x = (k.x0 + k.x1) / 2;
            this.vx = 0;
            this.vy = -KICKBACK_SPEED;
            this.events.push({ type: 'kickback', index });
        }
    }

    private enterPath ()
    {
        if (this.vy > -RAMP_MIN_SPEED) return;
        this.table.paths.forEach((path, index) => {
            if (this.riding >= 0) return;
            const { mouth } = path;
            if (Math.hypot(this.x - mouth.x, this.y - mouth.y) < mouth.r) {
                this.riding = index;
                this.rideTime = 0;
                this.events.push({ type: 'path', index });
            }
        });
    }

    private ride ()
    {
        const path = this.table.paths[this.riding];
        this.rideTime += STEP;
        const progress = Math.min(1, this.rideTime / path.time) * (path.path.length - 1);
        const i = Math.min(path.path.length - 2, Math.floor(progress));
        const a = path.path[i];
        const b = path.path[i + 1];
        this.x = this.px = a.x + (b.x - a.x) * (progress - i);
        this.y = this.py = a.y + (b.y - a.y) * (progress - i);
        if (this.rideTime >= path.time) {
            this.events.push({ type: 'pathExit', index: this.riding });
            this.riding = -1;
            this.vx = path.exit.x;
            this.vy = path.exit.y;
        }
    }

    // Kicks a Contestant who has come to rest somewhere they shouldn't.
    private unstick ()
    {
        const resting = Math.hypot(this.vx, this.vy) < 25 && !this.onPlunger && !this.flippers.some(f => f.held);
        this.stillTime = resting ? this.stillTime + STEP : 0;
        if (this.stillTime > 2) {
            this.stillTime = 0;
            this.vx = this.x < this.table.centre ? 200 : -200;
            this.vy = -500;
        }
    }
}
