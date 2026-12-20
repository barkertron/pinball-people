import { Scene } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

// The single place assets are loaded. Prototypes use placeholder graphics drawn
// in code; to add real assets, load them here (files live in public/assets)
// and swap out the placeholders.
export class Preload extends Scene
{
    constructor ()
    {
        super('Preload');
    }

    preload ()
    {
        this.load.setPath('assets');

        const bar = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 0, 16, 0xffffff);
        this.load.on('progress', (p: number) => { bar.width = 400 * p; });

        // this.load.image('player', 'player.png');
        // this.load.audio('hit', 'hit.mp3');
    }

    create ()
    {
        this.scene.start('Tables');
    }
}
