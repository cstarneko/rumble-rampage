import { Hud as LiveHud } from 'live-crystal.js';
import { places, trial } from 'world.js';

export class Hud extends LiveHud {
  constructor(scene) {
    super(scene);
    this.stage.insertAdjacentHTML('beforeend', `<aside id="trial" class="frame">
      <strong>Break study</strong><span></span></aside>`);
    this.hint = document.querySelector('#trial span');
    this.banner = scene.add.text(0, 0, 'BREAK!', {
      fontFamily: 'Georgia', fontStyle: 'bold', fontSize: 32,
      color: '#fff3ac', stroke: '#863607', strokeThickness: 5,
      shadow: { color: '#ffbd28', blur: 14, fill: true },
    }).setOrigin(.5).setDepth(928).setVisible(false);
    scene.events.once('create', () => {
      this.enterGlade();
      scene.transition('forest');
    });
  }

  enterGlade() {
    const gate = places.village.exits.find(exit => exit.destination === 'forest');
    this.scene.world.enter(gate.destination, gate.spawnX, gate.spawnY);
  }

  reset(auto) {
    super.reset(auto);
    this.banner.setVisible(false);
    // A retry replaces the world; ordinary travel and demo toggles reuse it.
    if (!auto && this.world && this.world !== this.scene.world) this.enterGlade();
  }

  overhead(h, s, charge) {
    super.overhead(h, s, charge);
    const { duel, slime, auto } = this.scene;
    const { tick } = duel;
    const { toughness, maxToughness, broken } = s ?? {};
    const active = !auto && !!s?.hp && h.hp > 0;
    this.banner.setVisible(active && broken > trial.recovery);
    const recovering = broken > 0 && broken <= trial.recovery;
    const label = !active ? 'Find a living Forest Slime' : recovering ? 'Recovering' :
      broken ? `Toughness 0  ·  BREAK ${(broken / 60).toFixed(1)} s` :
      `Toughness ${toughness} / ${maxToughness}${toughness === 1 ? '  ·  Nearly broken' : ''}`;
    if (this.hint.textContent !== label) this.hint.textContent = label;
    if (!active) return;
    const x = Math.round(s.x), y = Math.round(s.y - this.slimeBarHeight(h, s)) + 10;
    const near = toughness === 1;
    const color = near && tick % 16 < 10 ? 0xff4643 : 0xffbc3d;
    this.gauge(x, y, toughness / maxToughness, color);
    if (!broken) return;
    const age = trial.duration - broken;
    const weight = Math.min(1, broken / trial.recovery, (age + 1) / 6);
    slime.setScale(1 + .21 * weight, 1 - .34 * weight).setRotation(.09 * weight * Math.sin(age * .29));
    // Keep the announcement outside the three damage lanes and the quest panel.
    const side = x < h.x || (x > 750 && y < 330) ? -1 : 1;
    this.banner.setPosition(x + side * 155, Math.max(112, y - 28)).setScale(1 + .32 * Math.exp(-age / 7));
    for (let i = 0; i < 3; i++) {
      const a = age * .12 + i * Math.PI * 2 / 3;
      const sx = x + 37 * Math.cos(a), sy = s.y - 64 + 10 * Math.sin(a);
      this.bars.fillStyle(0xffdc61, weight).fillTriangle(sx - 8, sy, sx, sy - 3, sx, sy + 3)
        .fillTriangle(sx + 8, sy, sx, sy - 3, sx, sy + 3)
        .fillTriangle(sx, sy - 10, sx - 3, sy, sx + 3, sy)
        .fillTriangle(sx, sy + 10, sx - 3, sy, sx + 3, sy);
    }
  }
}
