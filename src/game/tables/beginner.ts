// Beginner: slow, forgiving and busy from the first second.
// PT04 fan of shots (bank left, nest centre, ramp right), PT08 bumper nest,
// PT10 earned guard (top lanes light both kickbacks), PT13 generous opening,
// PT26 speed ceiling, plus the all-tables set PT01, PT02, PT03, PT09, PT12,
// PT16, PT18, PT19.

import { DEFAULT_POINTS, frame, p, topLanes } from '../sim/table';
import type { TableDef } from '../sim/table';

export const BEGINNER: TableDef = {
    id: 'beginner',
    name: 'Beginner',
    blurb: 'Slow ball, big targets, a ball save and kickbacks you earn from the top lanes.',
    patterns: ['PT04', 'PT08', 'PT10', 'PT13', 'PT26'],
    build (height)
    {
        const middle = (height - 1280) / 2;
        const base = frame(height, { outlane: 40, kickbacks: true, returnGuide: true });
        const lanes = topLanes([250, 360, 470], 0);
        const mouth = { x: 562, y: 620 + middle, r: 42 };

        return {
            id: this.id, name: this.name, blurb: this.blurb, patterns: this.patterns, height,
            ...base,
            walls: [...base.walls, ...lanes.walls],
            // PT08: a nest of three in the upper third (PT03), open below.
            bumpers: [
                { x: 236, y: 300, r: 42 },
                { x: 420, y: 300, r: 42 },
                { x: 328, y: 390, r: 42 }
            ],
            // PT13, CO12: big targets, easy to reach early.
            banks: [[600, 676, 752].map(y => ({ a: p(24, y + middle - 30), b: p(24, y + middle + 30) }))],
            // PT01: a miss either side of the ramp still scores.
            standups: [
                { a: p(478, 570 + middle), b: p(492, 640 + middle) },
                { a: p(638, 540 + middle), b: p(638, 620 + middle) }
            ],
            // PT05: the ramp drops the Contestant into the left inlane.
            paths: [{
                kind: 'ramp', label: 'RAMP', mouth, time: 1.2, exit: p(0, 250),
                path: [
                    p(mouth.x, mouth.y), p(608, 440 + middle / 2), p(540, 290), p(360, 225), p(170, 265),
                    p(80, 430), p(72, 640 + middle), p(73, height - 500)
                ]
            }],
            rollovers: lanes.rollovers,
            spinners: [],
            labels: [{ x: 360, y: 128, text: 'LIGHT KICKBACKS' }],
            // PT26: lower top speed and softer kicks.
            physics: { maxSpeed: 2000, bumperKick: 620, slingKick: 520, flipperSpeed: 15, launch: [1860, 2060], reachOffset: 200 },
            rules: {
                skillGroup: 0,
                guardGroup: 0,
                ballSave: 4,
                comboWindow: 0,
                finish: [
                    { kind: 'bank', index: 0, label: 'BANK' },
                    { kind: 'lanes', group: 0, label: 'LANES' },
                    { kind: 'path', index: 0, label: 'RAMP' }
                ]
            },
            points: DEFAULT_POINTS
        };
    }
};
