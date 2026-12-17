import { HZ, heavy, strikes, skills, parry, counterDamage, blockCost, guardReactions, guardBreak } from './combat.js';
import { bindings } from './input.js';

const $ = id => document.getElementById(id);
const meters = [
  ['hp', 'maxHp', '#bf2334', '#ff6962', 'M10 18L2 10A5 5 0 0 1 10 3A5 5 0 0 1 18 10Z'],
  ['mp', 'maxMp', '#1868d0', '#5dceff', 'M10 0Q17 9 17 12A7 7 0 0 1 3 12Q3 9 10 0Z'],
  ['sp', 'maxSp', '#d88111', '#ffdb51', 'M11 0L2 12H9L7 20L18 7H11L15 0Z'],
];
const actions = {
  attack: { name: 'Basic Attack / Heavy Strike', art: 0, style: 'secondary',
    description: 'Chain three cuts or hold to charge. Click after a Perfect Parry to counter.',
    damage: `${strikes.map(s => s.damage).join(' / ')}; ${heavy.damage}-${heavy.critical} heavy` },
  guard: { name: 'Block / Perfect Parry', icon: 0, style: 'secondary',
    description: `Guard at half speed. A last-SP block still reduces damage. Empty or insufficient SP breaks guard, knocking you back up to ${guardBreak.distance} px and down for ${guardBreak.duration / HZ}s. Parry a normal hit in the first ${parry.window / HZ}s for free, then click within ${parry.counterWindow / HZ}s to counter.` },
  dodge: { name: 'Dodge / Perfect Dodge', art: 3, style: 'secondary',
    description: `Roll to evade for ${skills.dodge.invulnerable / HZ}s. Evade a strike in the first ${skills.dodge.perfect / HZ}s to become invincible for ${skills.dodge.invincibility / HZ}s, even while attacking.` },
  skill: { name: 'Crescent Slash', art: 1, description: 'Send a crescent of luminous energy toward the cursor.', damage: skills.skill.damage },
  rush: { name: 'Blade Rush', icon: 1, description: `Dash up to ${skills.rush.travel.at(-1)} px toward the cursor. Cut in stride, then cross slash twice. A Perfect Parry stops the rush.`,
    damage: `${skills.rush.hits.map(hit => `${hit.percent}%`).join(' + ')} ATK` },
  fang: { name: 'Rising Fang', icon: 2,
    description: `Dash up to ${skills.fang.travel.at(-1)} px, shouldering a foe back before a jumping slash. An undefended hit launches monsters for ${skills.fang.launch.pve / HZ}s.`,
    damage: `${skills.fang.percent}% ATK` },
  eclipse: { name: 'Eclipse', icon: 3,
    description: `Sweep once within ${skills.eclipse.radius} px. An undefended hit reduces a monster's outgoing damage by ${skills.eclipse.weakened.reduction}% for ${skills.eclipse.weakened.pve / HZ}s.`,
    damage: `${skills.eclipse.percent}% ATK` },
  resolve: { name: 'Iron Resolve', icon: 4, style: 'unique',
    description: `For ${skills.resolve.duration / HZ}s, reduce block SP cost by ${skills.resolve.blockReduction}%, soften recoil and increase parry counter damage by ${skills.resolve.counterBonus}%.` },
  thousandfold: { name: 'Thousandfold Edge', icon: 5, style: 'ultimate',
    description: 'Gather blue energy, unleash five rapid slashes, then briefly stagger enemies with a cross-shaped sixth hit.',
    damage: `${skills.thousandfold.hits.length} x ${skills.thousandfold.percent}% ATK (480% total)` },
  loot: { name: 'Loot', art: 5, style: 'utility', description: 'Pick up the nearest Forest Seed within reach.' },
  interact: { name: 'Interact', art: 4, style: 'utility', description: 'Talk, read a notice, enter the inn, open a chest or use a nearby shrine.' },
};
const shortcut = id => bindings[id].replace(/^(Digit|Key)/, '');
const numbers = new Intl.NumberFormat('en-US');

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

function prompt(node, visible, x, y, camera) {
  node.hidden = !visible;
  if (visible) {
    const left = 50 + (100 * (x - camera.scrollX) / camera.width - 50) * camera.zoom;
    const top = 50 + (100 * (y - camera.scrollY) / camera.height - 50) * camera.zoom;
    node.style.left = `${Phaser.Math.Clamp(left, 10, 90)}%`;
    node.style.top = `${Phaser.Math.Clamp(top, 12, 74)}%`;
  }
}

export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.bars = scene.add.graphics().setDepth(910);
    this.weakened = scene.add.image(0, 0, 'weakened').setDepth(911).setVisible(false);
    this.weakenedTime = scene.add.text(0, 0, '', {
      fontFamily: 'Segoe UI', fontSize: 15, fontStyle: 'bold', color: '#ffdc91', stroke: '#081928', strokeThickness: 4,
    }).setOrigin(0, .5).setDepth(911).setVisible(false);
    $('meters').innerHTML = meters.map(([key, , deep, light, path]) => `
      <div class="meter" style="--deep:${deep};--light:${light}">
        <svg aria-hidden="true" viewBox="0 0 20 20"><path d="${path}"/></svg>
        <span>${key.toUpperCase()}</span><div class="track"><div id="${key}Fill"></div></div>
        <output id="${key}"></output>
      </div>`).join('');
    $('nearby').innerHTML = `<strong>Forest Seed</strong><kbd>${shortcut('loot')}</kbd>Pick Up`;
    $('context').innerHTML = `<kbd>${shortcut('interact')}</kbd><span></span>`;
    const bar = $('hotbar');
    const utilities = document.createElement('div');
    utilities.className = 'utilities';
    this.slots = Object.entries(actions).map(([id, action]) => {
      const { name, description, damage, style, art, icon, preview } = action;
      const key = shortcut(id);
      if (id === 'skill' || id === 'resolve') bar.insertAdjacentHTML('beforeend', '<i class="divider"></i>');
      const button = document.createElement('button');
      button.className = `slot ${style ?? 'primary'}`;
      button.setAttribute('aria-label', `${name} (${key})`);
      button.dataset.command = id;
      if (preview) button.setAttribute('aria-disabled', 'true');
      const skill = skills[id];
      const price = skill ?? preview;
      const cost = price ? `${price.cost} ${price.resource.toUpperCase()}` : action.cost ?? 'Free';
      const seconds = skill ? skill.cooldown / HZ : preview?.seconds;
      const cell = art ?? icon;
      button.innerHTML = `<i class="art ${art === undefined ? 'vanguard' : ''}" style="background-position:${cell % 3 * 50}% ${cell < 3 ? 0 : 100}%"></i>
        <i class="veil"></i><span class="timer"></span><kbd>${key}</kbd>
        ${price ? `<span class="price ${price.resource}">${cost}</span>` : ''}
        ${preview ? '<i class="lock" aria-hidden="true"></i>' : ''}`;
      const show = () => {
        const tip = $('tooltip');
        const empowered = scene.duel.hero.resolveTicks;
        this.guardTip = id === 'guard' ? { show, empowered: !!empowered } : null;
        const guardCost = id === 'guard' ?
          `${blockCost(guardReactions.block_impact, empowered)} SP / ${blockCost(guardReactions.heavy_block_impact, empowered)} SP heavy` : null;
        const result = id === 'guard' ? `${Math.round(counterDamage(empowered))} counter` : damage;
        tip.innerHTML = `<strong>${name}</strong>${preview ? '<em>Preview only — not yet playable</em>' : ''}<p>${description}</p>
          <div>Damage <b>${result ?? 'None'}</b></div>
          <div>Cost <b>${guardCost ?? cost}</b></div>
          <div>Cooldown <b>${seconds ? `${seconds} s` : 'None'}</b></div>`;
        tip.hidden = false;
      };
      button.onpointerenter = show;
      button.onfocus = show;
      button.onpointerleave = button.onblur = () => {
        this.guardTip = null;
        $('tooltip').hidden = true;
      };
      (style === 'utility' ? utilities : bar).append(button);
      return { id, button, skill, timer: button.querySelector('.timer') };
    });
    bar.append(utilities);
  }

  reset(auto) {
    this.lastExp = null;
    $('expFill').getAnimations().forEach(animation => animation.cancel());
    $('notices').replaceChildren();
    $('play').textContent = auto ? 'Return to world' : 'Watch demo';
    $('invincibility').hidden = true;
    $('ironResolve').hidden = true;
    for (const { button } of this.slots) button.classList.remove('available', 'poor', 'cooling', 'riposte', 'protected');
  }

  notify(message) {
    const list = $('notices');
    if (list.lastChild?.textContent === message) list.lastChild.remove();
    if (list.childElementCount >= 2) list.firstChild.remove();
    const note = document.createElement('div');
    note.className = 'notice';
    note.textContent = message;
    note.onanimationend = () => note.remove();
    list.append(note);
  }

  renderExperience({ level, exp, maxExp }) {
    const previous = this.lastExp;
    if (previous && previous.level === level && previous.exp === exp && previous.maxExp === maxExp) return;
    const ratio = exp / maxExp;
    const fill = $('expFill');
    const transform = `scaleX(${ratio})`;
    if (previous && level > previous.level) {
      fill.animate([
        { transform: fill.style.transform }, { transform: 'scaleX(1)', offset: .4 },
        { transform: 'scaleX(1)', offset: .55 }, { transform: 'scaleX(0)', offset: .551 },
        { transform },
      ], { duration: 780, easing: 'ease-in-out' });
    }
    fill.style.transform = transform;
    text($('expLevel'), `Lv. ${level}`);
    text($('exp'), `${numbers.format(exp)} / ${numbers.format(maxExp)} EXP`);
    text($('progress'), `${(ratio * 100).toFixed(1)}%`);
    this.lastExp = { level, exp, maxExp };
  }

  render(state) {
    const { hero, slime, cooldowns, charge, interact, loot, combo, opened } = state;
    $('invincibility').hidden = !hero.invincibleTicks;
    if (hero.invincibleTicks) text($('invincibility').lastElementChild, `${(hero.invincibleTicks / HZ).toFixed(2)}s`);
    $('ironResolve').hidden = !hero.resolveTicks;
    if (this.guardTip && this.guardTip.empowered !== !!hero.resolveTicks) this.guardTip.show();
    if (hero.resolveTicks) text($('ironResolve').lastElementChild, `${(Math.ceil(hero.resolveTicks * 10 / HZ) / 10).toFixed(1)}s`);
    text($('name'), hero.name);
    text($('className'), hero.className);
    text($('level'), `Lv. ${hero.level}`);
    for (const [key, max] of meters) {
      const ratio = hero[key] / hero[max];
      $(`${key}Fill`).style.transform = `scaleX(${ratio})`;
      text($(key), `${hero[key]} / ${hero[max]}`);
    }
    this.renderExperience(hero);
    if (!hero.hp) text($('play'), 'Try again');
    const action = ['rush', 'fang', 'eclipse', 'resolve', 'thousandfold'].includes(hero.state) ? actions[hero.state].name : hero.state === 'guard_break' ? 'Guard Break' :
      hero.state === 'guard' || guardReactions[hero.state] ? 'Guard' : hero.state === 'counter' ? 'Counterattack' : '';
    text($('chain'), hero.hp && combo ? ['', 'I  Cut', 'II  Reverse', 'III  Finish'][combo] : action);
    for (const { id, button, timer, skill } of this.slots) {
      const css = button.classList;
      if (id === 'attack') {
        css.toggle('riposte', hero.counterTicks > 0);
        button.style.setProperty('--counter', `${hero.counterTicks / parry.counterWindow * 100}%`);
        text(timer, hero.counterTicks ? (Math.ceil(hero.counterTicks * 10 / HZ) / 10).toFixed(1) : '');
        css.toggle('charging', charge !== null);
        css.toggle('charged', charge === 1);
        button.style.setProperty('--charge', `${(charge ?? 0) * 100}%`);
      } else if (skill) {
        if (id === 'dodge') css.toggle('protected', !!hero.invincibleTicks);
        if (id === 'resolve') css.toggle('empowered', !!hero.resolveTicks);
        const ticks = cooldowns[id];
        const poor = hero[skill.resource] < skill.cost;
        const wasBlocked = css.contains('cooling') || css.contains('poor');
        css.toggle('cooling', ticks > 0);
        css.toggle('poor', poor);
        if (ticks || poor) css.remove('available');
        else if (wasBlocked) css.add('available');
        button.style.setProperty('--remaining', `${ticks / skill.cooldown * 100}%`);
        text(timer, ticks ? (Math.ceil(ticks * 10 / HZ) / 10).toFixed(1) : '');
      }
    }
    const camera = this.scene.cameras.main;
    const speaker = state.conversation;
    $('service').hidden = !speaker;
    if (speaker) {
      text($('service').querySelector('strong'), speaker.facility);
      text($('service').querySelector('p'), `${speaker.name}: ${speaker.dialogue}`);
    }
    if (interact && interact.id !== speaker?.id) {
      const { id, x, y, h, action } = interact;
      text($('context').lastChild, opened && id === 'chest' ? 'Examine' : action);
      const side = x < hero.x ? -1 : 1;
      const offset = interact.service ? 195 : id === 'arch' ? 153 : 123;
      prompt($('context'), true, x + side * offset, y - h / 2, camera);
    } else $('context').hidden = true;
    if (loot) {
      let x = loot.x + (loot.x < hero.x ? -105 : 105);
      if (interact) x = hero.x + (interact.x < hero.x ? 120 : -120);
      prompt($('nearby'), true, x, loot.y - 17, camera);
    } else $('nearby').hidden = true;
    this.overhead(hero, slime, charge);
  }

  slimeBarHeight(h, s) {
    const guarding = h.state === 'guard' || guardReactions[h.state];
    if (guarding && Math.abs(s.x - h.x) < 110 && Math.abs(s.y - h.y) < 50) return s.y - h.y + 138;
    return s.state === 'launched' ? 105 + s.y - this.scene.slime.y : s.state === 'chase' ? 122 : 105;
  }

  gauge(x, y, fraction, color) {
    this.bars.fillStyle(0x081226).fillRoundedRect(x - 34, y, 68, 7, 3)
      .fillStyle(color).fillRect(x - 32, y + 2, Math.round(64 * fraction), 3);
  }

  overhead(h, s, charge) {
    const g = this.bars.clear();
    const bar = (actor, height, color) => {
      if (!actor.hp) return;
      const y = Math.round(actor.y - height);
      g.fillStyle(0x081928, .94).fillRoundedRect(actor.x - 34, y, 68, 8, 3);
      g.fillStyle(color).fillRect(actor.x - 32, y + 2, 64 * actor.hp / actor.maxHp, 4);
    };
    const jumping = h.state === 'fang' || h.state === 'launched';
    const height = 161 + (jumping ? h.y - this.scene.hero.y : 0);
    bar(h, height, 0xff4947);
    if (h.hp && (h.state === 'guard' || guardReactions[h.state] || h.state === 'guard_break')) {
      this.gauge(h.x, Math.round(h.y - height) + 10, h.sp / h.maxSp, h.sp < 10 ? 0xff6843 : 0xffcf48);
    }
    this.weakened.setVisible(!!s?.weakenedTicks);
    this.weakenedTime.setVisible(!!s?.weakenedTicks);
    if (s) {
      const offset = this.slimeBarHeight(h, s);
      bar(s, offset, 0x61edc2);
      if (s.weakenedTicks) {
        const y = Math.round(s.y - offset - 17);
        this.weakened.setPosition(s.x - 19, y);
        this.weakenedTime.setPosition(s.x - 2, y).setText(`${(Math.ceil(s.weakenedTicks * 10 / HZ) / 10).toFixed(1)}s`);
      }
    }
    if (charge === null) return;
    const x = h.x + 60, y = h.y - 88;
    g.fillStyle(0x051825, .78).fillCircle(x, y, 19);
    g.lineStyle(3, charge === 1 ? 0xfff9be : 0xffc34a).beginPath()
      .arc(x, y, 15, -Math.PI / 2, Math.PI * (charge * 2 - .5)).strokePath();
    if (charge === 1) g.fillStyle(0xffe768).fillCircle(x, y, 6);
  }
}
