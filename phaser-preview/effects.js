import { dodge, HZ, skills } from './combat.js';
import { guardView } from './gait.js';

export function createTextures(scene) {
  for (const [key, edge, core] of [
    ['cut', '#266af3', '#8befff'], ['finish', '#ff8015', '#ffe561'],
    ['crescent', '#076bff', '#33ffff'],
  ]) {
    const texture = scene.textures.createCanvas(key, 320, 320);
    const ctx = texture.context;
    ctx.translate(160, 160);
    ctx.shadowColor = edge;
    ctx.shadowBlur = 17;
    for (const [radius, width, color] of [[133, 55, edge], [129, 38, core], [124, key === 'crescent' ? 28 : 21, '#ffffff']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(18, -132);
      ctx.bezierCurveTo(radius + 36, -95, radius + 36, 95, 18, 132);
      ctx.bezierCurveTo(radius + 36 - width, 74, radius + 36 - width, -74, 18, -132);
      ctx.fill();
      ctx.shadowBlur = 6;
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = core;
    for (const [radius, start, end] of [[146, -1.1, .62], [83, -.25, 1.4], [76, -1.2, -.5]]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, end);
      ctx.stroke();
    }
    texture.refresh();
  }
  const star = scene.textures.createCanvas('star', 48, 48);
  const ctx = star.context;
  ctx.translate(24, 24);
  ctx.fillStyle = '#fffadd';
  ctx.shadowColor = '#ffad18';
  ctx.shadowBlur = 6;
  for (let i = 0; i < 4; i++) {
    ctx.lineTo(0, -23);
    ctx.lineTo(4, -4);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fill();
  star.refresh();
}

export function fade(scene, target, duration, props = {}) {
  scene.tweens.add({
    targets: target, duration, alpha: 0, ...props,
    onComplete: () => target.destroy(),
  });
}

export function bladeEcho(scene, x, y, dir) {
  const sprite = scene.hero;
  const echo = scene.add.image(x, y, sprite.texture.key, sprite.frame.name)
    .setOrigin(sprite.originX, sprite.originY).setFlipX(sprite.flipX).setRotation(sprite.rotation)
    .setDepth(sprite.depth - .5).setTint(0x49cdff).setAlpha(.54).setBlendMode(Phaser.BlendModes.ADD);
  fade(scene, echo, 185, { x: x - dir.x * 29, y: y - dir.y * 29 });
}

export function risingSparks(scene, { x, y, dir }) {
  for (let i = 0; i < 15; i++) {
    const dx = (i * 31 % 91) - 45;
    const spark = scene.add.image(x + dir.x * 73 + dx, y + dir.y * 73 - 9, 'star')
      .setDepth(800).setTint(i % 3 ? 0x68ecff : 0xffde75).setScale(.13, .37 + .12 * (i % 4));
    fade(scene, spark, 260 + i * 11, {
      y: spark.y - 114 - (i * 37 % 117), x: spark.x + dx * .38, ease: 'Sine.out',
    });
  }
}

export function resolveEffect(ticks) {
  if (!ticks) return null;
  const { duration, crest, salute } = skills.resolve;
  const age = duration - ticks;
  // Hold the open wings instead of playing the atlas's fold-away frames.
  const frame = Math.min(age, crest + 6);
  const flash = Math.min(1, age / crest, Math.max(0, (salute - age) / 24));
  const pulse = Math.sin(age * .075);
  const scale = 1 - (1 - flash) * (.21 - .02 * pulse);
  const alpha = 1 - (1 - flash) * (.34 - .09 * pulse);
  return { age, frame, scale, alpha };
}

export function resolveHalo(g, { age, alpha, scale }) {
  const r = 88 * scale;
  g.setAlpha(alpha).fillStyle(0xffad29, .15).fillCircle(0, 0, r)
    .lineStyle(10, 0xffac26, .21).strokeCircle(0, 0, r)
    .lineStyle(2, 0xfff6ad).strokeCircle(0, 0, r)
    .lineStyle(1, 0xffce54).strokeCircle(0, 0, r - 7);
  for (let i = 0; i < 12; i++) {
    const a = age * .039 + Math.PI * i / 6;
    const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
    const size = i % 3 ? 4 : 11;
    g.fillStyle(0xfffacc).fillRect(dx - 1, dy - size, 2, size * 2)
      .fillRect(dx - size, dy - 1, size * 2, 2);
  }
}

export function guardLanding(scene, { x, y }) {
  const ring = scene.add.ellipse(x, y, 94, 17).setStrokeStyle(3, 0xffdfaa, .8).setDepth(scene.hero.depth - .2);
  fade(scene, ring, 210, { scale: 1.85, ease: 'Quad.out' });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const dust = scene.add.ellipse(x + side * (18 + 8 * i), y - 3, 17, 8, 0xffdfaa, .62)
        .setDepth(scene.hero.depth + .2);
      fade(scene, dust, 240 + 26 * i, {
        x: x + side * (49 + 13 * i), y: y - 9 - (i % 3) * 9, scale: .28, ease: 'Quad.out',
      });
    }
  }
  scene.cameras.main.shake(90, .002);
}

export function eclipseVortex(g, age, r, alpha) {
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 - age * .28;
    g.lineStyle(11, 0x6b3bff, alpha * .25).beginPath().arc(0, 0, r * .82, a, a + 1.78).strokePath()
      .lineStyle(3, 0xd793ff, alpha * .83).beginPath().arc(0, 0, r * .82, a, a + 1.42).strokePath();
    const x = Math.cos(a) * r * .82, y = Math.sin(a) * r * .82;
    g.fillStyle(0x25103c, alpha).fillCircle(x, y, 12)
      .lineStyle(1.4, 0xe390ff, alpha).strokeCircle(x, y, 12)
      .lineStyle(2, 0xffb6f7, alpha).lineBetween(x - 5, y - 5, x + 5, y + 5)
      .lineBetween(x + 5, y - 5, x - 5, y + 5);
  }
}

// Hilt offsets and blade vectors on the three contact poses, relative to the feet.
const bladeAnchors = {
  side: { block: [35, -64, 17, -50], heavyBlock: [29, -59, 14, -51], perfectParry: [46, -78, 34, -41] },
  north: { block: [28, -62, 39, -39], heavyBlock: [27, -60, 42, -36], perfectParry: [32, -68, 31, -46] },
  south: { block: [0, -48, 54, 12], heavyBlock: [-1, -46, 54, 8], perfectParry: [3, -54, 47, 28] },
};

export function guardImpact(scene, hero, { type, x: origin, y: ground, facing, dir, amount }) {
  const perfect = type === 'perfectParry';
  const heavy = type === 'heavyBlock';
  const view = guardView(dir);
  const [hx, hy, vx, vy] = bladeAnchors[view][type];
  const mirror = view === 'side' ? facing : 1;
  const x = origin + mirror * (hx + vx * .55), y = ground + hy + vy * .55;
  const sheen = scene.add.graphics().setDepth(886);
  for (const [width, color, alpha] of [[8, perfect ? 0xffd553 : 0x50bdff, .65], [3, 0xffffff, 1]]) {
    sheen.lineStyle(width, color, alpha).lineBetween(origin + mirror * hx, ground + hy,
      origin + mirror * (hx + vx), ground + hy + vy);
  }
  fade(scene, sheen, heavy ? 110 : 80);
  const count = perfect ? 18 : heavy ? 10 : 5;
  for (let i = 0; i < count; i++) {
    const angle = (i + Math.random() * .4) * Math.PI * 2 / count;
    const blue = perfect && i % 3 === 0;
    const reach = (blue ? 98 : perfect ? 74 : heavy ? 53 : 30) * (.78 + Math.random() * .32);
    const color = perfect ? (blue ? 0x28afff : 0xffd553) : (i % 2 ? 0xb0edff : 0x74bdff);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const start = blue ? 31 : perfect ? 15 : 6;
    const spark = scene.add.ellipse(x + dx * start, y + dy * start, reach * .53, blue ? 6 : perfect || heavy ? 4 : 2, color)
      .setDepth(887).setRotation(angle);
    if (blue) spark.setStrokeStyle(1, 0xbdfaff);
    fade(scene, spark, perfect ? 280 : heavy ? 205 : 155, {
      x: x + dx * reach, y: y + dy * reach, scale: .24, ease: 'Quad.out',
    });
  }
  const glint = scene.add.image(x, y, 'star').setDepth(890).setScale(perfect ? 2.2 : heavy ? 1.35 : .85)
    .setTint(perfect ? 0xfff4ad : 0xabdeff);
  fade(scene, glint, perfect ? 260 : 125, { rotation: .65, scale: .15 });
  if (!perfect) {
    floatText(scene, { x: origin, y: ground }, 'blocked', amount);
    scene.cameras.main.shake(heavy ? 75 : 48, (heavy ? .0017 : .0009) * (hero.resolveTicks ? .5 : 1));
    return;
  }

  const title = perfectTitle(scene, 'PERFECT PARRY!', '#432408', '#ffe987', '#f8a326')
    .setPosition(hero.x, Math.max(87, hero.y - 196));
  scene.tweens.add({ targets: title, y: title.y - 14, duration: 260, ease: 'Quad.out' });
  fade(scene, title, 320, { delay: 530 });
  scene.cameras.main.shake(95, .0026);
}

function perfectTitle(scene, message, stroke, middle, bottom) {
  const title = scene.add.text(0, 0, message, {
    fontFamily: 'Georgia, serif', fontSize: 26, fontStyle: 'bold italic',
    stroke, strokeThickness: 5, padding: { x: 6, y: 4 },
    shadow: { offsetY: 3, blur: 5, color: '#151d31', fill: true, stroke: true },
  }).setOrigin(.5).setDepth(960);
  const gradient = title.context.createLinearGradient(0, 5, 0, title.height - 5);
  gradient.addColorStop(0, '#ffffe8');
  gradient.addColorStop(.5, middle);
  gradient.addColorStop(1, bottom);
  return title.setFill(gradient);
}

export function counterSlash(scene, hero, dir) {
  const angle = Math.atan2(dir.y, dir.x);
  for (const sign of [-1, 1]) {
    const arc = scene.add.image(hero.x, hero.y - 55, sign === 1 ? 'finish' : 'cut')
      .setDepth(820).setRotation(angle + sign * .96).setScale(.85, .39);
    fade(scene, arc, 215, {
      rotation: angle - sign * .6, scaleX: 1.23, scaleY: .78, ease: 'Sine.out',
    });
  }
}

const cyan = 0x57f6ff, gold = 0xffdc69;

export class SwordAura {
  constructor(sprite) {
    this.sprite = sprite;
    this.texture = sprite.scene.textures.createCanvas('swordAura', 288, 224);
    this.light = sprite.scene.add.image(0, 0, this.texture.key).setVisible(false);
  }

  paint(frame) {
    const { context: ctx, width, height } = this.texture;
    const x = (width - frame.cutWidth) / 2, y = (height - frame.cutHeight) / 2;
    ctx.clearRect(0, 0, width, height);
    this.texture.drawFrame(frame.texture.key, frame.name, x, y, false);
    // The bright blue blade in each pose supplies its own moving mask.
    const pixels = ctx.getImageData(x, y, frame.cutWidth, frame.cutHeight);
    const rgba = pixels.data;
    const blade = i => rgba[i + 2] > 213 && rgba[i + 2] - rgba[i] > 118 && rgba[i + 1] > 91 && rgba[i + 3] > 170;
    const stride = frame.cutWidth * 4;
    for (let i = 0; i < rgba.length; i += 4) {
      // Ignore isolated blue highlights on hair and armor.
      if (blade(i) && (blade(i + 4) || blade(i + stride) || blade(i + stride - 4) || blade(i + stride + 4))) {
        rgba[i] = 255;
        rgba[i + 1] = 218;
        rgba[i + 2] = 77;
      } else rgba[i + 3] = 0;
    }
    ctx.putImageData(pixels, x, y);
    ctx.save();
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#ff981c';
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.shadowBlur = 9;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
    this.texture.refresh();
    this.frame = frame;
  }

  render(ticks) {
    const { sprite, light, texture } = this;
    const key = sprite.texture.key.replace(/^laurel-/, '');
    light.setVisible(ticks > 0 && key !== 'resolve');
    if (!light.visible) return;
    // Use the shared blade silhouette so Blue Laurel's cyan hair doesn't light up.
    const frame = sprite.scene.textures.getFrame(key, sprite.frame.name);
    if (this.frame !== frame) this.paint(frame);
    light.setDisplayOrigin((texture.width - sprite.width) / 2 + sprite.displayOriginX,
      (texture.height - sprite.height) / 2 + sprite.displayOriginY)
      .setPosition(sprite.x, sprite.y).setDepth(sprite.depth + .1).setFlipX(sprite.flipX)
      .setScale(sprite.scaleX, sprite.scaleY).setRotation(sprite.rotation)
      .setAlpha((.9 + .1 * Math.sin(ticks * .12)) * Math.min(1, ticks / 10));
  }
}

export class InvincibilityEffect {
  constructor(sprite) {
    this.sprite = sprite;
    this.scene = sprite.scene;
    sprite.once('destroy', () => this.clear());
  }

  clear() {
    if (!this.outline) return;
    this.outline.destroy();
    this.ring.destroy();
    this.title.destroy();
    this.scene.textures.remove(this.texture);
    this.outline = this.texture = this.frame = this.ring = this.title = null;
  }

  // Expand only the current atlas silhouette, leaving the original sprite untouched.
  paintOutline(frame) {
    const { context: ctx, width, height } = this.texture;
    const x = (width - frame.cutWidth) / 2, y = (height - frame.cutHeight) / 2;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      this.texture.drawFrame(frame.texture.key, frame.name,
        x + Math.round(4 * Math.cos(a)), y + Math.round(4 * Math.sin(a)), false);
    }
    const rim = ctx.createLinearGradient(0, y + 16, 0, y + frame.cutHeight);
    rim.addColorStop(0, '#ffcb47');
    rim.addColorStop(.25, '#fff7ac');
    rim.addColorStop(.39, '#61ffff');
    rim.addColorStop(.78, '#23eaff');
    rim.addColorStop(1, '#ffe064');
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.shadowColor = '#00dcff';
    ctx.shadowBlur = 12;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
    this.texture.refresh();
    this.frame = frame;
  }

  render({ x, y, invincibleTicks }) {
    if (!invincibleTicks) return this.clear();
    const { scene, sprite } = this;
    if (!this.outline) {
      this.texture = scene.textures.createCanvas(Phaser.Utils.String.UUID(), 288, 224);
      this.outline = scene.add.image(0, 0, this.texture.key);
      this.ring = scene.add.graphics();
      this.title = perfectTitle(scene, 'PERFECT DODGE!', '#083750', '#85ffff', '#ffda58');
    }
    const age = dodge.invincibility - invincibleTicks;
    const fadeOut = Math.min(1, invincibleTicks / (.2 * HZ));
    const flash = Math.max(0, 1 - age / (.15 * HZ));
    const pulse = Math.sin(age * .32);
    if (this.frame !== sprite.frame) this.paintOutline(sprite.frame);
    this.outline.setDisplayOrigin((this.texture.width - sprite.width) / 2 + sprite.displayOriginX,
      (this.texture.height - sprite.height) / 2 + sprite.displayOriginY)
      .setPosition(sprite.x, sprite.y).setDepth(sprite.depth - .1)
      .setScale(sprite.scaleX, sprite.scaleY).setFlipX(sprite.flipX).setRotation(sprite.rotation)
      .setAlpha(fadeOut * (.93 + .07 * pulse));
    this.title.setPosition(x, Math.max(87, y - 200 + flash * 10)).setAlpha(fadeOut);

    const g = this.ring.clear().setPosition(x, y - 3).setDepth(sprite.depth - .2).setAlpha(fadeOut);
    const w = 121 + 4 * pulse;
    g.lineStyle(6, cyan, .18).strokeEllipse(0, 0, w, 32)
      .lineStyle(2, 0xcaffff, .87).strokeEllipse(0, 0, w, 32)
      .lineStyle(1, gold, .8).strokeEllipse(0, 0, w - 15, 24);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + age * .034;
      const dx = Math.cos(angle) * w / 2, dy = Math.sin(angle) * 16;
      g.fillStyle(gold).fillTriangle(dx - 4, dy, dx, dy - 4, dx + 4, dy)
        .fillTriangle(dx - 4, dy, dx, dy + 4, dx + 4, dy);
      const t = (age / 34 + i * .37) % 1;
      const px = Math.round(dx * 1.16), py = Math.round(dy - t * 139);
      g.fillStyle(i % 2 ? cyan : gold, Math.sin(t * Math.PI))
        .fillRect(px - 1, py - 6, 3, 13).fillRect(px - 4, py - 1, 9, 3);
    }
    if (flash > 0) {
      const r = 96 - 54 * flash;
      g.fillStyle(cyan, .58 * flash).fillCircle(0, -64, r)
        .lineStyle(9, cyan, .6 * flash).strokeCircle(0, -64, r)
        .lineStyle(3, 0xfff6b5, flash).strokeCircle(0, -64, r);
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI / 7, end = r + (i % 2 ? 25 : 38) * flash;
        g.lineStyle(4 * flash, i % 2 ? cyan : gold, flash)
          .lineBetween(Math.cos(a) * r, Math.sin(a) * r - 64, Math.cos(a) * end, Math.sin(a) * end - 64);
      }
    }
  }

  deflect({ x, y, dir }) {
    const side = dir.x > 0 ? -1 : 1;
    const shield = this.scene.add.graphics().setDepth(891).setPosition(x + side * 88, y - 75);
    const crest = [{ x: 0, y: -22 }, { x: 19, y: -15 }, { x: 16, y: 8 },
      { x: 0, y: 23 }, { x: -16, y: 8 }, { x: -19, y: -15 }];
    shield.fillStyle(0x096da0, .87).fillPoints(crest, true)
      .lineStyle(8, cyan, .4).strokePoints(crest, true)
      .lineStyle(3, 0xffed97).strokePoints(crest, true)
      .fillStyle(0xeeffff).fillTriangle(-10, 0, 0, -15, 10, 0).fillTriangle(-10, 0, 0, 15, 10, 0);
    fade(this.scene, shield, 195, { delay: 95, scale: 1.3 });
    const label = this.scene.add.text(shield.x, shield.y - 42, 'IMMUNE', {
      fontFamily: 'Georgia, serif', fontSize: 18, fontStyle: 'bold',
      color: '#aaffff', stroke: '#07324a', strokeThickness: 4,
    }).setOrigin(.5).setDepth(950);
    fade(this.scene, label, 310, { y: label.y - 24, delay: 90 });
  }
}

export function slash(scene, hero, dir, combo) {
  const sign = combo === 2 ? -1 : 1;
  const angle = Math.atan2(dir.y, dir.x);
  const scale = [0, .94, 1, 1.17][combo];
  const arc = scene.add.image(hero.x, hero.y - 47, combo === 3 ? 'finish' : 'cut')
    .setDepth(800).setScale(scale, scale * (combo === 1 ? .49 : .83))
    .setRotation(angle - sign * .65);
  fade(scene, arc, combo === 3 ? 245 : 175, {
    rotation: angle + sign * .7, scaleX: scale * 1.18, ease: 'Sine.out',
  });
}

const colors = {
  damage: '#ffffff', critical: '#ffda4b', hurt: '#ff6262',
  blocked: '#b9f5ff',
  heal: '#77ff93', sp: '#ffce49', mp: '#6ac7ff',
};

export function floatText(scene, { x, y }, kind, amount) {
  const cost = kind === 'sp' || kind === 'mp';
  const enemy = kind === 'damage' || kind === 'critical';
  const value = cost ? `-${amount} ${kind.toUpperCase()}` :
    `${kind === 'heal' ? '+' : kind === 'blocked' ? '-' : ''}${amount}`;
  if (enemy) {
    scene.hitLane = ((scene.hitLane ?? 0) + 1) % 3;
    x += [0, 42, -42][scene.hitLane];
  } else x += cost ? 68 : -58;
  y -= cost ? 64 : enemy ? 130 : 120;
  const label = scene.add.text(x, y, value, {
    fontFamily: 'Georgia', fontStyle: 'bold',
    fontSize: cost ? 18 : kind === 'critical' ? 42 : 31,
    color: colors[kind], stroke: '#142130', strokeThickness: cost ? 3 : 5,
  }).setOrigin(.5).setDepth(950);
  fade(scene, label, 760, { y: Math.max(66, y - 79), ease: 'Sine.out' });
}

export function impact(scene, { targetId, x, y: ground, defeated, amount, critical, source }) {
  const edge = source === 'thousandfold';
  const heavy = amount >= 36 || (edge && scene.edgeContact === 5);
  const y = ground - 40;
  const enemy = targetId === scene.duel.slime.id;
  floatText(scene, { x, y: ground }, !enemy ? 'hurt' : critical ? 'critical' : 'damage', amount);
  if (!edge) fade(scene, scene.add.image(x, y, 'star').setDepth(900).setScale(heavy ? 2.3 : 1.4), 145);
  for (let i = 0; i < (edge ? 0 : heavy ? 18 : 10); i++) {
    const angle = Math.random() * 6.28, distance = 26 + Math.random() * 64;
    const spark = scene.add.image(x, y, 'star').setDepth(880).setScale(.18 + Math.random() * .4);
    fade(scene, spark, 170 + Math.random() * 250, {
      x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, ease: 'Quad.out',
    });
  }
  if (defeated && enemy) {
    for (let i = 0; i < 22; i++) {
      const bubble = scene.add.circle(x, y, 3 + Math.random() * 8, 0x6effea)
        .setStrokeStyle(2, 0xfaffff).setDepth(810);
      fade(scene, bubble, 550 + Math.random() * 410, {
        x: x + Math.random() * 180 - 90, y: y - Math.random() * 140, scale: .25, ease: 'Quad.out',
      });
    }
  }
  scene.cameras.main.shake(heavy ? 105 : 58, heavy ? .004 : .0016);
}

export function makeSeed(scene) {
  const seed = scene.add.graphics();
  seed.fillStyle(0x14424c, .45).fillEllipse(0, 0, 28, 9);
  seed.fillStyle(0xffda5c, .25).fillCircle(0, -16, 20);
  seed.fillStyle(0x8b4c23).fillPoints([{x:0,y:-33},{x:12,y:-15},{x:0,y:-3},{x:-12,y:-15}], true);
  seed.fillStyle(0xffbf32).fillCircle(0, -16, 9);
  seed.fillStyle(0xfffbd8).fillCircle(-2, -19, 4);
  return seed.setDepth(700);
}
