// Layout of the first Table, in logical pixels (720x1280). Pure data: no Phaser.

export interface Point { x: number; y: number }

export interface Wall
{
    a: Point;
    b: Point;
    bounce?: number;
    // One-way gate: only solid for a Contestant arriving from this side.
    oneWay?: Point;
}

export const BALL_RADIUS = 18;
export const GRAVITY = 1500;

const p = (x: number, y: number): Point => ({ x, y });

// Elliptical dome over the top of the Table.
function dome (): Wall[]
{
    const walls: Wall[] = [];
    const steps = 28;
    const at = (i: number) => {
        const t = Math.PI + (Math.PI * i) / steps;
        return p(360 + 330 * Math.cos(t), 380 + 240 * Math.sin(t));
    };
    for (let i = 0; i < steps; i++) walls.push({ a: at(i), b: at(i + 1) });
    return walls;
}

export const WALLS: Wall[] = [
    ...dome(),
    { a: p(30, 380), b: p(30, 960) },           // left side
    { a: p(690, 380), b: p(690, 1180) },        // right side
    { a: p(630, 440), b: p(630, 1180) },        // launch lane divider
    { a: p(630, 1180), b: p(690, 1180) },       // plunger
    { a: p(30, 960), b: p(182, 1098) },         // left inlane floor
    { a: p(630, 960), b: p(478, 1098) },        // right inlane floor
    // Stops the Contestant falling back into the launch lane.
    { a: p(630, 440), b: p(690, 390), oneWay: p(-0.64, -0.77) }
];

export interface Sling { points: [Point, Point, Point] }   // [top, corner, bottom]

export const SLINGS: Sling[] = [
    { points: [p(95, 870), p(95, 955), p(170, 1025)] },
    { points: [p(565, 870), p(565, 955), p(490, 1025)] }
];

export const BUMPERS = [
    { x: 230, y: 390, r: 40 },
    { x: 425, y: 390, r: 40 },
    { x: 328, y: 515, r: 40 }
];

export const TARGETS: Wall[] = [620, 682, 744].map(y => ({ a: p(44, y - 24), b: p(44, y + 24) }));

export const RAMP_MOUTH = { x: 545, y: 610, r: 36 };
export const RAMP_MIN_SPEED = 250;               // upward speed needed to climb
export const RAMP_PATH: Point[] = [
    p(545, 610), p(590, 440), p(520, 300), p(360, 240), p(190, 290), p(90, 440), p(68, 640), p(62, 835)
];
export const RAMP_EXIT_SPEED = 250;

export const FLIPPERS = [
    { pivot: p(190, 1110), length: 115, rest: 0.49, up: -0.52, side: 'left' as const },
    { pivot: p(470, 1110), length: 115, rest: Math.PI - 0.49, up: Math.PI + 0.52, side: 'right' as const }
];
export const FLIPPER_BASE_RADIUS = 14;
export const FLIPPER_TIP_RADIUS = 9;

export const PLUNGER_REST: Point = p(660, 1180 - BALL_RADIUS);
export const DRAIN_Y = 1240;
