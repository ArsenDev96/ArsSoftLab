# M1.5F handoff: complete (1 Dec 2026)

**Status:** **approved by the owner and integrated** into `feat/lab-v2` as one commit, "feat: add professional About and contact experience" (on `c3e89e5`). Not merged into `main`.

**Recovery checkpoint:** `wip/m1.5f-about-contact`:
- `6740c4b`: the candidate;
- the refinement on top of it.

It is kept as it is. **The integrated commit is the source of truth.**

**Full report:** [PROFESSIONAL-IDENTITY-CONTACT.md](PROFESSIONAL-IDENTITY-CONTACT.md). §11 covers the desktop refinement; §12 covers the approval, the integration and the final verification.

## 1. What was integrated

- **Application:**
  - the About panel (`components/lab/AboutPanel.tsx`);
  - contact links (`components/ui/ContactLinks.tsx`);
  - changes to `LabHero`, `MobileLab`, `ProjectDetail`, `SiteHeader`, `data/site.ts` and `app/globals.css`.
- **Evidence:** `docs/m1.5f/scripts/`, `docs/m1.5f/results/` and `docs/m1.5f/work/contrast/items.json`. Screenshots stay local (git-ignored).
- **Not integrated:** `scripts/visual/cdp.mjs`. Its pre-M1.5F test-harness change was:
  - Chrome without default extensions or the component updater;
  - Chrome's temp files kept inside the profile;
  - a reliable profile cleanup.

  It is unrelated to M1.5F and is kept for separate review on the local branch `chore/cdp-chrome-hygiene`. It is also in `6740c4b`.

## 2. Decisions

| Item | Status |
|---|---|
| Desktop About (1366 and 1672 px) | **Approved.** The refinement is complete (report §11). |
| Phone and landscape About sheets | **Approved** |
| Final About wording | **Approved** (report §2) |
| Header without search | **Approved** |
| Project-page contact | **Approved** |
| Email `arsmanukyandev@gmail.com` and GitHub `https://github.com/ArsenDev96` | **Approved for public display** |
| LinkedIn and CV | **Not configured.** None supplied; no placeholders. `PROFILES` lists only email and GitHub. |
| Koreez | **Unchanged.** The Experience entry still says *Coming soon*. |

## 3. Kept local on purpose (not committed)

- `docs/m1.4l/KOREEZ-CONTENT-AUDIT.md`: stays unpublished until the owner confirms the contributions and Koreez clears the case study. The repository is public.
- `docs/m1.5c/work/` and `docs/m1.5d/`: other milestones' working files and audit.
- Review screenshots and scratch output under `docs/m1.5f/work/` (`review/`, `refine/`).

## 4. Known limitations

- **Visual tests:** on the integration machine, `npm run visual`'s three appearance comparisons fail with whole-frame rasterization noise. The unmodified checkpoint fails identically, and M1.5F's captures match the checkpoint's to the pixel (report §12). Re-capture the M1.5E baselines for the approved header on the machine that keeps running the suite.
- **Accessibility:** TalkBack, iPhone VoiceOver, Android large text and a physical keyboard were not tested. Desktop About's body text is 13.5 / 12.3 px at 1366 px, scaled with the scene.

## 5. Next

1. Re-capture `npm run visual`'s baselines (above).
2. Review `chore/cdp-chrome-hygiene`, and merge or drop it.
3. LinkedIn and a CV, if wanted.
4. The Experience link from About, after the Koreez decision.
5. The SEO and deployment phase.
