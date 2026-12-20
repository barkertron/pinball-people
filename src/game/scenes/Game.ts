import { Scene, GameObjects, Input, Math as PMath } from 'phaser';
import { DAVE, pick } from '../dave';
import { Ragdoll } from '../ragdoll';
import { Pinball, STEP } from '../sim/pinball';
import type { SimEvent } from '../sim/pinball';
import { FLIPPER_BASE_RADIUS, FLIPPER_TIP_RADIUS } from '../sim/table';
import type { Objective, Point, Table } from '../sim/table';
import { tableById } from '../tables';
import { GAME_HEIGHT } from '../config';
import { endGame, hurt, persist, save, scoreMultiplier } from '../state';
import { playSfx } from '../util/audio';
import { buzz } from '../util/haptics';

const DRAINS_PER_GAME = 3;
const PULL_FULL = 220;
const SKILL_TIME = 6;               // seconds after launch the skill shot stays lit

// PT19: the size of the feedback follows the size of the reward.
const tierOf = (points: number): 1 | 2 | 3 => points >= 10000 ? 3 : points >= 1000 ? 2 : 1;

// One Game on any Table.
export class Game extends Scene
{
    private def!: Table;
    private sim!: Pinball;
    private ragdoll!: Ragdoll;
    private table!: GameObjects.Graphics;
    private actors!: GameObjects.Graphics;
    private scoreText!: GameObjects.Text;
    private statusText!: GameObjects.Text;
    private quipText!: GameObjects.Text;
    private hintText!: GameObjects.Text;
    private bannerText!: GameObjects.Text;
    private lampTexts: GameObjects.Text[] = [];

    private score = 0;
    private drains = 0;
    private accumulator = 0;
    private over = false;
    private flashes: number[] = [];
    private edgeFlash = 0;
    // Rules state.
    private clock = 0;
    private lamps: boolean[] = [];
    private jackpots = 0;
    private skillLit = -1;
    private skillUntil = 0;
    private saveUntil = 0;
    private lastExit = -Infinity;
    // Which pointer is doing what.
    private holds = new Map<number, 'left' | 'right'>();
    private plunger: { id: number; startY: number; power: number } | null = null;
    private keys!: Record<'LEFT' | 'RIGHT' | 'Z' | 'M' | 'SPACE', Input.Keyboard.Key>;
    private spaceHeld = 0;

    constructor ()
    {
        super('Game');
    }

    create (data: { table?: string })
    {
        this.def = tableById(data?.table ?? save.lastTable).build(GAME_HEIGHT);
        this.sim = new Pinball(this.def);
        this.ragdoll = new Ragdoll();
        this.ragdoll.reset(this.sim.x, this.sim.y);
        this.score = 0;
        this.drains = 0;
        this.accumulator = 0;
        this.over = false;
        this.flashes = this.def.bumpers.map(() => 0);
        this.edgeFlash = 0;
        this.clock = 0;
        this.lamps = this.def.rules.finish.map(() => false);
        this.jackpots = 0;
        this.skillLit = -1;
        this.saveUntil = 0;
        this.lastExit = -Infinity;
        this.holds.clear();
        this.plunger = null;
        this.spaceHeld = 0;

        this.table = this.add.graphics();
        this.actors = this.add.graphics();
        for (const l of this.def.labels) {
            this.add.text(l.x, l.y, l.text, {
                fontFamily: 'Arial Black', fontSize: 18, color: `#${(l.colour ?? 0xc2c3c7).toString(16).padStart(6, '0')}`
            }).setOrigin(0.5).setAlpha(0.8);
        }

        const style = { fontFamily: 'Arial Black', color: '#ffffff' };
        this.scoreText = this.add.text(16, 12, '', { ...style, fontSize: 44 });
        this.statusText = this.add.text(704, 14, '', { ...style, fontSize: 24, align: 'right' }).setOrigin(1, 0);
        this.quipText = this.add.text(this.def.centre, GAME_HEIGHT * 0.6, '', {
            ...style, fontSize: 30, align: 'center', wordWrap: { width: 420 }, stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5);
        this.hintText = this.add.text(this.def.centre, GAME_HEIGHT - 40, '', { ...style, fontSize: 24, color: '#c2c3c7' }).setOrigin(0.5);
        this.bannerText = this.add.text(this.def.centre, GAME_HEIGHT * 0.45, '', {
            ...style, fontSize: 64, color: '#ffec27', stroke: '#000000', strokeThickness: 10, align: 'center'
        }).setOrigin(0.5).setDepth(10).setAlpha(0);
        this.lampTexts = this.def.rules.finish.map((o, i) =>
            this.add.text(18 + i * 104, 66, o.label, { ...style, fontSize: 17, backgroundColor: '#29366f', padding: { x: 6, y: 3 } })
        );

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
    }

    update (_time: number, delta: number)
    {
        const left = this.keys.LEFT.isDown || this.keys.Z.isDown;
        const right = this.keys.RIGHT.isDown || this.keys.M.isDown;
        const sides = [...this.holds.values()];
        this.sim.flippers.forEach((f, i) => {
            const side = this.def.flippers[i].side;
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
            this.clock += STEP;
            for (const event of this.sim.step()) this.handle(event);
        }

        this.ragdoll.update(this.sim.x, this.sim.y, this.sim.sluggishness);
        this.flashes = this.flashes.map(f => Math.max(0, f - delta));
        this.edgeFlash = Math.max(0, this.edgeFlash - delta);

        this.drawTable();
        this.drawActors();
        this.scoreText.setText(this.score.toLocaleString('en-GB'));
        this.statusText.setText(
            `Drains ${this.drains}/${DRAINS_PER_GAME}\nHealth ${Math.round(save.health)}  Mood ${Math.round(save.mood)}`
        );
        this.lampTexts.forEach((t, i) => t.setBackgroundColor(this.lamps[i] ? '#008751' : '#29366f').setAlpha(this.lamps[i] ? 1 : 0.7));
        const saving = this.clock < this.saveUntil && !this.sim.onPlunger;
        this.hintText.setText(
            this.over ? '' : this.sim.onPlunger ? 'Pull down and release to launch' : saving ? 'BALL SAVE' : ''
        );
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
        const rules = this.def.rules;
        this.saveUntil = this.clock + rules.ballSave;
        if (rules.skillGroup >= 0) {
            const group = this.def.rollovers.map((r, i) => (r.group === rules.skillGroup ? i : -1)).filter(i => i >= 0);
            this.skillLit = group[Math.floor(Math.random() * group.length)];
            this.skillUntil = this.clock + SKILL_TIME;
        }
    }

    private handle (event: SimEvent)
    {
        const { points } = this.def;
        const here = { x: this.sim.x, y: this.sim.y };
        switch (event.type) {
            case 'bumper':
                this.flashes[event.index] = 120;
                hurt(0.5);
                this.award(points.bumper, this.def.bumpers[event.index], 'bumper');
                break;
            case 'sling':
                this.award(points.sling, here, 'sling');
                break;
            case 'target':
                this.award(points.target, here, 'target');
                break;
            case 'bank':
                this.award(points.bank, here, 'bank', 'BANK!');
                this.complete(o => o.kind === 'bank' && o.index === event.bank);
                break;
            case 'standup': {
                const danger = this.def.standups[event.index].danger;
                this.award(danger ? points.danger : points.standup, here, 'target', danger ? 'THE PIT!' : undefined);
                this.complete(o => o.kind === 'standup' && o.index === event.index);
                break;
            }
            case 'path': {
                const path = this.def.paths[event.index];
                if (this.def.rules.comboWindow && this.clock - this.lastExit < this.def.rules.comboWindow) {
                    this.award(points.combo, here, 'combo', 'COMBO!');
                }
                this.award(points.path, here, 'ramp', `${path.label}!`);
                this.complete(o => o.kind === 'path' && o.index === event.index);
                break;
            }
            case 'pathExit':
                this.lastExit = this.clock;
                break;
            case 'rollover':
                if (event.index === this.skillLit && this.clock < this.skillUntil) {
                    this.award(points.skill, here, 'skill', 'SKILL SHOT!');
                } else {
                    this.award(points.rollover, here, 'rollover');
                }
                this.skillLit = -1;
                break;
            case 'lanes':
                this.award(points.lanes, here, 'lanes', 'LANES!');
                if (event.group === this.def.rules.guardGroup) {
                    this.sim.kickbackLit.fill(true);
                    this.banner('KICKBACKS LIT', 2);
                }
                this.complete(o => o.kind === 'lanes' && o.group === event.group);
                break;
            case 'spin':
                this.award(points.spin, null, 'spin');
                break;
            case 'kickback':
                this.banner('KICKBACK!', 2);
                playSfx(this, 'kickback');
                break;
            case 'impact':
                if (event.speed > 1400) {
                    hurt(1 + (event.speed - 1400) / 300);
                    this.cameras.main.shake(90, 0.004);
                    playSfx(this, 'hit');
                }
                break;
            case 'drain':
                this.drain();
                break;
        }
    }

    // Lights a finish lamp; lighting them all pays the jackpot (PT16, PT18).
    private complete (match: (o: Objective) => boolean)
    {
        const i = this.def.rules.finish.findIndex(match);
        if (i < 0 || this.lamps[i]) return;
        this.lamps[i] = true;
        if (this.lamps.every(Boolean)) {
            this.jackpots++;
            this.lamps.fill(false);
            this.award(this.def.points.jackpot * this.jackpots, null, 'jackpot', 'JACKPOT!');
        }
    }

    private award (points: number, at: Point | null, sfx: string, label?: string)
    {
        const scored = Math.round(points * scoreMultiplier());
        this.score += scored;
        playSfx(this, sfx);

        const tier = tierOf(points);
        buzz(tier);
        if (tier === 3) {
            this.banner(`${label ?? ''}\n${scored.toLocaleString('en-GB')}`, 3);
        } else if (tier === 2) {
            this.edgeFlash = 200;
            this.pop(at ?? { x: this.sim.x, y: this.sim.y }, label ?? `+${scored}`, 34, '#ffec27');
            if (label) this.pop({ x: this.def.centre, y: GAME_HEIGHT * 0.5 }, `${label}  ${scored.toLocaleString('en-GB')}`, 40, '#ffffff');
        } else if (at) {
            this.pop(at, `+${scored}`, 20, '#c2c3c7');
        }
    }

    // A label that drifts up and fades.
    private pop (at: Point, text: string, size: number, colour: string)
    {
        const t = this.add.text(at.x, at.y - 30, text, {
            fontFamily: 'Arial Black', fontSize: size, color: colour, stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(5);
        this.tweens.add({ targets: t, y: at.y - 90, alpha: 0, duration: size > 30 ? 900 : 500, onComplete: () => t.destroy() });
    }

    private banner (text: string, tier: 2 | 3)
    {
        this.bannerText.setText(text).setFontSize(tier === 3 ? 64 : 44).setAlpha(1).setScale(tier === 3 ? 1.3 : 1);
        this.tweens.killTweensOf(this.bannerText);
        this.tweens.add({ targets: this.bannerText, scale: 1, alpha: 0, delay: tier === 3 ? 900 : 500, duration: 500 });
        if (tier === 3) {
            this.cameras.main.shake(260, 0.008);
            this.cameras.main.flash(180, 255, 236, 39);
        } else {
            this.edgeFlash = 250;
        }
    }

    private drain ()
    {
        playSfx(this, 'drain');

        // CO07: a Drain just after launch is forgiven on tables that offer it.
        if (this.clock < this.saveUntil) {
            this.saveUntil = 0;
            this.banner('BALL SAVED', 2);
            this.time.delayedCall(700, () => {
                this.sim.reset();
                this.ragdoll.reset(this.sim.x, this.sim.y);
            });
            return;
        }

        this.drains++;
        persist();

        if (this.drains >= DRAINS_PER_GAME) {
            this.over = true;
            // Dave's one line of the Game.
            this.quipText.setText(`"${pick(save.mood < 35 ? DAVE.grumpy : DAVE.drain)}"`);
            const result = endGame(this.score, this.def.id);
            this.time.delayedCall(2200, () => this.scene.start('Downtime', result));
        } else {
            this.time.delayedCall(900, () => {
                this.sim.reset();
                this.ragdoll.reset(this.sim.x, this.sim.y);
            });
        }
    }

    private drawTable ()
    {
        const g = this.table.clear();
        const t = this.def;
        const blink = Math.floor(this.clock * 6) % 2 === 0;

        if (this.edgeFlash > 0) {
            g.lineStyle(14, 0xffec27, this.edgeFlash / 250).strokeRect(4, 4, 712, GAME_HEIGHT - 8);
        }

        // Outlanes marked as dangerous get hazard stripes.
        for (const o of t.outlanes) {
            if (!o.danger) continue;
            g.lineStyle(6, 0xff004d, 0.6);
            for (let y = o.top + 20; y < t.drainY; y += 40) g.lineBetween(o.x0 + 4, y + 20, o.x1 - 4, y);
        }

        t.paths.forEach((path, i) => {
            const done = this.lampDone('path', i);
            const colour = path.kind === 'orbit' ? 0x29adff : 0x00e436;
            g.lineStyle(10, 0x5f574f, 0.6).strokePoints(path.path as PMath.Vector2[]);
            const m = path.mouth;
            g.lineStyle(5, colour, done ? 0.4 : 1).strokeCircle(m.x, m.y, m.r);
            g.fillStyle(colour, done ? 0.4 : 1).fillTriangle(m.x - 14, m.y + 8, m.x + 14, m.y + 8, m.x, m.y - 16);
        });

        g.lineStyle(6, 0xc2c3c7);
        for (const w of t.walls) g.lineBetween(w.a.x, w.a.y, w.b.x, w.b.y);

        for (const s of t.slings) {
            const [a, b, c] = s.points;
            g.fillStyle(0x7e2553).fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
            g.lineStyle(6, 0xff77a8).lineBetween(a.x, a.y, c.x, c.y);
        }

        t.banks.forEach((bank, b) => bank.forEach((target, i) => {
            g.lineStyle(12, 0xffa300, this.sim.banksDown[b][i] ? 0.2 : 1).lineBetween(target.a.x, target.a.y, target.b.x, target.b.y);
        }));

        t.standups.forEach((s, i) => {
            const hit = this.sim.standupFlash[i] > 0;
            g.lineStyle(14, hit ? 0xffffff : s.danger ? 0xff004d : 0x29adff).lineBetween(s.a.x, s.a.y, s.b.x, s.b.y);
        });

        t.rollovers.forEach((r, i) => {
            const skill = i === this.skillLit && this.clock < this.skillUntil;
            if (skill && blink) g.fillStyle(0xffffff).fillCircle(r.x, r.y, r.r);
            else if (this.sim.lit[i]) g.fillStyle(0xffec27).fillCircle(r.x, r.y, r.r);
            g.lineStyle(3, 0xffec27).strokeCircle(r.x, r.y, r.r);
        });

        t.spinners.forEach((s, i) => {
            const spin = Math.abs(Math.cos(this.sim.spinners[i].angle * Math.PI * 2));
            const mx = (s.a.x + s.b.x) / 2;
            const my = (s.a.y + s.b.y) / 2;
            const w = Math.abs(s.b.x - s.a.x);
            g.lineStyle(3, 0xc2c3c7).lineBetween(s.a.x, s.a.y, s.b.x, s.b.y);
            g.fillStyle(0xffccaa).fillRect(mx - w / 2 + 6, my - 10 * spin, w - 12, Math.max(2, 20 * spin));
        });

        t.kickbacks.forEach((k, i) => {
            const lit = this.sim.kickbackLit[i];
            const x = (k.x0 + k.x1) / 2;
            g.fillStyle(lit ? 0x00e436 : 0x5f574f, lit ? 1 : 0.6).fillTriangle(x - 12, k.y + 30, x + 12, k.y + 30, x, k.y);
        });

        t.bumpers.forEach((b, i) => {
            g.fillStyle(this.flashes[i] > 0 ? 0xffec27 : 0xff004d).fillCircle(b.x, b.y, b.r);
            g.lineStyle(5, 0xffffff).strokeCircle(b.x, b.y, b.r - 10);
        });
    }

    private lampDone (kind: Objective['kind'], index: number)
    {
        const i = this.def.rules.finish.findIndex(o => o.kind === kind && ('index' in o ? o.index : o.group) === index);
        return i >= 0 && this.lamps[i];
    }

    private drawActors ()
    {
        const g = this.actors.clear();

        g.fillStyle(0xffec27);
        this.sim.flippers.forEach((f, i) => {
            const { pivot } = this.def.flippers[i];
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
        g.fillStyle(0xab5236).fillRect(this.def.plungerRest.x - 20, GAME_HEIGHT - 56 + pull * 30, 40, 14);

        if (!this.sim.drained) this.ragdoll.draw(g, this.sim.x, this.sim.y + (this.sim.onPlunger ? pull * 30 : 0), save.health);
    }
}
