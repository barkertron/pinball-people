import { GAME_HEIGHT, GAME_WIDTH } from '../config';

// Margin to keep HUD elements clear of notches, rounded corners and home bars.
// The canvas is letterboxed (not cropped), so a fixed margin is sufficient.
export const SAFE_MARGIN = 40;

export const layout = {
    left: SAFE_MARGIN,
    right: GAME_WIDTH - SAFE_MARGIN,
    top: SAFE_MARGIN,
    bottom: GAME_HEIGHT - SAFE_MARGIN,
    centerX: GAME_WIDTH / 2,
    centerY: GAME_HEIGHT / 2
};
