import { Scene } from 'phaser';
import { TABLES } from '../tables';
import { highScore, persist, save } from '../state';
import { layout } from '../util/layout';
import { GAME_HEIGHT } from '../config';

// Picks the Table for the next Game.
export class Tables extends Scene
{
    constructor ()
    {
        super('Tables');
    }

    create ()
    {
        this.cameras.main.setScroll(0, -(GAME_HEIGHT - 1280) / 2);
        const cx = layout.centerX;
        const style = { fontFamily: 'Arial Black', color: '#ffffff' };
        this.add.text(cx, 80, 'PICK A TABLE', { ...style, fontSize: 52 }).setOrigin(0.5);
        this.add.text(cx, 140, `Dave  ·  Health ${Math.round(save.health)}  Mood ${Math.round(save.mood)}  ·  Scrip ${save.scrip}`, {
            ...style, fontSize: 22, color: '#c2c3c7'
        }).setOrigin(0.5);

        TABLES.forEach((table, i) => {
            const y = 270 + i * 205;
            const last = table.id === save.lastTable;
            const box = this.add.rectangle(cx, y, 640, 185, last ? 0x7e2553 : 0x29366f)
                .setStrokeStyle(last ? 6 : 2, last ? 0xffec27 : 0x5f574f)
                .setInteractive();
            this.add.text(70, y - 72, table.name, { ...style, fontSize: 36 });
            this.add.text(650, y - 66, `Best ${highScore(table.id).toLocaleString('en-GB')}`, {
                ...style, fontSize: 22, color: '#ffec27'
            }).setOrigin(1, 0);
            this.add.text(70, y - 22, table.blurb, { ...style, fontSize: 21, wordWrap: { width: 580 }, color: '#e0e0e0' });
            const tests = table.patterns.length ? `Tests ${table.patterns.join(', ')}` : 'Control: no new patterns';
            this.add.text(70, y + 50, tests, { ...style, fontSize: 18, color: '#83769c' });
            box.on('pointerup', () => {
                save.lastTable = table.id;
                persist();
                this.scene.start('Game', { table: table.id });
            });
        });
    }
}
