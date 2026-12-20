// Logical game resolution. Portrait 9:16 by default; Scale.FIT letterboxes it
// on other aspect ratios. Change these two values for a landscape game.
export const GAME_WIDTH = 720;
// The height follows the screen, so tall phones have no black bars.
const box = document.getElementById('game-container');
const aspect = box?.clientWidth ? box.clientHeight / box.clientWidth : 0;
export const GAME_HEIGHT = Math.round(Math.max(1280, Math.min(1600, GAME_WIDTH * aspect)));
export const BACKGROUND_COLOR = '#1d2b53';
