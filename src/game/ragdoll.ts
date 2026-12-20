// The limbs that trail the Contestant's core. Cosmetic only: verlet points hung
// from the core, never colliding with the Table. The body has its own spin,
// kicked by impacts and travel, so the Contestant tumbles rather than standing
// upright.

import type { GameObjects } from 'phaser';
import { BALL_RADIUS } from './sim/table';

interface Point { x: number; y: number }
interface Joint extends Point { px: number; py: number }

interface Limb
{
    // Where it joins the core, as an angle from "down" and a distance.
    anchorAngle: number;
    anchorDist: number;
    // Rest direction from "down" of the upper and lower segment.
    upper: number;
    lower: number;
    upperLength: number;
    lowerLength: number;
    width: number;
    colour: number;
    mid: Joint;
    end: Joint;
}

const SKIN = 0xffccaa;
const SHIRT = 0x29adff;
const TROUSERS = 0x5f574f;

const HEAD_DIST = 24;
const GRAVITY = 0.6;            // px per frame², on the limbs only
const FRICTION = 0.96;          // limb velocity kept per frame
const SPIN_DAMPING = 0.985;
const MAX_SPIN = 0.45;          // radians per frame
const DAZE_FRAMES = 50;

const LIMB_DEFS = [
    // arms
    { anchorAngle: 2.3, anchorDist: 12, upper: 1.9, lower: 2.4, upperLength: 18, lowerLength: 17, width: 6, colour: SKIN },
    { anchorAngle: -2.3, anchorDist: 12, upper: -1.9, lower: -2.4, upperLength: 18, lowerLength: 17, width: 6, colour: SKIN },
    // legs
    { anchorAngle: 0.5, anchorDist: 10, upper: 0.3, lower: 0.1, upperLength: 21, lowerLength: 21, width: 7, colour: TROUSERS },
    { anchorAngle: -0.5, anchorDist: 10, upper: -0.3, lower: -0.1, upperLength: 21, lowerLength: 21, width: 7, colour: TROUSERS }
];

const dir = (angle: number, length: number): Point => ({ x: Math.sin(angle) * length, y: Math.cos(angle) * length });

export class Ragdoll
{
    private limbs: Limb[] = [];
    private head: Joint = { x: 0, y: 0, px: 0, py: 0 };
    private spin = 0;           // body angle; 0 is upright
    private spinVelocity = 0;
    private daze = 0;
    private last: Point = { x: 0, y: 0 };
    private lastMove: Point = { x: 0, y: 0 };

    reset (x: number, y: number)
    {
        this.spin = 0;
        this.spinVelocity = 0;
        this.daze = 0;
        this.last = { x, y };
        this.lastMove = { x: 0, y: 0 };
        const joint = (p: Point): Joint => ({ x: p.x, y: p.y, px: p.x, py: p.y });

        this.head = joint(this.offset(x, y, Math.PI, HEAD_DIST));
        this.limbs = LIMB_DEFS.map(d => {
            const anchor = this.offset(x, y, d.anchorAngle, d.anchorDist);
            const mid = this.offset(anchor.x, anchor.y, d.upper, d.upperLength);
            const end = this.offset(mid.x, mid.y, d.lower, d.lowerLength);
            return { ...d, mid: joint(mid), end: joint(end) };
        });
    }

    // Call once per frame. limpness: 0 (holds a pose) to 1 (hangs loose).
    update (x: number, y: number, limpness: number)
    {
        this.react(x, y);

        const stiffness = 0.05 * (1 - 0.85 * limpness);
        this.head = this.follow(this.head, this.offset(x, y, Math.PI, HEAD_DIST), stiffness * 2, false);
        this.constrain(this.head, { x, y }, HEAD_DIST);

        for (const limb of this.limbs) {
            const anchor = this.offset(x, y, limb.anchorAngle, limb.anchorDist);
            limb.mid = this.follow(limb.mid, this.offset(anchor.x, anchor.y, limb.upper, limb.upperLength), stiffness, true);
            this.constrain(limb.mid, anchor, limb.upperLength);
            limb.end = this.follow(limb.end, this.offset(limb.mid.x, limb.mid.y, limb.lower, limb.lowerLength), stiffness * 0.6, true);
            this.constrain(limb.end, limb.mid, limb.lowerLength);
        }
    }

    draw (g: GameObjects.Graphics, x: number, y: number, health: number, scale = 1)
    {
        const at = (p: Point) => ({ x: x + (p.x - x) * scale, y: y + (p.y - y) * scale });

        for (const limb of this.limbs) {
            const anchor = at(this.offset(x, y, limb.anchorAngle, limb.anchorDist));
            const mid = at(limb.mid);
            const end = at(limb.end);
            g.lineStyle(limb.width * scale, limb.colour);
            g.lineBetween(anchor.x, anchor.y, mid.x, mid.y);
            g.lineBetween(mid.x, mid.y, end.x, end.y);
            g.fillStyle(limb.colour).fillCircle(mid.x, mid.y, limb.width * 0.5 * scale);
            g.fillStyle(limb.colour === SKIN ? SKIN : 0x222222).fillCircle(end.x, end.y, limb.width * 0.7 * scale);
        }

        g.fillStyle(SHIRT).fillCircle(x, y, BALL_RADIUS * scale);

        // The face looks away from the core, so it turns with the head.
        const head = at(this.head);
        const face = Math.atan2(head.x - x, head.y - y);
        const across = dir(face + Math.PI / 2, 1);
        const outward = dir(face, 1);
        const eye = (side: number) => ({
            x: head.x + across.x * 4.5 * side * scale + outward.x * 2 * scale,
            y: head.y + across.y * 4.5 * side * scale + outward.y * 2 * scale
        });

        g.fillStyle(SKIN).fillCircle(head.x, head.y, 12 * scale);
        for (const side of [-1, 1]) {
            const e = eye(side);
            if (this.daze > 0) {
                const s = 2.5 * scale;
                g.lineStyle(1.5 * scale, 0x000000);
                g.lineBetween(e.x - s, e.y - s, e.x + s, e.y + s);
                g.lineBetween(e.x - s, e.y + s, e.x + s, e.y - s);
            } else {
                g.fillStyle(0x000000).fillCircle(e.x, e.y, 2 * scale);
            }
        }
        if (this.daze > 0) {
            // A shocked "O" of a mouth.
            const m = { x: head.x - outward.x * 5 * scale, y: head.y - outward.y * 5 * scale };
            g.fillStyle(0x7e2553).fillCircle(m.x, m.y, 2.5 * scale);
        }

        // Slapstick injuries: a plaster, then a head bandage.
        if (health < 70) {
            const a = dir(this.spin + 0.8, 10 * scale);
            g.lineStyle(5 * scale, 0xffec27).lineBetween(x - a.x, y - a.y, x + a.x, y + a.y);
        }
        if (health < 35) {
            const b = { x: head.x + outward.x * 6 * scale, y: head.y + outward.y * 6 * scale };
            g.lineStyle(6 * scale, 0xffffff).lineBetween(
                b.x - across.x * 12 * scale, b.y - across.y * 12 * scale,
                b.x + across.x * 12 * scale, b.y + across.y * 12 * scale
            );
        }
    }

    // Turns sudden changes in the core's motion into spin and a daze.
    private react (x: number, y: number)
    {
        const move = { x: x - this.last.x, y: y - this.last.y };
        const prev = this.lastMove;
        this.last = { x, y };
        this.lastMove = move;

        const jolt = Math.hypot(move.x - prev.x, move.y - prev.y);
        if (jolt > 3) {
            // Spin the way the hit turned the path, or either way if it was head-on.
            const turn = prev.x * move.y - prev.y * move.x;
            const sign = Math.abs(turn) > 1 ? Math.sign(turn) : (Math.random() < 0.5 ? -1 : 1);
            this.spinVelocity += sign * jolt * (0.012 + Math.random() * 0.01);
            if (jolt > 12) this.daze = DAZE_FRAMES;
        }
        // Tumble along with sideways travel, like a ball rolling.
        this.spinVelocity -= move.x * 0.0015;

        this.spinVelocity = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, this.spinVelocity * SPIN_DAMPING));
        this.spin += this.spinVelocity;
        if (this.daze > 0) this.daze--;
    }

    // Verlet step, then a spring towards the limb's rest position.
    private follow (j: Joint, target: Point, stiffness: number, weighted: boolean): Joint
    {
        const nx = j.x + (j.x - j.px) * FRICTION;
        const ny = j.y + (j.y - j.py) * FRICTION + (weighted ? GRAVITY : GRAVITY * 0.3);
        return {
            px: j.x,
            py: j.y,
            x: nx + (target.x - nx) * stiffness,
            y: ny + (target.y - ny) * stiffness
        };
    }

    private constrain (j: Joint, from: Point, length: number)
    {
        const dx = j.x - from.x;
        const dy = j.y - from.y;
        const d = Math.hypot(dx, dy) || 1;
        j.x = from.x + (dx / d) * length;
        j.y = from.y + (dy / d) * length;
    }

    // A point at an angle from "down", turned with the body's spin.
    private offset (x: number, y: number, angle: number, length: number): Point
    {
        const d = dir(angle + this.spin, length);
        return { x: x + d.x, y: y + d.y };
    }
}
