# Bellwood Glade animation registry

Baseline inventory: 2026-12-17. This is a living record, not a second set of [animation standards](ANIMATION_GUIDELINES.md). **Live** means present in the current game, not retroactive approval or a claim that every new QA check passed. Historical viewers may differ from live art or timing.

## Runtime sources

| Area | Inspect first |
| --- | --- |
| Gameplay timing and contacts | [Combat simulation](../phaser-preview/combat.js), [world](../phaser-preview/world.js), [regression tests](../phaser-preview/combat.test.js) |
| Player and monster frames | [Sheet loading and rendering](../phaser-preview/scene.js), [gait and guard poses](../phaser-preview/gait.js), [effects](../phaser-preview/effects.js) |
| Residents | [Routines](../phaser-preview/routines.js), [atlas index](../phaser-preview/castArt.js), [frame selection](../phaser-preview/cast.js), [world rendering](../phaser-preview/landscape.js) |
| Delivery | [Live art](../phaser-preview/art/), [packaging](../phaser-preview/pack.js), [playtest](../phaser-preview/Bellwood.html) |

## Vanguard

Live for the original and [Blue Laurel Study 02](../references/character/class/female-vanguard/study-02/Vanguard-Pair.html). The female body sheets use the same filenames with a `laurel` prefix and the same logical indices. The historical `swordsman` filename is intentional. Frame sizes below are width x height in pixels; Y is the local origin from the top, X is centered. Simulation runs at 60 ticks/s. Consult runtime sources for exact state and event mappings.

| Live action | Body sheet and origin | Notes |
| --- | --- | --- |
| Base poses, combo, Heavy Strike, dodge, reactions and Crescent Slash | [swordsman.png](../phaser-preview/art/swordsman.png) 208x152, normally bottom; frame 8 uses 0.73 normalized Y | Check state-specific positioning and effects in the scene. |
| Walk | [walk.png](../phaser-preview/art/walk.png) 160x160, Y 138 | Eight directions; 36 cycle poses plus 12 transitions and a rest per direction. 72 px at 120 px/s = 0.60 s. |
| Run | [run.png](../phaser-preview/art/run.png) 192x192, Y 152 | Eight directions; 32 cycle poses. 144 px at 324 px/s = 0.44 s approximately. Live boot lift differs from [early studies](../references/character/movement/). |
| Guard, movement, impacts and Perfect Parry | [guard.png](../phaser-preview/art/guard.png) 224x184, Y 166; [guardvertical.png](../phaser-preview/art/guardvertical.png) 176x168, Y 152 | Aim and travel are independent. |
| Guard Break | [backfall.png](../phaser-preview/art/backfall.png) 224x184, Y 166, then guard sheet | 90 backfall frames then the planted rise, 120 ticks total. [Earlier studies](../references/character/guard/) are not the full live backfall. |
| Blade Rush | [rush.png](../phaser-preview/art/rush.png) 256x144, Y 128 | [Study](../references/character/class/Blade-Rush-Review.html); live travel changed. |
| Rising Fang | [fang.png](../phaser-preview/art/fang.png) 256x184, Y 172 | [Study](../references/character/class/Rising-Fang-Review.html); live travel changed. |
| Eclipse | [eclipse.png](../phaser-preview/art/eclipse.png) 224x144, Y 128 | [Study](../references/character/class/Eclipse-Review.html); live radius differs, pull is study-only. |
| Iron Resolve | [resolve.png](../phaser-preview/art/resolve.png) 256x192, Y 180 | [Study](../references/character/class/Iron-Resolve-Review.html); distinguish the salute from the persistent buff effect. |
| Thousandfold Edge | [edge.png](../phaser-preview/art/edge.png) 272x176, Y 164 | [Study](../references/character/class/Thousandfold-Edge-Review.html); separate echo, trail and impact art. |

## Aetheria Village

The fifteen animated village residents use trimmed WebP atlases with a logical 208x152 frame and foot origin (104, 152). The [atlas index](../phaser-preview/castArt.js) maps each key to its file, period, logical order and unique rectangles. Logical frames are not necessarily unique drawings.

| Live group | Key to character | Motion and review evidence |
| --- | --- | --- |
| Facility specialists | `guild` Nell, `arena` Valen, `ascension` Soren, `training` Perrin, `forge` Bram, `equipment` Rhea, `arcane` Lyra, `identity` Elia, `store` Iris, `storage` Tess | [Approved Study 04](../references/character/aetheria-cast/study-01/Village-Life-04.html), [lineup](../references/character/aetheria-cast/study-01/01-Lineup.png). 291 logical frames each; work, leisure, local profile walks, greeting and reversible transitions. |
| Guide and patrol | `plaza` [Oren](../phaser-preview/art/oren.webp), `guard` [Corin](../phaser-preview/art/corin.webp) | 371 logical frames each. Plaza circuit and extended street patrol; interruptible for dialogue. |
| Ambient street cast | `baker` [Pippa](../phaser-preview/art/pippa.webp), `courier` [Finn](../phaser-preview/art/finn.webp), `gardener` [Luma](../phaser-preview/art/luma.webp) | 371 logical frames each. Noninteractive routes, pauses and waves. Like the guide and guard, use profile, front and rear walking banks, not eight unique direction sheets. |
| Golden Bell Inn | `host` Mira | Separate [legacy villagers sheet](../phaser-preview/art/villagers.png), 144x168. Existing whole-sprite idle scaling is legacy behavior, not a reference for new motion. |

## Creatures and studies

- **Forest Slime - live:** [slime.png](../phaser-preview/art/slime.png), 128x112, bottom center. Inspect the scene and combat simulation for state timing and vertical offsets.
- **Monster toughness - study only:** [Break review](../references/character/class/Break-Review.html). Not part of the live game's monster behavior.

## Revision log

Add a record when work starts. Update it at each [workflow](ANIMATION_WORKFLOW.md) gate. Preserve previous approvals and link superseding revisions rather than overwriting their evidence. Record approvals only when explicitly given; leave missing evidence marked pending.

```text
ID / revision / date / supersedes:
Subject, appearances, action, directions and scope:
Status: planned | keys in review | keys approved | preview in review | integration approved | integrated | superseded
Baseline, identity references and reusable assets:
Frame size, origin, trim, pose count, holds and loop:
Duration, stride, gameplay ticks/events and timing deviations:
Key sheet / key approval date and evidence:
Playable preview / assessment / limitations:
QA results, defects and untested cases:
Integration approval date, scope and evidence:
Live assets, runtime mapping, tests, build and browser verification:
```
