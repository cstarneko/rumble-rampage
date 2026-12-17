import { CHARGE_TICKS } from './combat.js';

const melody = [659, 784, 880, 0, 784, 659, 587, 0, 523, 659, 587, 494, 440, 0, 392, 0,
  440, 523, 659, 0, 784, 659, 880, 0, 988, 880, 784, 587, 659, 0, 0, 0];

// Reuse one noise bed; each breeze, blade or impact gets its own filter and envelope.
export class CombatAudio {
  constructor(ctx) {
    this.ctx = ctx;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.loops = new Map();
    this.reset();
  }

  reset() {
    for (const name of this.loops.keys()) this.stop(name);
    if (this.bus) this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, .008);
    this.bus = this.ctx.createGain();
    this.bus.gain.value = .72;
    this.bus.connect(this.ctx.destination);
    this.nextBubble = 135;
    this.nextBlock = 0;
    this.biome = null;
  }

  voice(kind) {
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.bus);
    if (kind === 'air') {
      const source = this.ctx.createBufferSource();
      source.buffer = this.noise;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.25;
      source.connect(filter).connect(gain);
      return { source, pitch: filter.frequency, level: gain.gain };
    }
    const source = this.ctx.createOscillator();
    source.type = kind;
    source.connect(gain);
    return { source, pitch: source.frequency, level: gain.gain };
  }

  note(kind, from, to, seconds, volume, delay = 0, attack = .004) {
    const { source, pitch, level } = this.voice(kind);
    const t = this.ctx.currentTime + delay;
    pitch.setValueAtTime(from, t);
    pitch.exponentialRampToValueAtTime(to, t + seconds);
    level.setValueAtTime(0, t);
    level.linearRampToValueAtTime(volume, t + attack);
    const body = attack + (seconds - attack) * .42;
    level.exponentialRampToValueAtTime(volume * (kind === 'air' ? .42 : .22), t + body);
    level.exponentialRampToValueAtTime(.0001, t + seconds);
    if (kind === 'air') source.start(t, Math.random());
    else source.start(t);
    source.stop(t + seconds);
  }

  stop(name) {
    const voice = this.loops.get(name);
    if (!voice) return;
    const t = this.ctx.currentTime;
    voice.level.setTargetAtTime(0, t, .009);
    voice.source.stop(t + .055);
    this.loops.delete(name);
  }

  sustain(name, active, kind, frequency, volume, ramp = .025) {
    if (!active) return this.stop(name);
    let voice = this.loops.get(name);
    if (!voice) {
      voice = this.voice(kind);
      this.loops.set(name, voice);
      voice.pitch.value = frequency;
      voice.source.start();
    }
    voice.pitch.setTargetAtTime(frequency, this.ctx.currentTime, .025);
    voice.level.setTargetAtTime(volume, this.ctx.currentTime, ramp);
  }

  ambience(zone, footfall) {
    const t = this.ctx.currentTime;
    const forest = zone === 'forest', cave = zone === 'cavern';
    if (this.biome !== zone) {
      this.biome = zone;
      this.beat = 0;
      this.nextNote = t;
      this.nextCall = t + 1;
    }
    this.sustain('breeze', true, 'air', cave ? 138 : 430 + 125 * Math.sin(t * .74),
      (forest ? .073 : .024) * (1 + .27 * Math.sin(t)), .5);
    if (footfall) {
      this.note('air', forest ? 960 : 590, 220, .105, .066);
      this.note('sine', 126 + Math.random() * 14, 61, .08, .019);
    }
    if (t >= this.nextNote) {
      this.nextNote = t + .39;
      const i = this.beat++ % melody.length;
      if (!forest && !cave) {
        const bass = [196, 147, 131, 165, 110, 131, 147, 196][Math.floor(i / 4)];
        if (i % 2 === 0) this.note('triangle', bass, bass, 1.72, .022, 0, .08);
        if (melody[i]) {
          this.note('sine', melody[i], melody[i], 1.15, .029, 0, .023);
          this.note('sine', melody[i] * 2, melody[i] * 2, .48, .008);
        }
      } else if (forest && i % 8 === 0) {
        this.note('air', 1900, 3600, 2.3, .026, 0, .71);
      }
    }
    if (t < this.nextCall) return;
    this.nextCall = t + 3 + Math.random() * 4;
    if (cave) {
      for (let i = 0; i < 3; i++) this.note('sine', 570, 1270, .19, .04 / (i + 1), i * .21);
    } else if (forest && Math.random() < .5) {
      for (let i = 0; i < 5; i++) this.note('sine', 4380, 4440, .085, .006, i * .13, .027);
    } else if (zone === 'inn' || (!forest && Math.random() < .5)) {
      for (let i = 0; i < 4; i++) {
        const tone = 160 + Math.random() * 90;
        this.note('triangle', tone, tone * .85, .29, .012, i * .21, .07);
        this.note('air', 740, 430, .33, .022, i * .21, .08);
      }
    } else {
      const pitch = 1900 + Math.random() * 470;
      this.note('sine', pitch, pitch * 1.38, .15, .014, 0, .04);
      this.note('sine', pitch * 1.33, pitch * .91, .17, .011, .17, .028);
    }
  }

  sync({ hero, wave, slime, zone }, footfall) {
    if (zone) this.ambience(zone, footfall);
    const charging = hero.state === 'charge';
    const power = Math.min(1, hero.age / CHARGE_TICKS);
    this.sustain('charge', charging, 'triangle', 155 + power * 285, .012 + power * .042);
    this.sustain('shimmer', charging, 'air', 580 + power * 2300, .055 + power * .16);
    this.sustain('flight', !!wave, 'air', 2400 - (wave?.age ?? 0) * 25, .105);
    this.sustain('wind', hero.state === 'spin', 'air', 680 + 220 * Math.sin(hero.age * .63), .29);

    if (!slime) return;
    if (slime.state === 'idle' && hero.hp && slime.age >= this.nextBubble) {
      this.nextBubble = slime.age + 175 + Math.floor(Math.random() * 140);
      this.note('sine', 330, 640, .1, .032);
      this.note('sine', 490, 840, .075, .023, .115);
    }
    if (slime.state !== 'idle') this.nextBubble = 135;
    const landed = slime.state === 'chase' && Math.sin(slime.age / 5) <= 0 &&
      Math.sin((slime.age - 1) / 5) > 0;
    if (hero.hp && (landed || (slime.state === 'recover' && !slime.age))) {
      this.note('sine', 260 + Math.random() * 50, 95, .12, .06);
      this.note('air', 820, 320, .09, .085);
    }
  }

  play(event) {
    const p = .965 + Math.random() * .07;
    switch (event.type) {
      case 'slash': {
        const [from, to, length] = [[3500, 540, .15], [1300, 5600, .13], [1900, 170, .26]][event.combo - 1];
        this.note('air', from * p, to * p, length, event.combo === 3 ? .55 : .39, 0, .03);
        this.note('triangle', from * p * .22, to * p * .22, length, .055, 0, .018);
        break;
      }
      case 'ready':
        this.note('sine', 880, 880, .22, .064);
        this.note('sine', 1320, 1320, .24, .049, .045);
        break;
      case 'heavy':
        this.note('air', 2800 * p, 140, .34, .58, 0, .023);
        this.note('air', 620, 220, .29, .5, .014, .045);
        this.note('triangle', 320 * p, 60, .29, .115);
        break;
      case 'cast':
        this.note('sine', 440, 880, .21, .09, 0, .06);
        this.note('triangle', 660, 1320, .2, .046, .035, .055);
        break;
      case 'wave':
        this.note('air', 5900, 950, .28, .37, 0, .025);
        this.note('sine', 1760, 880, .32, .075);
        break;
      case 'tackle':
        this.note('air', 780, 160, .12, .38);
        this.note('triangle', 172 * p, 54, .13, .17);
        break;
      case 'fangSlash':
        this.note('air', 460, 5800 * p, .24, .53, 0, .035);
        this.note('triangle', 245, 920, .24, .08);
        this.note('sine', 784, 1568, .29, .065, .04);
        break;
      case 'fangLand':
        this.note('air', 1100, 235, .15, .2);
        this.note('sine', 132, 48, .13, .09);
        break;
      case 'rushCut': {
        const [from, to, tail] = [[4200, 500, .18], [1100, 5400, .13], [5100, 320, .21]][event.cut];
        this.note('air', from * p, to * p, tail, .39, 0, .017);
        this.note('triangle', from * .24, to * .24, tail, .054);
        this.note('sine', [784, 1175, 1568][event.cut], 784, tail, .045, .018);
        break;
      }
      case 'edgeCut': {
        const hz = [587, 740, 880, 1109, 1319, 1760][event.cut];
        this.note('air', event.cut % 2 ? 950 : 5200, event.cut % 2 ? 5600 : 740, .13, .32);
        this.note('sine', hz * 1.06, hz, event.final ? .64 : .15, .065);
        if (event.final) {
          this.note('triangle', 255, 49, .35, .22);
          this.note('air', 3600, 220, .4, .42, .02);
        }
        break;
      }
      case 'eclipseSweep':
        this.note('air', 5200 * p, 310, .21, .53, 0, .024);
        this.note('air', 550, 3300 * p, .12, .28, .07);
        this.note('triangle', 570 * p, 135, .19, .067);
        break;
      case 'weakened':
        this.note('sine', 1865, 1397, .16, .056, .025);
        this.note('sine', 932, 698, .22, .045, .09);
        break;
      case 'resolveCrest':
        this.note('air', 830, 3400, .25, .17, 0, .05);
        for (const [i, hz] of [587, 880, 1175, 1760].entries()) {
          this.note('sine', hz * 1.012, hz, .76, .072 - .013 * i, i * .035);
        }
        break;
      case 'spinCut':
        this.note('air', 4100 * p, 520, .18, .27, 0, .025);
        this.note('triangle', 510 * p, 210, .1, .046);
        break;
      case 'roll':
        this.note('air', 1200 * p, 200, .24, .43, 0, .034);
        this.note('air', 4500, 2050, .072, .11, .038);
        this.note('air', 2700, 1700, .082, .07, .12);
        break;
      case 'block':
      case 'heavyBlock': {
        if (this.ctx.currentTime < this.nextBlock) break;
        this.nextBlock = this.ctx.currentTime + .075;
        const heavy = event.type === 'heavyBlock';
        const hz = (heavy ? 475 : 893) * p;
        this.note('air', heavy ? 3050 : 4700, 630, .082, heavy ? .31 : .23);
        this.note('sine', hz * 1.02, hz, heavy ? .33 : .21, .096);
        this.note('sine', hz * 2.57, hz * 2.55, .16, .052);
        if (heavy) this.note('triangle', 141, 53, .18, .15);
        break;
      }
      case 'guardBreak':
        this.note('air', 4100, 280, .23, .3);
        this.note('triangle', 340, 64, .26, .13);
        this.note('sine', 150, 45, .19, .16, .32);
        break;
      case 'perfectParry':
        this.note('air', 6500, 1100, .102, .44);
        this.note('triangle', 255, 88, .135, .13);
        for (const [hz, volume, tail] of [[932, .124, .57], [1487, .088, .49], [2531, .060, .34], [4021, .026, .21]]) {
          this.note('sine', hz * 1.015, hz, tail, volume, .004, .002);
        }
        this.note('sine', 1864, 1864, .42, .041, .065);
        break;
      case 'counter':
        this.note('air', 750, 5900, .15, .48, 0, .026);
        this.note('air', 4400, 310, .21, .38, .046);
        this.note('triangle', 390, 1170, .19, .092);
        this.note('sine', 1560, 780, .27, .057, .045);
        break;
      case 'perfectDodge':
        this.note('air', 560, 3600, .25, .24, 0, .04);
        for (const [i, hz] of [880, 1320, 1760].entries()) {
          this.note('sine', hz * .98, hz, .38, .068 - i * .012, i * .042);
        }
        this.note('sine', 330, 440, .68, .066, .025, .14);
        break;
      case 'deflect':
        this.note('air', 3100, 830, .095, .12);
        this.note('sine', 1047, 988, .23, .064);
        this.note('sine', 1568, 1568, .19, .043, .018);
        break;
      case 'burst':
        this.note('air', 1550, 220, .28, .23);
        break;
      case 'impact':
        this.impact(event, p);
        break;
      case 'pickup':
        for (const [i, hz] of [784, 988, 1175].entries()) {
          this.note('sine', hz, hz, .32, .073, .061 * i);
        }
        break;
    }
  }

  impact({ source, defeated }, p) {
    if (source === 'slime') {
      this.note('triangle', 180 * p, 52, .2, .16);
      this.note('air', 1550, 380, .13, .24);
      return;
    }
    const spin = source === 'spin';
    const heavy = source === 'heavy';
    const strong = heavy || source === 'cut3' || source === 'rush3';
    if (strong) this.note('sine', 98 * p, 42, .27, .29);
    else this.note('sine', 185 * p, 78, .14, spin ? .08 : .15);
    if (source === 'wave') {
      this.note('air', 4400, 720, .21, .35);
      this.note('sine', 1320, 660, .28, .1);
      this.note('sine', 1980, 990, .21, .055);
    } else {
      const ring = (strong ? 740 : 1170) * p;
      this.note('triangle', ring, ring * .95, strong ? .23 : .11, spin ? .04 : .094);
      this.note('air', 3300 * p, 820, .084, spin ? .14 : .3);
      if (heavy) {
        this.note('sine', ring * 2.71, ring * 2.65, .31, .084);
        this.note('air', 660, 5800, .19, .39, .016, .024);
      }
    }
    this.note('sine', 420 * p, 130, .11, spin ? .043 : .088, .019);
    this.note('sine', 190 * p, 510, .08, .046, .072);
    if (defeated) {
      this.note('sine', 820, 95, .16, .16, .06);
      this.note('sine', 1046, 1046, .34, .063, .135);
      this.note('sine', 1568, 1568, .42, .042, .21);
    }
  }
}
