import { Input, Scene } from 'phaser';

export interface GestureHandlers
{
    onTap?: (x: number, y: number) => void;
    onDrag?: (x: number, y: number, dx: number, dy: number) => void;
    onSwipe?: (direction: 'left' | 'right' | 'up' | 'down') => void;
}

const TAP_MAX_MS = 250;
const TAP_MAX_DIST = 16;
const SWIPE_MIN_DIST = 48;

// Unified tap / drag / swipe handling for mouse and touch. Returns a function
// that removes the listeners.
export function addGestures (scene: Scene, handlers: GestureHandlers): () => void
{
    const move = (p: Input.Pointer) => {
        if (p.isDown) {
            handlers.onDrag?.(p.x, p.y, p.x - p.prevPosition.x, p.y - p.prevPosition.y);
        }
    };

    const up = (p: Input.Pointer) => {
        const dx = p.x - p.downX;
        const dy = p.y - p.downY;
        const dist = Math.hypot(dx, dy);
        const elapsed = p.upTime - p.downTime;

        if (dist <= TAP_MAX_DIST && elapsed <= TAP_MAX_MS) {
            handlers.onTap?.(p.x, p.y);
        } else if (dist >= SWIPE_MIN_DIST) {
            if (Math.abs(dx) > Math.abs(dy)) {
                handlers.onSwipe?.(dx > 0 ? 'right' : 'left');
            } else {
                handlers.onSwipe?.(dy > 0 ? 'down' : 'up');
            }
        }
    };

    scene.input.on('pointermove', move);
    scene.input.on('pointerup', up);

    return () => {
        scene.input.off('pointermove', move);
        scene.input.off('pointerup', up);
    };
}
