import { World as LiveWorld } from '../../../phaser-preview/world.js';
export * from '../../../phaser-preview/world.js';

export const trial = { toughness: 4, duration: 300, recovery: 18 };

function initToughness(target) {
  target.maxToughness = target.toughness = trial.toughness;
  target.broken = 0;
}

export class World extends LiveWorld {
  constructor(character) {
    super(character);
    initToughness(this.locations.forest.slime);
  }

  enemy(events) {
    const target = this.slime;
    if (!target.hp) {
      target.toughness = target.broken = 0;
    } else if (target.broken) {
      if (--target.broken === 0) target.toughness = target.maxToughness;
    } else {
      for (const event of events) {
        if (event.type !== 'impact' || event.targetId !== target.id || !event.amount) continue;
        if (--target.toughness > 0) continue;
        target.broken = trial.duration;
        target.staggerTicks = Math.max(target.staggerTicks, target.broken);
        target.state = 'stagger';
        target.age = 0;
        target.push = null;
        break;
      }
    }
    super.enemy(events);
    if (this.slime !== target) initToughness(this.slime);
  }
}
