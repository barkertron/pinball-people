import { Scene } from 'phaser';

// Runs first. Put anything needed by Preload itself (e.g. a loading-bar image) here.
export class Boot extends Scene
{
    constructor ()
    {
        super('Boot');
    }

    create ()
    {
        this.scene.start('Preload');
    }
}
