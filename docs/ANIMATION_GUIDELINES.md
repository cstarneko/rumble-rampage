# Bellwood Glade animation guidelines

This is the **primary source of truth for animation standards**. It applies to new work and revisions: playable characters and all appearances, NPCs, monsters, bosses, environmental characters, locomotion, combat, defense, evasion, recovery, skills and job promotions.

Before creating or modifying animation, read this document and the four companions:

| Document | Owns |
| --- | --- |
| [Character style guide](CHARACTER_STYLE_GUIDE.md) | Approved visual references and how to compare them |
| [Animation registry](ANIMATION_REGISTRY.md) | Live assets, studies, approval records and known differences |
| [Animation workflow](ANIMATION_WORKFLOW.md) | Production stages, deliverables and approval gates |
| [Animation QA checklist](ANIMATION_QA_CHECKLIST.md) | Verification steps and evidence |

Keep these documents current. Define a standard here once; link to it elsewhere. Historical studies and registry entries describe work, not new rules. An animation request is not permission to change approved mechanics or redesign a character. If the requested motion conflicts with an approved constraint, identify the conflict and obtain direction before changing it.

## Identity and scale

Use original, colorful fantasy pixel art with youthful anime-inspired characters, expressive faces, appealing clothing, readable detail and distinct silhouettes. Use the approved Vanguard as the primary human proportion and pixel-density reference. Adapt anatomy to the subject; a slime or boss need not have human proportions.

Preserve approved hair, face, clothing, weapons, accessories, proportions and palette unless explicitly asked to change them. Maintain scale, lighting direction and pixel density through every pose and direction. Larger canvases may accommodate motion; they do not justify resizing the body. Keep the same world-space ground anchor across sheets, including trimmed frames and mirrored views.

## Motion and transitions

- Establish clear key poses and readable silhouettes. Show anticipation, weight transfer, contact, follow-through, secondary motion and settling where appropriate. Time each beat for its purpose.
- Move articulated parts. Breathe through slight chest, collar and shoulder changes; let hair, cloth and accessories lag and settle. Keep face size, texture detail and grounded feet stable. Never fake breathing or walking with whole-sprite rocking, rotation or scaling.
- Connect poses through intentional transitions, including turns, starts, stops, interruptions and return to idle. At a loop seam, match support, direction and momentum, not just the outline.
- Reject sliding feet, one-leg cycles, missing or extra limbs, detached parts, weapon drift, unexplained scale changes, jitter, snapping and accidental duplicate frames. Use timed holds deliberately. Shared atlas cells are fine when they represent intentional reuse.
- Inspect every drawing, including generated art and mirrored views. A generated sheet, a passing build or a convincing single frame is not proof of good motion.

## Walking and running

Support eight movement directions: north, northeast, east, southeast, south, southwest, west and northwest. Check all eight in motion. Mirroring is acceptable only when it preserves identity, handedness and action readability.

Walk with alternating contacts, a planted support foot, natural weight transfer, counter-swinging arms and subtle torso motion. Run with alternating strides, purposeful forward lean, coordinated arms, consistent rhythm and controlled secondary motion. Distinguish an intentional flight phase from floating or sliding.

Drive gait phase from **actual travel after collision resolution**, not input duration or rendering FPS. For constant speed, cycle duration = world pixels per full stride / pixels per second. Preserve the leading leg across speed changes. When guarding, feet track travel while the upper body tracks aim. Settle into a planted stance when blocked or stopped.

## Combat, skills and recovery

Map anticipation, startup, active frames, impact, follow-through and recovery to the action timeline. Mark inapplicable stages explicitly rather than inventing an attack for a defensive or noncombat action. Synchronize contacts, movement, sound and effects with gameplay events. Effects must not obscure the silhouette, telegraph or threat area.

| Action | Motion intent |
| --- | --- |
| Basic attacks and combos | Fast startup, distinct arcs and clear links; make the finisher read as stronger. |
| Heavy Strike | Committed anticipation, weight transfer and decisive follow-through. |
| Block and Block Impact | Stable brace, then controlled backward recoil proportional to impact. |
| Perfect Parry | Sharp, readable deflection distinct from absorbing a hit. |
| Dodge and Perfect Dodge | Responsive directional evasion and controlled landing. Distinguish the perfect result without implying extra invulnerability. |
| Guard Break and recovery | Lose balance believably. Vanguard is pushed backward, falls onto the back, sits up and rises through one knee. Never substitute an unrelated attack pose for recovery. |
| Skills and promotions | Show preparation, release or transformation and a clean settle. Keep persistent effects readable for the actual state duration. A promotion changes identity only as approved. |
| Monsters and bosses | Telegraph intent before contact. Distinguish windup, danger, hit reaction, recovery and defeat at gameplay scale. |

Phaser presents simulation state; animation playback does not decide hits, cooldowns, invulnerability, collision or input locks. Keep equivalent appearances on the same gameplay timeline.

## NPC personality

Give each important NPC a primary idle, secondary variation, looking around, small gestures, profession-specific activity, greeting and a transition back to idle. Vary pauses, activity order and attention so the character does not mechanically repeat one loop. Blend into acknowledgment and greeting, then resume the interrupted activity or settle naturally.

- **Blacksmith:** hammer, inspect work, adjust goggles or wipe sweat.
- **Guild Receptionist:** read, write, organize scrolls and greet visitors.
- **Arena Master:** practice, adjust equipment, stretch or salute.

Keep environmental performances subordinate to navigation and combat readability. Ambient passersby should not intercept service interactions.

## Initial timing targets

These are starting points for a new motion, **not hard limits or a retrofit mandate**. Frames are authored poses per action or full repeating cycle, not simulation ticks or display refreshes. Prioritize convincing motion and existing gameplay timing over adding or removing drawings to meet a count. Record meaningful deviations in the registry.

| Motion | Frames | Duration (seconds) |
| --- | ---: | ---: |
| NPC breathing | 4-6 | 1.5-2.5 |
| NPC blinking | 3-4 | 0.2-0.3 |
| Looking around | 6-8 | 1.0-1.5 |
| Greeting | 6-8 | 0.8-1.2 |
| Blacksmith hammering | 8-12 | 1.0-1.5 |
| Sword practice | 8-12 | 0.8-1.2 |
| Walking | 6-8 per direction | 0.5-0.8 |
| Running | 6-8 per direction | 0.4-0.6 |
