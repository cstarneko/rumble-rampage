import castArt from './castArt.js';

export { castArt };

const hands = {
  arena: [39, -89], guild: [31, -76], ascension: [2, -76], forge: [29, -108],
  equipment: [39, -101], arcane: [38, -81], identity: [33, -87], store: [36, -90],
  storage: [21, -95], training: [31, -92],
};
const tau = Math.PI * 2;
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => t * t * (3 - 2 * t);

export function registerCast(textures) {
  for (const [service, { cells, order }] of Object.entries(castArt)) {
    const key = `cast-${service}`;
    if (!textures.exists(key)) throw new Error(`Missing village artwork: ${service}`);
    const sheet = textures.get(key);
    order.forEach((cell, frame) => {
      const [x, y, w, h, left, top] = cells[cell];
      sheet.add(frame, 0, x, y, w, h).setTrim(208, 152, left, top, w, h);
    });
  }
}

// The roaming cast omits work poses and adds forward and rear walking cycles.
// Every cell shares the same foot anchor.
export function castFrame(service, m) {
  const { period, turnStart = 131, walkStart, stride = service === 'arcane' || service === 'identity' ? 38 : 48 } = castArt[service];
  if (m.turn) {
    const row = [null, 2, 1, 0, 3, 4, 5, 6, 7][Math.abs(m.turn)];
    return turnStart + row * 8 + Math.max(0, Math.min(7, Math.round(9 * m.progress) - 1));
  }
  const k = Math.abs(m.pose);
  const level = Math.round(m.weight * 4);
  if (level) {
    return (walkStart ? walkStart[k] : 195) + 24 * (level - 1) + (6 + Math.round(24 * m.distance / stride)) % 24;
  }
  if (k >= 4) {
    const t = m.prop ? 8 * ease(clamp(Math.min(m.elapsed, m.duration - m.elapsed) / .45)) : m.gesture;
    return 31 + (k - 4) * 20 + Math.floor(t) % 20;
  }
  const p = m.clock % period / period;
  const amount = p < .37 ? p / .37 : Math.max(0, 1 - (p - .37) / .53);
  const breath = Math.round(2 - 2 * Math.cos(Math.PI * amount));
  if (k) return 25 + (k - 1) * 2 + Number(breath >= 3);
  const tick = Math.floor(m.clock);
  const blink = (tick + 36) % 137, glance = tick % 177;
  const eyes = blink === 0 || blink === 64 ? 2 : blink === 1 || blink === 65 ? 1 :
    glance >= 66 && glance < 81 ? 3 : glance >= 153 && glance < 166 ? 4 : 0;
  return breath * 5 + eyes;
}

function sparrow(pixel, x, y, t, flying) {
  const wing = flying ? Math.round(Math.sin(t * 24) * 6) - 8 : -6;
  pixel(x - 9, y - 7, 17, 7, 0x19263b);
  pixel(x - 8, y - 10, 11, 6, 0x19263b);
  pixel(x - 11, y - 7, 4, 3, 0xffbc47);
  pixel(x - 8, y - 8, 10, 6, 0x419ed3);
  pixel(x - 6, y - 5, 11, 4, 0xffe6a4);
  pixel(x - 6, y - 8, 2, 2, 0x19263b);
  pixel(x + 6, y - 8, 6, 3, 0x19263b);
  pixel(x + 8, y - 9, 5, 2, 0x7beaff);
  pixel(x - 1, y + wing - 1, 8, 5, 0x19263b);
  pixel(x, y + wing, 7, 3, 0x419ed3);
  pixel(x + 2, y + wing, 4, 1, 0x9af8ff);
  if (!flying) {
    pixel(x - 4, y, 2, 2, 0x19263b);
    pixel(x + 2, y, 2, 2, 0x19263b);
  }
}

export function drawLeisure(g, service, m) {
  const [hx, hy] = hands[service];
  const { elapsed: t, activity, prop } = m;
  const p = t / m.duration;
  g.clear().setAlpha(prop * ease(clamp(Math.min(p, 1 - p) / .08)));
  const pixel = (x, y, w, h, color, alpha = 1) =>
    g.fillStyle(color, alpha).fillRect(Math.round(x), Math.round(y), w, h);
  function star(x, y, color) {
    pixel(x - 3, y, 7, 1, color);
    pixel(x, y - 3, 1, 7, color);
    pixel(x - 1, y - 1, 3, 3, 0xfffde4);
  }
  if (activity === 'coin' || activity === 'ball') {
    const coin = activity === 'coin', q = clamp((p - .18) / .62);
    const u = q * (coin ? 2 : 3) % 1;
    const x = hx + Math.sin(u * tau) * 3, y = hy - 7 - 4 * u * (1 - u) * prop * (coin ? 50 : 41);
    if (coin) {
      const w = 1 + Math.round(Math.abs(Math.cos(q * 32)) * 4);
      pixel(x - w, y - 5, w * 2, 11, 0x6e3218);
      pixel(x - w, y - 4, w * 2, 9, 0xffb129);
      pixel(x, y - 3, 1, 6, 0xfff4b5);
      if (Math.abs(u - .5) < .09) star(x + 8, y - 3, 0xffdc76);
    } else {
      pixel(x - 6, y - 4, 13, 9, 0x321d34);
      pixel(x - 4, y - 6, 9, 13, 0x321d34);
      pixel(x - 4, y - 5, 9, 11, 0xf25f30);
      pixel(x - 5, y - 3, 11, 7, 0xff9b36);
      pixel(x - 3, y - 4, 4, 3, 0xfffabe);
    }
  } else if (activity === 'paper') {
    const u = clamp((p - .22) / .78), x = hx + u * 325, y = hy - 8 - 42 * Math.sin(u * 4) - u * 21;
    for (let j = 0; j < 10; j++) {
      const h = Math.round(j * 1.3 * Math.sin(t * 11));
      pixel(x + j, y - 2, 2, 4, 0x334368);
      pixel(x + j, y - 1, 2, 2, 0xfff8da);
      pixel(x + 7 - j, y - h - 2, 4, 4, 0x314576);
      pixel(x + 7 - j, y - h - 1, 3, 3, 0xfffbee);
      pixel(x + 8 - j, y + h, 2, 3, 0x8ad7ff);
    }
    pixel(x + 10, y - 5, 4, 6, 0xf7fbff);
    pixel(x + 13, y - 5, 4, 2, 0xffd465);
    pixel(x - 5, y - 4, 6, 2, 0xffdddc);
    pixel(x - 3, y - 2, 6, 2, 0xa3d5ff);
  } else if (activity === 'bird' || activity === 'crumbs') {
    const feeding = activity === 'crumbs';
    const fly = 1 - ease(clamp(Math.min(p / .34, (1 - p) / .28)));
    if (feeding) {
      for (let j = 0; j < 6; j++) {
        const u = clamp((p - .04 * j) / .19);
        if (j / 9 + .25 > p) pixel(hx + u * (35 + j * 6 - hx), hy + (-2 - hy - j % 2 * 2) * u * u, 3, 2, 0xffe496);
      }
    }
    const y = feeding ? -4 - Math.max(0, Math.sin(t * 7)) * 5 : hy - 6;
    sparrow(pixel, (feeding ? 54 : hx) + fly * 320, y - fly * 55 + Math.sin(t * 9) * fly * 6, t, fly > 0);
  } else if (activity === 'butterfly') {
    const x = hx + 12 + (2 * p - 1) ** 2 * 240 + Math.sin(t * 5) * 8, y = hy - 12 + Math.sin(t * 3) * 15;
    const span = Math.round(3 + 6 * Math.abs(Math.sin(t * 11)));
    for (const left of [x - span, x + 1]) {
      pixel(left, y - 7, span, 9, 0x38243e);
      pixel(left + 1, y - 6, span - 2, 7, 0xff9773);
      pixel(left + 1, y + 2, span - 2, 3, 0xfff09c);
      pixel(left + 1, y - 5, 2, 2, 0xfff9ef);
    }
    pixel(x, y - 3, 2, 8, 0x2b2141);
  } else if (activity === 'petals') {
    for (let j = 0; j < 8; j++) {
      const u = (p - j * .068) * 2.3;
      if (u < 0 || u > 1) continue;
      const x = 100 - j * 9 - u * 84 + Math.cos(u * 11 + j) * 16, y = -170 + u * 179;
      pixel(x, y, 6, 3, 0xef70a5);
      pixel(x + 2, y - 1, 3, 3, 0xffe4ed);
    }
  } else if (activity === 'stars') {
    const dots = [[36, -105], [56, -134], [76, -99], [33, -122], [78, -121], [36, -105]];
    for (let j = 0; j < dots.length; j++) {
      if (p < .08 + j * .125 || p > .95 - j * .018) continue;
      const [x, y] = dots[j];
      star(x, y, 0x95fbff);
      if (j) g.lineStyle(1, 0x91faff).lineBetween(...dots[j - 1], x, y);
    }
  } else if (activity === 'whistle' || activity === 'bubbles') {
    for (let j = 0; j < 4; j++) {
      const u = (p - .12 * j) * 1.65;
      if (u <= 0 || u >= 1) continue;
      const x = 20 + u * 68 + Math.sin(12 * u) * 6, y = -90 - u * 66;
      const alpha = Math.min(1, u * 10, 5 * (1 - u));
      if (activity === 'whistle') {
        pixel(x, y, 7, 5, 0x172843, alpha);
        pixel(x + 1, y + 1, 5, 3, 0xffeca6, alpha);
        pixel(x + 5, y - 10, 2, 12, 0xffeca6, alpha);
        pixel(x + 6, y - 10, 5, 3, 0xffeca6, alpha);
      } else {
        const radius = 4 + 2 * j;
        g.fillStyle(0x46def5, alpha * .27).fillCircle(x, y, radius);
        g.lineStyle(1.5, 0xc6feff, alpha).strokeCircle(x, y, radius);
        pixel(x - radius / 2, y - radius / 2, 3, 2, 0xffffff, alpha);
        pixel(x, y + radius - 2, 4, 2, 0xffb9df, alpha);
      }
    }
  }
}
