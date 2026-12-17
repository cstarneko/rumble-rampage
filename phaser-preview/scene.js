import { Duel, HZ, CHARGE_TICKS, SLIME_WINDUP, dodge, counter, skills, guardBreak } from './combat.js';
import { demo, defenseDemo, parryDemo, guardDemo, controls } from './input.js';
import { createTextures, fade, slash, impact, makeSeed, floatText, InvincibilityEffect, SwordAura, guardImpact, guardLanding, counterSlash, bladeEcho, risingSparks, resolveEffect, resolveHalo, eclipseVortex } from './effects.js';
import { CombatAudio } from './audio.js';
import { Hud } from './crystal.js';
import { World } from './world.js';
import town from './aetheria.js';
import { Landscape, art } from './landscape.js';
import { castArt, registerCast } from './cast.js';
import { Gait, guardPose } from './gait.js';

const $ = id => document.getElementById(id);
const replays = [defenseDemo, parryDemo, guardDemo, duel => demo(duel.tick)];
// Blade-tip angles in the Eclipse body atlas, F05 through F17.
const eclipseAngles = [165, 148, 121, 84, 42, 0, -42, -82, -119, -150, -173, -188, -195];

function arcHeight(progress, peak) {
  return Math.round(4 * progress * (1 - progress) * peak);
}

class Bellwood extends Phaser.Scene {
  preload() {
    this.load.image('village', art.village);
    this.load.image('verge', 'art/verge.webp');
    this.load.image('navigation', 'art/navigation.png');
    this.load.tilemapTiledJSON('aetheria', town);
    this.load.spritesheet('villagers', 'art/villagers.png', { frameWidth: 144, frameHeight: 168 });
    for (const [service, sheet] of Object.entries(castArt)) this.load.image(`cast-${service}`, sheet.image);
    this.load.image('ranger', 'art/ranger.png');
    this.load.image('shrine', 'art/shrine.png');
    this.load.image('chest', 'art/chest.png');
    this.load.image('opened', 'art/opened.png');
    const vanguard = (key, male, female, frames) => {
      this.load.spritesheet(key, male, frames);
      this.load.spritesheet(`laurel-${key}`, female, frames);
    };
    vanguard('hero', 'art/swordsman.png', 'art/laurelswordsman.png', { frameWidth: 208, frameHeight: 152 });
    vanguard('rush', 'art/rush.png', 'art/laurelrush.png', { frameWidth: 256, frameHeight: 144, endFrame: 59 });
    this.load.spritesheet('rushtrail', 'art/rushtrail.png', { frameWidth: 336, frameHeight: 152, endFrame: 59 });
    vanguard('fang', 'art/fang.png', 'art/laurelfang.png', { frameWidth: 256, frameHeight: 184, endFrame: 59 });
    this.load.spritesheet('fangtrail', 'art/fangtrail.png', { frameWidth: 336, frameHeight: 272, endFrame: 59 });
    vanguard('eclipse', 'art/eclipse.png', 'art/laureleclipse.png', { frameWidth: 224, frameHeight: 144 });
    this.load.spritesheet('eclipsetrail', 'art/eclipsetrail.png', { frameWidth: 288, frameHeight: 128 });
    this.load.image('weakened', 'art/weakened.png');
    vanguard('resolve', 'art/resolve.png', 'art/laurelresolve.png', { frameWidth: 256, frameHeight: 192 });
    this.load.spritesheet('resolvecrest', 'art/resolvecrest.png', { frameWidth: 256, frameHeight: 176 });
    vanguard('edge', 'art/edge.png', 'art/laureledge.png', { frameWidth: 272, frameHeight: 176 });
    vanguard('edgeecho', 'art/edgeecho.png', 'art/laureledgeecho.png', { frameWidth: 272, frameHeight: 176 });
    this.load.spritesheet('edgetrail', 'art/edgetrail.png', { frameWidth: 448, frameHeight: 208 });
    this.load.spritesheet('edgeimpact', 'art/edgeimpact.png', { frameWidth: 304, frameHeight: 256, endFrame: 50 });
    vanguard('guard', 'art/guard.png', 'art/laurelguard.png', { frameWidth: 224, frameHeight: 184, endFrame: 201 });
    vanguard('backfall', 'art/backfall.png', 'art/laurelbackfall.png', { frameWidth: 224, frameHeight: 184 });
    vanguard('guardvertical', 'art/guardvertical.png', 'art/laurelguardvertical.png', { frameWidth: 176, frameHeight: 168, endFrame: 257 });
    vanguard('walk', 'art/walk.png', 'art/laurelwalk.png', { frameWidth: 160, frameHeight: 160, endFrame: 391 });
    vanguard('run', 'art/run.png', 'art/laurelrun.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('slime', 'art/slime.png', { frameWidth: 128, frameHeight: 112 });
  }

  vanguardTexture(key) {
    return this.female ? `laurel-${key}` : key;
  }

  create() {
    createTextures(this);
    registerCast(this.textures);
    this.landscape = new Landscape(this);
    this.heroShadow = this.add.ellipse(0, 0, 96, 20, 0x142941, .37);
    this.slimeShadow = this.add.ellipse(0, 0, 73, 17, 0x142941, .33);
    const preference = 'bellwood.vanguard.appearance';
    const portrait = $('portrait');
    const selectAppearance = female => {
      this.female = female;
      portrait.classList.toggle('female', female);
      $('appearance').textContent = female ? 'Female' : 'Male';
      portrait.title = female ? 'Blue Laurel · Switch to male Vanguard' : 'Switch to female Vanguard · Blue Laurel';
      portrait.setAttribute('aria-label', portrait.title);
    };
    try {
      selectAppearance(localStorage.getItem(preference) === 'female');
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
      console.warn('Appearance storage unavailable; using the default Vanguard.', error);
      selectAppearance(false);
    }
    portrait.disabled = false;
    portrait.onclick = () => {
      selectAppearance(!this.female);
      try {
        localStorage.setItem(preference, this.female ? 'female' : 'male');
      } catch (error) {
        if (error.name !== 'SecurityError' && error.name !== 'QuotaExceededError') throw error;
        this.hud.notify('Appearance changed for this session only');
      }
    };
    this.hero = this.add.image(0, 0, this.vanguardTexture('hero'));
    this.rushTrail = this.add.image(0, 0, 'rushtrail').setVisible(false);
    this.fangTrail = this.add.image(0, 0, 'fangtrail').setOrigin(.5, 256 / 272).setVisible(false);
    this.eclipseTrails = [0, 1].map(() => this.add.image(0, 0, 'eclipsetrail').setVisible(false));
    this.eclipseRing = this.add.graphics();
    this.crest = this.add.image(0, 0, 'resolvecrest').setOrigin(.5, 164 / 176).setVisible(false);
    this.halo = this.add.graphics();
    this.edgeEcho = this.add.image(0, 0, 'edgeecho').setOrigin(.5, 164 / 176).setVisible(false);
    this.edgeTrail = this.add.image(0, 0, 'edgetrail').setOrigin(.5, 124 / 208).setVisible(false);
    this.edgeImpact = this.add.image(0, 0, 'edgeimpact').setDepth(888).setVisible(false);
    this.swordAura = new SwordAura(this.hero);
    this.protection = new InvincibilityEffect(this.hero);
    this.slime = this.add.image(0, 0, 'slime').setOrigin(.5, 1);
    this.projectile = this.add.image(0, 0, 'crescent').setDepth(800).setOrigin(.88, .5);
    this.warning = this.add.ellipse(0, 0, 120, 49, 0xff502d, .22).setStrokeStyle(3, 0xff6540);
    this.area = this.add.graphics();
    this.hud = new Hud(this);
    this.seeds = [];
    this.chargeGlow = this.add.image(0, 0, 'star').setDepth(805);
    this.motes = Array.from({ length: 25 }, () =>
      this.add.image(Math.random() * 1366, Math.random() * 768, 'star').setScrollFactor(0)
        .setScale(.08 + Math.random() * .14).setDepth(760));
    this.command = controls(this, () => {
      if (this.auto) this.reset(false);
    });
    $('play').onclick = () => {
      if (!this.traveling) this.reset(!this.auto && this.duel.hero.hp > 0);
    };
    this.game.events.on('blur', () => this.sfx?.reset());
    $('sound').onclick = async () => {
      if (this.audible) {
        this.sfx.reset();
        this.audible = false;
      } else {
        this.sfx ??= new CombatAudio(new AudioContext());
        await this.sfx.ctx.resume();
        this.audible = true;
      }
      $('sound').setAttribute('aria-pressed', String(this.audible));
      $('sound').setAttribute('aria-label', this.audible ? 'Sound on' : 'Sound off');
      $('sound').title = this.audible ? 'Mute sound' : 'Enable sound';
    };
    this.reset(false);
  }

  reset(auto, replay = 0) {
    const switching = this.auto !== auto;
    this.sfx?.reset();
    if (!auto && !this.world?.hero.hp) this.world = new World();
    this.duel = auto ? new Duel() : this.world;
    if (auto && replays[replay] === guardDemo) this.duel.hero.sp = 0;
    this.gait = new Gait();
    this.auto = auto;
    this.replay = replay;
    this.bank = 0;
    this.freeze = 0;
    this.protection.clear();
    this.hud.reset(auto);
    const zone = this.duel.zone ?? 'forest';
    if (!this.landscape.zone) this.landscape.show(zone, this.duel.objects, [...this.world.discovered]);
    else if (zone !== this.landscape.zone || switching) this.transition(zone);
  }

  async transition(zone) {
    const camera = this.cameras.main;
    this.traveling = true;
    this.landscape.toggleMap(false);
    $('context').hidden = $('nearby').hidden = $('service').hidden = true;
    $('play').disabled = true;
    this.sfx?.stop('charge');
    this.sfx?.stop('flight');
    this.sfx?.stop('wind');
    this.sfx?.stop('shimmer');
    try {
      const faded = new Promise(resolve => camera.once('camerafadeoutcomplete', resolve));
      camera.fadeOut(190, 6, 21, 35);
      await Promise.all([faded, this.landscape.load(zone)]);
      this.landscape.show(zone, this.duel.objects, this.auto ? ['forest'] : [...this.world.discovered]);
      this.hud.reset(this.auto);
      this.command(this.duel.hero);
      this.traveling = false;
      $('play').disabled = false;
      this.bank = 0;
      camera.fadeIn(250, 6, 21, 35);
    } catch (error) {
      console.error(`Cannot load ${zone}`, error);
      $('notices').textContent = 'Could not load the map. Reload to retry.';
    }
  }

  update(time, delta) {
    if (this.traveling) return;
    this.bank += Math.min(delta, 100) * HZ / 1000;
    while (this.bank >= 1) {
      this.bank--;
      if (this.freeze > 0) {
        this.freeze--;
        continue;
      }
      const duel = this.duel;
      const cmd = this.auto ? replays[this.replay](duel) : this.command(duel.hero);
      const h = duel.hero;
      const { x, y } = h;
      const events = duel.step(cmd);
      if (events.some(event => event.type === 'travel')) {
        this.gait = new Gait();
        this.transition(duel.zone);
        return;
      }
      const footfall = this.gait.advance(h.state, h.x - x, h.y - y, h.dir);
      if (h.state === 'guard_break' && h.age === guardBreak.recoilTicks) guardLanding(this, h);
      if (h.state === 'rush' && h.age % 3 === 1 && (x !== h.x || y !== h.y)) {
        bladeEcho(this, x, y, h.dir);
      }
      const audio = this.audible && document.hasFocus() ? this.sfx : null;
      audio?.sync(duel, footfall);
      for (const event of events) {
        audio?.play(event);
        if (event.type === 'block' || event.type === 'heavyBlock' || event.type === 'perfectParry') {
          guardImpact(this, duel.hero, event);
          if (event.type === 'perfectParry') this.freeze = Math.round(.06 * HZ);
          else if (this.auto) this.hud.notify(event.type === 'heavyBlock' ? 'Heavy Block' : 'Normal Block');
        }
        if (event.type === 'counter') counterSlash(this, duel.hero, event.dir);
        if (event.type === 'fangSlash') risingSparks(this, h);
        if (event.type === 'edgeCut') {
          this.edgeContact = event.cut;
          this.edgeFlash = event.final;
          this.edgeImpact.setPosition(h.x + h.dir.x * 110, h.y - 48 + h.dir.y * 110);
          if (Math.abs(h.dir.y) > .82) bladeEcho(this, h.x, h.y, h.dir);
        }
        if (event.type === 'tackle') {
          const spark = this.add.image(event.x, event.y - 44, 'star').setDepth(890).setScale(.88);
          fade(this, spark, 95, { scale: .22, rotation: .55 });
          this.cameras.main.shake(50, .001);
        }
        if (event.type === 'deflect' && event.targetId === h.id) this.protection.deflect(event);
        if (event.type === 'burst') {
          const ring = this.add.circle(event.x, event.y, event.radius, 0xbd66ff, .36)
            .setStrokeStyle(4, 0xffd1ff).setDepth(h.invincibleTicks || h.state === 'guard_break' ? h.y - 1 : 710);
          fade(this, ring, 265, { scale: 1.08 });
        }
        if (this.auto && event.type === 'roll' && duel.slime.state === 'idle') this.hud.notify('Normal Dodge');
        if (event.type === 'notice' && (!event.speaker || event.speaker !== duel.speaker?.npc.id)) this.hud.notify(event.message);
        if (event.type === 'pickup') this.hud.notify('+1 Forest Seed');
        if (event.type === 'heal' || event.type === 'spend') {
          floatText(this, duel.hero, event.type === 'heal' ? 'heal' : event.resource, event.amount);
        }
        if (event.type === 'slash') slash(this, duel.hero, event.dir, event.combo);
        if (event.type === 'heavy') slash(this, duel.hero, event.dir, 3);
        if (event.type === 'spinCut') slash(this, duel.hero, event.dir, 1);
        if (event.type === 'guardBreak') this.hud.notify('Guard Break - SP depleted or insufficient');
        if (event.type === 'impact' || event.type === 'guardBreak') {
          if (event.source === 'thousandfold') {
            this.edgeFlash = true;
            this.edgeImpact.setPosition(event.x, event.y - 48);
            if (this.edgeContact === skills.thousandfold.hits.length - 1) this.freeze = 4;
          }
          impact(this, event);
          this.freeze = Math.max(this.freeze, event.amount >= 36 ? 4 : 1);
        }
      }
      if (h.state === 'roll' && (h.age === 3 || h.age === 8)) {
        const echo = this.add.image(h.x, h.y - 46, this.vanguardTexture('hero'), 8).setOrigin(.5, .73)
          .setDepth(this.hero.depth - 1).setAlpha(.44).setFlipX(h.facing < 0).setRotation(this.hero.rotation);
        fade(this, echo, 154);
      }
      if (duel.wave && duel.wave.age % 2 === 0) {
        const w = duel.wave;
        fade(this, this.add.image(w.x, w.y - 40 + Math.random() * 80 - 40, 'star')
          .setScale(.35).setDepth(801), 195);
      }
      if (this.auto && duel.tick >= 343) {
        this.reset(true, (this.replay + 1) % replays.length);
        if (this.traveling) return;
      }
    }
    const { hero, slime, wave, drops } = this.duel;
    const state = this.duel.snapshot();
    this.landscape.render(state, time, Date.now());
    while (this.seeds.length > drops.length) this.seeds.pop().destroy();
    drops.forEach(({ x, y }, i) => {
      this.seeds[i] ??= makeSeed(this);
      this.seeds[i].setPosition(x, y + 3 * Math.sin(time / 200));
    });
    this.drawHero(hero);
    this.protection.render(state.hero);
    this.slime.setVisible(!!slime);
    this.slimeShadow.setVisible(!!slime);
    if (slime) this.drawSlime(slime);
    else this.warning.setVisible(false);
    const burst = this.duel.burst;
    this.area.clear();
    if (burst) {
      const { x, y, radius, remaining, duration } = burst;
      this.area.lineStyle(3, 0xbd53ff).strokeCircle(x, y, radius)
        .fillStyle(0x951acd, .25).fillCircle(x, y, radius * (1 - remaining / duration));
    }
    this.projectile.setVisible(!!wave);
    if (wave) {
      this.projectile.setPosition(wave.x, wave.y - 40).setRotation(Math.atan2(wave.dir.y, wave.dir.x))
        .setScale(.91, .85 + .045 * Math.sin(wave.age / 3));
    }
    this.motes.forEach((mote, i) => {
      mote.y = (mote.y - delta * .015 + 768) % 768;
      mote.setAlpha(.34 + .33 * Math.sin(time / 440 + i * 5));
    });
    this.hud.render(state);
  }

  drawHero(h) {
    const { state, age, facing } = h;
    const depth = this.duel.slime ? h.y : h.y / 4;
    const edge = state === 'thousandfold';
    const verticalCut = edge && Math.abs(h.dir.y) > .82 && age >= 26 && age <= 84;
    this.edgeEcho.setVisible(edge && !verticalCut);
    this.edgeTrail.setVisible(edge);
    this.edgeImpact.setVisible(false);
    this.halo.clear();
    this.rushTrail.setVisible(state === 'rush');
    this.fangTrail.setVisible(state === 'fang');
    for (const trail of this.eclipseTrails) trail.setVisible(state === 'eclipse');
    this.eclipseRing.clear();
    let row = h.dir.y < -.65 ? 12 : h.dir.y > .78 ? 20 : 0;
    let flip = facing < 0;
    this.chargeGlow.setVisible(state === 'charge');
    let frame = 0, lift = 0, rotate = 0, stretch = 1 + Math.sin(age / 13) * .016;
    const defense = guardPose(h, this.gait);
    if (edge) {
      const { hits } = skills.thousandfold;
      this.edgeEcho.setTexture(this.vanguardTexture('edgeecho'), age).setPosition(h.x, h.y).setFlipX(flip).setDepth(depth - .2);
      const angle = Math.atan2(h.dir.y, Math.abs(h.dir.x));
      this.edgeTrail.setFrame(age).setPosition(h.x, h.y - 48).setFlipX(flip)
        .setRotation(age >= 26 && age <= 84 ? facing * angle : 0).setDepth(depth + (verticalCut ? -.1 : .2));
      const cut = this.edgeContact;
      const elapsed = age - hits[cut];
      if (this.edgeFlash && elapsed >= 0 && elapsed < (cut === hits.length - 1 ? 16 : 7)) {
        this.edgeImpact.setFrame(cut * 7 + elapsed).setVisible(true);
      }
      if (verticalCut) {
        row = h.dir.y < 0 ? 12 : 20;
        const swing = hits.findIndex(t => age <= t + 3);
        frame = swing < 0 ? 4 : age < hits[swing] ? 6 : swing % 2 ? 7 : 5;
      }
    } else if (state === 'fang') {
      const { hit, land } = skills.fang;
      if (age >= hit && age < land) lift = arcHeight((age - hit + 1) / (land - hit + 1), 74);
      // The arc rises in screen space even when the caster aims up or down the path.
      const reach = age >= hit - 1 && age < 35 ? h.dir.y : 0;
      const rise = age < hit || age >= land ? 0 : Math.sin(Math.PI * (age - hit) / (land - hit));
      this.fangTrail.setFrame(age).setFlipX(flip).setScale(1 - .58 * Math.abs(reach), 1 + .24 * rise)
        .setPosition(h.x - facing * 32 * reach ** 2, h.y + reach * 90)
        .setDepth(depth - .3);
      row = Math.abs(h.dir.y) > .82 ? (h.dir.y < 0 ? 12 : 20) : 0;
      if (row) {
        frame = age < 5 || age >= 55 ? 0 : age < 15 ? 2 : age < hit ? 6 :
          age < hit + 4 ? 5 : age < 38 ? 4 : 1;
        stretch = age < hit ? 1 - .16 * Math.sin(Math.PI * age / hit) :
          age >= land && age < 50 ? 1 - .14 * Math.sin(Math.PI * (age - land) / 8) : 1;
      }
    } else if (state === 'rush') {
      const angle = Math.atan2(h.dir.y, Math.abs(h.dir.x));
      this.rushTrail.setFrame(age).setPosition(h.x, h.y - 54).setFlipX(flip)
        .setRotation(facing * angle).setDepth(depth - .3);
      // Use the existing front/back swing poses for steep aim; keep the feet planted.
      row = Math.abs(h.dir.y) > .82 ? (h.dir.y < 0 ? 12 : 20) : 0;
      if (row) {
        frame = age < 5 || age >= 55 ? 0 : age < 9 ? 6 : age < 12 ? 7 :
          age < 25 ? 5 : age < 28 ? 7 : age < 35 ? 6 : age < 38 ? 7 : 5;
        rotate = .055 * Math.sin(age * .39);
      }
    } else if (state === 'roll') {
      frame = 8;
      lift = 44 + Math.sin(age * Math.PI / dodge.duration) * 17;
      rotate = facing * age * 2 * Math.PI / dodge.duration;
    } else if (state === 'counter') {
      const follow = age - h.windup;
      frame = follow < 0 ? 7 : follow < 4 ? 5 : follow < 11 ? 6 : 4;
      lift = 12 * Math.sin(Math.PI * age / counter.duration);
      rotate = facing * (follow < 0 ? .14 : -.28 * Math.sin(Math.PI * follow / (counter.duration - h.windup)));
    } else if (state === 'charge') {
      frame = row ? 4 : 11;
      const power = Math.min(1, age / CHARGE_TICKS);
      this.chargeGlow.setPosition(h.x, h.y - 129).setScale(.32 + power * .68)
        .setRotation(age * .09).setAlpha(.48 + power * .5);
    } else if (state === 'spin') {
      const part = Math.floor(age / 10) % 4;
      row = [0, 20, 0, 12][part];
      flip = part === 2;
      frame = part % 2 ? 7 : 5;
      rotate = (age % 10 - 4) * .035;
    } else if (state === 'strike' || state === 'heavy') {
      const n = state === 'heavy' ? 3 : this.duel.combo;
      frame = age < h.windup ? [0, 4, 5, row ? 4 : 11][n] : 4 + n;
      rotate = (age < h.windup ? -.075 : .045) * facing * (n === 2 ? -1 : 1);
    } else if (state === 'cast') {
      frame = age < 12 ? (row ? 4 : 11) : (row ? 7 : 5);
      lift = age < 12 ? 6 * Math.sin(age * Math.PI / 12) : 0;
    } else if (state === 'launched') {
      frame = 9;
      lift = arcHeight(age / h.launchDuration, 109);
    } else if (state === 'hurt' || state === 'stagger') frame = 9;
    else if (state === 'dead') frame = 10;
    const directional = row && frame < 8;
    if (directional && state !== 'spin') flip = h.dir.x < -.2;
    if (directional && row === 20 && frame === 7) lift -= 15;
    if (edge && !verticalCut) {
      this.hero.setTexture(this.vanguardTexture('edge'), age).setOrigin(.5, 164 / 176).setFlipX(facing < 0)
        .setPosition(Math.round(h.x), Math.round(h.y)).setRotation(0).setScale(1);
    } else if (state === 'resolve') {
      this.hero.setTexture(this.vanguardTexture('resolve'), age).setOrigin(.5, 180 / 192).setFlipX(flip)
        .setPosition(Math.round(h.x), Math.round(h.y)).setRotation(0).setScale(1);
    } else if (state === 'eclipse') {
      const x = Math.round(h.x), y = Math.round(h.y);
      this.hero.setTexture(this.vanguardTexture('eclipse'), age).setOrigin(.5, 128 / 144).setFlipX(facing < 0)
        .setPosition(x, y).setRotation(0).setScale(1);
      const { sweep, hit, radius } = skills.eclipse;
      // Scale the sword arc about its center, not the boots or the kneeling dust.
      const scale = age < 21 ? radius / 103 : 1;
      this.eclipseTrails.forEach((trail, i) => {
        trail.setOrigin(.5, 65 / 128).setScale(scale).setPosition(x, y - 47)
          .setFlipX(facing < 0).setFrame(age + i * skills.eclipse.duration)
          .setDepth(depth + (i ? .3 : -.3));
      });
      if (age >= sweep && age < hit + 12) {
        const reach = Math.min(1, (age - sweep + 1) / (hit - sweep + 1));
        const alpha = Math.min(1, (hit + 12 - age) / 12);
        this.eclipseRing.setPosition(x, y).setDepth(depth - .4)
          .fillStyle(0x6830ec, .12 * alpha).fillCircle(0, 0, radius * reach)
          .lineStyle(7, 0x9144ff, .4 * alpha).strokeCircle(0, 0, radius * reach)
          .lineStyle(2, 0xe5c2ff, .87 * alpha).strokeCircle(0, 0, radius * reach)
          .lineStyle(1, 0xffda83, .6 * alpha).strokeCircle(0, 0, radius);
        eclipseVortex(this.eclipseRing, age - sweep, radius * reach, alpha);
        const degrees = eclipseAngles[age - sweep];
        if (degrees !== undefined) {
          const angle = degrees * Math.PI / 180;
          const dx = facing * 103 * Math.cos(angle), dy = 40 * Math.sin(angle);
          this.eclipseRing.lineStyle(9, 0xab63ff, .4 * alpha)
            .lineBetween(dx, dy - 47, dx * scale, dy * scale - 47)
            .lineStyle(3, 0xc6ffff, alpha)
            .lineBetween(dx, dy - 47, dx * scale, dy * scale - 47);
        }
      }
    } else if (state === 'fang' && !row) {
      this.hero.setTexture(this.vanguardTexture('fang'), age).setOrigin(.5, 172 / 184).setFlipX(flip)
        .setPosition(Math.round(h.x), Math.round(h.y) - lift).setRotation(0).setScale(1);
    } else if (state === 'rush' && !row) {
      this.hero.setTexture(this.vanguardTexture('rush'), age).setOrigin(.5, 128 / 144).setFlipX(flip)
        .setPosition(Math.round(h.x), Math.round(h.y)).setRotation(0).setScale(1);
    } else if (defense !== null) {
      lift = defense.lift ?? 0;
      this.hero.setTexture(this.vanguardTexture(defense.texture), defense.frame).setOrigin(.5, defense.originY)
        .setFlipX(defense.flip).setRotation(0).setScale(1).setPosition(Math.round(h.x), Math.round(h.y) - lift);
    } else if (this.gait.frame !== null) {
      const { texture, originY } = this.gait.atlas;
      this.hero.setTexture(this.vanguardTexture(texture), this.gait.frame).setOrigin(.5, originY)
        .setFlipX(false).setRotation(0).setScale(1).setPosition(Math.round(h.x), Math.round(h.y));
    } else {
      this.hero.setTexture(this.vanguardTexture('hero'), directional ? row + frame : frame)
        .setFlipX(flip).setOrigin(.5, frame === 8 ? .73 : 1)
        .setPosition(h.x, h.y - lift).setRotation(rotate).setScale(1, stretch);
    }
    this.hero.setDepth(depth + (defense !== null ? .1 : 0));
    const height = state === 'fang' || state === 'launched' || state === 'guard_break' ? lift : 0;
    const resolve = resolveEffect(h.resolveTicks);
    this.crest.setVisible(!!resolve);
    if (resolve) {
      const center = h.y - height - 73;
      resolveHalo(this.halo.setPosition(h.x, center).setDepth(this.hero.depth - .4), resolve);
      this.crest.setFrame(resolve.frame).setScale(resolve.scale).setAlpha(resolve.alpha)
        .setPosition(Math.round(h.x), Math.round(center + 73 * resolve.scale))
        .setFlipX(facing < 0).setDepth(this.hero.depth - .3);
    }
    this.swordAura.render(h.resolveTicks);
    this.heroShadow.setPosition(h.x, h.y - 3).setScale(1 - height / 200).setAlpha(1 - height / 160);
    if (state === 'hurt' && age < 5) this.hero.setTint(0xff8580);
    else this.hero.clearTint();
  }

  drawSlime(s) {
    const { state, age, facing, x, y } = s;
    const hop = state === 'chase' ? Math.max(0, Math.sin(age / 5)) : 0;
    const pulse = Math.sin(age / 7) * .055;
    const recoil = s.hp && s.push?.tackle ? Math.min(1, s.push.speed / 9) : 0;
    const airborne = state === 'launched';
    const frame = recoil ? 4 : { windup: 1, leap: 3, hurt: 4, stagger: 4, launched: 4, dead: 5 }[state] ?? (hop > .5 ? 2 : 0);
    const lift = airborne ? arcHeight(age / s.launchDuration, 148) :
      state === 'leap' ? 14 * Math.sin(age / 16 * Math.PI) : hop * 13;
    const alpha = s.hp ? .96 : Math.max(0, 1 - age / 32);
    this.slime.setFrame(frame).setPosition(x, y - lift).setDepth(y).setFlipX(facing > 0)
      .setRotation(airborne ? -.26 * facing * Math.sin(Math.PI * age / s.launchDuration) :
        s.staggerTicks ? .12 * Math.sin(s.staggerTicks * .7) : -.15 * facing * recoil)
      .setScale(1 - pulse - recoil * .22, 1 + pulse + recoil * .09).setAlpha(alpha);
    if ((state === 'hurt' || airborne) && age < 4) this.slime.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.slime.clearTint();
    this.slimeShadow.setPosition(x, y - 3).setAlpha(.33 * alpha).setScale(airborne ? 1 - lift / 340 : 1 - hop * .25);
    this.warning.setVisible(state === 'windup' && this.duel.hero.hp > 0);
    if (this.warning.visible) {
      const color = s.kind === 'unparryable' ? 0xc24bff : 0xff6540;
      this.warning.setPosition(x + s.dir.x * 105, y + s.dir.y * 105)
        .setFillStyle(color, .22).setStrokeStyle(3, color).setScale(.6 + .4 * Math.min(1, age / SLIME_WINDUP));
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO, width: 1366, height: 768, parent: 'game',
  fps: { smoothStep: false },
  backgroundColor: '#081821', scene: Bellwood, audio: { noAudio: true },
  scale: { mode: Phaser.Scale.NONE, autoRound: true },
});
