// The limbs that trail the Contestant's core. Cosmetic only: a few verlet
// points hung from the core, never colliding with the Table.

import type { GameObjects } from 'phaser';
import { BALL_RADIUS } from './sim/table';

interface Joint { x: number; y: number; px: number; py: number; length: number; angle: number }

const SKIN = 0xffccaa;
const SHIRT = 0x29adff;
const TROUSERS = 0x5f574f;

// Head, two arms, two legs: rest angle relative to "down", and limb length.
const LIMBS = [
    { angle: Math.PI, length: 24 },
    { angle: 1.7, length: 34 },
    { angle: -1.7, length: 34 },
    { angle: 0.45, length: 40 },
    { angle: -0.45, length: 40 }
];

export class Ragdoll
{
    private joints: Joint[] = [];

    reset (x: number, y: number)
    {
        this.joints = LIMBS.map(l => {
            const jx = x + Math.sin(l.angle) * l.length;
            const jy = y + Math.cos(l.angle) * l.length;
            return { x: jx, y: jy, px: jx, py: jy, ...l };
        });
    }

    // limpness: 0 (holds a pose) to 1 (hangs loose)
    update (x: number, y: number, limpness: number)
    {
        const stiffness = 0.12 * (1 - 0.8 * limpness);
        for (const j of this.joints) {
            const nx = j.x + (j.x - j.px) * 0.9;
            const ny = j.y + (j.y - j.py) * 0.9 + 0.5;
            j.px = j.x;
            j.py = j.y;
            j.x = nx + (x + Math.sin(j.angle) * j.length - nx) * stiffness;
            j.y = ny + (y + Math.cos(j.angle) * j.length - ny) * stiffness;

            const dx = j.x - x;
            const dy = j.y - y;
            const d = Math.hypot(dx, dy) || 1;
            j.x = x + (dx / d) * j.length;
            j.y = y + (dy / d) * j.length;
        }
    }

    draw (g: GameObjects.Graphics, x: number, y: number, health: number, scale = 1)
    {
        const at = (j: Joint) => ({ x: x + (j.x - x) * scale, y: y + (j.y - y) * scale });
        const [head, armL, armR, legL, legR] = this.joints.map(at);

        g.lineStyle(7 * scale, TROUSERS);
        g.lineBetween(x, y, legL.x, legL.y);
        g.lineBetween(x, y, legR.x, legR.y);
        g.lineStyle(6 * scale, SKIN);
        g.lineBetween(x, y, armL.x, armL.y);
        g.lineBetween(x, y, armR.x, armR.y);
        g.fillStyle(SHIRT).fillCircle(x, y, BALL_RADIUS * scale);
        g.fillStyle(SKIN).fillCircle(head.x, head.y, 12 * scale);
        g.fillStyle(0x000000);
        g.fillCircle(head.x - 4 * scale, head.y - 2 * scale, 2 * scale);
        g.fillCircle(head.x + 4 * scale, head.y - 2 * scale, 2 * scale);

        // Slapstick injuries: a plaster, then a head bandage.
        if (health < 70) {
            g.lineStyle(5 * scale, 0xffec27).lineBetween(x - 9 * scale, y - 3 * scale, x + 5 * scale, y + 9 * scale);
        }
        if (health < 35) {
            g.lineStyle(6 * scale, 0xffffff).lineBetween(head.x - 12 * scale, head.y - 6 * scale, head.x + 12 * scale, head.y - 9 * scale);
        }
    }
}
