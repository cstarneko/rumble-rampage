import test from 'node:test';
import assert from 'node:assert/strict';
import { Duel, direction } from './combat.js';
import { demo, defenseDemo, parryDemo, guardDemo } from './input.js';
import { World, places, worldHour } from './world.js';
import { Gait, guardPose } from './gait.js';
import { resolveEffect } from './effects.js';
import { castArt, castFrame } from './cast.js';

const idle = { move: direction(0, 0), aim: direction(1, 0) };

test('legacy characters keep their identity and progression independently of the Vanguard class', () => {
  const saved = {
    playerId: 'player-8', id: 'hero-12', name: 'Lark', classId: 'swordsman',
    level: 14, exp: 97, maxExp: 180, hp: 90, maxHp: 130, mp: 12, sp: 0, skillAssignments: ['skill'],
  };
  const world = new World(saved);
  world.enter('forest', 350, 430);
  const { hero } = world.snapshot();
  assert.equal(hero.classId, 'vanguard');
  assert.equal(hero.characterId, saved.id);
  for (const key of Object.keys(saved).filter(key => key !== 'classId')) assert.deepEqual(hero[key], saved[key]);
  assert.equal(saved.classId, 'swordsman');
  const second = new World({ id: 'swordsman', name: 'Swordsman' }).hero;
  assert.equal(second.classId, hero.classId);
  assert.notEqual(second.id, hero.id);
  assert.notEqual(second.id, 'swordsman');
  assert.notEqual(second.name, 'Swordsman');
  assert.throws(() => new World({ classId: 'unknown' }), /Unsupported character class/);
});

test('each facing cycles through both sets of planted and passing poses every 72 pixels', () => {
  const directions = [[0,-1], [1,-1], [1,0], [1,1], [0,1], [-1,1], [-1,0], [-1,-1]];
  for (const [row, [x, y]] of directions.entries()) {
    const gait = new Gait();
    const move = direction(x, y);
    const step = () => gait.advance('walk', move.x * 2, move.y * 2);
    for (let i = 0; i < 9; i++) step();
    const start = gait.frame;
    const frames = new Set(), contacts = [];
    for (let tick = 1; tick <= 36; tick++) {
      if (step()) contacts.push(tick);
      frames.add(gait.frame - row * 49);
    }
    assert.equal(gait.frame, start);
    assert.deepEqual(contacts, [18, 36]);
    assert.deepEqual([...frames].sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i));
  }
});

test('running covers 144 pixels in two steps with distinct frames for each direction', () => {
  for (let row = 0; row < 8; row++) {
    const gait = new Gait();
    const move = direction(Math.round(Math.sin(row * Math.PI / 4)), -Math.round(Math.cos(row * Math.PI / 4)));
    const step = () => gait.advance('run', move.x * 4.5, move.y * 4.5);
    for (let i = 0; i < 12; i++) step();
    const contacts = [];
    for (let tick = 1; tick <= 32; tick++) {
      if (step()) contacts.push(tick);
      assert.equal(gait.atlas.texture, 'run');
      assert.equal(gait.frame, row * 32 + (16 + tick) % 32);
    }
    assert.deepEqual(contacts, [16, 32]);
  }
});

test('speed changes keep stride phase, walls stop footsteps and attacks interrupt settling', () => {
  const gait = new Gait();
  for (let i = 0; i < 8; i++) gait.advance('walk', 2, 0);
  assert.equal(gait.advance('run', 4.5, 0), true);
  assert.equal(gait.frame, 2 * 32 + 16);
  assert.equal(gait.advance('walk', 2, 0), false);
  assert.equal(gait.frame, 2 * 49 + 19);
  assert.equal(gait.advance('run', 4.5, 0), false);
  for (let i = 0; i < 40; i++) assert.equal(gait.advance('run', 0, 0), false);
  assert.equal(gait.atlas.texture, 'walk');
  assert.equal(gait.frame, 2 * 49 + 48);
  gait.advance('walk', 0, -2);
  gait.advance('idle', 0, 0);
  assert.notEqual(gait.frame, null);
  gait.advance('strike', 12, 0);
  assert.equal(gait.frame, null);
});

function walkTo(world, x, y) {
  for (let i = 0; i < 400; i++) {
    const dx = x - world.hero.x, dy = y - world.hero.y;
    if (Math.hypot(dx, dy) < 4) return;
    const events = world.step({ ...idle, move: direction(dx, dy) });
    if (events.some(e => e.type === 'travel')) return;
  }
  assert.fail(`Blocked at ${world.hero.x}, ${world.hero.y} en route to ${x}, ${y}`);
}

test('the east road and west trail preserve the character, discover Bellwood and isolate combat', () => {
  const world = new World();
  const hero = world.hero;
  hero.hp = 71;
  assert.deepEqual(world.snapshot().discovered, ['village']);
  assert.equal(world.step({ ...idle, interact: 'to-forest' })[0].message, 'Move closer to interact');
  for (const [x, y] of [[1430, 1648], [1540, 1530], [1568, 1456], [2440, 1456]]) walkTo(world, x, y);
  world.step({ ...idle, dodge: true, move: direction(1, 0) });
  walkTo(world, 2510, 1456);
  assert.equal(world.zone, 'forest');
  assert.deepEqual([hero.x, hero.y], [350, 430]);
  assert.ok(world.dodgeCd > 0 && hero.sp < hero.maxSp);
  assert.equal(world.slime.hp, 120);
  walkTo(world, 250, 430);
  assert.equal(world.zone, 'village');
  assert.ok(world.terrain(hero.x, hero.y));
  assert.equal(world.hero, hero);
  assert.equal(hero.hp, 71);
  assert.equal(world.slime, null);
  assert.deepEqual(world.snapshot().discovered, ['village', 'forest']);
});

test('the fountain stops rolls, but the garden path reaches a persistent, lootable chest', () => {
  const world = new World(undefined, 7);
  world.step({ ...idle, dodge: true, move: direction(1, 0) });
  for (let i = 0; i < 30; i++) world.step(idle);
  assert.ok(world.hero.x > 1008 && world.hero.x < 1088);
  for (const [x, y] of [[1008, 1120], [1008, 920], [884, 875], [763, 773], [560, 677], [459, 656], [336, 544], [320, 496]]) {
    walkTo(world, x, y);
  }
  assert.equal(world.snapshot().interact.id, 'chest');
  world.step({ ...idle, interact: true });
  world.step({ ...idle, loot: true });
  assert.equal(world.seeds, 1);
  world.enter('forest', 350, 430);
  assert.equal(world.opened, false);
  world.enter('village', 320, 496);
  world.step({ ...idle, interact: 'chest', loot: true });
  assert.equal(world.seeds, 1);
  assert.equal(world.drops.length, 0);
});

test('villagers respond in range and the inn returns to Market Lane without rediscovering the village', () => {
  const world = new World();
  for (const [x, y] of [[1104, 1648], [987, 1532], [987, 1360], [1200, 1360]]) walkTo(world, x, y);
  assert.match(world.step({ ...idle, interact: 'elder' })[0].message, /^Oren:/);
  for (const [x, y] of [[987, 1360], [987, 1532], [1104, 1648], [1232, 1648],
    [1280, 1712], [1072, 1950], [1072, 2368], [1280, 2368], [1280, 2512]]) walkTo(world, x, y);
  assert.equal(world.zone, 'inn');
  walkTo(world, 768, 468);
  assert.match(world.step({ ...idle, interact: true })[0].message, /^Mira:/);
  walkTo(world, 768, 917);
  assert.equal(world.zone, 'village');
  assert.deepEqual(world.snapshot().discovered, ['village']);
  assert.deepEqual([world.hero.x, world.hero.y], [1280, 2368]);
  assert.ok(world.terrain(world.hero.x, world.hero.y));
});

test('all plaza arrivals and services share one connected street network without solid NPCs', () => {
  const { terrain, spawns } = places.village;
  const seen = new Set();
  const queue = [new World().hero];
  for (const { x, y } of queue) {
    const key = `${x},${y}`;
    if (seen.has(key) || !terrain(x, y)) continue;
    seen.add(key);
    queue.push({ x: x - 32, y }, { x: x + 32, y }, { x, y: y - 32 }, { x, y: y + 32 });
  }
  const arrivals = new Set();
  for (let slot = 1; slot <= 8; slot++) {
    const { hero } = new World(undefined, slot);
    const key = `${hero.x},${hero.y}`;
    assert.ok(seen.has(key));
    arrivals.add(key);
  }
  assert.equal(arrivals.size, spawns.length);
  assert.throws(() => new World(undefined, 9), RangeError);
  const services = new World().objects.filter(o => o.service);
  assert.equal(services.length, 11);
  for (const o of services) assert.ok(seen.has(`${o.x},${o.y}`), o.role);
});

test('the guild counter blocks both targeted interaction and the G prompt through its corner', () => {
  const world = new World();
  world.enter('village', 400, 1392);
  assert.equal(world.snapshot().interact, undefined);
  assert.equal(world.step({ ...idle, interact: 'guild' })[0].message, 'Move closer to interact');
  walkTo(world, 496, 1392);
  assert.equal(world.snapshot().interact.id, 'guild');
  assert.match(world.step({ ...idle, interact: true })[0].message, /^Nell:/);
});

test('the ten facility specialists stay reachable from their stations and return after excursions', () => {
  const world = new World();
  const actors = world.objects.filter(o => o.service && o.service !== 'plaza');
  assert.equal(actors.length, 10);
  const stations = new Map(actors.map(o => [o.id, { x: o.x, y: o.y, away: false, returned: false, leisure: false }]));
  for (let t = 0; t < 60 * 45; t++) {
    world.step(idle);
    for (const { id, x, y, motion } of world.snapshot().npcs) {
      const home = stations.get(id);
      if (!home) continue;
      const actor = actors.find(o => o.id === id);
      assert.ok(world.terrain(x, y) && actor.inSight(home, actor), id);
      const distance = Math.hypot(x - home.x, y - home.y);
      assert.ok(distance <= actor.range, id);
      if (distance > 24) home.away = true;
      if (home.away && distance === 0) home.returned = true;
      if (motion.activity) home.leisure = true;
      const sheet = castArt[actor.service];
      assert.ok(sheet.cells[sheet.order[castFrame(actor.service, motion)]], id);
    }
  }
  for (const [id, home] of stations) assert.ok(home.returned && home.leisure, id);
});

test('the plaza guide stays accessible while the guard and three passersby explore connected streets', () => {
  const world = new World();
  const walkers = world.objects.filter(o => o.ambient || o.id === 'guard' || o.id === 'elder');
  const routes = new Map(walkers.map(o => [o.id, { x: o.x, y: o.y, farthest: 0, headings: new Set() }]));
  assert.equal(walkers.length, 5);
  for (let i = 0; i < 60 * 60; i++) {
    world.step(idle);
    for (const { id, motion } of world.snapshot().npcs) {
      const start = routes.get(id);
      if (!start) continue;
      const actor = walkers.find(o => o.id === id);
      const distance = Math.hypot(actor.x - start.x, actor.y - start.y);
      assert.ok(world.terrain(actor.x, actor.y), actor.name);
      if (id === 'elder') assert.ok(distance <= actor.range && actor.inSight(start, actor));
      start.farthest = Math.max(start.farthest, distance);
      const key = actor.service ?? id, sheet = castArt[key];
      const frame = castFrame(key, motion);
      const [, , , height, , top] = sheet.cells[sheet.order[frame]];
      assert.equal(top + height, 152, `${actor.name} frame ${frame}`);
      if (motion.weight > .5) start.headings.add(motion.pose);
    }
  }
  for (const [id, route] of routes) {
    assert.ok(route.farthest > (id === 'elder' ? 48 : 300), id);
    assert.ok(route.headings.size >= 2, id);
  }
});

test('passersby cannot intercept a conversation with the patrolling guard', () => {
  const world = new World();
  const guard = world.objects.find(o => o.id === 'guard');
  const walker = world.objects.find(o => o.ambient);
  for (let i = 0; i < 250; i++) world.step(idle);
  world.enter('village', guard.x, guard.y);
  Object.assign(walker, { x: guard.x, y: guard.y });
  assert.equal(world.snapshot().interact.id, 'guard');
  assert.equal(world.step({ ...idle, interact: true })[0].message, `Corin: ${guard.dialogue}`);
  assert.equal(world.snapshot().conversation.facility, 'Village Guard');
  const { x, y } = guard;
  for (let i = 0; i < 100; i++) world.step(idle);
  assert.deepEqual([guard.x, guard.y], [x, y]);
  world.step({ ...idle, dismiss: true });
  for (let i = 0; i < 150; i++) world.step(idle);
  assert.notDeepEqual([guard.x, guard.y], [x, y]);
});

test('a moving receptionist plants her feet, greets the player and resumes the interrupted walk', () => {
  const world = new World();
  const guild = () => world.snapshot().npcs.find(n => n.id === 'guild');
  for (let t = 0; t < 300 && guild().motion.weight < 1; t++) world.step(idle);
  const moving = guild();
  assert.ok(moving.walking);
  world.enter('village', moving.x, moving.y);
  assert.equal(world.snapshot().interact.id, 'guild');
  assert.match(world.step({ ...idle, interact: true })[0].message, /^Nell:/);
  assert.ok(guild().motion.weight > 0 && guild().motion.weight < moving.motion.weight);
  const transitions = new Set();
  let greeted = false;
  for (let t = 0; t < 160; t++) {
    world.step(idle);
    const { x, y, motion } = guild();
    assert.deepEqual([x, y, motion.elapsed], [moving.x, moving.y, moving.motion.elapsed]);
    if (motion.turn) transitions.add(motion.progress);
    if (Math.abs(motion.pose) === 4 && motion.gesture > 0) greeted = true;
  }
  assert.ok(greeted && transitions.size > 5);
  assert.equal(world.snapshot().conversation.id, 'guild');
  world.step({ ...idle, dismiss: true });
  assert.ok(!world.snapshot().conversation);
  for (let t = 0; t < 55; t++) world.step(idle);
  assert.ok(guild().motion.distance > moving.motion.distance);
});

test('leaving a resident mid-break closes their dialogue without restarting their activity', () => {
  const world = new World();
  const arena = () => world.snapshot().npcs.find(n => n.id === 'arena');
  for (let t = 0; t < 600 && !(arena().motion.activity && arena().motion.elapsed > 1); t++) world.step(idle);
  const { x, y, motion } = arena();
  assert.ok(motion.activity);
  const { x: plazaX, y: plazaY } = world.hero;
  world.enter('village', x, y);
  world.step({ ...idle, interact: 'arena' });
  for (let t = 0; t < 100; t++) world.step(idle);
  assert.equal(world.snapshot().conversation.id, 'arena');
  assert.equal(arena().motion.prop, 0);
  Object.assign(world.hero, { x: plazaX, y: plazaY });
  for (let t = 0; t < 120; t++) world.step(idle);
  assert.ok(!world.snapshot().conversation);
  assert.equal(arena().motion.activity, motion.activity);
  assert.ok(arena().motion.elapsed > motion.elapsed);
});

test('shared time wraps independently of the local simulation or day length', () => {
  assert.equal(worldHour(15 * 60 * 1000), 12);
  assert.equal(worldHour(30 * 60 * 1000), 0);
  assert.equal(worldHour(3750, 3000), 6);
});

test('all eight movement directions cover equal distance and walking is slower', () => {
  for (const x of [-1, 0, 1]) {
    for (const y of [-1, 0, 1]) {
      if (!x && !y) continue;
      const move = direction(x, y);
      const distances = [false, true].map(walk => {
        const duel = new Duel();
        const start = { ...duel.hero };
        for (let i = 0; i < 10; i++) duel.step({ ...idle, move, walk });
        const dx = duel.hero.x - start.x, dy = duel.hero.y - start.y;
        assert.deepEqual([Math.sign(dx), Math.sign(dy)], [x, y]);
        return Math.round(Math.hypot(dx, dy));
      });
      assert.deepEqual(distances, [54, 20]);
    }
  }
});

test('the demo connects all three cuts, rolls away, then lands a ranged kill', () => {
  const duel = new Duel();
  const hits = [];
  let release = 0;
  for (let t = 0; t < 340; t++) {
    for (const event of duel.step(demo(t))) {
      if (event.type === 'wave') {
        assert.ok(duel.slime.x - duel.hero.x > 153);
        release = t;
      }
      if (event.type === 'impact') {
        assert.equal(event.targetId, duel.slime.id);
        hits.push(event.amount);
        if (event.defeated) assert.ok(release && t > release);
      }
    }
  }
  assert.deepEqual(hits, [18, 24, 46, 36]);
  assert.equal(duel.slime.hp, 0);
});

test('dodge avoids a leap but cannot be repeated during cooldown', () => {
  const duel = new Duel();
  const leap = () => Object.assign(duel.slime, {
    state: 'leap', age: 0, x: duel.hero.x + 10, dir: direction(-1, 0),
  });
  leap();
  duel.step({ ...idle, dodge: true });
  assert.equal(duel.hero.hp, 100);
  advance(duel, 44);
  leap();
  const events = duel.step({ ...idle, dodge: true });
  assert.deepEqual(events.map(e => e.type), ['deflect']);
  assert.equal(duel.hero.hp, 100);
  assert.equal(duel.hero.invincibleTicks, 75);
});

test('a swing cannot hit behind the hero and a late follow-up restarts the combo', () => {
  const duel = new Duel();
  duel.slime.x = duel.hero.x - 90;
  duel.step({ ...idle, attack: true });
  for (let i = 0; i < 60; i++) duel.step(idle);
  assert.equal(duel.slime.hp, duel.slime.maxHp);
  assert.equal(duel.hero.state, 'idle');
  duel.step({ ...idle, attack: true });
  assert.equal(duel.combo, 1);
});

function holdAttack(duel, ticks) {
  const events = [];
  for (let t = 0; t < ticks; t++) events.push(...duel.step({ ...idle, attack: t === 0, held: true }));
  return events;
}

test('holding keeps the opening cut, signals ready once and lands heavy audio on its hit frame', () => {
  const duel = new Duel();
  duel.slime.x = 430;
  const events = holdAttack(duel, 48);
  assert.deepEqual(events.map(e => e.type), ['slash', 'impact', 'ready']);
  assert.equal(events[1].source, 'cut1');
  assert.deepEqual(duel.step(idle), []);
  for (let t = 1; t < duel.hero.windup; t++) assert.deepEqual(duel.step(idle), []);
  const hit = duel.step(idle);
  assert.deepEqual(hit.map(e => e.type), ['heavy', 'impact']);
  assert.equal(hit[1].source, 'heavy');
  assert.equal(hit[1].amount, 76);
  assert.equal(hit[1].critical, true);
});

test('missing makes only swing cues and cancelling a held charge never releases it', () => {
  for (const cancel of [{ cancel: true }, { dodge: true }, null]) {
    const duel = new Duel();
    const events = holdAttack(duel, 35);
    events.push(...duel.step({ ...idle, ...cancel }));
    for (let t = 0; t < 35; t++) events.push(...duel.step(idle));
    const expected = cancel ? (cancel.dodge ? ['slash', 'spend', 'roll'] : ['slash']) : ['slash', 'heavy'];
    assert.deepEqual(events.map(e => e.type), expected);
  }
});

test('Whirlwind emits four spaced hits, rejects cooldown repeats and only chimes on collection', () => {
  const duel = new Duel();
  duel.slime.x = duel.hero.x + 45;
  duel.slime.hp = 56;
  const hits = [];
  for (let t = 0; t < 60; t++) {
    const events = duel.step({ ...idle, spin: true });
    if (events.some(e => e.type === 'spinCut')) {
      assert.equal(events[1].source, 'spin');
      hits.push(t);
    }
  }
  assert.deepEqual(hits, [4, 14, 24, 34]);
  assert.equal(duel.snapshot().hero.exp, 55);
  const loot = { ...idle, loot: true };
  duel.hero.x = 800;
  assert.deepEqual(duel.step(loot), []);
  duel.hero.x = 350;
  assert.deepEqual(duel.step(loot), [{ type: 'pickup' }]);
  assert.deepEqual(duel.step(loot), []);
  assert.equal(duel.seeds, 1);
});

test('Blade Rush locks the cast direction and hits on the three approved frames using character ATK', () => {
  const duel = new Duel({ atk: 30 });
  duel.slime.x = duel.hero.x + 250;
  const hits = [];
  const input = { ...idle, rush: true };
  assert.deepEqual(duel.step(input), [{ type: 'spend', resource: 'sp', amount: 25 }]);
  assert.equal(duel.snapshot().cooldowns.rush, 480);
  for (let frame = 1; frame < 60; frame++) {
    const events = duel.step({ ...input, aim: direction(-1, 0), move: direction(0, 1) });
    for (const e of events) {
      if (e.type === 'impact') hits.push([frame, duel.hero.x - 350, e.amount]);
    }
    if (frame === 13) assert.equal(duel.hero.x, 494);
  }
  assert.deepEqual(hits, [[10, 100, 15], [26, 184, 18], [36, 240, 27]]);
  assert.equal(duel.hero.y, 430);
  assert.equal(duel.slime.hp, 60);
  duel.step(input);
  assert.equal(duel.hero.state, 'idle');
  assert.equal(duel.snapshot().cooldowns.rush, 420);
});

test('both dashes cover their full diagonal distance without skipping blocked terrain cells', () => {
  for (const [key, distance] of [['rush', 240], ['fang', 168]]) {
    const world = new World(undefined, 8);
    world.step({ ...idle, [key]: true, aim: direction(-1, 0) });
    advance(world, 60);
    assert.ok(world.hero.x >= 1472 && world.hero.x < 1552);
    const duel = new Duel();
    duel.slime.x = 300;
    duel.step({ ...idle, [key]: true, aim: direction(1, 1) });
    advance(duel, 60);
    assert.equal(duel.slime.hp, 120);
    assert.ok(Math.abs(Math.hypot(duel.hero.x - 350, duel.hero.y - 430) - distance) < 1e-6);

    const wall = new World();
    const edge = wall.hero.x + 80;
    wall.terrain = x => x < edge || x >= edge + 16;
    wall.step({ ...idle, [key]: true });
    advance(wall, 60);
    assert.ok(wall.hero.x < edge);
  }
});

test('Blade Rush keeps close enemies in reach for both cross cuts', () => {
  const duel = new Duel();
  duel.slime.x = duel.hero.x + 100;
  duel.step({ ...idle, rush: true });
  advance(duel, 36);
  assert.equal(duel.slime.hp, 72);
  assert.ok(duel.hero.x < duel.slime.x);
});

test('a Perfect Parry on any Blade Rush cut stops travel and locks the attacker for 36 ticks', () => {
  for (const frame of [10, 26, 36]) {
    const duel = new Duel();
    duel.slime.x = 500;
    duel.step({ ...idle, rush: true });
    advance(duel, frame - 1);
    Object.assign(duel.slime, { state: 'guard', guardTicks: 1 });
    const events = duel.step(idle);
    assert.ok(events.some(e => e.type === 'perfectParry'));
    assert.equal(duel.hero.staggerTicks, 36);
    // Isolate stopped dash travel from the slime's next leap and knockback.
    Object.assign(duel.slime, { state: 'recover', age: 0 });
    const x = duel.hero.x;
    for (let i = 1; i < 36; i++) {
      const during = duel.step({ ...idle, dodge: true, attack: true });
      assert.ok(!during.some(e => e.type === 'rushCut' || e.type === 'spend'));
      assert.equal(duel.hero.state, 'stagger');
      assert.equal(duel.hero.x, x);
    }
    duel.step({ ...idle, dodge: true });
    assert.equal(duel.hero.state, 'roll');
  }
});

test('a block or Perfect Dodge mitigates the current cut without cancelling Blade Rush', () => {
  for (const [state, outcome, damage] of [['guard', 'block', 2], ['roll', 'perfectDodge', 0]]) {
    const duel = new Duel();
    duel.slime.x = 500;
    duel.step({ ...idle, rush: true });
    advance(duel, 9);
    Object.assign(duel.slime, { state, age: 0, guardTicks: 12, sp: 50 });
    const events = duel.step(idle);
    assert.ok(events.some(e => e.type === outcome));
    assert.equal(duel.slime.hp, 120 - damage);
    advance(duel, 15);
    assert.ok(duel.step(idle).some(e => e.type === 'rushCut'));
  }
});

test('Rising Fang shoulders first, hits once, and releases a monster exactly 30 ticks later', () => {
  const d = new Duel({ atk: 35 });
  d.slime.x = d.hero.x + 210;
  const use = { ...idle, fang: true };
  assert.deepEqual(d.step(use), [{ type: 'spend', resource: 'sp', amount: 20 }]);
  assert.equal(d.snapshot().cooldowns.fang, 600);
  const cues = [];
  for (let t = 1; t <= 60; t++) {
    for (const e of d.step({ ...use, aim: direction(-1, 0) })) cues.push([t, e.type, e.amount]);
    if (t < 20) assert.equal(d.slime.hp, 120);
    if (t === 11) assert.equal(d.hero.x, 474);
    if (t === 19) assert.ok(d.slime.x > 560);
    if (t === 20) assert.equal(d.hero.x, 484);
    assert.equal(d.slime.state === 'launched', t >= 20 && t < 50);
  }
  assert.deepEqual(cues, [[11, 'tackle', undefined], [20, 'fangSlash', undefined],
    [20, 'impact', 49], [42, 'fangLand', undefined]]);
  assert.equal(d.hero.x, 518);
  assert.equal(d.hero.state, 'idle');
  assert.equal(d.snapshot().cooldowns.fang, 540);
});

test('Rising Fang checks defense at the slash, not at the shoulder', () => {
  for (const [defense, outcome] of [
    [{ state: 'guard', guardTicks: 1 }, 'perfectParry'],
    [{ state: 'guard', guardTicks: 12, sp: 10 }, 'block'],
    [{ state: 'roll', age: 0 }, 'perfectDodge'],
    [{ invincibleTicks: 5 }, 'deflect'],
  ]) {
    const d = new Duel();
    d.slime.x = d.hero.x + 60;
    d.step({ ...idle, fang: true });
    advance(d, 19);
    Object.assign(d.slime, defense);
    const events = d.step(idle);
    assert.ok(events.some(e => e.type === outcome));
    assert.notEqual(d.slime.state, 'launched');
    assert.equal(d.hero.state === 'stagger', outcome === 'perfectParry');
    assert.equal(d.slime.hp, outcome === 'block' ? 113 : 120);
  }
});

test('Rising Fang misses, interrupts and lethal strikes cannot leave a launch behind', () => {
  const d = new Duel();
  d.step({ ...idle, fang: true });
  advance(d, 20);
  assert.equal(d.slime.hp, 120);
  assert.notEqual(d.slime.state, 'launched');
  for (const cancel of [true, false]) {
    const close = new Duel();
    close.slime.x = close.hero.x + 30;
    close.slime.hp = 1;
    close.step({ ...idle, fang: true });
    advance(close, 11);
    close.step({ ...idle, dodge: cancel });
    advance(close, 10);
    assert.equal(close.slime.hp, cancel ? 1 : 0);
    assert.notEqual(close.slime.state, 'launched');
    assert.equal(close.drops.length, cancel ? 0 : 1);
  }
});

test('Rising Fang uses the shorter 21-tick player launch and cannot refresh it in midair', () => {
  const attacker = new Duel();
  const defender = new Duel({ characterId: 'defender' });
  attacker.slime = defender.hero;
  defender.hero.x = 478;
  attacker.step({ ...idle, fang: true });
  advance(attacker, 20);
  const active = { ...idle, dodge: true, attack: true };
  for (let t = 1; t < 21; t++) {
    if (t === 10) {
      const other = new Duel();
      other.slime = defender.hero;
      other.hero.x = defender.hero.x - 100;
      other.hero.age = 20;
      other.risingFang([]);
    }
    defender.step(active);
    assert.equal(defender.hero.state, 'launched');
    assert.equal(defender.hero.age, t);
  }
  defender.step(active);
  assert.equal(defender.hero.state, 'roll');
});

test('Eclipse sweeps once on F10 in every direction, then completes the kneeling recovery', () => {
  for (const [dx, dy] of [[180, 0], [-180, 0], [0, -180], [0, 180], [180.01, 0], [125, 125], [128, 128]]) {
    const d = new Duel({ atk: 35 });
    d.hero.x = 550;
    const { x, y } = d.hero;
    // Keep a missed target from leaping into the recovery frames.
    Object.assign(d.slime, { state: 'recover', x: x + dx, y: y + dy });
    const inside = Math.hypot(dx, dy) <= 180;
    const cast = { ...idle, eclipse: true };
    assert.deepEqual(d.step(cast), [{ type: 'spend', resource: 'sp', amount: 15 }]);
    const hits = [];
    for (let frame = 1; frame <= 42; frame++) {
      const events = d.step(cast);
      if (events.some(e => e.type === 'impact')) hits.push(frame);
      assert.equal(d.hero.state, frame < 42 ? 'eclipse' : 'idle');
      if (frame === 10 && inside) {
        assert.equal(d.slime.state, 'hurt');
        assert.equal(d.slime.push, null);
        assert.deepEqual([d.slime.x, d.slime.y], [x + dx, y + dy]);
      }
    }
    assert.deepEqual(hits, inside ? [10] : []);
    assert.equal(d.slime.hp, inside ? 78 : 120);
    assert.equal(d.slime.weakenedTicks, inside ? 208 : 0);
    assert.deepEqual([d.hero.x, d.hero.y], [x, y]);
    assert.equal(d.snapshot().cooldowns.eclipse, 438);
  }
});

test('dodging before Eclipse contact cancels the hit without refunding the cooldown', () => {
  const d = new Duel();
  d.slime.x = d.hero.x + 70;
  d.step({ ...idle, eclipse: true });
  advance(d, 9);
  d.step({ ...idle, dodge: true });
  assert.equal(d.hero.state, 'roll');
  assert.equal(d.slime.hp, 120);
  assert.equal(d.slime.weakenedTicks, 0);
  assert.equal(d.snapshot().cooldowns.eclipse, 470);
});

test('Eclipse cannot weaken on block, parry, evasion, immunity or defeat', () => {
  for (const [defense, hp] of [
    [{ state: 'guard', guardTicks: 12, sp: 10 }, 114],
    [{ state: 'guard', guardTicks: 1 }, 120],
    [{ state: 'roll', age: 0 }, 120],
    [{ state: 'roll', age: 9 }, 120],
    [{ invincibleTicks: 5 }, 120],
    [{ hp: 1 }, 0],
  ]) {
    const d = new Duel();
    d.slime.x = d.hero.x + 65;
    d.step({ ...idle, eclipse: true });
    advance(d, 9);
    Object.assign(d.slime, defense);
    const events = d.step(idle);
    assert.equal(d.slime.hp, hp);
    assert.equal(d.slime.weakenedTicks, 0);
    assert.ok(!events.some(e => e.type === 'weakened'));
    assert.equal(d.hero.state === 'stagger', defense.guardTicks === 1);
  }
});

test('Weakened reduces slime contact and burst damage for 240 ticks and refreshes without stacking', () => {
  const d = new Duel({ maxHp: 500 });
  d.slime.x = d.hero.x + 60;
  d.step({ ...idle, eclipse: true });
  advance(d, 10);
  assert.equal(d.slime.hp, 91);
  assert.equal(d.slime.weakenedTicks, 240);
  d.burst = { x: d.hero.x, y: d.hero.y, radius: 95, remaining: 1 };
  assert.equal(d.step(idle).find(e => e.type === 'impact').amount, 10);
  const other = new Duel();
  other.slime = d.slime;
  other.step({ ...idle, eclipse: true });
  advance(other, 10);
  assert.equal(d.slime.weakenedTicks, 240);
  const impacts = [];
  for (let i = 1; i <= 240; i++) {
    const events = d.step(idle);
    assert.equal(d.slime.weakenedTicks, 240 - i);
    for (const e of events) if (e.type === 'impact') impacts.push(e.amount);
  }
  assert.ok(impacts.includes(13));
  assert.ok(impacts.every(n => n === 13 || n === 10));
  d.burst = { x: d.hero.x, y: d.hero.y, radius: 95, remaining: 1 };
  assert.equal(d.step(idle).find(e => e.type === 'impact').amount, 12);
});

test('player Weakened lasts 150 ticks and affects outgoing basic attacks, not incoming damage', () => {
  const attacker = new Duel(), defender = new Duel();
  attacker.slime = defender.hero;
  attacker.step({ ...idle, eclipse: true });
  advance(attacker, 10);
  assert.equal(defender.hero.weakenedTicks, 150);
  assert.equal(defender.hero.hp, 71);
  defender.slime.x = defender.hero.x + 100;
  advance(defender, 13);
  defender.step({ ...idle, attack: true });
  advance(defender, 5);
  assert.equal(defender.slime.hp, 105);
  advance(defender, 130);
  assert.equal(defender.hero.weakenedTicks, 1);
  defender.step(idle);
  assert.equal(defender.hero.weakenedTicks, 0);
});

test('Iron Resolve lasts 20 seconds across zones, with 10 seconds left before recast', () => {
  const d = new World();
  const use = { ...idle, resolve: true };
  assert.deepEqual(d.step(use), [{ type: 'spend', resource: 'mp', amount: 25 }]);
  assert.equal(d.hero.state, 'resolve');
  assert.equal(d.hero.mp, 95);
  assert.equal(d.hero.resolveTicks, 1200);
  assert.equal(d.snapshot().cooldowns.resolve, 1800);
  advance(d, 23);
  assert.deepEqual(d.step(idle), [{ type: 'resolveCrest' }]);
  advance(d, 36);
  assert.equal(d.hero.state, 'idle');
  const sustained = resolveEffect(d.hero.resolveTicks);
  assert.ok(sustained.alpha > 0 && sustained.frame >= 24 && sustained.frame <= 36);
  d.enter('inn', 768, 735);
  advance(d, 1138);
  d.step(use);
  assert.equal(d.hero.resolveTicks, 1);
  assert.ok(resolveEffect(d.hero.resolveTicks).alpha > 0);
  d.step(use);
  assert.equal(d.hero.resolveTicks, 0);
  assert.equal(resolveEffect(d.hero.resolveTicks), null);
  assert.equal(d.snapshot().cooldowns.resolve, 600);
  advance(d, 598);
  assert.deepEqual(d.step(use), []);
  assert.equal(d.step(use)[0].amount, 25);
});

test('Iron Resolve discounts both block thresholds and softens recoil without changing chip or recovery', () => {
  for (const [kind, cost, chip, duration] of [['normal', 3.5, 3, 9], ['unparryable', 7, 6, 14]]) {
    const d = new Duel({ sp: cost + .5 });
    d.step({ ...idle, resolve: true });
    const [event] = guardLeap(d, kind, 9);
    assert.equal(event.cost, cost);
    assert.equal(d.hero.sp, .5);
    assert.equal(d.hero.hp, 100 - chip);
    const pose = guardPose(d.hero, new Gait());
    const normal = guardPose({ ...d.hero, resolveTicks: 0 }, new Gait());
    assert.notEqual(pose.frame, normal.frame);
    const state = d.hero.state;
    advance(d, duration - 1);
    assert.equal(d.hero.state, state);
    d.step(idle);
    assert.equal(d.hero.state, 'idle');
    const short = new Duel({ sp: cost - .5 });
    short.step({ ...idle, resolve: true });
    assert.equal(guardLeap(short, kind, 9)[0].type, 'guardBreak');
  }
});

test('casting during guard keeps the parry window and boosts only the earned counter', () => {
  for (const prior of [7, 8]) {
    const d = new Duel();
    for (let i = 0; i < prior; i++) d.step({ ...idle, guard: true });
    d.step({ ...idle, guard: true, resolve: true });
    assert.equal(d.hero.state, 'guard');
    const [event] = guardLeap(d, 'normal', 0);
    assert.equal(event.type, prior === 7 ? 'perfectParry' : 'block');
    if (prior === 8) continue;
    assert.equal(event.cost, 0);
    d.step({ ...idle, attack: true });
    advance(d, 3);
    assert.equal(d.step(idle).find(e => e.type === 'impact').amount, 34);
    assert.equal(d.hero.counterTicks, 0);
    advance(d, 17);
    d.step({ ...idle, attack: true });
    advance(d, 4);
    assert.equal(d.step(idle).find(e => e.type === 'impact').amount, 18);
  }
});

test('Iron Resolve is not invincibility and does not survive death', () => {
  const d = new Duel({ hp: 15 });
  d.step({ ...idle, resolve: true });
  d.hero.resolveAttack(incoming(d.hero, 'area'), []);
  assert.equal(d.hero.state, 'dead');
  assert.equal(d.hero.resolveTicks, 0);
});

test('Thousandfold Edge locks its aim, lands five cuts and staggers on just one cross contact', () => {
  for (const aim of [direction(1, 0), direction(-1, -1), direction(0, 1)]) {
    const d = new Duel({ atk: 20, mp: 60 });
    d.hero.x = 540;
    const { x, y } = d.hero;
    Object.assign(d.slime, { x: x + aim.x * 138, y: y + aim.y * 138, state: 'recover' });
    d.hero.counterTicks = 60;
    assert.deepEqual(d.step({ ...idle, aim, thousandfold: true }), [{ type: 'spend', resource: 'mp', amount: 60 }]);
    assert.equal(d.hero.mp, 0);
    const hits = [];
    for (let t = 1; t <= 108; t++) {
      const events = d.step({ ...idle, aim: direction(-aim.x, -aim.y), thousandfold: true });
      for (const event of events) if (event.type === 'impact') hits.push([t, event.amount]);
      if (t < 76) assert.equal(d.slime.staggerTicks, 0);
      if (t === 76) assert.equal(d.slime.staggerTicks, 36);
      assert.equal(d.hero.state, t < 108 ? 'thousandfold' : 'idle');
    }
    assert.deepEqual(hits, [28, 36, 44, 52, 60, 76].map(t => [t, 16]));
    assert.equal(d.slime.hp, 24);
    assert.ok(Math.abs(Math.hypot(d.hero.x - x, d.hero.y - y) - 73) < .01);
    assert.equal(d.snapshot().cooldowns.thousandfold, 4500 - 108);
    advance(d, 4);
    assert.equal(d.slime.staggerTicks, 0);
  }
});

test('Thousandfold Edge can be interrupted and a defended cross cannot stagger', () => {
  const d = new Duel();
  d.step({ ...idle, thousandfold: true });
  advance(d, 27);
  d.step({ ...idle, dodge: true });
  advance(d, 80);
  assert.equal(d.slime.hp, 120);
  assert.equal(d.thousandfoldCd, 4392);
  for (const defense of [{ guardTicks: 12, state: 'guard' }, { guardTicks: 1, state: 'guard' },
    { invincibleTicks: 2 }, { state: 'roll', age: 0 }, { hp: 1 }]) {
    const duel = new Duel();
    duel.step({ ...idle, thousandfold: true });
    advance(duel, 75);
    Object.assign(duel.slime, { x: duel.hero.x + 70, y: duel.hero.y }, defense);
    duel.step(idle);
    assert.equal(duel.slime.staggerTicks, 0);
    assert.equal(duel.hero.state === 'stagger', defense.guardTicks === 1);
  }
});

test('insufficient resources block each action until regeneration, without starting cooldown', () => {
  for (const [key, resource, cost] of [['skill', 'mp', 30], ['rush', 'sp', 25], ['fang', 'sp', 20], ['eclipse', 'sp', 15], ['resolve', 'mp', 25], ['thousandfold', 'mp', 60], ['spin', 'sp', 35], ['dodge', 'sp', 15]]) {
    const duel = new Duel();
    duel.hero[resource] = cost - 1;
    const use = { ...idle, [key]: true };
    const blocked = duel.step(use);
    assert.equal(blocked[0].message, `Not enough ${resource.toUpperCase()}`);
    assert.equal(duel.snapshot().cooldowns[key], 0);
    assert.equal(duel.hero.state, 'idle');
    while (duel.hero[resource] < cost && duel.tick < 31) duel.step(idle);
    const result = duel.step(use);
    assert.deepEqual(result[0], { type: 'spend', resource, amount: cost });
    assert.equal(duel.hero[resource], 0);
    assert.ok(duel.snapshot().cooldowns[key] > 0);
    assert.deepEqual(duel.step(use), []);
  }
});

test('interaction checks the requested target and range, heals only missing HP and opens a chest once', () => {
  const duel = new Duel();
  const interact = target => duel.step({ ...idle, interact: target });
  assert.equal(interact('chest')[0].message, 'Move closer to interact');
  assert.equal(duel.opened, false);
  Object.assign(duel.hero, { x: 250, y: 550, hp: 77, mp: 2, sp: 7 });
  assert.equal(duel.snapshot().interact.id, 'shrine');
  interact('ranger');
  assert.equal(duel.hero.hp, 77);
  assert.deepEqual(interact(true)[0], { type: 'heal', amount: 23 });
  assert.deepEqual([duel.hero.hp, duel.hero.mp, duel.hero.sp], [100, 120, 100]);
  duel.hero.x = 898;
  interact('chest');
  interact(true);
  assert.equal(duel.drops.length, 1);
  assert.ok(duel.snapshot().loot);
  duel.step({ ...idle, loot: true });
  assert.equal(duel.snapshot().loot, undefined);
});

function incoming(hero, kind = 'normal') {
  return { kind, source: 'slime', x: hero.x, y: hero.y, radius: 53, damage: 15, push: 41, dir: idle.aim };
}

function advance(duel, ticks) {
  for (let i = 0; i < ticks; i++) duel.step(idle);
}

test('Space and forged command fields cannot grant invincibility; costs and recovery use the simulation clock', () => {
  const d = new Duel();
  d.step({ ...idle, dodge: true, perfectDodge: true, invincibleTicks: 45 });
  assert.equal(d.hero.sp, 85);
  assert.equal(d.snapshot().hero.invincibleTicks, 0);
  const miss = { ...incoming(d.hero), y: d.hero.y + 100 };
  assert.equal(d.hero.resolveAttack(miss, []), false);
  assert.equal(d.hero.invincibleTicks, 0);
  advance(d, 17);
  assert.equal(d.hero.state, 'roll');
  d.step(idle);
  assert.equal(d.hero.state, 'idle');
  advance(d, 70);
  assert.equal(d.step({ ...idle, dodge: true }).some(e => e.type === 'roll'), false);
  assert.ok(d.step({ ...idle, dodge: true }).some(e => e.type === 'roll'));
});

test('perfect timing ends at tick 9 and normal protection ends at tick 12', () => {
  for (const age of [0, 8, 9, 11, 12]) {
    const d = new Duel();
    d.step({ ...idle, dodge: true });
    advance(d, age);
    const events = [];
    d.hero.resolveAttack(incoming(d.hero), events);
    assert.equal(d.hero.hp, age < 12 ? 100 : 85);
    assert.equal(d.snapshot().hero.invincibleTicks, age < 9 ? 120 : 0);
    assert.equal(events.some(e => e.type === 'perfectDodge'), age < 9);
  }
});

test('simultaneous hits and a second dodge cannot refresh immunity or prevent damage on tick 120', () => {
  const d = new Duel();
  d.step({ ...idle, dodge: true });
  advance(d, 6);
  const events = [];
  d.hero.resolveAttack(incoming(d.hero), events);
  d.hero.resolveAttack(incoming(d.hero, 'unparryable'), events);
  d.hero.resolveAttack(incoming(d.hero), events);
  assert.deepEqual(events.map(e => e.type), ['perfectDodge', 'deflect']);
  advance(d, 83);
  assert.ok(d.step({ ...idle, dodge: true }).some(e => e.type === 'roll'));
  d.hero.resolveAttack(incoming(d.hero), events);
  assert.equal(d.hero.invincibleTicks, 36);
  advance(d, 35);
  assert.equal(d.snapshot().hero.invincibleTicks, 1);
  d.hero.resolveAttack(incoming(d.hero, 'area'), events);
  assert.equal(events.at(-1).type, 'deflect');
  assert.equal(d.hero.hp, 100);
  d.step(idle);
  assert.equal(d.hero.invincibleTicks, 0);
  d.hero.resolveAttack(incoming(d.hero), events);
  assert.equal(d.hero.hp, 85);
  assert.equal(d.hero.state, 'hurt');
  assert.equal(events.at(-1).type, 'impact');
});

test('attacks and skills keep their animation and immunity through direct, area and lethal hits', () => {
  for (const [action, state] of [['attack', 'strike'], ['skill', 'cast'], ['spin', 'spin']]) {
    const d = new Duel();
    d.step({ ...idle, dodge: true });
    d.hero.resolveAttack(incoming(d.hero), []);
    advance(d, 18);
    d.step({ ...idle, [action]: true });
    const events = [];
    for (const kind of ['normal', 'unparryable', 'area', 'projectile']) {
      d.step(idle);
      d.hero.resolveAttack(incoming(d.hero, kind), events);
    }
    assert.equal(d.hero.hit(100, idle.aim, 30, events, 'hazard'), false);
    assert.deepEqual(events.map(e => e.type), ['deflect']);
    assert.equal(d.hero.hp, 100);
    assert.equal(d.hero.push, null);
    assert.equal(d.hero.state, state);
    assert.equal(d.hero.age, 4);
    assert.equal(d.hero.invincibleTicks, 97);
  }
});

test('defensive replay deflects a second leap without refreshing immunity and takes the delayed burst', () => {
  const d = new Duel();
  const evades = [], hits = [];
  let rolls = 0, ran = false, struck = false;
  for (let t = 0; t < 343; t++) {
    const { x, y } = d.hero;
    const events = d.step(defenseDemo(d));
    if (d.hero.invincibleTicks && d.hero.state === 'run' && (d.hero.x !== x || d.hero.y !== y)) ran = true;
    for (const e of events) {
      if (e.type === 'roll') rolls++;
      if (e.type === 'perfectDodge') evades.push(e.kind);
      if (e.type === 'slash' && d.hero.invincibleTicks) struck = true;
      if (e.type === 'deflect') {
        assert.equal(d.slime.kind, 'unparryable');
        assert.ok(d.hero.invincibleTicks && !d.hero.evading);
        hits.push(d.hero.hp);
      }
      if (e.type === 'impact' && e.targetId === d.hero.id) {
        assert.equal(d.hero.invincibleTicks, 0);
        hits.push(d.hero.hp);
      }
    }
  }
  assert.equal(rolls, 3);
  assert.deepEqual(evades, ['normal']);
  assert.deepEqual(hits, [100, 88, 73]);
  assert.ok(ran && struck);
});

function guardLeap(duel, kind, priorTicks) {
  for (let i = 0; i < priorTicks; i++) duel.step({ ...idle, guard: true });
  Object.assign(duel.slime, {
    x: duel.hero.x + 58, y: duel.hero.y, state: 'leap', age: 0, kind, dir: direction(-1, 0),
  });
  return duel.step({ ...idle, guard: true });
}

test('only normal contact in the first nine guard ticks parries; blocks take chip damage and SP', () => {
  for (const [kind, prior, perfect] of [
    ['normal', 0, true], ['normal', 8, true], ['normal', 9, false],
    ['unparryable', 0, false], ['unparryable', 8, false],
  ]) {
    const d = new Duel();
    const heavy = kind === 'unparryable';
    d.hero.sp = perfect ? 0 : heavy ? 11 : 6;
    const events = guardLeap(d, kind, prior);
    assert.deepEqual(events.map(e => e.type), [perfect ? 'perfectParry' : heavy ? 'heavyBlock' : 'block']);
    assert.equal(d.hero.hp, perfect ? 100 : heavy ? 94 : 97);
    assert.equal(d.hero.sp, perfect ? 0 : 1);
    assert.equal(d.hero.state, perfect ? 'perfect_parry' : heavy ? 'heavy_block_impact' : 'block_impact');
    assert.equal(d.hero.push, null);
    assert.equal(d.hero.counterTicks, perfect ? 60 : 0);
    assert.equal(d.slime.staggerTicks, perfect ? 36 : 0);
    assert.equal(d.hero.invincibleTicks, 0);
  }
});

test('up and down guard follow mouse aim even when the player strafes sideways', () => {
  const d = new Duel();
  const gait = new Gait();
  for (const [y, base] of [[-1, 0], [1, 57]]) {
    const aim = direction(0, y);
    d.step({ ...idle, aim, guard: true });
    assert.deepEqual(guardPose(d.hero, gait), {
      texture: 'guardvertical', frame: base, originY: 152 / 168, flip: false,
    });
    const start = d.hero.x;
    d.step({ ...idle, aim, guard: true, move: idle.aim });
    gait.advance(d.hero.state, d.hero.x - start, 0, d.hero.dir);
    const pose = guardPose(d.hero, gait);
    assert.equal(pose.texture, 'guardvertical');
    assert.ok(pose.frame >= base + 33 && pose.frame < base + 57);
    gait.advance('guard', 0, 0, aim);
  }
  d.step({ ...idle, aim: direction(-1, 0), guard: true });
  assert.deepEqual(guardPose(d.hero, gait), { texture: 'guard', frame: 0, originY: 166 / 184, flip: true });
});

test('guard shuffle follows actual travel, reverses on the same axis and settles when blocked', () => {
  for (const [x, y] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const gait = new Gait();
    const hero = { state: 'guard', dir: direction(x, y), facing: x || 1 };
    const pose = () => guardPose(hero, gait);
    const planted = pose();
    const frames = new Set();
    for (const [dx, dy] of [[2, 0], [2, 2], [0, 2], [-2, 2]]) {
      gait.advance('guard', dx, dy, hero.dir);
      const start = pose();
      frames.add(start.frame);
      assert.equal(start.texture, planted.texture);
      assert.equal(start.flip, planted.flip);
      gait.advance('guard', dx, dy, hero.dir);
      gait.advance('guard', -dx, -dy, hero.dir);
      assert.deepEqual(pose(), start);
      for (let i = 0; i < 5; i++) gait.advance('guard', dx, dy, hero.dir);
      for (let i = 0; i < 4; i++) assert.equal(gait.advance('guard', 0, 0, hero.dir), false);
      assert.deepEqual(pose(), planted);
    }
    assert.equal(frames.size, 4);
  }
});

test('vertical block and parry poses turn toward contact and hold that facing through recoil', () => {
  for (const [y, kind, prior, expected, frame, distance] of [
    [-1, 'normal', 9, 'block', 1, 58],
    [1, 'unparryable', 0, 'heavyBlock', 67, 58],
    [-1, 'normal', 0, 'perfectParry', 24, 8],
  ]) {
    const d = new Duel();
    const gait = new Gait();
    for (let i = 0; i < prior; i++) d.step({ ...idle, guard: true });
    Object.assign(d.slime, {
      x: d.hero.x, y: d.hero.y + y * distance, state: 'leap', age: 0, kind, dir: direction(0, -y),
    });
    const [event] = d.step({ ...idle, guard: true });
    assert.equal(event.type, expected);
    assert.ok(event.dir.x === 0);
    assert.equal(event.dir.y, y);
    const pose = guardPose(d.hero, gait);
    assert.deepEqual([pose.texture, pose.frame], ['guardvertical', frame]);
    d.step({ ...idle, guard: true, aim: direction(0, -y) });
    assert.equal(guardPose(d.hero, gait).texture, 'guardvertical');
    assert.equal(d.hero.dir.y, y);
  }
});

test('block poses finish with no displacement, then honor held or released guard and movement', () => {
  for (const [kind, duration] of [['normal', 9], ['unparryable', 14]]) {
    for (const guard of [false, true]) {
      const d = new Duel();
      const move = direction(1, -1);
      guardLeap(d, kind, 10);
      const { x, y, state } = d.hero;
      for (let i = 1; i < duration; i++) {
        d.step({ ...idle, guard, move });
        assert.deepEqual([d.hero.state, d.hero.x, d.hero.y], [state, x, y]);
      }
      d.step({ ...idle, guard, move });
      assert.equal(d.hero.state, guard ? 'guard' : 'run');
      assert.ok(Math.abs(Math.hypot(d.hero.x - x, d.hero.y - y) - (guard ? 2.7 : 5.4)) < 1e-6);
    }
  }
});

test('repeated hits charge separately without downgrading or prolonging heavy recoil', () => {
  const d = new Duel();
  guardLeap(d, 'unparryable', 0);
  for (let i = 0; i < 2; i++) {
    d.step({ ...idle, guard: true });
    d.hero.resolveAttack(incoming(d.hero), []);
  }
  assert.equal(d.hero.hp, 88);
  assert.equal(d.hero.sp, 80);
  assert.equal(d.hero.state, 'heavy_block_impact');
  assert.equal(d.hero.age, 2);
  advance(d, 12);
  assert.equal(d.hero.state, 'idle');
});

test('a last affordable block takes only chip damage then breaks guard, including Iron Resolve discounts', () => {
  for (const [kind, cost, chip] of [['normal', 5, 3], ['unparryable', 10, 6]]) {
    for (const resolve of [false, true]) {
      const d = new Duel({ sp: resolve ? cost * .7 : cost });
      if (resolve) d.step({ ...idle, resolve: true });
      const events = guardLeap(d, kind, 9);
      assert.deepEqual(events.map(e => [e.type, e.amount]), [['guardBreak', chip]]);
      assert.deepEqual([d.hero.hp, d.hero.sp, d.hero.state], [100 - chip, 0, 'guard_break']);
    }
  }
});

test('guard break launches 120 px, lands on the back, then rises within the two-second lockout', () => {
  for (const held of [true, false]) {
    const d = new Duel();
    d.hero.x = 450;
    d.hero.sp = 4;
    if (held) d.terrain = x => x >= 395;
    assert.deepEqual(guardLeap(d, 'normal', 10).map(e => e.type), ['guardBreak']);
    assert.equal(d.hero.hp, 85);
    assert.equal(d.hero.counterTicks, 0);
    const locked = { ...idle, attack: true, dodge: true, guard: held, move: idle.aim };
    const gait = new Gait();
    for (let i = 0; i < 10; i++) d.step(locked);
    assert.ok(guardPose(d.hero, gait).lift > 0);
    for (let i = 10; i < 20; i++) d.step(locked);
    const x = d.hero.x;
    if (held) assert.ok(x >= 395 && x < 396);
    else assert.ok(Math.abs(x - 330) < 1e-6);
    d.hero.resolveAttack(incoming(d.hero, 'area'), []);
    assert.equal(d.hero.hp, 70);
    for (let i = 20; i < 119; i++) {
      const pose = guardPose(d.hero, gait);
      assert.equal(pose.lift, 0);
      if (i < 90) assert.deepEqual([pose.texture, pose.frame], ['backfall', i]);
      if (i === 90) assert.deepEqual([pose.texture, pose.frame], ['guard', 109]);
      d.step(locked);
    }
    assert.equal(guardPose(d.hero, gait).frame, 129);
    assert.equal(d.hero.state, 'guard_break');
    assert.equal(d.hero.x, x);
    d.step({ ...idle, guard: held });
    assert.equal(d.hero.state, held ? 'guard' : 'idle');
  }
});

test('invincibility overrides guard and lethal chip damage overrides a brace', () => {
  const d = new Duel();
  d.step({ ...idle, dodge: true });
  d.hero.resolveAttack(incoming(d.hero), []);
  advance(d, 18);
  const sp = d.hero.sp;
  assert.deepEqual(guardLeap(d, 'unparryable', 0).map(e => e.type), ['deflect']);
  assert.deepEqual([d.hero.state, d.hero.hp, d.hero.sp], ['guard', 100, sp]);
  advance(d, 101);
  d.hero.hp = 6;
  guardLeap(d, 'unparryable', 0);
  assert.equal(d.hero.state, 'dead');
});

test('a lethal delayed burst cancels the next windup instead of leaving its warning growing', () => {
  const d = new Duel();
  d.slime.x = d.hero.x + 100;
  d.hero.hp = 12;
  d.burst = { x: d.hero.x, y: d.hero.y, radius: 95, remaining: 2 };
  d.step(idle);
  assert.equal(d.slime.state, 'windup');
  d.step(idle);
  assert.equal(d.hero.state, 'dead');
  assert.equal(d.slime.state, 'idle');
  advance(d, 1200);
  assert.equal(d.slime.state, 'idle');
});

test('guard does not parry empty space or block a delayed area hit', () => {
  const d = new Duel();
  assert.deepEqual(d.step({ ...idle, guard: true }), []);
  d.burst = { x: d.hero.x, y: d.hero.y, radius: 95, remaining: 1 };
  const events = d.step({ ...idle, guard: true });
  assert.deepEqual(events.map(e => e.type), ['burst', 'impact']);
  assert.equal(d.hero.hp, 88);
  assert.equal(d.hero.counterTicks, 0);
});

test('counter works with guard held, is spent once, and does not shorten the stagger', () => {
  const d = new Duel();
  guardLeap(d, 'normal', 0);
  d.step({ ...idle, aim: direction(-1, 0), attack: true, guard: true });
  assert.equal(d.hero.state, 'counter');
  assert.equal(d.hero.counterTicks, 0);
  advance(d, 3);
  const hits = d.step(idle);
  assert.deepEqual(hits.map(e => e.type), ['counter', 'impact']);
  assert.equal(hits[1].amount, 27);
  assert.equal(d.slime.hp, 93);
  advance(d, 30);
  assert.equal(d.slime.state, 'stagger');
  d.step(idle);
  assert.equal(d.slime.state, 'windup');
  d.step({ ...idle, attack: true });
  assert.equal(d.hero.state, 'strike');
});

test('LMB counters just before one second and returns to basic attack at expiry', () => {
  for (const age of [59, 60]) {
    const d = new Duel();
    guardLeap(d, 'normal', 0);
    advance(d, age - 1);
    d.step({ ...idle, attack: true });
    assert.equal(d.hero.state, age === 59 ? 'counter' : 'strike');
  }
});

test('the parry replay contrasts the counter with both ordinary and unparryable blocks', () => {
  const d = new Duel();
  const seen = [];
  for (let t = 0; t < 343; t++) {
    for (const event of d.step(parryDemo(d))) {
      if (event.type === 'block' || event.type === 'heavyBlock') seen.push(event.kind);
      if (event.type === 'perfectParry' || event.type === 'counter') seen.push(event.type);
    }
  }
  assert.deepEqual(seen.slice(0, 4), ['perfectParry', 'counter', 'unparryable', 'normal']);
  assert.equal(seen.filter(e => e === 'perfectParry').length, 1);
});

test('low-SP replay guards on the move, breaks on a heavy hit and resumes guarding after the blast', () => {
  const d = new Duel();
  d.hero.sp = 0;
  const seen = [];
  for (let i = 0; i < 343; i++) {
    for (const e of d.step(guardDemo(d))) {
      if (e.type === 'burst') {
        assert.equal(d.hero.state, 'guard_break');
        assert.ok(Math.hypot(d.hero.x - e.x, d.hero.y - e.y) > e.radius);
      }
      seen.push(e.type);
    }
  }
  assert.deepEqual(seen, ['block', 'guardBreak', 'burst', 'impact']);
  assert.equal(d.hero.state, 'guard');
});
