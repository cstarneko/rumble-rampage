import { guardBreak, guardReactions } from './combat.js';

// Only the walk atlas includes the shared half-stride and resting poses.
const walk = { texture: 'walk', stride: 72, poses: 36, rowSize: 49, originY: 138 / 160 };
const run = { texture: 'run', stride: 144, poses: 32, rowSize: 32, originY: 152 / 192 };
const transitions = 12;
// Horizontal steps keep their original slots. The three other axes follow the reaction poses.
const guardSteps = {
  side: [33, 130, 154, 178],
  north: [33, 114, 138, 162],
  south: [90, 186, 210, 234],
};

export class Gait {
  frame = null;
  atlas = walk;
  phase = 0;
  rightSupport = false;
  facing = 0;
  movingTicks = 0;
  restingTicks = 0;
  guardPhase = .25;
  guardAxis = null;

  // Sample actual displacement after collision resolution, once per simulation tick.
  advance(state, dx, dy, aim = { x: 1, y: 0 }) {
    const moving = state === 'walk' || state === 'run';
    const travel = Math.hypot(dx, dy);
    if (state !== 'guard') {
      this.guardPhase = .25;
      this.guardAxis = null;
    }
    if (!moving && state !== 'idle') {
      this.movingTicks = 0;
      this.frame = null;
      if (state === 'guard' && travel > 0) {
        // Mirror travel with the side sprite, but never steer the feet with the cursor.
        const localX = guardView(aim) === 'side' && aim.x < 0 ? -dx : dx;
        const octant = (Math.round(Math.atan2(dy, localX) * 4 / Math.PI) + 8) % 8;
        const axis = octant % 4;
        if (axis !== this.guardAxis) this.guardPhase = this.guardPhase < .5 ? .25 : .75;
        this.guardAxis = axis;
        const previous = this.guardPhase;
        this.guardPhase = (previous + 1 + (octant < 4 ? travel : -travel) / 64) % 1;
        return (previous < .5) !== (this.guardPhase < .5);
      }
      if (this.guardAxis !== null) {
        const settle = (this.guardPhase < .5 ? .25 : .75) - this.guardPhase;
        if (Math.abs(settle) <= 1 / 12) this.guardAxis = null;
        else this.guardPhase += Math.sign(settle) / 12;
      }
      return false;
    }
    if (moving && travel > 0) {
      const cycle = state === 'run' ? run : walk;
      this.facing = (Math.round(Math.atan2(dx, -dy) * 4 / Math.PI) + 8) % 8;
      if (!this.movingTicks) {
        this.phase = cycle === run ? .125 : .25;
        this.rightSupport = false;
      }
      this.movingTicks++;
      this.restingTicks = 0;
      // Keep the same leg leading when Shift changes the stride mid-step.
      this.phase = (this.phase + travel / cycle.stride) % 1;
      const pose = Math.round(this.phase * cycle.poses) % cycle.poses;
      const previous = this.rightSupport;
      this.rightSupport = pose >= cycle.poses / 2;
      this.atlas = this.movingTicks <= 2 ? walk : cycle;
      this.frame = this.facing * this.atlas.rowSize + (this.movingTicks <= 2 ? this.transitionPose() : pose);
      return previous !== this.rightSupport;
    }
    if (this.frame !== null) {
      this.movingTicks = 0;
      this.restingTicks++;
      this.atlas = walk;
      this.frame = this.facing * walk.rowSize + (this.restingTicks <= 2 ? this.transitionPose() : walk.rowSize - 1);
      if (!moving && this.restingTicks > 5) this.frame = null;
    }
    return false;
  }

  transitionPose() {
    return walk.poses + Math.round(this.phase * transitions) % transitions;
  }
}
// Atlas ranges are independent of the simulation's configurable recovery times.
const guardPoses = { block_impact: [1, 9], heavy_block_impact: [10, 14], perfect_parry: [24, 9] };
function guardFrame({ state, age, resolveTicks }) {
  if (state === 'guard') return 0;
  if (!guardPoses[state]) return null;
  // Use the shallower return poses without shortening the defense lockout.
  const [start, count] = resolveTicks && state === 'block_impact' ? [4, 6] :
    resolveTicks && state === 'heavy_block_impact' ? [16, 8] : guardPoses[state];
  return start + Math.min(count - 1, Math.floor(count * age / guardReactions[state].duration));
}

export function guardView(dir) {
  return Math.abs(dir.y) > Math.abs(dir.x) ? (dir.y < 0 ? 'north' : 'south') : 'side';
}

export function guardPose(hero, gait) {
  if (hero.state === 'guard_break') {
    const flight = Math.min(1, hero.age / guardBreak.recoilTicks);
    // The backfall ends on one knee, matching the existing planted-sword rise.
    const rise = 90;
    const standing = hero.age >= rise;
    const frame = standing ? 109 + Math.round(20 * (hero.age - rise) / (guardBreak.duration - 1 - rise)) : hero.age;
    return {
      texture: standing ? 'guard' : 'backfall', frame: Math.min(129, frame), originY: 166 / 184,
      flip: hero.facing < 0, lift: Math.round(4 * flight * (1 - flight) * 32),
    };
  }
  let frame = guardFrame(hero);
  if (frame === null) return null;
  const view = guardView(hero.dir);
  if (hero.state === 'guard' && gait.guardAxis !== null) {
    frame = guardSteps[view][gait.guardAxis] + Math.round(gait.guardPhase * 24) % 24;
  } else if (view === 'south') frame += 57;
  if (view === 'side') return { texture: 'guard', frame, originY: 166 / 184, flip: hero.facing < 0 };
  return { texture: 'guardvertical', frame, originY: 152 / 168, flip: false };
}

