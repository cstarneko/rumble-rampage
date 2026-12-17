import { HZ } from './combat.js';

// Stops are relative to the Tiled service anchor, not to the last excursion.
const plans = {
  arena:     { speed: 78, stops: [[-96, -24], [104, 20], [-70, 56]], breaks: ['coin', 'whistle'] },
  guild:     { speed: 65, stops: [[88, 8], [-88, 56], [96, 48]], breaks: ['paper', 'butterfly'] },
  ascension: { speed: 52, stops: [[-104, 8], [-58, 44], [28, 24]], breaks: ['bird', 'petals'] },
  forge:     { speed: 69, stops: [[-90, 72], [88, 64], [-60, 36]], breaks: ['whistle', 'coin'] },
  equipment: { speed: 64, stops: [[94, 8], [-84, 56], [96, 56]], breaks: ['butterfly', 'paper'] },
  arcane:    { speed: 50, stops: [[-72, -16], [-96, 48], [-56, 56]], breaks: ['stars', 'bubbles'] },
  identity:  { speed: 54, stops: [[-96, 48], [-64, -24], [-72, 68]], breaks: ['petals', 'butterfly'] },
  store:     { speed: 73, stops: [[88, 64], [-90, 8], [-64, 60]], breaks: ['bubbles', 'whistle'] },
  storage:   { speed: 60, stops: [[-96, -24], [80, 24], [-98, 44]], breaks: ['crumbs', 'bird'] },
  training:  { speed: 80, stops: [[56, -32], [44, -4], [32, -30]], breaks: ['ball', 'whistle'] },
};

// Street corners are world coordinates. Choose only visible neighbours, never
// a shortcut across the fountain, a stall or a blocked diagonal.
const walks = {
  plaza: { speed: 58, pause: .95, route: [[1110, 1360], [1160, 1315], [1256, 1344], [1296, 1380]] },
  guard: { speed: 78, pause: .38, route: [
    [1970, 1492], [2050, 1428], [2340, 1460], [1780, 1530], [1584, 1340], [1480, 1240],
    [1530, 1040], [1472, 912], [1280, 840], [1232, 624], [1328, 690],
  ] },
  baker: { speed: 68, pause: .45, route: [
    [1430, 1600], [1712, 1472], [1776, 1536], [1760, 1696], [1856, 1840], [1936, 1910],
    [1968, 2140], [1968, 2352], [1776, 2384], [1504, 2368], [1232, 2352], [1072, 2352],
    [1072, 2096], [1056, 1920], [1200, 1760],
  ] },
  courier: { speed: 99, pause: .18, route: [
    [544, 1456], [320, 1416], [832, 1416], [998, 1376], [1090, 1440], [1024, 1552],
    [1120, 1600], [1350, 1640], [1488, 1552], [1792, 1460], [1968, 1490],
  ] },
  gardener: { speed: 52, pause: .65, route: [
    [992, 956], [1190, 880], [1376, 915], [1504, 960], [1552, 1136], [1472, 1280],
    [1340, 1360], [1140, 1350], [1008, 1300], [848, 816], [736, 736], [656, 672], [564, 636],
  ] },
};

// Study 04 pose tree: front -> quarter -> profile -> back, or quarter -> gesture.
// Negative poses mirror the same joint sequence. A change of goal can reverse any edge.
const parent = [0, 2, 3, 0, 3, 3, 3, 3, 3];
const parentOf = pose => Math.sign(pose) * parent[Math.abs(pose)];
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

function leadsTo(pose, goal) {
  for (let p = goal; p; p = parentOf(p)) if (p === pose) return true;
  return false;
}

function connect(m, goal) {
  if (!m.edge) {
    if (m.pose === goal) return true;
    let child = m.pose;
    if (!child || leadsTo(child, goal)) {
      child = goal;
      while (parentOf(child) !== m.pose) child = parentOf(child);
    }
    const length = Math.abs(child) >= 4 ? 21 : 14;
    m.edge = { child, length, tick: m.pose === child ? length : 0 };
  }
  const edge = m.edge;
  edge.tick += leadsTo(edge.child, goal) ? 1 : -1;
  if (!edge.tick || edge.tick === edge.length) {
    m.pose = edge.tick ? edge.child : parentOf(edge.child);
    m.edge = null;
  }
  return false;
}

export function startRoutine(npc) {
  const plan = walks[npc.service ?? npc.id] ?? plans[npc.service];
  if (!plan) return;
  const home = { x: npc.x, y: npc.y };
  if (plan.route) {
    const stops = [home, ...plan.route.map(([x, y]) => ({ x, y }))];
    for (const stop of stops) {
      stop.neighbours = stops.filter(p => p !== stop && distance(stop, p) < 340 &&
        npc.inSight(stop, p) && npc.inSight(p, stop));
    }
    const reachable = new Set([home]);
    for (const stop of reachable) for (const next of stop.neighbours) reachable.add(next);
    if (reachable.size !== stops.length) throw new Error(`Disconnected walking route for ${npc.name}`);
    return new Routine(npc, plan, home, stops);
  }
  const stops = plan.stops.map(([dx, dy]) => ({ x: home.x + dx, y: home.y + dy }));
  if (stops.some(stop => distance(home, stop) > npc.range || !npc.inSight(home, stop) || !npc.inSight(stop, home))) {
    throw new Error(`Unreachable routine stop for ${npc.name}`);
  }
  return new Routine(npc, plan, home, stops);
}

class Routine {
  constructor(npc, plan, home, stops) {
    this.npc = npc;
    this.plan = plan;
    this.home = this.at = home;
    this.stops = stops;
    this.seed = home.x * 65537 + home.y;
    this.visits = this.breaks = this.distance = this.greeting = 0;
    this.facing = 1;
    this.tempo = 1;
    this.motion = { pose: 0, edge: null, weight: 0, prop: 0, clock: Math.floor(this.random() * 177) };
    this.begin('idle', 0, .7 + this.random() * 2.8);
  }

  // Independent streams keep replaying a world deterministic even when only one NPC is interrupted.
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  pick(items) {
    return items[Math.floor(this.random() * items.length)];
  }

  begin(kind, pose, duration) {
    this.kind = kind;
    this.goal = pose;
    this.elapsed = 0;
    this.duration = duration;
  }

  depart() {
    const options = this.stops.filter(p => p !== this.at && p !== this.previous &&
      distance(this.at, p) >= 40 && this.npc.inSight(this.at, p));
    const returning = this.at !== this.home && (this.visits >= 2 || !options.length || this.random() < .47);
    this.walkTo(returning ? this.home : this.pick(options));
  }

  walkTo(target) {
    this.target = target;
    this.leg = distance(this.at, this.target);
    this.distance = 0;
    const dx = target.x - this.at.x, dy = target.y - this.at.y;
    const vertical = this.plan.route && Math.abs(dy) > Math.abs(dx);
    const pose = vertical ? (dy > 0 ? 0 : this.npc.facing) : (dx < 0 ? -2 : 2);
    this.begin('walk', pose, this.leg / (this.plan.speed * (.91 + this.random() * .18)) + .18);
  }

  stroll() {
    if (this.kind === 'walk') {
      this.previous = this.at;
      this.at = this.target;
      if (this.random() < this.plan.pause) {
        const facing = this.npc.facing;
        if (this.npc.ambient && this.random() < .2) this.begin('wave', facing * 4, 1.25);
        else this.begin('rest', this.random() < .55 ? 0 : facing * 3, 1.2 + this.random() * 3);
        return;
      }
    }
    const { neighbours } = this.at;
    const choices = neighbours.length > 1 ? neighbours.filter(p => p !== this.previous) : neighbours;
    this.walkTo(this.pick(choices));
  }

  work() {
    const choices = [5, 6, 7, 8].filter(job => job !== this.job &&
      !(this.npc.service === 'forge' && job === 5 && this.at !== this.home));
    this.job = this.pick(choices);
    this.tempo = .84 + this.random() * .24;
    this.begin('work', this.job, this.pick([1.25, 2.5, 3.75]) / this.tempo);
  }

  takeBreak() {
    this.activity = this.plan.breaks[this.breaks++ % this.plan.breaks.length];
    const pose = this.activity === 'stars' ? 6 : ['whistle', 'bubbles'].includes(this.activity) ? 3 : 4;
    this.begin('leisure', this.at.x > this.home.x + 48 ? -pose : pose, 4.2 + this.random() * 1.6);
  }

  finish() {
    if (this.plan.route) return this.stroll();
    if (this.kind === 'walk') {
      this.previous = this.at;
      this.at = this.target;
      this.visits = this.at === this.home ? 0 : this.visits + 1;
      if (!this.breaks) this.takeBreak();
      else if (this.at === this.home || this.random() < .42) this.work();
      else if (this.last !== 'leisure' && this.random() < .65) this.takeBreak();
      else this.begin('look', Math.sign(this.goal) * 3, 1.6 + this.random() * 2.3);
    } else if (this.kind === 'idle') {
      if (this.breaks && this.at === this.home && this.last !== 'work' && this.random() < .65) this.work();
      else this.depart();
    } else {
      this.last = this.kind;
      this.begin('idle', 0, 1.6 + this.random() * 3.9);
    }
  }

  walk() {
    const t = this.elapsed, ramp = Math.min(.18, this.duration / 3);
    const travel = t < ramp ? t * t / (2 * ramp) : t > this.duration - ramp ?
      this.duration - ramp - (this.duration - t) ** 2 / (2 * ramp) : t - ramp / 2;
    const p = Math.min(1, travel / (this.duration - ramp));
    this.distance = this.leg * p;
    this.npc.x = this.at.x + (this.target.x - this.at.x) * p;
    this.npc.y = this.at.y + (this.target.y - this.at.y) * p;
    this.npc.walking = true;
  }

  face(hero) {
    const dx = hero.x - this.npc.x, dy = hero.y - this.npc.y;
    if (Math.abs(dx) >= 10) this.facing = Math.sign(dx);
    if (this.greeting) return this.facing * 4;
    if (dy < -Math.abs(dx)) return this.facing;
    return dy > Math.abs(dx) * 1.8 ? 0 : this.facing * 3;
  }

  step(hero, speaking) {
    const { npc, motion: m } = this;
    npc.walking = false;
    const near = !npc.ambient && hero.hp > 0 && distance(npc, hero) <= npc.range && npc.inSight(hero, npc);
    if (!near) this.resumed = false;
    if (speaking && !this.speaking) this.greeting = 75;
    if (this.speaking && !speaking) {
      this.resumed = near;
      this.greeting = 0;
    }
    this.speaking = speaking && near;
    const visiting = near && (this.speaking || !this.resumed);
    m.clock += 16 / HZ;
    if (visiting) {
      // Keep the interrupted task's clock and path frozen until we have turned back.
      this.rejoin = true;
      if (m.weight || m.prop) {
        m.weight = Math.max(0, m.weight - .1);
        m.prop = Math.max(0, m.prop - .1);
      } else if (connect(m, this.face(hero)) && this.greeting) this.greeting--;
    } else {
      this.greeting = 0;
      if (connect(m, this.goal)) this.advance();
    }
    npc.facing = Math.sign(m.edge?.child ?? m.pose) || 1;
  }

  advance() {
    const m = this.motion;
    if (this.elapsed >= this.duration) {
      if (m.weight) m.weight = Math.max(0, m.weight - .08);
      else {
        m.prop = 0;
        this.finish();
      }
      return;
    }
    if (this.kind === 'walk') {
      const reach = Math.min(1, this.distance / 9, (this.leg - this.distance) / 9);
      const weight = .25 + .75 * reach * reach * (3 - 2 * reach);
      m.weight = Math.min(m.weight + .12, Math.max(m.weight - .15, weight));
      if (this.rejoin && m.weight < weight) return;
    } else if (this.kind === 'leisure') {
      m.prop = Math.min(1, m.prop + .1);
      if (this.rejoin && m.prop < 1) return;
    }
    this.rejoin = false;
    this.elapsed = Math.min(this.duration, this.elapsed + 1 / HZ);
    if (this.kind === 'walk') this.walk();
  }

  snapshot() {
    const { pose, edge, weight, prop, clock } = this.motion;
    return { pose, turn: edge?.child, progress: edge && edge.tick / edge.length, weight, clock,
      distance: this.distance, gesture: this.greeting ? (75 - this.greeting) * 16 / HZ :
        this.kind === 'wave' ? this.elapsed * 16 :
        this.kind === 'work' && pose === this.job ? this.elapsed * this.tempo * 16 : 0,
      prop, activity: prop ? this.activity : null, elapsed: this.elapsed, duration: this.duration };
  }
}
