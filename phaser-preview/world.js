import { Duel, objects } from './combat.js';
import town from './aetheria.js';
import { startRoutine } from './routines.js';

export const regions = {
  village: 'Aetheria Village', forest: 'Bellwood Glade', woods: 'Whispering Woods',
  ruins: 'Forgotten Ruins', cavern: 'Crystal Cavern',
};
export const roads = [['village', 'forest'], ['forest', 'woods'], ['woods', 'ruins'], ['ruins', 'cavern']];

export function worldHour(serverTime, dayMs = 30 * 60 * 1000) {
  return (serverTime % dayMs) / dayMs * 24;
}

// The inn has finer boundaries than the outdoor grid.
function streets(width, height, walkable) {
  const columns = width / 16;
  const cells = Uint8Array.from({ length: columns * height / 16 }, (_, i) =>
    walkable(i % columns * 16 + 8, Math.floor(i / columns) * 16 + 8));
  return (x, y) => x >= 0 && x < width && y >= 0 && y < height &&
    !!cells[Math.floor(y / 16) * columns + Math.floor(x / 16)];
}

const layer = name => town.layers.find(l => l.name === name);
const properties = o => Object.fromEntries(o.properties.map(p => [p.name, p.value]));
const walkable = layer('Walkable').data;
const solids = layer('Collision').data;
const col = x => Math.floor(x / town.tilewidth);
const row = y => Math.floor(y / town.tileheight);

function openCell(x, y) {
  const i = y * town.width + x;
  return x >= 0 && x < town.width && y >= 0 && y < town.height && !!walkable[i] && !solids[i];
}

// Cross every grid edge along the sight line, including both sides of an exact corner.
function villageSight(from, to) {
  let x = col(from.x), y = row(from.y);
  const endX = col(to.x), endY = row(to.y);
  const dx = to.x - from.x, dy = to.y - from.y;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  if (!openCell(x, y)) return false;
  while (x !== endX || y !== endY) {
    const tx = x === endX ? Infinity : ((x + (sx > 0 ? 1 : 0)) * town.tilewidth - from.x) / dx;
    const ty = y === endY ? Infinity : ((y + (sy > 0 ? 1 : 0)) * town.tileheight - from.y) / dy;
    if (tx === ty && (!openCell(x + sx, y) || !openCell(x, y + sy))) return false;
    if (tx <= ty) x += sx;
    if (ty <= tx) y += sy;
    if (!openCell(x, y)) return false;
  }
  return true;
}

function npc(id, frame, name, role, x, y, dialogue) {
  return { id, frame, name, role, x, y, dialogue,
    walking: false, facing: 1, w: 100, h: 119, action: `Talk to ${name}`, range: 116 };
}

function passerby(id, name, x, y) {
  return { id, name, x, y, ambient: true, walking: false, facing: 1, inSight: villageSight };
}

function exit(destination, x, y, w, h, label, spawnX, spawnY, crosses) {
  return { id: `to-${destination}`, action: label, destination, x, y, w, h, range: 100, spawnX, spawnY, crosses };
}

const residents = {
  plaza: ['elder', 0, 'Oren', 'Blue banners west for the Guild, red east for the Arena.'],
  guild: ['guild', 5, 'Nell', 'Meet your party here. The expedition board opens soon.'],
  arena: ['arena', 4, 'Valen', 'The east court is open for practice gatherings. Matches are not open yet.'],
  ascension: ['ascension', 0, 'Soren', 'The golden star watches over every new Vanguard.'],
  training: ['training', 2, 'Perrin', 'Our training yard overlooks the Arena.'],
  forge: ['smith', 2, 'Bram', 'Follow Market Lane west to the equipment stall.'],
  equipment: ['merchant', 1, 'Rhea', 'The blades here bear the mark of the golden star.'],
  arcane: ['arcane', 3, 'Lyra', 'The blue crystal lights the way to the forge.'],
  identity: ['identity', 5, 'Elia', 'Your portrait lets you change your appearance.'],
  store: ['herbalist', 3, 'Iris', 'Follow the south road to the Golden Bell Inn.'],
  storage: ['storage', 1, 'Tess', 'There is a hidden chest at the end of the northwest garden trail.'],
};

const services = layer('NPCs').objects.map(o => {
  const { service, facility } = properties(o);
  const zone = layer('Interactions').objects.find(z => z.name === service);
  const [id, frame, name, dialogue] = residents[service];
  if (!zone.ellipse || zone.width !== zone.height || zone.x + zone.width / 2 !== o.x ||
      zone.y + zone.height / 2 !== o.y) throw new Error(`Invalid interaction zone: ${service}`);
  return {
    ...npc(id, frame, name, o.name, o.x, o.y, dialogue),
    facility, service, range: zone.width / 2, inSight: villageSight,
    action: `Talk to ${o.name}`,
  };
});

export const places = {
  village: {
    name: regions.village, region: 'village',
    width: town.width * town.tilewidth, height: town.height * town.tileheight,
    terrain: (x, y) => openCell(col(x), row(y)),
    spawns: layer('Spawns').objects, gathering: layer('Gathering').objects,
    landmarks: [...services.map(o => [o.facility, o.x, o.y]),
      ['Fountain', 1280, 1080], ['Inn', 1280, 2490], ['Glade', 2470, 1456]],
    exits: [
      exit('forest', 2496, 1456, 112, 120, 'Bellwood Glade', 350, 430, h => h.x >= 2496),
      exit('inn', 1280, 2496, 128, 104, 'Enter Golden Bell Inn', 768, 735, h => h.y >= 2496),
    ],
  },
  inn: {
    name: 'Golden Bell Inn', region: 'village', width: 1536, height: 1024,
    terrain: streets(1536, 1024, (x, y) =>
      (x > 356 && x < 1150 && y > 350 && y < 850) || (x > 680 && x < 856 && y >= 850 && y < 984)),
    landmarks: [['Front desk', 768, 320], ['Village square', 768, 911]],
    exits: [exit('village', 768, 917, 185, 77, 'Market Lane', 1280, 2368, h => h.y > 895)],
  },
  forest: {
    name: regions.forest, region: 'forest', width: 1152, height: 768,
    landmarks: [['Ranger', 202, 319], ['Shrine', 207, 556], ['Bell arch', 902, 219],
      ['Chest', 952, 540], ['West trail', 250, 430]],
    exits: [exit('village', 238, 430, 83, 76, 'Aetheria Village', 2336, 1456,
      h => h.x <= 255 && Math.abs(h.y - 430) < 48)],
  },
};

export class World extends Duel {
  constructor(character, spawnSlot = 1) {
    super(character);
    this.discovered = new Set(['village']);
    this.locations = {
      forest: { slime: this.slime, objects, drops: [], opened: false },
      village: { slime: null, drops: [], opened: false, objects: [
        ...services.map(o => ({ ...o })),
        { ...npc('guard', 4, 'Corin', 'Village Guard', 1760, 1456, 'The road beyond the Arena leads to Bellwood Glade.'),
          inSight: villageSight },
        passerby('baker', 'Pippa', 1328, 1616),
        passerby('courier', 'Finn', 720, 1470),
        passerby('gardener', 'Luma', 1008, 1190),
        { id: 'board', x: 1280, y: 1480, w: 136, h: 112, name: 'Notice board', action: 'Read board',
          dialogue: 'Guild west. Arena east. Market and Golden Bell Inn south.' },
        { id: 'chest', action: 'Open Chest', x: 320, y: 464, w: 62, h: 58, dropX: 0, dropY: 48 },
      ] },
      inn: { slime: null, drops: [], opened: false, objects: [
        npc('host', 5, 'Mira', 'Innkeeper', 810, 408, 'Welcome to the Golden Bell! The south door leads to Market Lane.'),
      ] },
    };
    for (const [id, place] of Object.entries(places)) {
      this.locations[id].objects = [...this.locations[id].objects, ...place.exits];
    }
    this.routines = new Map();
    for (const item of this.locations.village.objects) {
      if (!item.role && !item.ambient) continue;
      const routine = startRoutine(item);
      if (routine) this.routines.set(item.id, routine);
    }
    const spawn = places.village.spawns.find(o => properties(o).slot === spawnSlot);
    if (!spawn) throw new RangeError(`Invalid village spawn slot: ${spawnSlot}`);
    this.enter('village', spawn.x, spawn.y);
  }

  get objects() { return this.locations[this.zone].objects; }

  enter(zone, x, y) {
    this.speaker = null;
    if (this.zone) Object.assign(this.locations[this.zone], { slime: this.slime, opened: this.opened });
    const location = this.locations[zone];
    this.zone = zone;
    this.discovered.add(places[zone].region);
    this.terrain = places[zone].terrain;
    this.slime = location.slime;
    this.opened = location.opened;
    this.drops = location.drops;
    this.wave = this.burst = null;
    this.chain = this.combo = this.buffer = 0;
    Object.assign(this.hero, { x, y, state: 'idle', age: 0, push: null, guardTicks: 0, counterTicks: 0 });
  }

  step(cmd) {
    const events = super.step(cmd);
    if (this.zone === 'village') {
      if (cmd.dismiss) this.speaker = null;
      const notice = events.find(event => event.speaker);
      if (notice) this.speaker = this.routines.get(notice.speaker) ?? null;
      for (const routine of this.routines.values()) {
        routine.step(this.hero, routine === this.speaker);
      }
      if (!this.speaker?.speaking) this.speaker = null;
    }
    const request = events.find(e => e.type === 'exit');
    const gate = places[this.zone].exits.find(e => e.destination === request?.destination ||
      (['walk', 'run', 'roll', 'guard'].includes(this.hero.state) && e.crosses(this.hero)));
    if (gate && this.hero.hp) {
      this.enter(gate.destination, gate.spawnX, gate.spawnY);
      events.push({ type: 'travel', zone: this.zone });
    }
    return events;
  }

  snapshot() {
    const speaker = this.speaker?.npc;
    return { ...super.snapshot(), zone: this.zone, discovered: [...this.discovered],
      conversation: speaker && { id: speaker.id, name: speaker.name, facility: speaker.facility ?? speaker.role, dialogue: speaker.dialogue },
      npcs: this.objects.filter(n => n.role || n.ambient).map(({ id, x, y, walking, facing }) =>
        ({ id, x, y, walking, facing, motion: this.routines.get(id)?.snapshot() })) };
  }
}
