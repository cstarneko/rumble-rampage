import { Hud as LiveHud } from 'live-crystal.js';
import { places } from 'world.js';

const $ = id => document.getElementById(id);

export class Hud extends LiveHud {
  constructor(scene) {
    super(scene);
    this.stage.insertAdjacentHTML('beforeend', '<button id="compare" class="frame" aria-keyshortcuts="H">Original <kbd>H</kbd></button>');
    $('compare').onclick = () => this.switchLayout();
    scene.input.keyboard.on('keydown-H', event => {
      if (!event.repeat) this.switchLayout();
    });
    scene.events.once('create', () => {
      const gate = places.village.exits.find(exit => exit.destination === 'forest');
      scene.world.enter(gate.destination, gate.spawnX, gate.spawnY);
      scene.transition(gate.destination);
    });
  }

  switchLayout() {
    const active = this.stage.classList.toggle('crystalline');
    (active ? this.stage : $('status')).append($('meters'));
    (active ? $('radar') : $('mapButton')).prepend($('clock'));
    $('compare').innerHTML = `${active ? 'Original' : 'Option B'} <kbd>H</kbd>`;
  }
}
