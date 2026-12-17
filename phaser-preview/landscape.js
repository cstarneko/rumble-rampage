import { places, regions, roads, worldHour } from './world.js';
import { castArt, castFrame, drawLeisure } from './cast.js';

export const art = { village: 'art/plaza.webp', inn: 'art/inn.webp', forest: 'art/bellwood.webp' };
const $ = id => document.getElementById(id);
const shortNames = {
  'Adventurer’s Guild': 'Guild', 'Arena Colosseum': 'Arena', 'Hall of Ascension': 'Ascension',
  'Training Grounds': 'Training', 'Blacksmith Forge': 'Forge', 'Equipment Merchant': 'Gear',
  'Arcane Workshop': 'Arcane', 'Hall of Identity': 'Identity', 'General Store': 'Store',
  'Storage Keeper': 'Storage', 'Central Plaza': 'Plaza',
};
const lamps = [
  [1078, 1446], [880, 1218], [1674, 1218], [1122, 614], [1431, 614],
  [1207, 439], [1340, 439], [458, 1173], [618, 1173], [525, 472],
  [1836, 905], [2406, 905], [2017, 1300], [2248, 1300], [2248, 2184],
  [576, 2415], [1022, 2415], [1576, 2415], [1983, 2415],
];
const grass = {
  village: [[1137, 1510], [1401, 1518], [1280, 1262], [1100, 1125], [1451, 1142],
    [946, 1574], [1570, 1543], [636, 1321], [1901, 1388], [1157, 745], [1420, 748]],
  forest: [[277, 466], [489, 194], [670, 580], [814, 345], [348, 643], [868, 599], [203, 241]],
};

function label(scene, x, y, text, size = 16) {
  return scene.add.text(x, y, text, {
    fontFamily: 'Georgia, serif', fontStyle: 'bold', fontSize: size, color: '#fff2c0',
    stroke: '#152536', strokeThickness: 4, align: 'center',
    shadow: { offsetY: 2, blur: 3, color: '#071b28', fill: true },
  }).setOrigin(.5, 1).setDepth(915);
}

export class Landscape {
  constructor(scene) {
    this.scene = scene;
    this.scenery = scene.add.group();
    this.actors = new Map();
    this.details = scene.add.graphics().setDepth(1);
    this.air = scene.add.graphics().setDepth(753);
    this.tint = scene.add.rectangle(683, 384, 1366, 768).setScrollFactor(0).setDepth(750);
    const glow = scene.textures.createCanvas('halo', 192, 192);
    const g = glow.context.createRadialGradient(96, 96, 1, 96, 96, 96);
    g.addColorStop(0, '#fffbdc');
    g.addColorStop(.16, '#ffcf66ad');
    g.addColorStop(.5, '#ff912443');
    g.addColorStop(1, '#ff992000');
    glow.context.fillStyle = g;
    glow.context.fillRect(0, 0, 192, 192);
    glow.refresh();
    const canopy = scene.textures.createCanvas('canopy', 1366, 768);
    const ctx = canopy.context;
    const shade = ctx.createRadialGradient(663, 359, 165, 663, 359, 731);
    shade.addColorStop(0, '#2626650c');
    shade.addColorStop(.62, '#26265635');
    shade.addColorStop(1, '#1512418c');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1366, 768);
    canopy.refresh();
    this.shade = scene.add.image(683, 384, 'canopy').setScrollFactor(0).setDepth(0);
    const rays = scene.textures.createCanvas('forestSun', 768, 640);
    const sun = rays.context;
    const light = sun.createLinearGradient(0, 0, 0, 640);
    light.addColorStop(0, '#fff7bca1');
    light.addColorStop(1, '#ffe89b00');
    sun.fillStyle = light;
    sun.filter = 'blur(10px)';
    for (const [x, width] of [[310, 46], [386, 97], [508, 21], [615, 40]]) {
      sun.beginPath();
      sun.moveTo(x, -20);
      sun.lineTo(x + width, -20);
      sun.lineTo(x + width - 187, 640);
      sun.lineTo(x - 325, 640);
      sun.fill();
    }
    rays.refresh();
    this.sun = scene.add.image(530, 320, 'forestSun').setScrollFactor(0).setDepth(749)
      .setBlendMode(Phaser.BlendModes.ADD);
    $('mapButton').onclick = () => this.toggleMap();
    $('closeMap').onclick = () => this.toggleMap(false);
  }

  toggleMap(open = $('atlas').hidden) {
    $('atlas').hidden = !open;
    $('mapButton').setAttribute('aria-expanded', String(open));
  }

  async load(zone) {
    if (this.scene.textures.exists(zone)) return;
    const image = new Image();
    image.src = art[zone];
    await image.decode();
    this.scene.textures.addImage(zone, image);
  }

  show(zone, objects, discovered) {
    const scene = this.scene;
    this.toggleMap(false);
    this.scenery.clear(true, true);
    this.actors.clear();
    this.chest = null;
    this.map?.destroy();
    this.map = null;
    if (this.zone && this.zone !== zone) scene.textures.remove(this.zone);
    this.zone = zone;
    const zoom = zone === 'village' ? .71 : 1;
    scene.cameras.main.setZoom(zoom);
    this.tint.setScale(1 / zoom);
    this.sun.setVisible(zone === 'forest');
    this.shade.setVisible(zone === 'forest');
    const place = places[zone];
    if (zone === 'forest') {
      for (const x of [-576, 576, 1728]) {
        this.scenery.add(scene.add.image(x, 384, 'forest').setFlipX(x !== 576).setScale(1.012).setDepth(-1));
      }
    } else if (zone === 'village') {
      this.map = scene.make.tilemap({ key: 'aetheria' });
      const tiles = this.map.addTilesetImage('Navigation', 'navigation');
      this.map.createLayer('Walkable', tiles).setVisible(false);
      this.map.createLayer('Collision', tiles).setCollisionByProperty({ collides: true }).setVisible(false);
      this.scenery.add(scene.add.image(0, 0, zone).setOrigin(0).setDepth(-1));
      this.scenery.add(scene.add.image(0, place.height, 'verge').setOrigin(0).setDepth(-1));
    } else {
      const cols = place.width / 32;
      const data = Array.from({ length: place.height / 32 }, (_, y) =>
        Array.from({ length: cols }, (_, x) => y * cols + x));
      this.map = scene.make.tilemap({ data, tileWidth: 32, tileHeight: 32 });
      const tiles = this.map.addTilesetImage(zone, zone, 32, 32, 0, 0, 0);
      this.map.createLayer(0, tiles).setDepth(-1);
    }
    for (const o of objects) {
      if (o.role || o.ambient) {
        const shadow = scene.add.ellipse(o.x, o.y - 2, 69, 15, 0x112037, .33);
        const service = o.service ?? o.id;
        const animated = castArt[service];
        const sprite = scene.add.image(o.x, o.y, animated ? `cast-${service}` : 'villagers',
          animated ? 0 : o.frame).setOrigin(.5, 1);
        const prop = animated && scene.add.graphics().setVisible(false);
        if (prop) this.scenery.add(prop);
        const title = o.role && label(scene, o.x, o.y - o.h - 5, o.role, o.service ? 23 : 16);
        if (o.service) {
          const color = o.service === 'guild' ? '#a3e3ff' : o.service === 'arena' ? '#ffa48b' : '#ffe4a8';
          title.setColor(color).setBackgroundColor('#102039de').setPadding(9, 3);
        }
        this.scenery.addMultiple([shadow, sprite]);
        if (title) this.scenery.add(title);
        this.actors.set(o.id, { sprite, shadow, title, prop, service });
      } else if (['ranger', 'shrine', 'chest'].includes(o.id)) {
        this.scenery.add(scene.add.ellipse(o.x, o.y - 3, o.w, 15, 0x132841, .32));
        const sprite = scene.add.image(o.x, o.y, o.id).setOrigin(.5, 1).setDisplaySize(o.w, o.h)
          .setDepth(zone === 'forest' ? o.y : o.y / 4);
        this.scenery.add(sprite);
        if (o.id === 'chest') this.chest = sprite;
      }
    }
    this.signs = [];
    if (zone === 'forest' && !scene.auto) this.signs.push(label(scene, 158, 471, '<  Aetheria Village'));
    if (zone === 'village') {
      this.signs.push(
        label(scene, 2410, 1280, 'Bellwood Glade  >', 23),
        label(scene, 1280, 2470, 'Golden Bell Inn  v', 23),
        label(scene, 961, 1400, '<  Guild', 23).setColor('#9ee7ff'),
        label(scene, 1594, 1400, 'Arena  >', 23).setColor('#ffb198'));
    }
    if (zone === 'inn') this.signs.push(label(scene, 1026, 832, 'Market Lane  v'));
    this.scenery.addMultiple(this.signs);
    this.lights = (zone === 'village' ? lamps : []).map(([x, y]) => {
      const halo = scene.add.image(x, y, 'halo').setDepth(751).setBlendMode(Phaser.BlendModes.ADD);
      this.scenery.add(halo);
      return halo;
    });
    $('region').textContent = place.name;
    document.title = `${place.name} | Rumble Rampage`;
    $('chart').src = art[zone];
    $('atlas').classList.toggle('town', zone === 'village');
    $('pins').replaceChildren();
    for (const [name, x, y] of place.landmarks) {
      const pin = document.createElement('span');
      pin.textContent = shortNames[name] ?? name;
      pin.title = name;
      pin.style.left = `${Phaser.Math.Clamp(x / place.width * 100, 7, 93)}%`;
      pin.style.top = `${Phaser.Math.Clamp(y / place.height * 100, 4, 96) + (name === 'Glade' ? 4 : 0)}%`;
      $('pins').append(pin);
    }
    $('roads').replaceChildren();
    for (const id of Object.keys(regions).filter(id => discovered.includes(id))) {
      if (roads.some(([from, to]) => to === id && discovered.includes(from))) $('roads').append('  \u2194  ');
      const node = document.createElement(id === place.region ? 'strong' : 'span');
      node.textContent = regions[id];
      $('roads').append(node);
    }
  }

  render({ hero, npcs, opened, interact }, time, serverTime) {
    const camera = this.scene.cameras.main;
    const { width, height } = places[this.zone];
    if (this.zone === 'forest') camera.setScroll(-107, 0);
    else if (this.zone === 'village') {
      const halfW = camera.width / (2 * camera.zoom), halfH = camera.height / (2 * camera.zoom);
      const cx = Phaser.Math.Clamp(hero.x, halfW, width - halfW);
      // Frame the whole fountain on arrival, then reveal the south road above the hotbar.
      const lookAhead = 270 - 216 * Phaser.Math.SmoothStep(hero.y, 1664, 2368);
      const cy = Phaser.Math.Clamp(hero.y - lookAhead, halfH, height + 256 - halfH);
      camera.setScroll(cx - camera.width / 2, cy - camera.height / 2);
    } else camera.setScroll(Math.round(Phaser.Math.Clamp(hero.x - 683, 0, width - 1366)),
      Math.round(Phaser.Math.Clamp(hero.y - 579, 0, height - 768)));
    const screenX = x => camera.width / 2 + (x - camera.scrollX - camera.width / 2) * camera.zoom;
    const screenY = y => camera.height / 2 + (y - camera.scrollY - camera.height / 2) * camera.zoom;
    for (const sign of this.signs) {
      const x = screenX(sign.x), y = screenY(sign.y);
      sign.setVisible(x > sign.width * camera.zoom / 2 && x < camera.width - sign.width * camera.zoom / 2 &&
        y > (x < 380 ? 171 : 88) && y < 615 && Math.hypot(hero.x - sign.x, hero.y - 55 - sign.y) > 95);
    }
    if (!$('atlas').hidden) {
      $('position').style.left = `${hero.x / width * 100}%`;
      $('position').style.top = `${hero.y / height * 100}%`;
    }
    if (this.chest && this.chest.texture.key !== (opened ? 'opened' : 'chest')) {
      this.chest.setTexture(opened ? 'opened' : 'chest').setDisplaySize(62, opened ? 77 : 58);
    }
    for (const { id, x, y, walking, facing, motion } of npcs ?? []) {
      const { sprite, shadow, title, prop, service } = this.actors.get(id);
      sprite.setDepth(y / 4).setFlipX(facing < 0);
      if (motion) {
        sprite.setFrame(castFrame(service, motion)).setPosition(Math.round(x), Math.round(y));
        prop.setVisible(!!motion.prop && screenX(x) > -300 && screenX(x) < camera.width + 300 &&
          screenY(y) > -20 && screenY(y) < camera.height + 150);
        if (prop.visible) {
          prop.setPosition(sprite.x, sprite.y).setDepth(sprite.depth + .01).setScale(facing, 1);
          drawLeisure(prop, service, motion);
        }
      } else {
        const stride = walking ? Math.sin(time / 98) : 0;
        sprite.setPosition(x, y - Math.abs(stride) * 5)
          .setScale(.71, .71 + .009 * Math.sin(time / 390 + y)).setRotation(stride * .058);
      }
      shadow.setPosition(x, y - 2);
      if (!title) continue;
      const labelY = y - (motion ? 143 : 129);
      const sx = screenX(x), sy = screenY(labelY);
      title.setPosition(x, labelY).setVisible(sy > (sx < 380 ? 171 : 88) && sy < 615 &&
        interact?.id !== id && Math.hypot(hero.x - x, hero.y - y) > 78 &&
        sx > title.width * camera.zoom / 2 && sx < camera.width - title.width * camera.zoom / 2);
    }
    const hour = worldHour(serverTime);
    const stamp = [Math.floor(hour), Math.floor(hour * 60) % 60].map(n => String(n).padStart(2, '0')).join(':');
    if ($('clock').textContent !== stamp) $('clock').textContent = stamp;
    const night = Phaser.Math.SmoothStep(Math.abs(hour - 12), 6, 9);
    const warmth = Math.max(0, 1 - Math.abs(Math.abs(hour - 12) - 6) / 2.8);
    const inside = this.zone === 'inn';
    const warm = hour < 12 ? [255, 197, 104] : [246, 121, 51];
    const mix = Math.min(1, night * 2);
    const color = Phaser.Display.Color.GetColor(...warm.map((c, i) => Math.round(c + ([17, 41, 85][i] - c) * mix)));
    this.tint.setFillStyle(color, inside ? night * .19 : night * .59 + warmth * (hour < 12 ? .12 : .22));
    this.lights.forEach((l, i) => l.setAlpha(night * (.86 + .08 * Math.sin(time / 170 + i))));
    this.animate(time / 1000, camera, night);
  }

  animate(t, camera, night) {
    const g = this.details.clear(), air = this.air.clear();
    if (this.zone === 'inn') return;
    if (this.zone === 'forest') {
      this.sun.setX(530 + 18 * Math.sin(t * .23)).setAlpha((.31 + .045 * Math.cos(t * .63)) * (1 - night));
      this.shade.setAlpha(.81 + .19 * night);
      for (let i = 0; i < 26; i++) {
        const phase = (t * .14 + i * .618) % 1;
        const x = 42 + (i * 173 % 1080) + 28 * Math.sin(t * .8 + i);
        const y = 160 + (i * 97 % 560) - phase * 115;
        const alpha = Math.sin(phase * Math.PI) * (.53 + .4 * night);
        air.fillStyle(i % 3 ? 0xffde68 : 0x69edff, .22 * alpha).fillCircle(x, y, 6)
          .fillStyle(0xffffc2, alpha).fillCircle(x, y, 1.8);
      }
    }
    if (this.zone === 'village') {
      for (let i = 0; i < 22; i++) {
        const phase = (t * 1.38 + i * .28) % 1;
        const x = 1276 + Math.sin(i * 12) * (18 + phase * 39);
        g.fillStyle(0xdfffff, .85).fillCircle(x, 1004 + phase * phase * 94, 2.4);
      }
      for (let i = 0; i < 3; i++) {
        const p = (t * .8 + i / 3) % 1;
        g.lineStyle(2, 0xdfffff, .9 - p * .85).strokeEllipse(1276, 1095, p * 166, p * 61);
      }
    }
    for (const [x, y] of grass[this.zone]) {
      for (let i = -3; i <= 3; i++) {
        const sway = 5 * Math.sin(t * 1.7 + x * .01 + i * .35);
        g.lineStyle(2.5, i % 2 ? 0xa3c647 : 0x64943b, .76)
          .lineBetween(x + i * 3, y, x + i * 5 + sway, y - 10 + i % 3 * 2);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = camera.scrollX + (t * 51 + i * 389) % 1400 - 17;
      const y = camera.scrollY + (t * 23 + i * 139) % 810 - 20 + 19 * Math.sin(t * 2 + i);
      air.fillStyle(i % 2 ? 0xffdd77 : 0xbfe978, .66).fillEllipse(x, y, 9, 3 + 2 * Math.cos(t * 3 + i));
    }
    for (let i = 0; i < 4; i++) {
      const x = camera.scrollX + 125 + i * 340 + 63 * Math.sin(t * .86 + i);
      const y = camera.scrollY + 322 + 172 * Math.sin(i * 5 + t * .4) + 10 * Math.sin(t * 5 + i);
      const wing = 2 + 6 * Math.abs(Math.sin(t * 11 + i));
      air.fillStyle(i % 2 ? 0x8dfaff : 0xffbd68, .92 - night * .74);
      for (const side of [-1, 1]) air.fillEllipse(x + side * wing * .55, y, wing, 11);
      air.fillStyle(0x373355, .85).fillEllipse(x, y + 2, 2, 8);
    }
    for (let i = 0; i < 3; i++) {
      const x = camera.scrollX + (t * 142 + i * 58) % 3700 - 200;
      const y = camera.scrollY + 135 + i * 33 + 28 * Math.sin(t + i);
      const flap = Math.sin(t * 9 + i) * 7;
      air.lineStyle(2, 0x26394b, .64 * (1 - night)).lineBetween(x - 10, y + flap, x, y)
        .lineBetween(x, y, x + 11, y + flap);
    }
  }
}
