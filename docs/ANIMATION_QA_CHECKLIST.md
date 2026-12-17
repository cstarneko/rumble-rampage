# Bellwood Glade animation QA checklist

Use with the [guidelines](ANIMATION_GUIDELINES.md) and [workflow](ANIMATION_WORKFLOW.md). Record results per revision in the [registry](ANIMATION_REGISTRY.md), not by checking off this reusable master. Mark each group pass, fail, untested or not applicable with a reason. Identify defects by appearance, direction, frame or tick, expected result and observed result.

## Frame review

- [ ] Compare every frame against the [style references](CHARACTER_STYLE_GUIDE.md), at game scale and enlarged. Verify anatomy, proportions, face, palette, outfit, accessories, lighting and silhouette.
- [ ] Count limbs; inspect joints, hand placement, grip, weapon length and orientation. Check for stray pixels, detached parts, clipping and broken overlap.
- [ ] Overlay ground and origin. Check support-foot contact and alignment across turns, mirrored frames, trims and sheet changes. Identify intentional airborne intervals.
- [ ] Step through every logical frame in order. Check missing or invalid cells, accidental duplicates and unexpected holds. Confirm intentional holds have the planned duration.

## Motion review

- [ ] Exercise play, pause, stepping both ways, speed, directions, looping, ground line, origin and both scales in the browser viewer.
- [ ] Watch at normal speed, slow speed and across multiple loop seams. Check timing, weight transfer, secondary motion, smooth starts and stops. No jitter, whole-body rocking, texture pumping, scale pops or abrupt pose changes.
- [ ] Locomotion: cover all eight directions, turns, start/stop, walk/run changes, walls, diagonals and guard strafing where supported. Compare the planted foot's world position during support. Check both legs lead and test blocked motion.
- [ ] Combat: compare telegraph, active window, contact, impact, recoil, sounds, effects and recovery to simulation ticks. Test hit, miss, interruption, defensive outcomes and return of control as applicable.
- [ ] Check normal and perfect defensive outcomes independently. For Guard Break, inspect pushback, landing, seated transition, kneeling rise and standing alignment near a wall.
- [ ] NPCs: observe more than one routine cycle. Check blink, glance, gesture, profession activity, variation and greeting. Interrupt during movement and activity, dismiss or walk away, then verify smooth resumption.
- [ ] Creatures, bosses, skills and promotions: verify readable danger or transformation cues, effect duration, settling and transitions to the correct next state. Compare with effects off and on.
- [ ] Compare all affected appearances on a shared timeline. Inspect in the intended environment with the HUD, not only against a plain backdrop.

## Review handoff

- [ ] Record the approved key sheet and revision. Link the working interactive preview, assessment, evidence and known limitations. Flag untested checks explicitly.
- [ ] Log the user's explicit integration decision for that revision before production export. Return failed checks to the appropriate workflow stage.

## Production verification

- [ ] Validate loaded textures, frame ranges, trim offsets, logical dimensions, pivots, mirroring and depth. Check for missing art, loader failures and browser errors.
- [ ] Compare the shipped sequence to the approved viewer at the same contacts, directions, camera scale and transitions. Verify timing under different rendering rates.
- [ ] Recheck affected controls, movement, collisions, interactions, resources, cooldowns and hit timing. Confirm appearance swaps do not change gameplay.
- [ ] Record the tests, build result, browser checks, outstanding issues and final asset links. Do not mark the revision integrated until verified.
