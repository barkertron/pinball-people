import type { Scene } from 'phaser';

// No-op until real audio is added. Call sites stay in the game code, so adding
// sound later means loading it in Preload and filling in this function.
export function playSfx (_scene: Scene, _key: string): void
{
    // _scene.sound.play(_key);
}
