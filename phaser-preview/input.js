import { direction } from './combat.js';

export const bindings = {
  attack: 'LMB', guard: 'RMB', dodge: 'Space', skill: 'Digit1',
  rush: 'Digit2', fang: 'Digit3', eclipse: 'Digit4', resolve: 'KeyE', thousandfold: 'KeyQ',
  loot: 'KeyF', interact: 'KeyG',
};

export function demo(tick) {
  const x = tick >= 65 && tick < 108 ? 1 : tick === 190 ? -1 : 0;
  return {
    move: direction(x, 0), aim: direction(1, 0),
    attack: [108, 123, 141].includes(tick),
    dodge: tick === 190, skill: tick === 229,
  };
}

export function defenseDemo({ tick, slime, hero, burst }) {
  const aim = direction(slime.x - hero.x, slime.y - hero.y);
  const approach = tick === 30 || (tick >= 82 && tick < 94);
  let move = direction(approach ? 1 : 0, tick === 128 ? 1 : 0);
  if (tick >= 146 && tick < 159) move = aim;
  // Draw out the second leap, then run back into its delayed burst.
  if (tick >= 181 && tick < 199) move = direction(-aim.x, -aim.y);
  if (tick === 225) move = direction(-aim.y, aim.x);
  if (burst && hero.invincibleTicks) move = direction(burst.x - hero.x, burst.y - hero.y);
  return {
    move, aim, dodge: tick === 30 || tick === 128 || tick === 225,
    attack: tick === 159,
  };
}

export function parryDemo({ tick, hero, slime }) {
  return {
    move: direction(tick >= 18 && tick < 71 ? 1 : 0, 0),
    aim: direction(slime.x - hero.x, slime.y - hero.y),
    guard: slime.state === 'leap' || (slime.state === 'windup' && (tick > 220 || slime.age >= 31)) ||
      hero.counterTicks > 0,
    attack: hero.counterTicks === 33,
  };
}

export function guardDemo({ tick }) {
  return {
    move: direction(tick >= 12 && tick < 90 ? 1 : 0, 0),
    aim: direction(1, 0), guard: tick >= 12,
  };
}

export function controls(scene, takeOver) {
  const keys = scene.input.keyboard.addKeys('W,A,S,D,SHIFT,SPACE');
  const shortcuts = new Map(['skill', 'rush', 'fang', 'eclipse', 'resolve', 'thousandfold', 'dodge', 'loot', 'interact'].map(id => [bindings[id], id]));
  const pressed = new Set();
  let held = false;
  let guard = false;
  let target;
  let aim = direction(1, 0);
  function dismiss(event) {
    if (scene.traveling || event.repeat || event.code !== 'Escape') return;
    if (!document.getElementById('atlas').hidden) scene.landscape.toggleMap(false);
    else pressed.add('dismiss');
  }
  window.addEventListener('keydown', dismiss, true);
  scene.events.once('shutdown', () => window.removeEventListener('keydown', dismiss, true));
  scene.input.keyboard.on('keydown', event => {
    if (scene.traveling) return;
    if (!event.repeat && event.code === 'KeyM') {
      scene.landscape.toggleMap();
      return;
    }
    const action = shortcuts.get(event.code);
    if (event.repeat || (!action && !(event.key.toUpperCase() in keys))) return;
    takeOver();
    if (scene.traveling) return;
    if (action) pressed.add(action);
  });
  scene.input.mouse.disableContextMenu();
  scene.input.on('pointerdown', pointer => {
    if (scene.traveling) return;
    if (pointer.button === 2) {
      takeOver();
      guard = true;
    } else if (pointer.button === 0) {
      takeOver();
      if (scene.traveling) return;
      const { x, y } = pointer.positionToCamera(scene.cameras.main);
      const item = scene.duel.objects.find(o => !o.ambient && Math.abs(x - o.x) <= o.w / 2 &&
        y >= o.y - (o.id === 'chest' && scene.duel.opened ? 77 : o.h) && y <= o.y);
      if (item) {
        target = item.id;
        return;
      }
      held = true;
      pressed.add('attack');
    }
  });
  scene.input.on('pointerup', pointer => {
    if (!pointer.leftButtonDown()) held = false;
    if (!pointer.rightButtonDown()) guard = false;
  });
  function cancel() {
    held = guard = false;
    target = undefined;
    pressed.clear();
    pressed.add('cancel');
  }
  scene.input.on('pointerupoutside', () => {
    if (held || guard) cancel();
  });
  scene.game.events.on('blur', cancel);
  const bar = document.getElementById('hotbar');
  document.getElementById('context').onclick = () => pressed.add('interact');
  document.getElementById('closeService').onclick = () => pressed.add('dismiss');
  document.getElementById('nearby').onclick = () => pressed.add('loot');
  bar.addEventListener('pointerdown', event => {
    const slot = event.target.closest('[data-command]');
    if (!slot || slot.getAttribute('aria-disabled') === 'true' || event.button !== 0 || scene.traveling) return;
    takeOver();
    if (scene.traveling) return;
    pressed.add(slot.dataset.command);
    if (slot.dataset.command === 'attack' || slot.dataset.command === 'guard') {
      if (slot.dataset.command === 'attack') held = true;
      else guard = true;
      slot.setPointerCapture(event.pointerId);
    }
  });
  bar.addEventListener('pointerup', event => {
    const id = event.target.closest('[data-command]')?.dataset.command;
    if (id === 'attack') held = false;
    if (id === 'guard') guard = false;
  });
  bar.addEventListener('pointercancel', cancel);
  return hero => {
    if (!bar.matches(':hover')) {
      const mouse = scene.input.activePointer.positionToCamera(scene.cameras.main);
      aim = direction(mouse.x - hero.x, mouse.y - (hero.y - 45));
    }
    const cmd = {
      move: direction(keys.D.isDown - keys.A.isDown, keys.S.isDown - keys.W.isDown),
      aim: aim.x || aim.y ? aim : { x: hero.facing, y: 0 },
      walk: keys.SHIFT.isDown, attack: pressed.has('attack'), held, guard, cancel: pressed.has('cancel'),
      skill: pressed.has('skill'), rush: pressed.has('rush'), fang: pressed.has('fang'),
      eclipse: pressed.has('eclipse'), resolve: pressed.has('resolve'), thousandfold: pressed.has('thousandfold'),
      dodge: pressed.has('dodge'), loot: pressed.has('loot'),
      interact: target || pressed.has('interact'), dismiss: pressed.has('dismiss'),
    };
    target = undefined;
    pressed.clear();
    return cmd;
  };
}
