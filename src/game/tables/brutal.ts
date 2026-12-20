// Brutal: fast, wide outlanes, no guard, and the best reward next to a drain.
// PT11 chosen risk (the PIT target sits above the left outlane), plus the
// all-tables set PT01, PT02, PT03, PT09, PT12, PT16, PT18, PT19.

import { DEFAULT_POINTS, frame, p, topLanes } from '../sim/table';
import type { TableDef } from '../sim/table';

export const BRUTAL: TableDef = {
    id: 'brutal',
    name: 'Brutal',
    blurb: 'Fast, wide outlanes and no guard. The PIT pays big, and sits right above a drain.',
    patterns: ['PT11'],
    build (height)
    {
        const extra = height - 1280;
        const middle = extra / 2;
        const lift = extra / 4;
        const base = frame(height, { outlane: 62, flipperLength: 112 });
        const lanes = topLanes([250, 360, 470], 0);
        const mouth = { x: 562, y: 580 + middle, r: 34 };
        base.outlanes[0].danger = true;

        return {
            id: this.id, name: this.name, blurb: this.blurb, patterns: this.patterns, height,
            ...base,
            walls: [...base.walls, ...lanes.walls],
            bumpers: [
                { x: 250, y: 300, r: 36 },
                { x: 406, y: 300, r: 36 }
            ],
            banks: [[430, 484, 538, 592].map(y => ({ a: p(24, y + lift - 22), b: p(24, y + lift + 22) }))],
            standups: [
                // PT11: the PIT, just above the left outlane.
                { a: p(16, height - 620), b: p(16, height - 540), danger: true },
                // PT01: beside the ramp.
                { a: p(490, 540 + middle), b: p(500, 600 + middle) }
            ],
            paths: [{
                kind: 'ramp', label: 'RAMP', mouth, time: 1.0, exit: p(0, 300),
                path: [
                    p(mouth.x, mouth.y), p(608, 420 + middle / 2), p(540, 250), p(360, 215), p(170, 250),
                    p(100, 380 + lift), p(96, 640 + middle), p(95, height - 500)
                ]
            }],
            rollovers: lanes.rollovers,
            spinners: [],
            labels: [{ x: 60, y: height - 640, text: 'PIT', colour: 0xff004d }],
            physics: { maxSpeed: 3000, bumperKick: 850, slingKick: 760, flipperSpeed: 16, launch: [1860, 2060], reachOffset: 200 },
            rules: {
                skillGroup: 0,
                guardGroup: -1,
                ballSave: 0,
                comboWindow: 0,
                finish: [
                    { kind: 'bank', index: 0, label: 'BANK' },
                    { kind: 'lanes', group: 0, label: 'LANES' },
                    { kind: 'path', index: 0, label: 'RAMP' },
                    { kind: 'standup', index: 0, label: 'PIT' }
                ]
            },
            points: { ...DEFAULT_POINTS, standup: 1000 }
        };
    }
};
