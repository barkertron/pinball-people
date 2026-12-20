// Layout of the first Table, in logical pixels, 720 wide. Its height follows the
// screen (1280 to 1600): the top stays put, the flippers stay near the bottom and
// the middle stretches. Pure data: no Phaser.

export interface Point { x: number; y: number }

export interface Wall
{
    a: Point;
    b: Point;
    bounce?: number;
    // One-way gate: only solid for a Contestant arriving from this side.
    oneWay?: Point;
}

export interface Sling { points: [Point, Point, Point] }   // [top, corner, bottom]

export const BALL_RADIUS = 18;
export const GRAVITY = 1500;
export const RAMP_MIN_SPEED = 250;               // upward speed needed to climb
export const RAMP_EXIT_SPEED = 250;
export const FLIPPER_BASE_RADIUS = 14;
export const FLIPPER_TIP_RADIUS = 9;
export const BASE_HEIGHT = 1280;

const LEFT = 10;
const LANE = 646;                                // launch lane divider
const RIGHT = 710;
const CENTRE = (LEFT + LANE) / 2;                // of the playfield

const p = (x: number, y: number): Point => ({ x, y });
const mirror = (q: Point) => p(2 * CENTRE - q.x, q.y);

// Elliptical dome over the top of the Table.
function dome (): Wall[]
{
    const walls: Wall[] = [];
    const steps = 28;
    const at = (i: number) => {
        const t = Math.PI + (Math.PI * i) / steps;
        return p(360 + 350 * Math.cos(t), 340 + 250 * Math.sin(t));
    };
    for (let i = 0; i < steps; i++) walls.push({ a: at(i), b: at(i + 1) });
    return walls;
}

// Where a floor from `from` meets the top of the left flipper's pivot without
// leaving a lip for the Contestant to wedge against.
function tangent (from: Point, pivot: Point, radius: number): Point
{
    const dx = pivot.x - from.x;
    const dy = pivot.y - from.y;
    const d = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) - Math.asin(radius / d);
    const length = Math.sqrt(d * d - radius * radius);
    return p(from.x + length * Math.cos(angle), from.y + length * Math.sin(angle));
}

export function createTable (height: number)
{
    const extra = height - BASE_HEIGHT;
    const middle = extra / 2;
    const pivot = p(CENTRE - 150, height - 150);
    const floorTop = p(LEFT, height - 310);
    const floorEnd = tangent(floorTop, pivot, FLIPPER_BASE_RADIUS);
    const floor = height - 60;                   // plunger

    const walls: Wall[] = [
        ...dome(),
        { a: p(LEFT, 340), b: floorTop },
        { a: p(RIGHT, 340), b: p(RIGHT, floor) },
        { a: p(LANE, 400), b: p(LANE, floor) },
        { a: p(LANE, floor), b: p(RIGHT, floor) },
        { a: floorTop, b: floorEnd },                    // left inlane floor
        { a: mirror(floorTop), b: mirror(floorEnd) },    // right inlane floor
        // Stops the Contestant falling back into the launch lane.
        { a: p(LANE, 400), b: p(RIGHT, 345), oneWay: p(-0.65, -0.76) }
    ];

    const sling = [p(pivot.x - 100, pivot.y - 255), p(pivot.x - 100, pivot.y - 165), p(pivot.x - 28, pivot.y - 100)];
    const slings: Sling[] = [
        { points: [sling[0], sling[1], sling[2]] },
        { points: [mirror(sling[0]), mirror(sling[1]), mirror(sling[2])] }
    ];

    const lift = extra / 4;
    const bumpers = [
        { x: 218, y: 370 + lift, r: 46 },
        { x: 442, y: 370 + lift, r: 46 },
        { x: 330, y: 520 + lift, r: 46 }
    ];

    const targets: Wall[] = [620, 682, 744].map(y => ({ a: p(24, y + middle - 24), b: p(24, y + middle + 24) }));

    const rampMouth = { x: 562, y: 620 + middle, r: 38 };
    const rampPath: Point[] = [
        p(rampMouth.x, rampMouth.y), p(608, 440 + lift), p(540, 290), p(360, 215), p(170, 265),
        p(64, 430), p(46, 640 + middle), p(44, height - 430)
    ];

    const flippers = [
        { pivot, length: 125, rest: 0.49, up: -0.52, side: 'left' as const },
        { pivot: mirror(pivot), length: 125, rest: Math.PI - 0.49, up: Math.PI + 0.52, side: 'right' as const }
    ];

    return {
        height,
        walls,
        slings,
        bumpers,
        targets,
        rampMouth,
        rampPath,
        flippers,
        centre: CENTRE,
        lane: LANE,
        plungerRest: p((LANE + RIGHT) / 2, floor - BALL_RADIUS),
        drainY: height - 30
    };
}

export type Table = ReturnType<typeof createTable>;
