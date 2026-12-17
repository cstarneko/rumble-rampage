# Vanguard | Bellwood Glade

**Approved prototype design — 16 December 2026.** This is the source of truth
for Vanguard. These decisions supersede conflicting earlier values. Do not
change the approved defensive timings without further approval.

## Current delivery boundary

| Phase | Scope |
| --- | --- |
| 1 | Rename Swordsman to Vanguard. Separate player, character and class identity. Preserve character data, artwork and gameplay. |
| 2 | Update controls, prompts and the illustrated hotbar. Move Crescent Slash to **1** and interaction to **G**. Retire the Whirlwind button and binding, not its underlying mechanic or tests. |
| 3 | Design the bottom EXP bar and simplify the character panel. Display the simulation's current values; defer progression tuning, growth tables and new rewards. |
| 4 | Blade Rush on **2** — approved two-handed Study 05, playable. |
| 5 | Rising Fang on **3** — approved shoulder tackle and jumping slash Study 02, playable. |
| 6 | Eclipse on **4** — approved rapid sweep and kneeling recovery Study 02, playable with Weakened. |
| 7 | Iron Resolve on **E** — playable with a 20 s defensive buff and 30 s cooldown. |
| 8 | Thousandfold Edge on **Q** — playable with six hits and a final stagger, without a Perfect Parry bonus. |
| 9 | [Blue Laurel](./female-vanguard/study-02/Vanguard-Pair.html) — selectable female appearance for the same Vanguard. |

**Staging rule:** Build the skills before applying and testing the approved
combat balance together. Keep earlier combat timings, damage, resource costs
and cooldowns until that pass. Show actual live values for playable actions.

The [Break study](./Break-Review.html) is an experiment, not a live balance
change. Each slime starts with four provisional toughness points and loses
one per damaging hit. At zero, the gauge stays empty for 300 ticks (5 s),
including 18 ticks of recovery. Additional hits neither extend Break nor
gain extra damage. Recovery or respawn restores full toughness. Other monster
values are deferred. Players use SP instead of monster toughness.

Do not implement new skills until the UI and EXP display work and their
animation sheets have been approved. The values below describe the **final
target**, not a claim that every mechanic is already playable.

## Class identity

Vanguard is an agile melee duelist, not a slow tank. Fast combinations,
charged finishers, deliberate movement, precise defense and a tactical
debuff reward good decisions at close range. Take inspiration from classic
fantasy action RPGs while keeping the designs, artwork and animations original.

- **Class ID:** `vanguard`. A player ID identifies the player; a character ID
  identifies one character. Neither is the class ID. Multiple characters may
  share this class. Keep character name and class label separate.
- Migrate legacy `swordsman` class references without losing existing player
  or character IDs, custom names, skill assignments, levels, EXP or stats.
  Legacy art filenames and historical reference sheets need not be renamed.
- Keep Phaser and **JavaScript**. Do not rebuild the game, migrate to
  TypeScript, add the other four classes or implement networking in this revamp.
- Preserve the blue spiky hair, flowing red scarf, white-and-gold outfit,
  dark blue trousers, brown boots and blue sword. Preserve the forest and
  village, sound, movement, approved poses and current animation style.
- Click the top-left portrait to toggle between the original male Vanguard
  (default) and Blue Laurel. The preference is local to the browser and
  independent of combat state. Both appearances use the same frame indices,
  movement, hitboxes, damage, skill costs and cooldowns. Full customization
  is outside this phase.

## Controls and resources

Use WASD to move, Shift to walk, the cursor to aim and M for the world map.
Keep left-click interaction with eligible objects. **R is unassigned.**
Q is exclusively the ultimate; E is exclusively the class ability.

MP powers magical sword energy, enhancements and the ultimate. SP pays for
physical techniques, movement and defense. Keep costs configurable. Use a
shared **ATK** stat for skill damage, not a hardcoded basic-combo hit. Preserve
the feel of the three-hit combo.

| Input | Action | MP | SP | Cooldown | Result |
| --- | --- | ---: | ---: | ---: | --- |
| LMB click | Basic Attack | 0 | 0 | — | Three-hit combo; counter during the parry window |
| LMB hold | Heavy Strike | 0 | 15 | — | Charged finisher; consumes Sword Rhythm |
| RMB hold | Block | 0 | 5 per blocked hit | — | Reduced damage and recoil animation |
| Timed RMB | Perfect Parry | 0 | 0 | — | Negate, stagger and enable a counter |
| Space | Dodge / Perfect Dodge | 0 | 15 | 1.5 s | Evade; precise timing can grant invincibility |
| 1 | Crescent Slash | 20 | 0 | 5 s | 150% ATK |
| 2 | Blade Rush | 0 | 25 | 8 s | 50% + 60% + 90% = 200% ATK |
| 3 | Rising Fang | 0 | 20 | 10 s | 140% ATK |
| 4 | Eclipse | 0 | 15 | 8 s | 120% ATK once per target |
| E | Iron Resolve | 25 | 0 | 30 s | Defensive enhancement for 20 s |
| Q | Thousandfold Edge | 60 | 0 | 75 s | 6 hits at 80% ATK each = 480% ATK |
| F / G | Loot / Interact | 0 | 0 | — | Nearby items / NPCs and objects |

## Defense

### Block, Perfect Parry and counter

Hold RMB to guard toward the cursor while moving at half speed. Preserve
directional poses, dedicated block impacts, small blue-white sparks, muted
metallic audio and visual recoil without normal hurt or knockdown. Both
normal and heavy blocks cost 5 SP per hit at final balance. Unparryable
attacks remain blockable and dodgeable; they never grant Perfect Parry.
Guarded steps follow actual travel rather than aim. Keep the stance wide,
lift the moving boot only 3 px and settle back into guard on stopping.

Time RMB within the existing 0.15 s window against a normal hit to negate
damage and stagger the attacker for 0.6 s. Preserve the gold title, gold-blue
contact sparks, distinctive clash, brief hit-stop and subtle shake. Pulse the
LMB border with a circular 1 s countdown. LMB spends the opportunity once for
the existing special counterattack at 150% normal damage.

### Perfect Dodge

- Dodge lasts 0.3 s with 0.2 s normal evasion. Only an actual avoided normal
  or unparryable attack inside the 0.15 s perfect window grants **2.0 s of
  invincibility**. Space alone grants no reward.
- Stay fully visible and targetable. Keep the cyan-gold outline, particles,
  ground ring, shield impact and countdown. Negate all incoming damage,
  including delayed and area damage, without interrupting movement or attacks.
- **No chaining, refreshing or stacking.** A dodge started during invincibility
  is a normal dodge only. It still costs 15 SP and requires the regular 1.5 s
  cooldown. The original timer continues; Perfect Dodge never resets or
  bypasses the dodge cooldown. Simultaneous hits cannot grant extra rewards.
- After expiry, another eligible dodge can succeed if cooldown and timing
  requirements are met. Never apply stealth or lose enemy targeting.

### Guard break

The overhead guard gauge mirrors SP. An exact-cost block takes reduced
damage, then breaks guard at zero SP. Insufficient SP means full damage.
Both cause **2.0 s of recovery** in live combat. A free Perfect Parry at
zero SP does not break guard.
Recoil backward up to 120 px over 20 ticks, stopping at obstacles. Land
face-up at tick 20 and stay down until tick 60. Sit up, draw a knee under
the body and join the planted-sword rise at tick 90. No voluntary movement, attacks, skills, blocking
or dodging during recovery. Return to idle or held guard at completion.

## Ability behavior and art direction

The four regular skills are blockable, parryable and dodgeable, including
Perfect Dodge. Keep timing readable and provide real defensive opportunities.

| Ability | Combat behavior | Visual and sound direction |
| --- | --- | --- |
| Crescent Slash | Fast mid-range physical sword-energy projectile aimed at the cursor. | Preserve the bright blue crescent, sharp swing, energy trail and impact sparks. |
| Blade Rush | Advance up to 240 px along the initial direction. No tracking after activation. Leave gaps to defend or evade. Perfect Parry on any strike interrupts the remainder. | Two-handed mid-dash cut into a horizontal cross slash. Three contacts, no separate finisher. |
| Rising Fang | Advance up to 168 px along the initial direction. Upward launch: 0.5 s PvE, 0.35 s PvP. Avoid long control chains. | Shoulder tackle into a two-handed jumping slash, with a blue-gold arc and a bent-knee landing. |
| Eclipse | One fast 360-degree slash (0.20 s), 180 px radius. Hit each enemy at most once per activation. Not a prolonged spin. | Brake on one knee, then rise to guard. Circular blue-gold trail, ground ring, small stagger, quick whoosh, sharp metallic hit and subtle magical debuff cue. |
| Iron Resolve | For 20 s, reduce block SP cost by 30% and reduce recoil. Increase successful parry counter damage by 25%. Never automate parries or extend their window. The 30 s cooldown starts on activation, leaving 10 s without the buff. | Gold wings, halo and sword glow persist throughout the buff, distinct from cyan invincibility. |
| Thousandfold Edge | Lower the sword into a focused stance. Deliver five rapid directional slashes and a sixth, cross-shaped strike that briefly staggers. Both arms of the cross count as one hit. Allow dodging and reduced damage through blocking. | Blue energy gathers along the blade. Leave a short glowing afterimage after each slash, then a much larger luminous cross on impact. Keep the windup readable and avoid prolonged stun. |

### Motion references

Blade Rush and Rising Fang cover twice the ground distance of their original studies
without changing frame timing. Terrain and close targets can shorten travel.

- **Blade Rush** — [Dash Slash](https://dnsea.fandom.com/wiki/Dash_Slash):
  swing during the dash rather than after stopping. **Study 05 (approved)**
  keeps both hands on the sword for the mid-dash cut (F10)
  and horizontal cross slash: an outward sweep (F26) and a return sweep
  (F36). The trails form a shallow X. Three hits total, no overhead finisher.
  Live contacts occur at 100, 184 and 240 px on an open path. Compare the
  one-handed Study 04 at identical timing and travel in the
  [animated review](./Blade-Rush-Review.html).
  Keep the three-hit sequence on **2**, with no tracking or launch.
  The prototype defaults to 24 ATK (12, 14 and 22 damage, rounded per
  contact). It uses the approved side poses and existing front/back combat
  poses for steep aim. This does not retune any earlier skill.
- **Rising Fang** — [Rising Slash](https://dnsea.fandom.com/wiki/Rising_Slash):
  **Study 02 (approved and implemented)** shows the Vanguard driving his shoulder
  into the slime at F11. The slime recoils before the Vanguard jumps with
  the rising slash at F20, the only damaging hit (140% ATK). He tucks his
  knee at F30 and lands at F42. The slime lands at F50 for PvE or F41 for
  PvP. Live travel reaches 124 px at the tackle, 134 px at the slash
  and 168 px by landing on an open path. The prototype uses the
  approved side poses and existing front/back poses for steep aim. Only an
  undefended, nonlethal slash launches a target (34 damage at 24 ATK).
  The 60-frame, 60 fps study compares both timings; PvP is not yet playable.
- **Eclipse** — [Eclipse](https://dnsea.fandom.com/wiki/Eclipse):
  **Study 02 (approved and implemented)** halves the original sweep time. The hips
  lead the two-handed turn from F05 to F17 (0.20 s). F10 checks the entire
  180 px radius once (29 damage at 24 ATK). The live sweep and ground ring
  reach twice the study's original 90 px radius. The Vanguard brakes, plants his rear knee at F21, lifts
  his gaze through F29, then rises to guard by F41 (0.70 s total at 60 fps).
  The viewer starts at full speed and includes Study 01 for comparison. The broken
  sword marks Weakened. The default reaction is a brief stagger; the viewer's
  optional 24 px inward pull explores the reference without changing the
  approved combat rules.

- **Iron Resolve — Study 01 (implemented):** Brace and raise the sword in
  both hands. A winged gold crest flashes at F24. In live combat it settles
  into a smaller pulsing crest and halo behind the player for the rest of
  the buff, alongside the blade glow.
  Casting while guarding preserves the stance and elapsed parry window.
  With current live costs, normal and heavy blocks cost 3.5 and 7 SP
  respectively. Recoil is visually softer; chip damage and recovery timing
  are unchanged. An earned counter deals 34 damage instead of 27.
  The gold status timer counts down separately from the E slot cooldown.
  The viewer can loop the activation or run the full 30 s cycle.
- **Thousandfold Edge — Study 01 (implemented):** Inspired by the speed of
  Dragon Nest and the precision of GBF Relink. Lower the sword, gather blue
  light and change the angle of each two-handed slash. F28, F36, F44, F52
  and F60 leave brief afterimages. After a pause, F76 delivers a single
  cross impact and short stagger. The full study is 108 frames at 60 fps.
  Spend 60 MP and start a 75 s cooldown on activation. Each hit deals 80%
  ATK, rounded separately (19 per hit at 24 ATK). The last hit staggers a
  surviving, undefended target for 0.6 s. The gold parry comparison remains
  in the viewer only. Perfect Parry grants no bonus to Q.

These are motion cues only. Keep Vanguard's artwork, controls and balance.

### Weakened

Eclipse reduces outgoing attack damage by **15%** for **4 s in PvE** or
**2.5 s in PvP**. Apply only on a damaging, undefended hit. Block chip damage
does not qualify. Parries, dodges and immunity also prevent application.
Repeated applications refresh duration, never potency. Show a broken-sword
icon above the enemy and remaining time when selected. The prototype shows
the countdown above the single Forest Slime without requiring selection.

### Sword Rhythm

Each correctly timed basic follow-up earns one stack within a configurable
**120 ms** timing window. Carry stacks between combos, up to three. Expire
after **6 s without gaining a stack**. A missed window neither removes stacks
nor delays ordinary attacks. Heavy Strike consumes all stacks for **+5%,
+10% or +15%** damage. Use a subtle golden sword pulse, timing sound, small
stack indicator and brighter empowered finisher.

## HUD and EXP

The approved **Option B crystal HUD** is the live layout. Only the
[interactive comparison](./Vanguard-HUD-Review.html) supports **H** to
switch back to the [original Phase 3 layout](./Vanguard-HUD.png).
The minimap tracks the player, enemy and landmarks. The collapsible objective
illustrates the first slime defeat without changing progression or rewards.

```text
Portrait   Character name    Lv.10                     Minimap / Clock
           Vanguard                                    Main quest

                             SP
 HP  [LMB] [RMB] [Space]   [1] [2] [3] [4]   [E] [Q]   [F] [G]  MP
 Lv.10  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  45 / 100 EXP   45.0%
```

- Keep the top-left portrait and visible current/maximum HP (red), MP
  (blue) and SP (gold). No second EXP meter. Rhythm arrives with the passive.
- Center the four numbered skills. Use illustrated icons, small key labels,
  gold borders, cooldown overlays and timers, costs, tooltips, disabled
  states and ready highlights. Give E a unique class frame and Q a larger
  ornate gold frame, distinctive cooldown and ready glow. Keep utilities compact.
- Place one long, slim EXP bar near the bottom edge below the hotbar, visible
  during exploration and unobtrusive in combat. Use a dark translucent base,
  gold accents and an emerald fill. Show level, current and required
  EXP and the correct percentage to one decimal place. The numbers above
  illustrate the layout, **not** a new progression scale.
- Verify no overlap at 1280×720, 1366×768, 1600×900 and 1920×1080.
- Final progression: animate gains and show `+EXP`. Complete the current bar,
  show `LEVEL UP!` with a fantasy sound, update level and class-based maximum
  HP/MP/SP, then continue with all excess EXP. Keep reward rules, configurable
  progression tables and level processing outside the HUD. Exact progression
  and stat growth are deferred.

## Approval gates and skill phases

Before each new skill, present an animation sheet with startup, active,
impact and recovery poses. Match proportions, pixel density, stable origins,
natural movement and sword placement. Never replace production artwork
without approval. Preserve the [movement](../movement/) and [guard](../guard/)
references, including eight-direction locomotion and guard-break recovery.

| Phase | Deliverable |
| --- | --- |
| 4 | Blade Rush — [pose sheet](./Blade-Rush-Reference.png) and [animated review](./Blade-Rush-Review.html). Approved and implemented. |
| 5 | Rising Fang — [pose sheet](./Rising-Fang-Reference.png) and [animated review](./Rising-Fang-Review.html). Approved and implemented. |
| 6 | Eclipse and Weakened — [pose sheet](./Eclipse-Reference.png) and [animated review](./Eclipse-Review.html). Approved and implemented. |
| 7 | Iron Resolve — [pose sheet](./Iron-Resolve-Reference.png) and [animated review](./Iron-Resolve-Review.html). Implemented. |
| 8 | Thousandfold Edge — [pose sheet](./Thousandfold-Edge-Reference.png) and [animated review](./Thousandfold-Edge-Review.html). Implemented without the optional parry enhancement. |
| 9 | Sword Rhythm |
| 10 | Apply and test the approved balance together. Verify combat, PvE and PvP interactions, defensive lockouts, resource checks and regression coverage. |

For each phase, describe affected systems and files, implement only that
scope, test it, verify existing behavior and report limitations.

## Multiplayer boundary

The target is one persistent online world, initially for 2–8 players. The
prototype simulates locally, not as a separate offline game mode. Keep
PvE and PvP values independently configurable. The future server owns
identity, movement, skill activation, resource spending, cooldowns, hit
detection, damage, debuffs, blocking, parries, dodge timing, invincibility
and its no-refresh rule, guard break, death, respawn and EXP. Clients send
intent and display authoritative results, never report successful defenses,
damage or rewards as fact.
