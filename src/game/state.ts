// What persists between sessions, and the care and money rules.

const KEY = 'pinball-people.save';

export interface Save
{
    health: number;
    mood: number;
    scrip: number;
    highScore: number;                           // the Original Table's, from before there were others
    highScores: Record<string, number>;
    lastTable: string;
}

export const PATCH = { cost: 2, health: 25 };
export const BEER = { cost: 3, mood: 35 };

const POINTS_PER_SCRIP = 1000;
const MOOD_PER_GAME = 25;
const RECOVERY = 10;

const clamp = (v: number) => Math.max(0, Math.min(100, v));

function load (): Save
{
    const fresh: Save = { health: 100, mood: 80, scrip: 0, highScore: 0, highScores: {}, lastTable: 'original' };
    try {
        const loaded: Save = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
        loaded.highScores = { original: loaded.highScore, ...loaded.highScores };
        return loaded;
    } catch {
        return fresh;
    }
}

export const save = load();

export function persist ()
{
    try {
        localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
        // Private browsing: play on without saving.
    }
}

export function hurt (amount: number)
{
    save.health = clamp(save.health - amount);
}

// Low Mood lowers scoring, down to half.
export const scoreMultiplier = () => 0.5 + save.mood / 200;

// Ends a Game: pays out Scrip, then Mood falls and Dave recovers a little.
export const highScore = (table: string) => save.highScores[table] ?? 0;

export function endGame (points: number, table: string)
{
    const scrip = Math.floor(points / POINTS_PER_SCRIP);
    const record = points > highScore(table);
    save.scrip += scrip;
    save.highScores[table] = Math.max(highScore(table), points);
    if (table === 'original') save.highScore = save.highScores[table];
    save.mood = clamp(save.mood - MOOD_PER_GAME + RECOVERY);
    save.health = clamp(save.health + RECOVERY);
    persist();
    return { points, scrip, record, table };
}

export function patchUp (): boolean
{
    if (save.scrip < PATCH.cost || save.health >= 100) return false;
    save.scrip -= PATCH.cost;
    save.health = clamp(save.health + PATCH.health);
    persist();
    return true;
}

export function buyBeer (): boolean
{
    if (save.scrip < BEER.cost || save.mood >= 100) return false;
    save.scrip -= BEER.cost;
    save.mood = clamp(save.mood + BEER.mood);
    persist();
    return true;
}
