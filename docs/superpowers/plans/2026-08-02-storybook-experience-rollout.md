# Storybook Experience Rollout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement the linked plans task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert Ready, Toddler, Go! into the approved Storybook product without inventing substitute art, regressing local data, or releasing a partial visual system.

**Architecture:** The release is deliberately split by independently reviewable product surfaces. A shared, local asset registry supplies all screens; the renderer consumes semantic scenes and `runtime.progress`, never Stitch HTML or another timer. One coordinated release increments application and service-worker versions after every referenced asset is present.

**Tech Stack:** Vanilla ES modules, CSS, local WebP/PNG derivatives, Python/Pillow build-only tooling, Node built-in test runner, static service worker.

## Global Constraints

- Work only in `C:\Users\analu\OneDrive\Documents\Timmer for Kids\.worktrees\journey-audio-foundation` on `codex/experience-recovery`; never edit the detached root checkout.
- Keep `APP_STORAGE_PREFIX = "rtg:"`, `STORAGE_KEY = "rtg:app:v1"`, and `dataVersion: 2` exactly unchanged.
- Do not call `localStorage.clear()`, `sessionStorage.clear()`, or access a key outside the `rtg:` prefix.
- Stitch exports are visual source only: do not ship their HTML, remote URLs, simulated timers, baked UI, text, watermarks, or checkerboard transparency.
- All final routine and journey art is local, illustrated, and registered; emoji and `activity-placeholder.svg` are not rendered as final product art.
- `Calmarse` uses one canonical lion throughout a session. Its motion and ambient changes derive only from `runtime.progress`; reduced motion is static but meaningful.
- Quick Countdown exposes only `Viajes` and `Semáforo`. `Círculo` and lion breathing are retired as Countdown modes, while persisted legacy values normalize safely to `Viajes`.
- A journey character and its destination remain visually separated at 0%, 50%, and 90%; their declared contact point meets only at 100%.
- Every cached asset change is released with registry parity checks, service-worker precache, `APP_INFO.version`, and cache-name bump together.
- Do not commit, push, open a PR, or merge until the user explicitly authorizes that Git action.
- Validate 360 px, 390 px, and 430 px; ES/EN; keyboard/focus; `prefers-reduced-motion`; scoped storage; offline/cache; and upgrade behavior before stating that a release works.

---

## Delivery sequence

| Wave | Reviewable outcome | Executable plan | Release boundary |
|---|---|---|---|
| 1 | Continuous Storybook shell and all eight activity scenes, including one consistent lion and a real-art picker for future routines. | [Foundation and activities](2026-08-02-storybook-foundation-and-activities.md) | Local review only; no cache/version bump yet. |
| 2 | Gallery-driven Journeys, all six layered routes, precise arrival at zero, and the illustrated traffic-light countdown. | [Journeys and Quick Countdown](2026-08-02-storybook-journeys-and-quick-countdown.md) | Local review only; no cache/version bump yet. |
| 3 | A single, cache-safe `1.0.16` release candidate with independent review and explicit device acceptance evidence. | [Release and verification](2026-08-02-storybook-release-and-verification.md) | One user-authorized Git release only after all gates pass. |

## Asset intake rule used by all waves

1. Build an inspectable local contact sheet from the user-provided Stitch folders.
2. Assign a source asset to each role named in the relevant plan; reject sources with baked text, watermarks, fake UI, a white matte used as fake transparency, inconsistent characters, or an incorrect relationship with the destination.
3. Generate local derivatives, record their role in `src/assets.js`, and run the registry/precache tests before any renderer references them.
4. Review each result inside the real responsive screen, not in isolation. A pleasant asset does not approve an unusable composition.

## Audio boundary

This rollout removes the retired Countdown lion sound profile from runtime routes, but it does not introduce a replacement sound library. The user has not yet supplied or approved licensed final audio. A later audio plan must include a source-and-license matrix, exact filenames, loudness/length checks, and device playback evidence before audio is called final.

## Review cadence

- The user reviews after Wave 1 and Wave 2 as complete experiences, not individual CSS edits.
- At execution time, use a fresh independent reviewer after each wave. Proposed model allocation: Terra medium for the isolated implementation task and Terra high for the visual/contract review; do not use Sol by default.
- Update `docs/releases/experience-recovery/{status,progress,verifier}.md` at the completion of each wave with observed evidence only.
