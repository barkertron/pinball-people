// Vibration scaled to the size of a reward (PT19). Works on Android browsers;
// a no-op where unsupported, such as Safari on iPhone.

const PATTERNS: Record<1 | 2 | 3, number | number[]> = { 1: 8, 2: 25, 3: [60, 40, 120] };

export function buzz (tier: 1 | 2 | 3): void
{
    try {
        navigator.vibrate?.(PATTERNS[tier]);
    } catch {
        // Some browsers throw if called before the first tap.
    }
}
