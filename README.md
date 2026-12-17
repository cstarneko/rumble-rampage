# Rumble Rampage

## Playtest

Open [Bellwood.html](./phaser-preview/Bellwood.html) in a browser. On a fresh checkout, run `npm ci` and `npm run build` from `phaser-preview` to generate it first. This self-contained Phaser prototype includes Aetheria Village and Bellwood Glade.

**Vanguard appearance:** Click the top-left portrait to switch between the original male Vanguard and Blue Laurel, the female Vanguard. The game remembers the selection in this browser when local storage is available. Switching changes the artwork, not your character, position, resources, cooldowns or combat timing.

**Aetheria Village:** Start south of the Central Plaza fountain. Walk around the notice board to reach the blue Guild to the west or the red Arena to the east. Press **G** near a marked NPC for directions, or **M** to see all eleven facilities. Continue east past the Arena for Bellwood Glade. The south road through Market Lane leads to the Golden Bell Inn. The facility conversations are previews; matchmaking, expeditions, shop systems and networking are not enabled.

**Village life:** The ten [Study 04 residents](./references/character/aetheria-cast/study-01/Village-Life-04.html) take short walks, work and relax near their stations. Oren guides visitors by the plaza fountain, and Corin patrols between the Arena and the north road. Pippa the baker, Finn the courier and Luma the gardener wander at different speeds, choosing their own turns and stops. These three passersby never block a path or take over a talk prompt.

Map pins mark the facilities; the talk prompt follows the resident. Approach to get their attention, then press **G** or click the resident to see their greeting and dialogue. Press **Esc**, click **Close**, or walk away to let them resume. With the map open, **Esc** closes the map first.

**Vanguard controls:** WASD to move, Shift to walk, mouse to aim, LMB to attack (hold to charge), RMB to guard or parry, Space to dodge, **1** for Crescent Slash, **2** for Blade Rush, **3** for Rising Fang, **4** for Eclipse, **E** for Iron Resolve, **Q** for Thousandfold Edge, **G** to interact, **F** to loot, **M** for the map. R is unassigned.

The crystal HUD is the default. Ruby HP and sapphire MP flank the hotbar, with gold SP above and emerald EXP below. Click the minimap to open the world map. The collapsible Main quest tracks the first slime defeat for this session only and grants no rewards.

**Blade Rush** costs 25 SP and has an 8 s cooldown. Aim before activating: the mid-dash cut and two crossing slashes follow the initial direction for up to 240 px. A Perfect Parry stops the sequence.

**Rising Fang** costs 20 SP and has a 10 s cooldown. Dash up to 168 px, shouldering an enemy back before jumping into a single 140% ATK slash. The shoulder deals no damage. An undefended slash launches a surviving Forest Slime for 0.5 s.

Both skills shorten their approach against close enemies to keep them in reach. The motion studies below show the original distances; live travel is doubled at the same animation speed.

**Eclipse** costs 15 SP and has an 8 s cooldown. Sweep once in a 180 px radius for 120% ATK and brake on one knee. The ground ring marks the live radius, twice the range of the motion study. An undefended hit briefly staggers the slime and reduces its outgoing damage by 15% for 4 s. The broken sword shows the remaining time. The pull is a comparison option in the viewer only.

**Iron Resolve** costs 25 MP and lasts 20 s. Its 30 s cooldown starts on activation. The golden wings and halo pulse behind you until the buff ends. Blocks cost 30% less (3.5 SP normal, 7 SP heavy), recoil is softer and Perfect Parry counters deal 25% more damage (27 to 34). Press E while guarding to keep your stance without restarting the parry window.

**Defense:** The gold gauge below your overhead HP shows actual SP while guarding and recovering. A block that uses your last SP still reduces damage, then breaks guard. Insufficient SP means full damage and the same break. Guard Break pushes you back up to 120 px. You land on your back, sit up and rise from one knee. The whole recovery takes 2 s. A Perfect Parry is free. Perfect Dodge grants 2 s of invincibility; dodging again after the 1.5 s cooldown cannot extend it.

**Thousandfold Edge** costs 60 MP and has a 75 s cooldown. Aim before casting. Five rapid cuts and a single cross-shaped finisher each deal 80% ATK (480% before per-hit rounding). An undefended final hit staggers a surviving target for 0.6 s. Perfect Parry does not enhance this skill.

Bellwood Glade has drifting lights, cool canopy shadows and sunbeams that fade at night. Look for Crescent Slash's brighter wave, Blade Rush's blue echoes, Rising Fang's rising sparks, Eclipse's violet vortex, Iron Resolve's gold halo and Thousandfold Edge's blue cross.

## Project files

The active project lives in [`phaser-preview/`](./phaser-preview/). The design references below are separate from the [art the game loads](./phaser-preview/art/).

**Animation development:** Start with the [Bellwood animation skill](./.github/skills/bellwood-animation/SKILL.md) and [animation guidelines](./docs/ANIMATION_GUIDELINES.md). The [registry](./docs/ANIMATION_REGISTRY.md) distinguishes live assets from review studies.

| Area | Where to look |
| --- | --- |
| Combat rules and tests | [Combat simulation](./phaser-preview/combat.js), [tests](./phaser-preview/combat.test.js) |
| Character movement and presentation | [Input](./phaser-preview/input.js), [animation selection](./phaser-preview/gait.js), [game scene](./phaser-preview/scene.js) |
| World and exploration | [World state](./phaser-preview/world.js), [region rendering](./phaser-preview/landscape.js) |
| Aetheria Village | [Live Tiled data](./phaser-preview/aetheria.js), [approved navigation study](./references/world/aetheria-navigation/Navigation.html) |
| Feedback and interface | [Effects](./phaser-preview/effects.js), [audio](./phaser-preview/audio.js), [shared HUD](./phaser-preview/hud.js), [crystal HUD](./phaser-preview/crystal.js) |

From `phaser-preview`, run `npm ci` if dependencies aren't installed, `npm test` to run the tests, and `npm run build` to regenerate the playtest file.

The village uses the same 80 × 80 Tiled data in Phaser and the fixed-step simulation. The 32 px walkable and collision layers govern foot positions, not the background image. `new World(character, slot)` accepts arrival slots 1–8 (default 1); these are layout anchors, not connected players. The five gathering areas and non-blocking NPCs keep the entrances open.

## Reference library

**Class design:** [Vanguard — approved design and delivery phases](./references/character/class/vanguard.md). The original Swordsman filenames are preserved for historical artwork.

**[Female Vanguard — Blue Laurel, Study 02](./references/character/class/female-vanguard/study-02/Vanguard-Pair.html)** compares the two playable appearances on the same timeline. Choose a movement direction, scrub a contact frame, or turn off effects to inspect the poses. [Previous Silverstar study](./references/character/class/female-vanguard/Vanguard-Pair.html).

[Concept](./references/character/class/female-vanguard/study-02/01-Concept.png) · [Eight directions](./references/character/class/female-vanguard/study-02/02-Directions.png) · [Walk](./references/character/class/female-vanguard/study-02/03-Walk.png) · [Run](./references/character/class/female-vanguard/study-02/04-Run.png) · [Combat](./references/character/class/female-vanguard/study-02/05-Combat.png) · [Skills](./references/character/class/female-vanguard/study-02/06-Skills.png)

**[Option B — playable HUD comparison](./references/character/class/Vanguard-HUD-Review.html)** opens in Bellwood Glade. Press **H** to switch between the crystal HUD and the original layout during play. Click the minimap or press **M** for the world map. Click **Main quest** to collapse the sample objective. This study uses live combat and resources, but the objective is display-only and grants no rewards. Rebuild it separately with `node pack.js --hud-study` from `phaser-preview`.

**[Break / stagger study](./references/character/class/Break-Review.html)** keeps monster toughness separate from the main game. Approach the slime and use **Q**. Each damaging hit removes one of its four provisional toughness points. At zero the gauge stays empty for 5 s, including 0.3 s of recovery, then refills. Further hits neither extend Break nor gain extra damage. Player defense uses the same SP rules as the main game. From `phaser-preview`, build with `node pack.js --break-study` and test with `node --test ../references/character/class/break-world.test.mjs`.

### Vanguard skills

| Skill | Reference sheet | Motion preview |
| --- | --- | --- |
| 2 — Blade Rush | [Three strikes, twelve key poses](./references/character/class/Blade-Rush-Reference.png) | [Interactive motion study](./references/character/class/Blade-Rush-Review.html) |
| 3 — Rising Fang | [Shoulder tackle and jumping slash](./references/character/class/Rising-Fang-Reference.png) | [Compare PvE and PvP launch timing](./references/character/class/Rising-Fang-Review.html) |
| 4 — Eclipse | [Rapid sweep and one-knee finish](./references/character/class/Eclipse-Reference.png) | [Compare the new and original turns](./references/character/class/Eclipse-Review.html) |
| E — Iron Resolve | [Sword salute and golden crest](./references/character/class/Iron-Resolve-Reference.png) | [Activation and full 30 s cycle](./references/character/class/Iron-Resolve-Review.html) |
| Q — Thousandfold Edge | [Five cuts and cross impact](./references/character/class/Thousandfold-Edge-Reference.png) | [Six contacts and viewer-only parry effect](./references/character/class/Thousandfold-Edge-Review.html) |

### Vanguard movement

The original studies below show the earlier high steps. Live walking (120 px/s) and running (324 px/s) now use lower boot lift and shorter projected strides, especially north and south. Speed and footfall timing are unchanged.

| Animation | Reference sheet | Motion preview |
| --- | --- | --- |
| Eight-direction walk | [Walk sheet](./references/character/movement/Swordsman-Walk-Reference.png) | [Interactive viewer](./references/character/movement/Swordsman-Walk-Review.html), [GIF](./references/character/movement/Swordsman-Walk-Cycles.gif), [GIF download (ZIP)](./references/character/movement/Swordsman-Walk-Cycles.zip) |
| Eight-direction run | [Run sheet](./references/character/movement/Swordsman-Run-Reference.png) | [Interactive run comparison](./references/character/movement/Swordsman-Run-Review.html) |

### Vanguard guard

Hold RMB and move with WASD to try the low guard shuffle. Feet follow the actual direction of travel, including strafing and backpedaling, while the upper body faces the cursor. Releasing movement settles the boots into the planted stance.

| Animation | Reference sheet | Motion preview |
| --- | --- | --- |
| Side guard | [Lowered-sword guard poses](./references/character/guard/Swordsman-Guard-Reference.png) | |
| Up/down guard | [North and south guard poses](./references/character/guard/Bellwood-Directional-Guard-Reference.png) | |
| Guard-break recovery | [Seven-stage recovery sheet](./references/character/guard/Swordsman-Recovery-Reference.png) | [Interactive viewer](./references/character/guard/Swordsman-Recovery-Review.html), [GIF](./references/character/guard/Swordsman-Recovery-Review.gif) |

### Combat and world captures

- **Gameplay demos:** [Perfect Dodge invincibility](./references/combat/perfect-dodge.webm), [guard and guard break](./references/combat/guard-break.webm)
- **Earlier combat screenshots:** [Perfect Dodge](./references/combat/Bellwood-Perfect-Dodge.png), [Perfect Parry](./references/combat/Bellwood-Perfect-Parry.png)
- **World screenshots:** [Aetheria Village by day](./references/world/Aetheria-Village.png), [by night](./references/world/Aetheria-Night.png), [Bellwood Glade and HUD](./references/world/Bellwood-Glade-HUD.png)
