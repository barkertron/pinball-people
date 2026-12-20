// What a Table is made of, in logical pixels, 720 wide, plus the shared frame
// (dome, side walls, launch lane, flippers, slings, inlanes and outlanes) that
// every Table is built on. Each Table's own layout lives in src/game/tables.
// Heights run from 1280 to 1600: the top stays put, the flippers stay near the
// bottom and the middle stretches. Pure data: no Phaser.

export interface Point { x: number; y: number }
export interface Circle { x: number; y: number; r: number }

export interface Wall
{
    a: Point;
    b: Point;
    bounce?: number;
    // One-way gate: only solid for a Contestant arriving from this side.
    oneWay?: Point;
}

export interface Sling { points: [Point, Point, Point] }   // [top, corner, bottom]

export interface FlipperDef
{
    pivot: Point;
    length: number;
    rest: number;
    up: number;
    side: 'left' | 'right';
}

// A scripted ride: entered by moving up through the mouth, then the Contestant
// follows the path and is let go at the end.
export interface PathDef
{
    kind: 'ramp' | 'orbit';
    label: string;
    mouth: Circle;
    path: Point[];
    time: number;
    exit: Point;                                 // velocity on leaving
}

// Always-solid target that counts direct hits. A danger target sits next to an
// outlane on purpose (PT11).
export interface Standup { a: Point; b: Point; danger?: boolean }

// A sensor the Contestant rolls over. Lighting every rollover in a group
// completes it.
export interface Rollover extends Circle { group: number }

// A sensor line that spins when crossed, scoring each turn.
export interface Spinner { a: Point; b: Point }

// A sensor band at the bottom of an outlane. When lit, it fires the Contestant
// back up.
export interface Kickback { x0: number; x1: number; y: number }

export interface Physics
{
    maxSpeed: number;
    bumperKick: number;
    slingKick: number;
    flipperSpeed: number;                        // radians per second
    // Launch speed at no pull and full pull, before scaling for tall screens.
    launch: [number, number];
    // Tall screens scale the launch by sqrt((height - offset) / (1280 - offset)).
    // 300 suits the first Table; 0 keeps the top lanes at the same pull.
    reachOffset: number;
}

export interface Rules
{
    // Rollover group lit at random on each launch; crossing the lit one first is
    // the skill shot (PT12). -1 for none.
    skillGroup: number;
    // Things to finish once each; finishing all pays the jackpot (PT16, PT18).
    finish: Objective[];
    // Rollover group that lights the kickbacks (PT10). -1 for none.
    guardGroup: number;
    // Seconds after launch in which a Drain is forgiven (CO07). Placeholder:
    // no target in targets.json covers it.
    ballSave: number;
    // Seconds after leaving one path in which the next counts as a combo
    // (PT06). Placeholder: no target in targets.json covers it. 0 for none.
    comboWindow: number;
}

export type Objective =
    | { kind: 'bank'; index: number; label: string }
    | { kind: 'lanes'; group: number; label: string }
    | { kind: 'path'; index: number; label: string }
    | { kind: 'standup'; index: number; label: string };

export interface Table
{
    id: string;
    name: string;
    blurb: string;
    patterns: string[];
    height: number;
    walls: Wall[];
    slings: Sling[];
    flippers: FlipperDef[];
    bumpers: Circle[];
    banks: Wall[][];
    standups: Standup[];
    paths: PathDef[];
    rollovers: Rollover[];
    spinners: Spinner[];
    kickbacks: Kickback[];
    // Outlanes, drawn with hazard marks on tables that want them noticed.
    outlanes: { x0: number; x1: number; top: number; danger: boolean }[];
    // Labels drawn on the playfield, such as a lane's name.
    labels: { x: number; y: number; text: string; colour?: number }[];
    physics: Physics;
    rules: Rules;
    points: Points;
    centre: number;
    lane: number;
    plungerRest: Point;
    drainY: number;
}

export interface Points
{
    bumper: number;
    sling: number;
    target: number;
    bank: number;
    path: number;
    standup: number;
    danger: number;
    rollover: number;
    lanes: number;
    spin: number;
    skill: number;
    combo: number;
    jackpot: number;
}

export interface TableDef
{
    id: string;
    name: string;
    blurb: string;
    patterns: string[];
    build: (height: number) => Table;
}

export const BALL_RADIUS = 18;
export const GRAVITY = 1500;
export const RAMP_MIN_SPEED = 250;               // upward speed needed to enter a path
export const FLIPPER_BASE_RADIUS = 14;
export const FLIPPER_TIP_RADIUS = 9;
export const BASE_HEIGHT = 1280;
const INLANE_GAP = 46;                          // sling back edge to inlane floor

export const LEFT = 10;
export const LANE = 646;                         // launch lane divider
export const RIGHT = 710;
export const CENTRE = (LEFT + LANE) / 2;         // of the playfield

export const DEFAULT_PHYSICS: Physics = { maxSpeed: 2800, bumperKick: 750, slingKick: 650, flipperSpeed: 15, launch: [1500, 2250], reachOffset: 300 };

export const DEFAULT_POINTS: Points = {
    bumper: 100, sling: 50, target: 500, bank: 2500, path: 2000, standup: 750, danger: 10000,
    rollover: 250, lanes: 3000, spin: 40, skill: 5000, combo: 4000, jackpot: 25000
};

export const NO_RULES: Rules = { skillGroup: -1, finish: [], guardGroup: -1, ballSave: 0, comboWindow: 0 };

export const p = (x: number, y: number): Point => ({ x, y });
export const mirror = (q: Point): Point => p(2 * CENTRE - q.x, q.y);
export const mirrorWall = (w: Wall): Wall => ({ ...w, a: mirror(w.a), b: mirror(w.b) });

// Elliptical dome over the top of the Table.
export function dome (): Wall[]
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

// The dome's lower edge at x, for placing things just under it.
export function domeY (x: number): number
{
    const c = (x - 360) / 350;
    return 340 - 250 * Math.sqrt(Math.max(0, 1 - c * c));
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

// Rollover lanes under the dome, split by short posts. Returns the rollovers
// and the post walls.
export function topLanes (xs: number[], group: number, depth = 60)
{
    const rollovers: Rollover[] = [];
    const walls: Wall[] = [];
    const top = Math.max(...xs.map(x => domeY(x))) + 46;
    xs.forEach(x => rollovers.push({ x, y: top + depth / 2, r: 16, group }));
    for (let i = 0; i < xs.length - 1; i++) {
        const x = (xs[i] + xs[i + 1]) / 2;
        walls.push({ a: p(x, top), b: p(x, top + depth) });
    }
    return { rollovers, walls };
}

export interface FrameOptions
{
    // Width of each outlane; 0 for none (the first Table's layout).
    outlane?: number;
    flipperLength?: number;
    kickbacks?: boolean;
    // A slanted guide low on the left wall that turns a Contestant sliding
    // down the wall into the inlane, so a shot round the dome does not drain
    // straight down the left outlane (PT05, PT09).
    returnGuide?: boolean;
}

// The shared frame: dome, walls, launch lane, flippers, slings, inlanes and
// outlanes.
export function frame (height: number, options: FrameOptions = {})
{
    const outlane = options.outlane ?? 0;
    const pivot = p(CENTRE - 150, height - 150);
    const floor = height - 60;                   // plunger
    const guide = LEFT + outlane;                // inlane's outer edge
    const floorTop = p(guide, height - 310);
    const floorEnd = tangent(floorTop, pivot, FLIPPER_BASE_RADIUS);

    const walls: Wall[] = [
        ...dome(),
        { a: p(RIGHT, 340), b: p(RIGHT, floor) },
        { a: p(LANE, 400), b: p(LANE, floor) },
        { a: p(LANE, floor), b: p(RIGHT, floor) },
        { a: floorTop, b: floorEnd },                    // left inlane floor
        { a: mirror(floorTop), b: mirror(floorEnd) },    // right inlane floor
        // Stops the Contestant falling back into the launch lane.
        { a: p(LANE, 400), b: p(RIGHT, 345), oneWay: p(-0.65, -0.76) }
    ];

    const outlanes: Table['outlanes'] = [];
    const kickbacks: Kickback[] = [];
    if (outlane > 0) {
        const top = height - 470;
        walls.push({ a: p(LEFT, 340), b: p(LEFT, height) });
        walls.push({ a: p(guide, top), b: floorTop });
        walls.push(mirrorWall({ a: p(guide, top), b: floorTop }));
        if (options.returnGuide) walls.push({ a: p(LEFT, top - 90), b: p(guide + 8, top - 30) });
        outlanes.push({ x0: LEFT, x1: guide, top, danger: false });
        outlanes.push({ x0: mirror(p(guide, 0)).x, x1: LANE, top, danger: false });
        if (options.kickbacks) {
            kickbacks.push({ x0: LEFT, x1: guide, y: height - 230 });
            kickbacks.push({ x0: mirror(p(guide, 0)).x, x1: LANE, y: height - 230 });
        }
    } else {
        walls.push({ a: p(LEFT, 340), b: floorTop });
    }

    // Slings sit inside the inlane. Without outlanes it is 68 wide (the first
    // Table). With them it is 46 wide, and the sling's back edge runs parallel
    // to the inlane floor so there is no narrowing gap to wedge in.
    let sling: Point[];
    if (outlane > 0) {
        const slingX = guide + 46;
        const len = Math.hypot(floorEnd.x - floorTop.x, floorEnd.y - floorTop.y);
        const d = p((floorEnd.x - floorTop.x) / len, (floorEnd.y - floorTop.y) / len);
        const n = p(d.y, -d.x);                  // up and away from the floor
        const at = (x: number) => {
            const o = p(floorTop.x + n.x * INLANE_GAP, floorTop.y + n.y * INLANE_GAP);
            return p(x, o.y + d.y * (x - o.x) / d.x);
        };
        const corner = at(slingX);
        sling = [p(slingX, corner.y - 90), corner, at(pivot.x - 28)];
    } else {
        sling = [p(pivot.x - 100, pivot.y - 255), p(pivot.x - 100, pivot.y - 165), p(pivot.x - 28, pivot.y - 100)];
    }
    const slings: Sling[] = [
        { points: [sling[0], sling[1], sling[2]] },
        { points: [mirror(sling[0]), mirror(sling[1]), mirror(sling[2])] }
    ];

    const length = options.flipperLength ?? 125;
    const flippers: FlipperDef[] = [
        { pivot, length, rest: 0.49, up: -0.52, side: 'left' },
        { pivot: mirror(pivot), length, rest: Math.PI - 0.49, up: Math.PI + 0.52, side: 'right' }
    ];

    return {
        walls,
        slings,
        flippers,
        outlanes,
        kickbacks,
        centre: CENTRE,
        lane: LANE,
        plungerRest: p((LANE + RIGHT) / 2, floor - BALL_RADIUS),
        drainY: height - 30
    };
}
