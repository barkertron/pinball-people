// Chaotic: a big bumper nest and hot slings.
// PT08 bumper nest (five bumpers with a clear way out), plus the all-tables
// set PT01, PT02, PT03, PT09, PT12, PT16, PT18, PT19.

import { DEFAULT_POINTS, frame, p, topLanes } from '../sim/table';
import type { TableDef } from '../sim/table';

export const CHAOTIC: TableDef = {
    id: 'chaotic',
    name: 'Chaotic',
    blurb: 'Five bumpers, hot slings and a spinner up the middle. Hang on.',
    patterns: ['PT08'],
    build (height)
    {
        const middle = (height - 1280) / 2;
        const base = frame(height, { outlane: 46, returnGuide: true });
        const lanes = topLanes([250, 360, 470], 0);
        const mouth = { x: 562, y: 620 + middle, r: 38 };

        return {
            id: this.id, name: this.name, blurb: this.blurb, patterns: this.patterns, height,
            ...base,
            walls: [...base.walls, ...lanes.walls],
            // PT08: the nest, with gaps wider than the Contestant and an open
            // way out below.
            bumpers: [
                { x: 200, y: 300, r: 38 },
                { x: 328, y: 290, r: 38 },
                { x: 456, y: 300, r: 38 },
                { x: 264, y: 400, r: 36 },
                { x: 392, y: 400, r: 36 }
            ],
            banks: [[620, 682, 744].map(y => ({ a: p(24, y + middle - 24), b: p(24, y + middle + 24) }))],
            // PT01: either side of the ramp.
            standups: [
                { a: p(482, 580 + middle), b: p(494, 640 + middle) },
                { a: p(638, 550 + middle), b: p(638, 620 + middle) }
            ],
            paths: [{
                kind: 'ramp', label: 'RAMP', mouth, time: 1.1, exit: p(0, 250),
                path: [
                    p(mouth.x, mouth.y), p(608, 440 + middle / 2), p(540, 250), p(360, 215), p(170, 250),
                    p(90, 430), p(80, 640 + middle), p(79, height - 500)
                ]
            }],
            rollovers: lanes.rollovers,
            // A shot up the middle spins it on the way into the nest.
            spinners: [{ a: p(282, 540 + middle), b: p(374, 540 + middle) }],
            labels: [],
            physics: { maxSpeed: 2900, bumperKick: 900, slingKick: 800, flipperSpeed: 15, launch: [1860, 2060], reachOffset: 200 },
            rules: {
                skillGroup: 0,
                guardGroup: -1,
                ballSave: 0,
                comboWindow: 0,
                finish: [
                    { kind: 'bank', index: 0, label: 'BANK' },
                    { kind: 'lanes', group: 0, label: 'LANES' },
                    { kind: 'path', index: 0, label: 'RAMP' }
                ]
            },
            points: { ...DEFAULT_POINTS, bumper: 150 }
        };
    }
};
