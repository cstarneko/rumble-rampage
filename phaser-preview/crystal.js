import { Hud as OriginalHud } from './hud.js';
import { places } from './world.js';

const $ = id => document.getElementById(id);

function crystal(id) {
  return `<svg class="crystal" viewBox="0 0 108 100" aria-hidden="true">
    <defs>
      <linearGradient id="${id}Gold" x2="0" y2="1">
        <stop stop-color="#fffbd9"/><stop offset=".28" stop-color="#e0a75d"/>
        <stop offset=".48" stop-color="#fff6b6"/><stop offset=".69" stop-color="#946034"/>
        <stop offset="1" stop-color="#fff4ba"/>
      </linearGradient>
      <linearGradient id="${id}Inner" x2=".4" y2="1">
        <stop stop-color="var(--shine)"/><stop offset=".49" stop-color="var(--bright)"/>
        <stop offset="1" stop-color="var(--dark)"/>
      </linearGradient>
    </defs>
    <g fill="#0a152b" stroke="url(#${id}Gold)" stroke-width="1.6">
      <path d="M8 50 34 21 51 19 70 2 105 50 70 98 51 81 34 79Z"/>
      <path d="M2 50 18 33 35 50 18 67Z"/>
      <path d="M23 50 49 32 65 5 81 32 106 50 81 68 65 95 49 68Z" stroke-width="3"/>
    </g>
    <path fill="#5fdaff" d="M8 50 18 39 28 50 18 61Z"/>
    <path fill="#1665aa" d="M8 50H28L18 61Z"/>
    <path fill="#e4fcff" d="M9 50 18 39 15 49Z"/>
    <path fill="url(#${id}Inner)" stroke="var(--shine)" d="M32 50 52 36 65 14 78 36 98 50 78 64 65 86 52 64Z"/>
    <path fill="var(--shine)" d="M32 50 52 36 65 14 57 42ZM65 14 78 36 98 50 73 41Z"/>
    <path fill="var(--dark)" d="M32 50 57 42 51 52 65 86 52 64ZM98 50 78 64 65 86 75 56Z"/>
    <path fill="var(--bright)" d="M51 52 65 31 79 52 65 72Z"/>
    <path fill="#fff" opacity=".56" d="M51 52 65 31 79 52 65 46Z"/>
    <path fill="var(--dark)" opacity=".62" d="M51 52 65 58 79 52 65 72Z"/>
    <path fill="#fffde9" d="M34 50 53 36 64 18 55 38ZM52 27 54 34 61 36 54 38 52 45 50 38 43 36 50 34Z"/>
  </svg>`;
}

export class Hud extends OriginalHud {
  constructor(scene) {
    super(scene);
    this.stage = document.querySelector('main');
    this.stage.insertAdjacentHTML('beforeend', `
      <aside id="guide" aria-label="Local area">
        <button id="radar" aria-label="Open world map (M)" aria-controls="atlas">
          <span id="viewport">
            <span id="terrain"><img alt=""><i id="enemyPin"></i><i id="heroPin"></i></span>
          </span>
          <strong>N</strong><kbd>M</kbd>
        </button>
        <details id="quest" open>
          <summary>Main quest</summary>
          <strong>A New Journey</strong>
          <span id="objective"></span>
        </details>
      </aside>`);
    $('meters').setAttribute('role', 'group');
    $('meters').setAttribute('aria-label', 'Resources');
    for (const id of ['hp', 'mp', 'sp']) {
      const meter = $(id).parentElement;
      meter.id = `${id}Gauge`;
      if (id !== 'sp') meter.insertAdjacentHTML('beforeend', crystal(id));
    }
    $('radar').onclick = () => scene.landscape.toggleMap();
    this.stage.classList.add('crystalline');
    this.stage.append($('meters'));
    $('radar').prepend($('clock'));
  }

  render(state) {
    super.render(state);
    if (this.world !== this.scene.world) {
      this.world = this.scene.world;
      this.cleared = false;
    }
    const { zone = 'forest', hero, slime } = state;
    if (!this.scene.auto && slime?.hp === 0) this.cleared = true;
    if (!this.stage.classList.contains('crystalline')) return;
    $('quest').hidden = this.scene.auto;
    $('radar').setAttribute('aria-expanded', String(!$('atlas').hidden));
    const place = places[zone];
    const terrain = $('terrain');
    if (zone !== this.lastZone) {
      this.lastZone = zone;
      terrain.style.width = `${100 * place.width / place.height}%`;
      terrain.querySelector('img').src = $('chart').src;
      terrain.querySelectorAll('.landmark').forEach(pin => pin.remove());
      for (const [name, x, y] of place.landmarks) {
        const pin = document.createElement('i');
        pin.className = 'landmark';
        pin.title = name;
        terrain.append(pin);
        pin.style.left = `${100 * x / place.width}%`;
        pin.style.top = `${100 * y / place.height}%`;
      }
    }
    // The north-up map spans one zone height. Pan along its longer axis.
    const offset = Phaser.Math.Clamp(hero.x - place.height / 2, 0, place.width - place.height);
    terrain.style.left = `${-100 * offset / place.height}%`;
    this.locate($('heroPin'), hero, place, offset);
    $('heroPin').style.rotate = `${Math.atan2(hero.dir.y, hero.dir.x)}rad`;
    $('enemyPin').hidden = !slime?.hp;
    if (slime?.hp) this.locate($('enemyPin'), slime, place, offset);
    const goal = this.cleared ? 'Forest Slime defeated (1/1).' :
      zone === 'inn' ? 'Return to Market Lane.' :
      zone === 'village' ? 'Follow the east road to Bellwood Glade.' :
      'Defeat the Forest Slime.';
    if ($('objective').textContent !== goal) $('objective').textContent = goal;
  }

  locate(pin, actor, place, offset) {
    // Hold distant actors at the rim without losing their bearing.
    const radius = place.height / 2;
    const dx = actor.x - offset - radius, dy = actor.y - radius;
    const scale = Math.max(1, Math.hypot(dx, dy) / (radius * .83));
    pin.style.left = `${100 * (offset + radius + dx / scale) / place.width}%`;
    pin.style.top = `${100 * (radius + dy / scale) / place.height}%`;
  }
}
