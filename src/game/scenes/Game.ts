import { Scene, GameObjects, Input, Math as PMath } from 'phaser';
import { DAVE, pick } from '../dave';
import { Ragdoll } from '../ragdoll';
import { Pinball, STEP } from '../sim/pinball';
import type { SimEvent } from '../sim/pinball';
import {
    BUMPERS, FLIPPERS, FLIPPER_BASE_RADIUS, FLIPPER_TIP_RADIUS, RAMP_MOUTH, RAMP_PATH, SLINGS, TARGETS, WALLS
} from '../sim/table';
import { endGame, hurt, persist, save, scoreMultiplier } from '../state';
import { layout } from '../util/layout';
import { playSfx } from '../util/audio';

const DRAINS_PER_GAME = 3;
const POINTS = { bumper: 100, sling: 50, target: 500, bank: 2500, ramp: 2000 };
const PULL_FULL = 220;

// One Game on the first Table.
export class Game extends Scene
{
    private sim!: Pinball;
    private ragdoll!: Ragdoll;
    private table!: GameObjects.Graphics;
    private actors!: GameObjects.Graphics;
    private scoreText!: GameObjects.Text;
    private statusText!: GameObjects.Text;
    private quipText!: GameObjects.Text;
    private hintText!: GameObjects.Text;

    private score = 0;
    private drains = 0;
    private accumulator = 0;
    private over = false;
    private quipUntil = 0;
    private flashes: number[] = [];
    // Which pointer is doing what.
    private holds = new Map<number, 'left' | 'right'>();
    private plunger: { id: number; startY: number; power: number } | null = null;
    private keys!: Record<'LEFT' | 'RIGHT' | 'Z' | 'M' | 'SPACE', Input.Keyboard.Key>;
    private spaceHeld = 0;

    constructor ()
    {
        super('Game');
    }

    create ()
    {
        this.sim = new Pinball();
        this.ragdoll = new Ragdoll();
        this.ragdoll.reset(this.sim.x, this.sim.y);
        this.score = 0;
        this.drains = 0;
        this.accumulator = 0;
        this.over = false;
        this.flashes = BUMPERS.map(() => 0);
        this.holds.clear();
        this.plunger = null;
        this.spaceHeld = 0;

        this.table = this.add.graphics();
        this.actors = this.add.graphics();

        const style = { fontFamily: 'Arial Black', color: '#ffffff' };
        this.scoreText = this.add.text(layout.left, 24, '', { ...style, fontSize: 44 });
        this.statusText = this.add.text(layout.right, 30, '', { ...style, fontSize: 24, align: 'right' }).setOrigin(1, 0);
        this.quipText = this.add.text(330, 760, '', {
            ...style, fontSize: 30, align: 'center', wordWrap: { width: 420 }, stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5);
        this.hintText = this.add.text(330, 1220, '', { ...style, fontSize: 24, color: '#c2c3c7' }).setOrigin(0.5);

        this.keys = this.input.keyboard!.addKeys('LEFT,RIGHT,Z,M,SPACE') as typeof this.keys;
        this.input.on('pointerdown', this.press, this);
        this.input.on('pointermove', this.drag, this);
        this.input.on('pointerup', this.release, this);
        this.input.on('pointerupoutside', this.release, this);
        this.events.once('shutdown', () => {
            this.input.off('pointerdown', this.press, this);
            this.input.off('pointermove', this.drag, this);
            this.input.off('pointerup', this.release, this);
            this.input.off('pointerupoutside', this.release, this);
        });

        this.say(pick(save.mood < 35 ? DAVE.grumpy : DAVE.launch));
    }

    update (time: number, delta: number)
    {
        const left = this.keys.LEFT.isDown || this.keys.Z.isDown;
        const right = this.keys.RIGHT.isDown || this.keys.M.isDown;
        const sides = [...this.holds.values()];
        this.sim.flippers.forEach((f, i) => {
            const side = FLIPPERS[i].side;
            f.held = sides.includes(side) || (side === 'left' ? left : right);
        });

        if (this.keys.SPACE.isDown) {
            this.spaceHeld = Math.min(1, this.spaceHeld + delta / 900);
        } else if (this.spaceHeld > 0) {
            this.launch(this.spaceHeld);
            this.spaceHeld = 0;
        }

        this.sim.sluggishness = 1 - save.health / 100;
        this.accumulator = Math.min(this.accumulator + delta / 1000, 0.05);
        while (this.accumulator >= STEP && !this.over) {
            this.accumulator -= STEP;
            for (const event of this.sim.step()) this.handle(event);
        }

        this.ragdoll.update(this.sim.x, this.sim.y, this.sim.sluggishness);
        this.flashes = this.flashes.map(f => Math.max(0, f - delta));
        if (time > this.quipUntil) this.quipText.setText('');

        this.drawTable();
        this.drawActors();
        this.scoreText.setText(this.score.toLocaleString('en-GB'));
        this.statusText.setText(
            `Drains ${this.drains}/${DRAINS_PER_GAME}\nHealth ${Math.round(save.health)}  Mood ${Math.round(save.mood)}`
        );
        this.hintText.setText(this.sim.onPlunger && !this.over ? 'Pull down and release to launch' : '');
    }

    private press (p: Input.Pointer)
    {
        if (this.sim.onPlunger && !this.plunger) {
            this.plunger = { id: p.id, startY: p.y, power: 0 };
        } else {
            this.holds.set(p.id, p.x < 360 ? 'left' : 'right');
            playSfx(this, 'flip');
        }
    }

    private drag (p: Input.Pointer)
    {
        if (this.plunger?.id === p.id) {
            this.plunger.power = PMath.Clamp((p.y - this.plunger.startY) / PULL_FULL, 0, 1);
        }
    }

    private release (p: Input.Pointer)
    {
        this.holds.delete(p.id);
        if (this.plunger?.id !== p.id) return;
        this.drag(p);
        if (this.plunger.power > 0.05) this.launch(this.plunger.power);
        this.plunger = null;
    }

    private launch (power: number)
    {
        if (!this.sim.onPlunger) return;
        this.sim.launch(power);
        playSfx(this, 'launch');
    }

    private handle (event: SimEvent)
    {
        switch (event.type) {
            case 'bumper':
                this.flashes[event.index] = 120;
                hurt(0.5);
                this.award(POINTS.bumper, 'bumper');
                break;
            case 'sling':
                this.award(POINTS.sling, 'sling');
                break;
            case 'target':
                this.award(POINTS.target, 'target');
                break;
            case 'bank':
                this.award(POINTS.bank, 'bank');
                this.say(pick(DAVE.bank));
                break;
            case 'ramp':
                this.award(POINTS.ramp, 'ramp');
                this.say(pick(DAVE.ramp));
                break;
            case 'impact':
                if (event.speed > 1400) {
                    hurt(1 + (event.speed - 1400) / 300);
                    this.cameras.main.shake(90, 0.004);
                    if (Math.random() < 0.3) this.say(pick(DAVE.bigHit));
                    playSfx(this, 'hit');
                }
                break;
            case 'drain':
                this.drain();
                break;
        }
    }

    private award (points: number, sfx: string)
    {
        this.score += Math.round(points * scoreMultiplier());
        playSfx(this, sfx);
    }

    private drain ()
    {
        this.drains++;
        this.say(pick(DAVE.drain));
        playSfx(this, 'drain');
        persist();

        if (this.drains >= DRAINS_PER_GAME) {
            this.over = true;
            const result = endGame(this.score);
            this.time.delayedCall(1400, () => this.scene.start('Downtime', result));
        } else {
            this.time.delayedCall(900, () => {
                this.sim.reset();
                this.ragdoll.reset(this.sim.x, this.sim.y);
            });
        }
    }

    private say (line: string)
    {
        this.quipText.setText(`"${line}"`);
        this.quipUntil = this.time.now + 1800;
    }

    private drawTable ()
    {
        const g = this.table.clear();

        g.lineStyle(10, 0x5f574f, 0.6).strokePoints(RAMP_PATH as PMath.Vector2[]);
        g.lineStyle(5, 0x00e436).strokeCircle(RAMP_MOUTH.x, RAMP_MOUTH.y, RAMP_MOUTH.r);
        g.fillStyle(0x00e436).fillTriangle(
            RAMP_MOUTH.x - 14, RAMP_MOUTH.y + 8, RAMP_MOUTH.x + 14, RAMP_MOUTH.y + 8, RAMP_MOUTH.x, RAMP_MOUTH.y - 16
        );

        g.lineStyle(6, 0xc2c3c7);
        for (const w of WALLS) g.lineBetween(w.a.x, w.a.y, w.b.x, w.b.y);

        for (const s of SLINGS) {
            const [a, b, c] = s.points;
            g.fillStyle(0x7e2553).fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
            g.lineStyle(6, 0xff77a8).lineBetween(a.x, a.y, c.x, c.y);
        }

        TARGETS.forEach((t, i) => {
            g.lineStyle(12, 0xffa300, this.sim.targetsDown[i] ? 0.2 : 1).lineBetween(t.a.x, t.a.y, t.b.x, t.b.y);
        });

        BUMPERS.forEach((b, i) => {
            g.fillStyle(this.flashes[i] > 0 ? 0xffec27 : 0xff004d).fillCircle(b.x, b.y, b.r);
            g.lineStyle(5, 0xffffff).strokeCircle(b.x, b.y, b.r - 10);
        });
    }

    private drawActors ()
    {
        const g = this.actors.clear();

        g.fillStyle(0xffec27);
        this.sim.flippers.forEach((f, i) => {
            const { pivot } = FLIPPERS[i];
            const tip = this.sim.flipperTip(i);
            const nx = -Math.sin(f.angle);
            const ny = Math.cos(f.angle);
            const a = FLIPPER_BASE_RADIUS;
            const b = FLIPPER_TIP_RADIUS;
            g.fillCircle(pivot.x, pivot.y, a).fillCircle(tip.x, tip.y, b);
            g.fillPoints([
                new PMath.Vector2(pivot.x + nx * a, pivot.y + ny * a),
                new PMath.Vector2(tip.x + nx * b, tip.y + ny * b),
                new PMath.Vector2(tip.x - nx * b, tip.y - ny * b),
                new PMath.Vector2(pivot.x - nx * a, pivot.y - ny * a)
            ], true);
        });

        // Plunger spring, compressed by the pull.
        const pull = Math.max(this.plunger?.power ?? 0, this.spaceHeld);
        g.fillStyle(0xab5236).fillRect(640, 1184 + pull * 40, 40, 14);

        if (!this.sim.drained) this.ragdoll.draw(g, this.sim.x, this.sim.y + (this.sim.onPlunger ? pull * 40 : 0), save.health);
    }
}
