export const HZ = 60;
const RUN_SPEED = 324 / HZ;
const ticks = seconds => Math.round(seconds * HZ);
export const dodge = {
  resource: 'sp', cost: 15, cooldown: ticks(1.5), duration: ticks(.3),
  invulnerable: ticks(.2), perfect: ticks(.15), invincibility: ticks(2),
};
export const DODGE_CD = dodge.cooldown;
export const WAVE_CD = 156;
export const SLIME_WINDUP = 32;
export const CHARGE_TICKS = 23;
export const heavy = { windup: 5, duration: 27, step: 38, damage: 48, critical: 76 };
export const strikes = [
  { windup: 5, duration: 16, damage: 18, push: 13, step: 18 },
  { windup: 6, duration: 18, damage: 24, push: 16, step: 21 },
  { windup: 11, duration: 29, damage: 46, push: 88, step: 36 },
];
export const parry = { window: ticks(.15), stagger: ticks(.6), counterWindow: ticks(1) };
export const outcomes = {
  NORMAL_HIT: 'impact', BLOCK_IMPACT: 'block', HEAVY_BLOCK_IMPACT: 'heavyBlock',
  PERFECT_PARRY: 'perfectParry', PERFECT_DODGE: 'perfectDodge', INVINCIBLE_HIT: 'deflect',
  GUARD_BREAK: 'guardBreak',
};
export const guardReactions = {
  block_impact: { type: outcomes.BLOCK_IMPACT, duration: ticks(.15), cost: 5, damage: .2, priority: 1 },
  heavy_block_impact: { type: outcomes.HEAVY_BLOCK_IMPACT, duration: ticks(.23), cost: 10, damage: .4, priority: 2 },
  perfect_parry: { type: outcomes.PERFECT_PARRY, duration: ticks(.15), cost: 0, damage: 0, priority: 3 },
};
export const guardBreak = { duration: ticks(2), recoilTicks: 20, distance: 120 };
export const counter = {
  windup: 4, duration: 21, step: 12, damage: strikes[0].damage * 1.5, push: 48,
};
export const skills = {
  skill: { resource: 'mp', cost: 30, cooldown: WAVE_CD, damage: 36 },
  rush: {
    resource: 'sp', cost: 25, cooldown: ticks(8), duration: 60,
    // Double the study's ground travel without retiming the strikes.
    travel: [0, 0, 0, 0, 2, 5, 10, 16, 26, 38, 50, 60, 67, 72, 72, 72, 72, 72, 72,
      72, 72, 75, 78, 83, 88, 90, 92, 92, 92, 92, 92, 92, 92, 94, 101, 111, 120].map(px => px * 2),
    hits: [
      { frame: 10, percent: 50, push: 35 },
      { frame: 26, percent: 60, push: 26 },
      { frame: 36, percent: 90, push: 46 },
    ],
  },
  fang: {
    resource: 'sp', cost: 20, cooldown: ticks(10), duration: 60,
    tackle: 11, hit: 20, land: 42, percent: 140,
    launch: { pve: ticks(.5), pvp: ticks(.35) },
    // Ground movement only. The jump height is presentation, not evasion.
    travel: [0, 0, 0, 0, 0, 2, 4, 13, 23, 35, 48, 62, 64, 67, 67, 67, 67, 67, 67, 67,
      67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 80, 81, 82, 82, 83, 83, 84].map(px => px * 2),
  },
  eclipse: {
    resource: 'sp', cost: 15, cooldown: ticks(8), duration: 42,
    sweep: 5, hit: 10, radius: 180, percent: 120,
    weakened: { reduction: 15, pve: ticks(4), pvp: ticks(2.5) },
  },
  resolve: {
    resource: 'mp', cost: 25, cooldown: ticks(30), duration: ticks(20),
    salute: 60, crest: 24, blockReduction: 30, counterBonus: 25,
  },
  thousandfold: {
    resource: 'mp', cost: 60, cooldown: ticks(75), duration: 108,
    hits: [28, 36, 44, 52, 60, 76], percent: 80, stagger: ticks(.6),
    travel: [...Array(24).fill(0), 2, 7, 13, 22, 30, 33, 34, 34, 34, 34, 35, 38, 40, 41, 41, 41,
      41, 42, 43, 46, 49, 50, 50, 50, 50, 50, 50, 53, 56, 57, 57, 57, 57, 57, 58, 60, 62, 63,
      63, 63, 63, 63, 63, 63, 63, 63, 63, 63, 63, 65, 68, 71, 73],
  },
  spin: { resource: 'sp', cost: 35, cooldown: 240, damage: 14, hits: [4, 14, 24, 34] },
  dodge,
};

export const objects = [
  { id: 'ranger', action: 'Talk', x: 202, y: 319, w: 78, h: 102 },
  { id: 'shrine', action: 'Restore', x: 207, y: 556, w: 60, h: 81 },
  { id: 'chest', action: 'Open Chest', x: 952, y: 540, w: 62, h: 58 },
  { id: 'arch', action: 'Enter', x: 902, y: 219, w: 164, h: 197 },
];

function nearest(hero, items, range, target = true) {
  let result;
  for (const item of items) {
    if (item.ambient || (target !== true && target !== item.id)) continue;
    const distance = Math.hypot(hero.x - item.x, hero.y - item.y);
    if (distance <= range && distance <= (item.range ?? range) && (!item.inSight || item.inSight(hero, item))) {
      result = item;
      range = distance;
    }
  }
  return result;
}

export function direction(x, y) {
  const length = Math.hypot(x, y);
  return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

export function blockCost(reaction, empowered) {
  return empowered ? reaction.cost * (100 - skills.resolve.blockReduction) / 100 : reaction.cost;
}

export function counterDamage(empowered) {
  return empowered ? counter.damage * (100 + skills.resolve.counterBonus) / 100 : counter.damage;
}

function enter(a, state) {
  a.state = state;
  a.age = 0;
}

function move(a, dir, distance, terrain) {
  if (terrain) {
    const x = a.x + dir.x * distance, y = a.y + dir.y * distance;
    const clearY = terrain(a.x, y);
    if (terrain(x, a.y)) a.x = x;
    if (clearY && terrain(a.x, y)) a.y = y;
    return;
  }
  a.x = Math.max(250, Math.min(910, a.x + dir.x * distance));
  a.y = Math.max(242, Math.min(636, a.y + dir.y * distance));
}

export class Combatant {
  constructor(id, x, y, maxHp, facing) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.maxHp = this.hp = maxHp;
    this.facing = facing;
    this.dir = { x: facing, y: 0 };
    this.push = null;
    this.invincibleTicks = 0;
    this.deflectCooldown = 0;
    this.guardTicks = 0;
    this.counterTicks = 0;
    this.staggerTicks = 0;
    this.weakenedTicks = 0;
    this.resolveTicks = 0;
    enter(this, 'idle');
  }

  attackDamage(amount) {
    const reduction = this.weakenedTicks ? skills.eclipse.weakened.reduction : 0;
    return Math.round(amount * (100 - reduction) / 100);
  }

  get evading() {
    return this.state === 'roll' && this.age < dodge.invulnerable;
  }

  get guarding() {
    return this.guardTicks > 0 && (this.state === 'guard' || !!guardReactions[this.state]);
  }

  guardReaction(kind) {
    if (this.state === 'guard' && kind === 'normal' && this.guardTicks <= parry.window) return 'perfect_parry';
    const reaction = kind === 'unparryable' ? 'heavy_block_impact' : 'block_impact';
    return this.sp >= blockCost(guardReactions[reaction], this.resolveTicks) ? reaction : 'guard_break';
  }

  defend(attack, events) {
    const state = this.guardReaction(attack.kind);
    const dx = attack.x - this.x, dy = attack.y - this.y;
    const incoming = dx || dy ? direction(dx, dy) : (attack.dir.x || attack.dir.y
      ? direction(-attack.dir.x, -attack.dir.y) : this.dir);
    const reaction = guardReactions[state];
    const cost = reaction ? blockCost(reaction, this.resolveTicks) : 0;
    const amount = reaction ? Math.round(attack.damage * reaction.damage) : attack.damage;
    this.sp -= cost;
    // An affordable last block still absorbs damage. A free parry never breaks guard.
    if (!reaction || (cost > 0 && this.sp === 0)) {
      this.counterTicks = 0;
      this.push = null;
      this.facing = Math.sign(incoming.x) || this.facing;
      this.breakDir = attack.dir.x || attack.dir.y ? direction(attack.dir.x, attack.dir.y) :
        { x: -incoming.x, y: -incoming.y };
      enter(this, 'guard_break');
      this.hit(amount, attack.dir, attack.push, events, attack.source, false, outcomes.GUARD_BREAK);
      return;
    }
    const previous = guardReactions[this.state];
    this.damage(amount);
    if (state === 'perfect_parry') {
      this.counterTicks = parry.counterWindow;
      if (attack.attacker) {
        attack.attacker.staggerTicks = parry.stagger;
        enter(attack.attacker, 'stagger');
      }
    }
    // Overlapping hits still cost HP/SP, but cannot restart or downgrade a stronger pose.
    if (this.hp && (!previous || reaction.priority > previous.priority)) {
      this.dir = incoming;
      this.facing = Math.sign(incoming.x) || this.facing;
      enter(this, state);
    }
    events.push({
      type: reaction.type, kind: attack.kind, targetId: this.id, amount, cost,
      x: this.x, y: this.y, facing: this.facing, dir: this.dir, defeated: !this.hp,
    });
  }

  // Only active attack volumes can confirm a dodge. A roll can leave the
  // volume before it lands, so also check where the roll began.
  resolveAttack(attack, events) {
    if (!this.hp) return false;
    const eclipse = attack.source === 'eclipse';
    const touches = point => {
      const distance = Math.hypot(point.x - attack.x, point.y - attack.y);
      return eclipse ? distance <= attack.radius : distance < attack.radius;
    };
    const eligible = attack.kind === 'normal' || attack.kind === 'unparryable';
    const perfect = this.evading && this.age < dodge.perfect && eligible && !this.rollRewarded;
    if (!touches(this) && !(perfect && this.rollOrigin && touches(this.rollOrigin))) return false;
    if (attack.attacker?.weakenedTicks) {
      attack = { ...attack, damage: attack.attacker.attackDamage(attack.damage) };
    }
    if (perfect) {
      this.rollRewarded = true;
      this.invincibleTicks = dodge.invincibility;
      events.push({ type: outcomes.PERFECT_DODGE, targetId: this.id, kind: attack.kind, x: this.x, y: this.y });
    } else if (!this.invincibleTicks && eligible && this.guarding) {
      this.defend(attack, events);
    } else {
      const damaged = this.hit(attack.damage, attack.dir, attack.push, events, attack.source);
      if (damaged && attack.damage > 0 && eclipse && this.hp) {
        const { weakened } = skills.eclipse;
        this.weakenedTicks = this.playerId != null ? weakened.pvp : weakened.pve;
        events.push({ type: 'weakened', targetId: this.id });
      }
      if (damaged && attack.damage > 0 && attack.launch && this.state === 'hurt') {
        this.launchDuration = this.playerId != null ? attack.launch.pvp : attack.launch.pve;
        enter(this, 'launched');
      }
      if (damaged && attack.damage > 0 && attack.stagger && this.hp && this.state !== 'guard_break') {
        this.staggerTicks = Math.max(this.staggerTicks, attack.stagger);
        enter(this, 'stagger');
      }
    }
    return true;
  }

  damage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    if (!this.hp) {
      this.counterTicks = this.staggerTicks = this.weakenedTicks = this.resolveTicks = 0;
      enter(this, 'dead');
    }
  }

  hit(amount, dir, push, events, source, critical = false, type = outcomes.NORMAL_HIT) {
    if (!this.hp) return false;
    if (this.invincibleTicks) {
      if (!this.deflectCooldown) {
        this.deflectCooldown = ticks(.15);
        events.push({ type: outcomes.INVINCIBLE_HIT, targetId: this.id, x: this.x, y: this.y, dir, source });
      }
      return false;
    }
    if (this.evading) return false;
    const down = this.state === 'guard_break';
    this.damage(amount);
    if (!down) {
      this.push = push ? { dir, speed: push / 4 } : null;
      if (this.hp && !this.staggerTicks && this.state !== 'launched') enter(this, 'hurt');
    }
    events.push({
      type, targetId: this.id, x: this.x, y: this.y,
      defeated: !this.hp, amount, dir, source, critical,
    });
    return true;
  }
}

function advance(a) {
  a.age++;
  if (a.state === 'launched' && a.age >= a.launchDuration) enter(a, 'idle');
  if (a.invincibleTicks) a.invincibleTicks--;
  if (a.deflectCooldown) a.deflectCooldown--;
  if (a.counterTicks) a.counterTicks--;
  if (a.staggerTicks) a.staggerTicks--;
  if (a.weakenedTicks) a.weakenedTicks--;
  if (a.resolveTicks) a.resolveTicks--;
  if (a.push) {
    move(a, a.push.dir, a.push.speed);
    a.push.speed *= 0.75;
    if (a.push.speed < 0.15) a.push = null;
  }
}

function createHero(character = {}) {
  const {
    playerId = 'local-player', classId = 'vanguard', name = 'Adventurer',
    level = 10, exp = 45, maxExp = 100, maxHp = 100, hp = maxHp,
    maxMp = 120, mp = maxMp, maxSp = 100, sp = maxSp, atk = 24, skillAssignments,
  } = character;
  if (classId !== 'vanguard' && classId !== 'swordsman') {
    throw new Error(`Unsupported character class: ${classId}`);
  }
  // Early snapshots used the class slug as the actor ID and its label as the name.
  const legacy = character.id === 'swordsman' || classId === 'swordsman';
  const oldId = character.id === 'swordsman' ? undefined : character.id;
  const characterId = character.characterId ?? oldId ?? 'local-character';
  return Object.assign(new Combatant(characterId, 350, 430, maxHp, 1), {
    playerId, characterId, classId: 'vanguard', className: 'Vanguard',
    name: legacy && name === 'Swordsman' ? 'Adventurer' : name,
    level, exp, maxExp, hp, mp, maxMp, sp, maxSp, atk, skillAssignments,
  });
}

export class Duel {
  get objects() { return objects; }

  constructor(character) {
    this.hero = createHero(character);
    this.opened = false;
    this.slime = new Combatant('slime', 778, 430, 120, -1);
    this.wave = null;
    this.burst = null;
    this.nextLeap = 'normal';
    this.spinCd = 0;
    this.rushCd = 0;
    this.fangCd = 0;
    this.eclipseCd = 0;
    this.resolveCd = 0;
    this.thousandfoldCd = 0;
    this.drops = [];
    this.seeds = 0;
    this.dodgeCd = this.waveCd = this.chain = this.combo = this.buffer = 0;
    this.tick = 0;
  }

  snapshot() {
    const h = this.hero;
    return {
      hero: { ...h }, slime: this.slime && { ...this.slime }, drops: this.drops.slice(), opened: this.opened,
      interact: h.hp ? nearest(h, this.objects, 116) : null,
      loot: h.hp ? nearest(h, this.drops, 90) : null,
      cooldowns: { skill: this.waveCd, rush: this.rushCd, fang: this.fangCd, eclipse: this.eclipseCd,
        resolve: this.resolveCd, thousandfold: this.thousandfoldCd, spin: this.spinCd, dodge: this.dodgeCd },
      charge: h.state === 'charge' ? Math.min(1, h.age / CHARGE_TICKS) : null,
      combo: this.combo,
    };
  }

  interact(target, events) {
    const h = this.hero;
    const item = nearest(h, this.objects, 116, target);
    let message;
    if (!item) message = 'Move closer to interact';
    else if (item.dialogue) {
      events.push({ type: 'notice', speaker: item.id, message: `${item.name}: ${item.dialogue}` });
      return;
    }
    else if (item.destination) return events.push({ type: 'exit', destination: item.destination });
    else if (item.id === 'ranger') message = 'Linn: The green shrine restores your strength.';
    else if (item.id === 'arch') message = 'The path beyond Bellwood is sealed.';
    else if (item.id === 'chest') {
      message = this.opened ? 'The chest is empty.' : 'Chest opened. A Forest Seed!';
      if (!this.opened) this.drops.push({ x: item.x + (item.dropX ?? -42), y: item.y + (item.dropY ?? 16) });
      this.opened = true;
    } else if (item.id === 'shrine') {
      const restored = h.maxHp - h.hp;
      h.hp = h.maxHp;
      h.mp = h.maxMp;
      h.sp = h.maxSp;
      if (restored) events.push({ type: 'heal', amount: restored });
      message = 'Blessing of Bellwood: resources restored';
    }
    events.push({ type: 'notice', message });
  }

  spend(key, events) {
    const { resource, cost } = skills[key];
    if (this.hero[resource] < cost) {
      events.push({ type: 'notice', message: `Not enough ${resource.toUpperCase()}` });
      return false;
    }
    this.hero[resource] -= cost;
    events.push({ type: 'spend', resource, amount: cost });
    return true;
  }

  step(command) {
    const events = [];
    this.tick++;
    advance(this.hero);
    if (this.slime) advance(this.slime);
    this.dodgeCd = Math.max(0, this.dodgeCd - 1);
    this.waveCd = Math.max(0, this.waveCd - 1);
    this.rushCd = Math.max(0, this.rushCd - 1);
    this.fangCd = Math.max(0, this.fangCd - 1);
    this.eclipseCd = Math.max(0, this.eclipseCd - 1);
    this.resolveCd = Math.max(0, this.resolveCd - 1);
    this.thousandfoldCd = Math.max(0, this.thousandfoldCd - 1);
    this.spinCd = Math.max(0, this.spinCd - 1);
    if (this.chain > 0) this.chain--;
    if (!this.chain) this.combo = 0;
    const { hero, slime } = this;
    if (hero.resolveTicks === skills.resolve.duration - skills.resolve.crest) events.push({ type: 'resolveCrest' });
    if (hero.hp) {
      if (this.tick % 30 === 0) hero.mp = Math.min(hero.maxMp, hero.mp + 1);
      if (this.tick % 15 === 0) hero.sp = Math.min(hero.maxSp, hero.sp + 1);
      if (command.interact && hero.state !== 'guard_break' && hero.state !== 'launched') this.interact(command.interact, events);
    }
    if (command.loot && hero.hp && hero.state !== 'guard_break' && hero.state !== 'launched') {
      const drop = nearest(hero, this.drops, 90);
      if (drop) {
        this.drops.splice(this.drops.indexOf(drop), 1);
        this.seeds++;
        events.push({ type: 'pickup' });
      }
    }
    const alive = slime?.hp > 0;
    this.control(command, events);
    if (this.wave) {
      const w = this.wave;
      w.x += w.dir.x * 11;
      w.y += w.dir.y * 11;
      if (slime && Math.hypot(w.x - slime.x, w.y - slime.y) < 52 &&
          slime.hit(hero.attackDamage(skills.skill.damage), w.dir, 50, events, 'wave')) this.wave = null;
      else if (++w.age > 68) this.wave = null;
    }
    if (slime) this.enemy(events);
    if (this.burst && --this.burst.remaining === 0) {
      const { x, y, radius } = this.burst;
      this.burst = null;
      events.push({ type: 'burst', x, y, radius });
      hero.resolveAttack({
        kind: 'area', attacker: slime, source: 'slime', x, y, radius, damage: 12, push: 24,
        dir: direction(hero.x - x, hero.y - y),
      }, events);
    }
    if (!hero.hp && slime?.state === 'windup') enter(slime, 'idle');
    if (alive && !slime.hp) {
      this.drops.push({ x: slime.x, y: slime.y });
      hero.exp += 10;
      if (hero.exp >= hero.maxExp) {
        hero.level++;
        hero.exp -= hero.maxExp;
      }
    }
    return events;
  }

  dash(travel, clearance) {
    const { hero: h, slime: target } = this;
    const { age, dir } = h;
    if (age === 0 || age >= travel.length) return;
    let step = travel[age] - travel[age - 1];
    // Shorten the step, never steer, when a close target is in the dash path.
    if (clearance && target?.hp) {
      const dx = target.x - h.x, dy = target.y - h.y;
      const forward = dx * dir.x + dy * dir.y;
      if (forward >= 0 && Math.abs(dx * dir.y - dy * dir.x) < 48) {
        step = Math.min(step, Math.max(0, forward - clearance));
      }
    }
    if (!step) return;
    // Fast frames can now cross a whole 16 px terrain cell.
    const steps = this.terrain ? Math.ceil(step / 16) : 1;
    for (let i = 0; i < steps; i++) move(h, dir, step / steps, this.terrain);
  }

  bladeRush(events) {
    const { hero: h, slime: target } = this;
    const { travel, hits } = skills.rush;
    this.dash(travel, 40);
    const cut = hits.findIndex(hit => hit.frame === h.age);
    if (cut < 0) return;
    events.push({ type: 'rushCut', cut });
    const { percent, push } = hits[cut];
    target?.resolveAttack({
      kind: 'normal', attacker: h, source: `rush${cut + 1}`, dir: h.dir,
      x: h.x + h.dir.x * 55, y: h.y + h.dir.y * 55, radius: 98,
      damage: Math.round(h.atk * percent / 100), push,
    }, events);
  }

  thousandfoldEdge(events) {
    const { hero: h, slime: target } = this;
    const { travel, hits, percent, stagger } = skills.thousandfold;
    this.dash(travel, 54);
    const cut = hits.indexOf(h.age);
    if (cut < 0) return;
    const final = cut === hits.length - 1;
    events.push({ type: 'edgeCut', cut, final });
    target?.resolveAttack({
      kind: 'normal', attacker: h, source: 'thousandfold', dir: h.dir,
      x: h.x + h.dir.x * 67, y: h.y + h.dir.y * 67, radius: 87,
      damage: Math.round(h.atk * percent / 100), push: final ? 27 : 6, stagger: final ? stagger : 0,
    }, events);
  }

  risingFang(events) {
    const { hero: h, slime: target } = this;
    const { travel, tackle, hit, land, percent, launch } = skills.fang;
    const { age, dir } = h;
    this.dash(travel, age <= tackle ? 60 : 0);
    if (age === tackle && target?.hp && !target.evading && !target.invincibleTicks &&
        !target.guarding && target.state !== 'launched' && target.state !== 'guard_break' &&
        Math.hypot(target.x - h.x - dir.x * 42, target.y - h.y - dir.y * 42) < 46) {
      target.push = { dir, speed: 13, tackle: true };
      events.push({ type: 'tackle', x: h.x + dir.x * 42, y: h.y + dir.y * 42 });
    }
    if (age === hit) {
      events.push({ type: 'fangSlash' });
      target?.resolveAttack({
        kind: 'normal', attacker: h, source: 'fang', dir, launch,
        x: h.x + dir.x * 65, y: h.y + dir.y * 65, radius: 88,
        damage: Math.round(h.atk * percent / 100), push: 32,
      }, events);
    }
    if (age === land) events.push({ type: 'fangLand' });
  }

  control(cmd, events) {
    const h = this.hero, s = this.slime;
    if (!h.hp || h.staggerTicks || h.state === 'launched') return;
    h.guardTicks = cmd.guard ? h.guardTicks + 1 : 0;
    const moving = cmd.move.x || cmd.move.y;
    const speed = cmd.walk ? 2 : RUN_SPEED;
    if (h.state === 'guard_break' && h.age < guardBreak.duration) {
      const n = guardBreak.recoilTicks;
      if (h.age <= n) {
        const step = guardBreak.distance * (2 * (n - h.age) + 1) / (n * n);
        move(h, h.breakDir, step, this.terrain);
      }
      this.buffer = this.chain = this.combo = 0;
      return;
    }
    const reaction = guardReactions[h.state];
    if (reaction && h.age < reaction.duration && !(cmd.attack && h.counterTicks && s)) return;
    if (cmd.attack) this.buffer = 12;
    else if (this.buffer) this.buffer--;

    if (cmd.dodge && !this.dodgeCd && h.state !== 'hurt' && this.spend('dodge', events)) {
      h.dir = moving ? cmd.move : cmd.aim;
      h.facing = Math.sign(h.dir.x) || h.facing;
      this.dodgeCd = dodge.cooldown;
      h.rollOrigin = { x: h.x, y: h.y };
      h.rollRewarded = h.invincibleTicks > 0;
      this.buffer = this.chain = this.combo = 0;
      enter(h, 'roll');
      events.push({ type: 'roll' });
    }
    if (h.state === 'roll' && h.age < dodge.duration) {
      move(h, h.dir, 14 - 11.7 * h.age / dodge.duration, this.terrain);
      return;
    }
    if (h.state === 'hurt' && h.age < 13) return;
    if (h.state === 'resolve' && h.age < skills.resolve.salute && !cmd.guard &&
        (h.age < skills.resolve.crest || !(moving || this.buffer || cmd.skill || cmd.rush || cmd.fang || cmd.eclipse || cmd.thousandfold))) return;
    if (h.state === 'thousandfold' && h.age < skills.thousandfold.duration) {
      this.thousandfoldEdge(events);
      return;
    }
    if (h.state === 'rush' && h.age < skills.rush.duration) {
      this.bladeRush(events);
      return;
    }
    if (h.state === 'fang' && h.age < skills.fang.duration) {
      this.risingFang(events);
      return;
    }
    if (h.state === 'eclipse' && h.age < skills.eclipse.duration) {
      const { sweep, hit, radius, percent } = skills.eclipse;
      if (h.age === sweep) events.push({ type: 'eclipseSweep' });
      if (h.age === hit && s) {
        s.resolveAttack({
          kind: 'normal', attacker: h, source: 'eclipse', x: h.x, y: h.y, radius,
          dir: direction(s.x - h.x, s.y - h.y), damage: Math.round(h.atk * percent / 100), push: 0,
        }, events);
      }
      return;
    }
    if (cmd.attack && h.counterTicks && s) {
      h.counterTicks = 0;
      this.buffer = this.chain = this.combo = 0;
      h.dir = direction(s.x - h.x, s.y - h.y);
      if (!h.dir.x && !h.dir.y) h.dir = cmd.aim;
      h.facing = Math.sign(h.dir.x) || h.facing;
      h.windup = counter.windup;
      enter(h, 'counter');
      return;
    }
    if (h.state === 'strike' || h.state === 'heavy' || h.state === 'counter') {
      const charged = h.state === 'heavy';
      const riposte = h.state === 'counter';
      const swing = riposte ? counter : charged ? heavy : strikes[this.combo - 1];
      if (h.age <= swing.windup) move(h, h.dir, swing.step / swing.windup, this.terrain);
      if (h.age === swing.windup) {
        events.push({ type: riposte ? 'counter' : charged ? 'heavy' : 'slash', combo: this.combo, dir: h.dir });
        if (s) {
          const dx = s.x - h.x, dy = s.y - h.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 153 && (dist < 39 || dx * h.dir.x + dy * h.dir.y > 0.25 * dist)) {
            if (charged) s.hit(h.attackDamage(h.full ? heavy.critical : heavy.damage), h.dir, h.full ? 108 : 65, events, 'heavy', h.full);
            else {
              const damage = riposte ? counterDamage(h.resolveTicks) : swing.damage;
              s.hit(h.attackDamage(damage), h.dir, swing.push, events, riposte ? 'counter' : `cut${this.combo}`);
            }
          }
        }
      }
      if (h.age < swing.duration) return;
    }
    if (h.state === 'spin') {
      const cut = skills.spin.hits.indexOf(h.age);
      if (cut >= 0) {
        const angle = cut * Math.PI / 2;
        events.push({ type: 'spinCut', dir: { x: Math.cos(angle), y: Math.sin(angle) } });
        if (s && Math.hypot(s.x - h.x, s.y - h.y) <= 150) {
          s.hit(h.attackDamage(skills.spin.damage), direction(s.x - h.x, s.y - h.y), cut === skills.spin.hits.length - 1 ? 38 : 2, events, 'spin');
        }
      }
      if (h.age < 42) return;
    }
    if (h.state === 'cast') {
      if (h.age === 12) {
        this.wave = { x: h.x, y: h.y, dir: h.dir, age: 0 };
        events.push({ type: 'wave' });
      }
      if (h.age < 30) return;
    }
    h.dir = cmd.aim;
    h.facing = Math.sign(h.dir.x) || h.facing;
    if (cmd.resolve && !this.resolveCd && this.spend('resolve', events)) {
      this.resolveCd = skills.resolve.cooldown;
      h.resolveTicks = skills.resolve.duration;
      this.buffer = this.chain = this.combo = 0;
      if (!cmd.guard) {
        enter(h, 'resolve');
        return;
      }
    }
    if (cmd.guard) {
      this.buffer = this.chain = this.combo = 0;
      if (h.state !== 'guard') enter(h, 'guard');
      if (moving) move(h, cmd.move, speed * .5, this.terrain);
      return;
    }
    if (h.state === 'charge' && cmd.cancel) {
      enter(h, 'idle');
      return;
    }
    const technique = ['rush', 'fang', 'eclipse', 'thousandfold'].find(id => cmd[id] && !this[`${id}Cd`]);
    if (cmd.skill && !this.waveCd && this.spend('skill', events)) {
      this.waveCd = WAVE_CD;
      this.buffer = this.chain = this.combo = 0;
      enter(h, 'cast');
      events.push({ type: 'cast' });
    } else if (technique && this.spend(technique, events)) {
      this[`${technique}Cd`] = skills[technique].cooldown;
      this.buffer = this.chain = this.combo = 0;
      h.dir = direction(h.dir.x, h.dir.y);
      if (!h.dir.x && !h.dir.y) h.dir = { x: h.facing, y: 0 };
      enter(h, technique);
    } else if (cmd.spin && !this.spinCd && this.spend('spin', events)) {
      this.spinCd = skills.spin.cooldown;
      this.buffer = this.chain = this.combo = 0;
      enter(h, 'spin');
    } else if (h.state === 'charge') {
      if (!cmd.held) {
        h.full = h.age >= CHARGE_TICKS;
        h.windup = heavy.windup;
        enter(h, 'heavy');
      } else if (h.age === CHARGE_TICKS) events.push({ type: 'ready' });
    } else if (this.buffer) {
      this.combo = this.combo % 3 + 1;
      this.chain = strikes[this.combo - 1].duration + 23;
      this.buffer = 0;
      h.windup = strikes[this.combo - 1].windup;
      enter(h, 'strike');
    } else if (h.state === 'strike' && cmd.held && !cmd.cancel) {
      this.chain = this.combo = 0;
      enter(h, 'charge');
    } else {
      const next = moving ? (cmd.walk ? 'walk' : 'run') : 'idle';
      if (h.state !== next) enter(h, next);
      if (moving) {
        h.dir = cmd.move;
        h.facing = Math.sign(cmd.move.x) || h.facing;
        move(h, cmd.move, speed, this.terrain);
      }
    }
  }

  enemy(events) {
    const s = this.slime, h = this.hero;
    if (!s.hp) {
      if (s.age >= 105 && h.hp) {
        this.slime = new Combatant('slime', h.x < 576 ? 830 : 320, 430, s.maxHp, 1);
      }
      return;
    }
    if (!h.hp) return;
    if (s.staggerTicks || s.state === 'launched') return;
    if (s.state === 'hurt' && s.age < 16) return;
    if (s.state === 'windup') {
      if (s.age < SLIME_WINDUP) return;
      if (s.kind === 'unparryable') {
        this.burst = { ...s.target, radius: 95, remaining: 55, duration: 55 };
      }
      this.nextLeap = s.kind === 'normal' ? 'unparryable' : 'normal';
      enter(s, 'leap');
    }
    if (s.state === 'leap') {
      move(s, s.dir, 8);
      const resolved = h.resolveAttack({
        kind: s.kind ?? 'normal', attacker: s, source: 'slime', x: s.x, y: s.y, radius: 53,
        damage: 15, push: 41, dir: s.dir,
      }, events);
      if (!s.staggerTicks && (resolved || s.age >= 16)) enter(s, 'recover');
      return;
    }
    if (s.state === 'recover' && s.age < 45) return;
    const dir = direction(h.x - s.x, h.y - s.y);
    const dist = Math.hypot(h.x - s.x, h.y - s.y);
    s.facing = Math.sign(dir.x) || s.facing;
    if (dist < 128) {
      s.target = { x: h.x, y: h.y };
      s.kind = this.nextLeap;
      s.dir = dist ? dir : { x: s.facing, y: 0 };
      enter(s, 'windup');
    } else if (dist < 380 || s.hp < s.maxHp || s.state === 'chase') {
      if (s.state !== 'chase') enter(s, 'chase');
      move(s, dir, 1.6);
    } else if (s.state !== 'idle') enter(s, 'idle');
  }
}
