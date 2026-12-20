import { Scene, GameObjects } from 'phaser';
import { DAVE, pick } from '../dave';
import { Ragdoll } from '../ragdoll';
import { BEER, PATCH, buyBeer, highScore, patchUp, save } from '../state';
import { tableById } from '../tables';
import { layout } from '../util/layout';
import { GAME_HEIGHT } from '../config';
import { playSfx } from '../util/audio';

interface Result { points: number; scrip: number; record: boolean; table: string }

// Looking after Dave between Games.
export class Downtime extends Scene
{
    private ragdoll!: Ragdoll;
    private figure!: GameObjects.Graphics;
    private bars!: GameObjects.Graphics;
    private scripText!: GameObjects.Text;
    private quipText!: GameObjects.Text;
    private buttons: (() => void)[] = [];

    constructor ()
    {
        super('Downtime');
    }

    create (result: Result)
    {
        // Laid out for a 1280 high screen; centre it on taller ones.
        this.cameras.main.setScroll(0, -(GAME_HEIGHT - 1280) / 2);
        const cx = layout.centerX;
        const style = { fontFamily: 'Arial Black', color: '#ffffff' };
        const text = (y: number, value: string, size: number) =>
            this.add.text(cx, y, value, { ...style, fontSize: size, align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5);

        text(80, 'DOWNTIME', 52);
        text(170, `${result.points.toLocaleString('en-GB')} points  →  ${result.scrip} Scrip`, 32);
        text(220, `${tableById(result.table).name}: ` + (result.record ? 'new high score!' : `high score ${highScore(result.table).toLocaleString('en-GB')}`), 24);

        this.ragdoll = new Ragdoll();
        this.ragdoll.reset(cx, 430);
        this.figure = this.add.graphics();
        this.bars = this.add.graphics();
        text(590, DAVE.name, 34);
        this.quipText = text(660, '', 28);
        this.add.text(100, 735, 'Health', { ...style, fontSize: 28 });
        this.add.text(100, 805, 'Mood', { ...style, fontSize: 28 });
        this.scripText = text(890, '', 34);

        this.buttons = [];
        this.button(970, () => `Patch up: ${PATCH.cost} Scrip`, () => save.scrip >= PATCH.cost && save.health < 100, () => {
            if (patchUp()) this.react(DAVE.patch);
        });
        this.button(1070, () => `Buy a beer: ${BEER.cost} Scrip`, () => save.scrip >= BEER.cost && save.mood < 100, () => {
            if (buyBeer()) this.react(DAVE.beer);
        });
        this.button(1190, () => 'Pick a Table', () => true, () => this.scene.start('Tables'), 0xff004d);

        const mood = save.health < 45 ? DAVE.sore : save.mood < 45 ? DAVE.sad : DAVE.fine;
        this.say(pick(save.scrip < PATCH.cost ? DAVE.broke : mood));
        this.refresh();
    }

    update ()
    {
        const limp = 1 - Math.min(save.health, save.mood) / 100;
        this.ragdoll.update(layout.centerX, 430, limp);
        this.ragdoll.draw(this.figure.clear(), layout.centerX, 430, save.health, 2.5);
    }

    private button (y: number, label: () => string, enabled: () => boolean, action: () => void, colour = 0x008751)
    {
        const box = this.add.rectangle(layout.centerX, y, 520, 84, colour).setInteractive();
        const caption = this.add.text(layout.centerX, y, '', { fontFamily: 'Arial Black', fontSize: 30, color: '#ffffff' }).setOrigin(0.5);
        box.on('pointerup', action);
        this.buttons.push(() => {
            caption.setText(label()).setAlpha(enabled() ? 1 : 0.5);
            box.setFillStyle(enabled() ? colour : 0x5f574f);
        });
    }

    private react (lines: string[])
    {
        this.say(pick(lines));
        playSfx(this, 'care');
        this.refresh();
    }

    private say (line: string)
    {
        this.quipText.setText(`"${line}"`);
    }

    private refresh ()
    {
        const g = this.bars.clear();
        [{ value: save.health, y: 740, colour: 0x00e436 }, { value: save.mood, y: 810, colour: 0xffa300 }].forEach(bar => {
            g.fillStyle(0x000000).fillRect(260, bar.y, 360, 30);
            g.fillStyle(bar.colour).fillRect(260, bar.y, 3.6 * bar.value, 30);
        });
        this.scripText.setText(`Scrip: ${save.scrip}`);
        this.buttons.forEach(update => update());
    }
}
