// Flow: every shot feeds the next.
// PT05 smooth return (each path ends at a flipper), PT06 combo loop (orbit to
// upper flipper, upper flipper to left ramp, ramps to the inlanes), plus the
// all-tables set PT01, PT02, PT03, PT09, PT12, PT16, PT18, PT19.

import { DEFAULT_POINTS, frame, p, topLanes } from '../sim/table';
import type { TableDef } from '../sim/table';

export const FLOW: TableDef = {
    id: 'flow',
    name: 'Flow',
    blurb: 'An orbit, two ramps and an upper flipper. Chain shots inside 4 s for combos.',
    patterns: ['PT05', 'PT06'],
    build (height)
    {
        const middle = (height - 1280) / 2;
        const base = frame(height, { outlane: 46, returnGuide: true });
        const lanes = topLanes([250, 360, 470], 0);

        // CO02: the upper flipper rises with the right half of the screen.
        const upper = p(604, 560 + middle);
        const flippers = [
            ...base.flippers,
            { pivot: upper, length: 95, rest: Math.PI - 0.45, up: Math.PI + 0.5, side: 'right' as const }
        ];

        const orbit = { x: 40, y: 620 + middle, r: 30 };
        const leftRamp = { x: 210, y: 470, r: 36 };
        const rightRamp = { x: 455, y: 690 + middle, r: 34 };

        return {
            id: this.id, name: this.name, blurb: this.blurb, patterns: this.patterns, height,
            ...base,
            flippers,
            // Steers the Contestant off the lane wall onto the upper flipper.
            walls: [...base.walls, ...lanes.walls, { a: p(646, 505 + middle), b: p(614, 550 + middle) }],
            bumpers: [
                { x: 270, y: 300, r: 32 },
                { x: 450, y: 300, r: 32 }
            ],
            banks: [],
            // PT01: either side of the left ramp.
            standups: [
                { a: p(150, 440), b: p(164, 500) },
                { a: p(268, 430), b: p(280, 490) }
            ],
            paths: [
                // Orbit: up the left, round the dome, onto the upper flipper.
                {
                    kind: 'orbit', label: 'ORBIT', mouth: orbit, time: 1.1, exit: p(-40, 120),
                    path: [
                        p(orbit.x, orbit.y), p(34, 420), p(70, 260), p(190, 140), p(360, 112),
                        p(530, 140), p(600, 260), p(598, 470 + middle)
                    ]
                },
                // Left ramp: over the top and down to the right inlane.
                {
                    kind: 'ramp', label: 'L RAMP', mouth: leftRamp, time: 1.1, exit: p(0, 250),
                    path: [
                        p(leftRamp.x, leftRamp.y), p(190, 330), p(250, 230), p(400, 200), p(560, 260),
                        p(620, 420 + middle), p(578, height - 500)
                    ]
                },
                // Right ramp: over the top and down to the left inlane.
                {
                    kind: 'ramp', label: 'R RAMP', mouth: rightRamp, time: 1.2, exit: p(0, 250),
                    path: [
                        p(rightRamp.x, rightRamp.y), p(480, 520 + middle), p(470, 380), p(400, 260),
                        p(260, 250), p(110, 400), p(80, 640 + middle), p(79, height - 500)
                    ]
                }
            ],
            rollovers: lanes.rollovers,
            // On the way into the orbit.
            spinners: [{ a: p(12, 700 + middle), b: p(72, 700 + middle) }],
            labels: [],
            physics: { maxSpeed: 2800, bumperKick: 700, slingKick: 650, flipperSpeed: 15, launch: [1860, 2060], reachOffset: 200 },
            rules: {
                skillGroup: 0,
                guardGroup: -1,
                ballSave: 0,
                comboWindow: 4,
                finish: [
                    { kind: 'path', index: 0, label: 'ORBIT' },
                    { kind: 'path', index: 1, label: 'L RAMP' },
                    { kind: 'path', index: 2, label: 'R RAMP' },
                    { kind: 'lanes', group: 0, label: 'LANES' }
                ]
            },
            points: DEFAULT_POINTS
        };
    }
};
