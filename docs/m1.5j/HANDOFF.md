# M1.5J — Handoff

**Date:** 3 December 2026
**Branch:** `feat/lab-v2` (not merged into `main`, not deployed)

## Where things stand

| Item | State |
|---|---|
| `6fcb950` "fix: blend resting platform seams into stone" (M1.5J.2) | Committed and pushed. **Visually rejected by the owner** (below), and **superseded** by the layered fronts (next rows) |
| M1.5J.3 visual quality audit | Done: `docs/m1.5j/VISUAL-QUALITY-AUDIT.md`. Evidence (local only; the repository keeps screenshots out of git, `.gitignore`): `docs/m1.5j/work/visual-audit/evidence/` |
| Static Lite | Current (`npm run static-lite:check`). It contains the layered resting fronts, by targeted splices (no re-bake). Its source record was refreshed for M1.5J.7.5–7.8 (Lite draws none of their layers; its six images are unchanged) |
| Deployment | None since before M1.5J |
| M1.5J.5 layered platform fronts | **Approved and committed**: `docs/m1.5j/LAYERED-PLATFORMS.md`. It replaces `6fcb950`'s fronts in place (not a wholesale revert). Evidence (local only): `docs/m1.5j/work/layered-platforms/review/` |
| M1.5J.6 layered fronts, Creative Studio and Experience | **Approved and committed**: `docs/m1.5j/LAYERED-PLATFORMS.md` §10. Educational, Engineering and Playground unchanged from M1.5J.5. Evidence (local only): `docs/m1.5j/work/layered-platforms/review-remaining/` |
| M1.5J.6.1 Experience resting foot | Creative Studio approved. Experience's near-black front foot is refined: it is now shaded stone with a contact shadow, and its powered frame is unchanged. **Approved and committed**: `docs/m1.5j/LAYERED-PLATFORMS.md` §11. Evidence (local only): `docs/m1.5j/work/layered-platforms/review-final/` |
| M1.5J.7 Creative Studio steam | Committed as a **review checkpoint**, not visually approved (the owner saw the steam change on hover): `docs/m1.5j/CREATIVE-STEAM.md`. Evidence (local only): `docs/m1.5j/work/layered-platforms/review-smoke/` |
| M1.5J.7.1 Creative Studio steam, one layer | **Approved and committed:** `docs/m1.5j/CREATIVE-STEAM.md` § M1.5J.7.1. One steam layer, the same in every state, over a steam-free stone. Evidence (local only): `docs/m1.5j/work/steam-fix/evidence/` |
| M1.5J.7.2, M1.5J.7.3 steam corrections | **Visually rejected**, not committed. Their artwork was moved out of `public/` to `docs/m1.5j/work/rejected-public/` (local only). Backups (local only): `docs/m1.5j/work/steam-backup-7.2-7.3/`, `docs/m1.5j/work/steam-backup-7.3-rejected/` |
| M1.5J.7.4 steam as a clean matte | Steam **visually rejected** (a cut above the cup), not committed. Its steam-free stone and resting layer (`m15j74/creative-stone`, `creative-rest`) are committed with M1.5J.7.5, which draws over them. Its steam image was moved to `docs/m1.5j/work/rejected-public/`. Backup (local only): `docs/m1.5j/work/steam-backup-7.4-rejected/`. Evidence: `docs/m1.5j/work/steam-replace/` |
| M1.5J.7.5 procedural steam | **Approved and committed** with M1.5J.7.6–7.8 (`fix: finalize Creative Studio steam and mug artwork`). Owner saw a cut at the mug rim (fixed in M1.5J.7.6). Backup (local only): `docs/m1.5j/work/steam-backup-7.5/`. Evidence: `docs/m1.5j/work/steam-synth/` |
| M1.5J.7.6 mug layer follows the rim | **Approved and committed** with M1.5J.7.5: `docs/m1.5j/CREATIVE-STEAM.md` § M1.5J.7.6. Evidence (local only): `docs/m1.5j/work/steam-rim/` |
| M1.5J.7.7 floor reflection left of the mug tapers out | **Approved and committed** with M1.5J.7.5: the edge left of the rim was a baked end in Creative Studio's floor light, not the steam. `docs/m1.5j/CREATIVE-STEAM.md` § M1.5J.7.7. Evidence (local only): `docs/m1.5j/work/steam-left/` |
| M1.5J.7.8 fragment left of the mug's rim cleared | **Approved and committed** with M1.5J.7.5: a block of baked fill in the mug layer, between the rim's tip and the handle, given a flat top by 7.6. `docs/m1.5j/CREATIVE-STEAM.md` § M1.5J.7.8. Evidence (local only): `docs/m1.5j/work/mug-left/` |

## Decision: the platform-front design is rejected

**Rejected:** the latest platform-front design, the M1.5J.2 resting-state corrections on Educational, Engineering and Playground.

**What it was:** re-textured unpowered covers, plus "rest-end" overlays that reshape the baked light pool's ends. Details: `docs/m1.5j/PLATFORM-SEAM-CORRECTIONS.md`.

**Why it's rejected:** it patches the resting look on top of artwork with the powered light baked in.

**Required instead: a layered rest/powered solution.**
- **Layers:** each platform front gets its own resting layer (unlit stone and an unlit fixture, with no baked light pool) and its own powered light layer (the tube's light and its spill on the stone).
- **Transition:** the station moves between them with the existing power front and timing.
- **Result:** at rest there is no light to hide, so there are no seams to blend.

**Constraints still in force:**
- the powered appearance, geometry, silhouettes, lift distances and animation timing stay as approved;
- no full Static Lite re-bake without approval (use a targeted update, as `scripts/static-lite/splice.mjs` does);
- new artwork goes under new versioned paths.

**Done (M1.5J.5–M1.5J.6.1):** the layered design replaced `6fcb950`'s fronts in place, without reverting it. All five stations now have a natural resting-stone layer over the unchanged powered artwork, uncovered by the existing power fronts. The M1.5J.2 covers, rest-end overlays and their generator are deleted; `PowerPart`'s `outer` and `splice.mjs` are kept. Details: `docs/m1.5j/LAYERED-PLATFORMS.md`.

## Open audit findings (`VISUAL-QUALITY-AUDIT.md`)

| ID | Priority | Summary | Suggested fix |
|---|---|---|---|
| VQA-01 | P1 | Landscape phones: the hero headline overprints the Engineering label | Hide the in-scene labels under the landscape-phone query |
| VQA-02 | P1 | Phones and tablet: the headline on the sunset sky, 1.4–2.5 : 1 | A phone-only scrim behind the intro |
| VQA-03 | P1 | Playground's title rises off the pointer; the click misses (1366 always, 1672 sometimes) | Let the title's hit strip win over the chip row |
| VQA-04 | P2 | Creative Studio and Experience: the powered base light ends in square tips (from the approved plate) | Taper the tips; needs approval to touch powered artwork |
| VQA-05 | P2 | Landscape phones load the full Cinematic scene (6.8 MB) with 10–13 px labels | Owner's choice: Static Lite, or Cinematic without labels |
| VQA-06 | P3 | Lite's floor is untoned (intentional) | None |
| VQA-07 | P3 | About's links row sits beside the Engineering label on laptop sizes | None required |

## Suggested next steps

1. **Audit fixes:** VQA-03, VQA-01 and VQA-02. They are small and independent of the platform work.
2. **Owner decisions:** VQA-05, then VQA-04 if approved.

## Local, uncommitted material

These folders are untracked on purpose (screenshots, captures, intermediate artwork, scratch scripts); none of it is needed to build the site:
- `docs/m1.5j/work/platform-seams/`: the M1.5J.1–2 diagnosis, masks, candidates, captures and verification scripts. This is where the pre-splice Static Lite files (`lite-before/`) are.
- `docs/m1.5j/work/visual-audit/`: the audit's captures, annotated sheets, motion frames and measurement scripts.
- `docs/m1.5j/work/layered-platforms/`: the M1.5J.5–6.1 review sheets, captures, candidates, backups of the replaced assets and Lite files, and verification scripts.
- `docs/m1.5f/work/refine/`, `docs/m1.5g/work/` and `docs/m1.5h/work/`: earlier milestones' working material.

The local branch `chore/cdp-chrome-hygiene` (unpushed) holds separate CDP maintenance work. Keep it.
