// The first Table, unchanged, kept as the control for comparing the others.
// It has no outlanes and no rules beyond points.

import { DEFAULT_PHYSICS, DEFAULT_POINTS, NO_RULES, frame, p } from '../sim/table';
import type { TableDef } from '../sim/table';

export const ORIGINAL: TableDef = {
    id: 'original',
    name: 'Original',
    blurb: 'The first Table, unchanged. The control to compare the rest against.',
    patterns: [],
    build (height)
    {
        const extra = height - 1280;
        const middle = extra / 2;
        const lift = extra / 4;
        const base = frame(height);

        const mouth = { x: 562, y: 620 + middle, r: 38 };
        return {
            id: this.id, name: this.name, blurb: this.blurb, patterns: this.patterns, height,
            ...base,
            bumpers: [
                { x: 218, y: 370 + lift, r: 46 },
                { x: 442, y: 370 + lift, r: 46 },
                { x: 330, y: 520 + lift, r: 46 }
            ],
            banks: [[620, 682, 744].map(y => ({ a: p(24, y + middle - 24), b: p(24, y + middle + 24) }))],
            standups: [],
            paths: [{
                kind: 'ramp', label: 'RAMP', mouth, time: 1.1, exit: p(0, 250),
                path: [
                    p(mouth.x, mouth.y), p(608, 440 + lift), p(540, 290), p(360, 215), p(170, 265),
                    p(64, 430), p(46, 640 + middle), p(44, height - 430)
                ]
            }],
            rollovers: [],
            spinners: [],
            labels: [],
            physics: DEFAULT_PHYSICS,
            rules: NO_RULES,
            points: { ...DEFAULT_POINTS, path: 2000 }
        };
    }
};
