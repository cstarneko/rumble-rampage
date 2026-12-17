import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from './break-world.mjs';

const idle = { aim: { x: 1, y: 0 }, move: { x: 0, y: 0 } };

test('toughness falls with each hit and stays empty for five seconds despite extra cuts', () => {
  const w = new World();
  w.enter('forest', 640, 430);
  w.step({ ...idle, thousandfold: true });
  assert.equal(w.snapshot().slime.toughness, 4);
  for (let frame = 1; frame <= 352; frame++) {
    w.step(idle);
    if (frame < 52) {
      assert.equal(w.slime.toughness, frame < 28 ? 4 : frame < 36 ? 3 : frame < 44 ? 2 : 1);
    } else if (frame < 352) {
      assert.equal(w.slime.toughness, 0);
      assert.equal(w.slime.broken, 352 - frame);
      assert.equal(w.slime.state, 'stagger');
    }
  }
  assert.deepEqual([w.slime.toughness, w.slime.broken, w.slime.hp], [4, 0, 6]);
  assert.notEqual(w.slime.state, 'stagger');
});

test('lethal damage cancels Break and a replacement slime starts with full toughness', () => {
  const w = new World({ atk: 40 });
  w.enter('forest', 640, 430);
  w.step({ ...idle, thousandfold: true });
  for (let frame = 1; frame <= 52; frame++) w.step(idle);
  assert.deepEqual([w.slime.hp, w.slime.toughness, w.slime.broken], [0, 0, 0]);
  for (let frame = 0; frame < 106; frame++) w.step(idle);
  assert.deepEqual([w.slime.hp, w.slime.toughness, w.slime.broken], [120, 4, 0]);
});
