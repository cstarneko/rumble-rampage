# Bellwood Glade animation workflow

Apply this sequence to every new animation and revision. Read the [guidelines](ANIMATION_GUIDELINES.md), [style guide](CHARACTER_STYLE_GUIDE.md), [registry](ANIMATION_REGISTRY.md), this workflow and the [QA checklist](ANIMATION_QA_CHECKLIST.md) before starting. Use the registry to resume from the last approved revision.

## 1. Inspect

Identify the character, appearance, action and live entry points. Review the approved art, proportions, existing frames, sprite sheets, origin, transitions and related gameplay mechanics. Identify reusable poses, props, effects, viewers and tests. Check which studies differ from live behavior. Record the baseline and scope in the registry.

## 2. Plan

Describe the purpose, starting and ending states, key poses, direction, weight transfer, supporting foot, limb and weapon paths, secondary motion and interruption points. Specify duration, pose count, holds, loop behavior, frame size and origin. Map gameplay events to simulation ticks separately from drawing indices. Include affected variants and the reason for any timing departure.

## 3. Key poses - approval gate

Create a labeled reference sheet showing the start, anticipation, main action, impact and recovery as applicable. Mark ground, pivot, contact points and timing. For a cycle, include both supports and the seam. Present the sheet and plan. **Wait for explicit key-pose approval before producing in-betweens.** If reusing approved keys, identify the exact approved reference and confirm the scope matches.

## 4. In-betweens

Work in a separate, versioned study under [references](../references/), not in live art or runtime files. Preserve earlier approved studies. Draw the breakdowns and intermediate frames between approved poses, including entry and exit transitions. Keep identity and proportions fixed. If the key action or design must change, return to step 3.

## 5. Frame validation

Inspect every frame using the [frame checks](ANIMATION_QA_CHECKLIST.md#frame-review). Correct defects, then inspect the corrected frames and both neighbors. Verify the full sequence after any reordering, trimming or mirroring. Document intentional holds.

## 6. Browser-playable preview

Create or adapt a standalone browser viewer using the candidate frames and intended timings. Include:

- Play, pause, previous/next frame stepping, speed adjustment, direction selection and loop playback.
- Visible frame index, elapsed time, ground reference and sprite-origin marker.
- Actual gameplay scale and integer, pixel-perfect enlargement without smoothing.
- All supported directions and appearances. Label a genuinely fixed view. For combat, show event timing and allow the underlying pose to be checked without obscuring effects.

Do not silently substitute a GIF, contact sheet or recording for the interactive viewer.

## 7. Motion testing

Use the [motion checks](ANIMATION_QA_CHECKLIST.md#motion-review). Test at normal speed first, then slow playback and individual steps. Review loops, transitions and interruptions in context. Compare travel to foot contact and gameplay events to the intended frames. Fix and repeat before presenting.

## 8. Review - integration approval gate

Present the revision ID, reference sheet, playable preview, quality assessment, test evidence and known limitations. Record the decision and scope in the registry. **Stop and wait for explicit approval to integrate that revision.** Key-pose approval, positive feedback or silence is not production approval. For requested changes, repeat the affected stages and resubmit.

## 9. Production integration - only after approval

1. Export only the approved production sheets and metadata into [Phaser art](../phaser-preview/art/). Verify decoded frames, logical sizes, trim offsets, origins, ordering and texture keys against the approved preview.
2. Integrate through the relevant [runtime sources](ANIMATION_REGISTRY.md#runtime-sources). Preserve existing artwork outside scope, appearance parity, controls, timing, hitboxes, collision, services, dialogue and interactions unless explicitly approved otherwise. Do not import study-only mechanics.
3. Run the relevant tests and rebuild from `phaser-preview` with `npm run build`. Open the resulting [playtest](../phaser-preview/Bellwood.html) and complete [integration QA](ANIMATION_QA_CHECKLIST.md#production-verification). Compare the actual game with the approved revision. Fix discrepancies; seek fresh approval for visible changes beyond that revision.
4. Record shipped assets, approval evidence, verification and unresolved limitations in the registry. Update the reference board, workflow, QA or guidelines if their subject changed. Report what shipped and what remains unverified.
