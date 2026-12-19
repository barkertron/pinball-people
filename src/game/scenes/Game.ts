import { Scene, GameObjects } from 'phaser';
import { addGestures } from '../util/input';
import { layout } from '../util/layout';
import { playSfx } from '../util/audio';

// Minimal demo: tap the circle to score. Replace with the real game.
export class Game extends Scene
{
    private score = 0;
    private scoreText!: GameObjects.Text;
    private target!: GameObjects.Arc;

    constructor ()
    {
        super('Game');
    }

    create ()
    {
        this.score = 0;

        this.scoreText = this.add.text(layout.centerX, layout.top, 'Score: 0', {
            fontFamily: 'Arial Black', fontSize: 48, color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.target = this.add.circle(layout.centerX, layout.centerY, 70, 0xff004d);
        this.moveTarget();

        const off = addGestures(this, {
            onTap: (x, y) => {
                if (Phaser.Math.Distance.Between(x, y, this.target.x, this.target.y) <= this.target.radius) {
                    this.score++;
                    this.scoreText.setText(`Score: ${this.score}`);
                    playSfx(this, 'hit');
                    this.moveTarget();
                }
            }
        });
        this.events.once('shutdown', off);
    }

    private moveTarget ()
    {
        const r = this.target.radius;
        this.target.setPosition(
            Phaser.Math.Between(layout.left + r, layout.right - r),
            Phaser.Math.Between(layout.top + 120 + r, layout.bottom - r)
        );
    }
}
