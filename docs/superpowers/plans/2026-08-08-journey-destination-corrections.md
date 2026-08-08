# Journey Destination Corrections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the incorrect car and train destinations with the two approved Stitch illustrations, while retaining exact Journey contact behavior.

**Architecture:** The existing asset pipeline remains the source of truth: two approved Stitch PNGs become two local WebP goal derivatives through existing jobs. The active Journey registry continues to consume those goal paths and derives its anchors from their real painted bounds; no scene, character, timer, cache or storage architecture changes.

**Tech Stack:** Existing Python asset preparation/verifier, vanilla ES modules, Node test runner, local Browser QA.

## Global Constraints

- Work only in `C:\Users\analu\OneDrive\Documents\Timmer for Kids\.worktrees\journey-audio-foundation` on `codex/experience-recovery`.
- Source art is only the user-approved local Stitch package `C:\Users\analu\Downloads\stitch_ready_toddler_go_storybook`.
- Car destination uses `premium_children_s_storybook_illustration_in_gouache_style_a_small_and_charming/screen.png`; train destination uses `premium_children_s_storybook_illustration_in_gouache_style_a_small_and_cozy/screen.png`.
- Do not invent art, use a generic icon, retain a screenshot/UI source, or alter other Journey assets.
- Preserve `APP_STORAGE_PREFIX = "rtg:"`, `STORAGE_KEY = "rtg:app:v1"` and `dataVersion: 2`; never clear browser storage or touch non-`rtg:` keys.
- Do not change version, service worker, manifest, precache, commit, push, PR or merge.
- TDD: observe a failing test before implementation, then run the focused tests and full suite.

---

### Task 1: Replace and validate the two destination derivatives

**Files:**
- Modify: `tools/storybook-asset-jobs.json`
- Modify: `assets/illustrations/journeys/car-finish/goal.webp`
- Modify: `assets/illustrations/journeys/train-station/goal.webp`
- Modify if the measured bounds changed: `src/assets.js`
- Modify: `tests/contracts.test.mjs`
- Test: `tools/test_prepare_storybook_assets.py`

**Interfaces:**
- Consumes: the two exact approved source PNG paths and existing `prepare-storybook-assets.py` job format.
- Produces: clean local `goal.webp` files whose active registry anchors agree with the visible painted bounds and preserve zero visual gap only at Journey progress `1`.

- [ ] **Step 1: Write a failing contract assertion**

Add an assertion in `tests/contracts.test.mjs` that reads the two relevant jobs and requires their `source` values to equal the approved Stitch-relative paths `stitch_ready_toddler_go_storybook/premium_children_s_storybook_illustration_in_gouache_style_a_small_and_charming/screen.png` and `stitch_ready_toddler_go_storybook/premium_children_s_storybook_illustration_in_gouache_style_a_small_and_cozy/screen.png`. Require the train goal source not to contain `ready_toddler_go_tren_llega_a_la_estaci_n_temporizador`.

- [ ] **Step 2: Observe RED**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs
```

Expected: failure because the current car goal points to a cottage source and the train goal points to a captured timer screen.

- [ ] **Step 3: Apply the minimal asset change**

Update only job ids `car-finish-goal` and `train-station-goal` to the approved source paths. Run the existing preparation script for only these jobs using its supported job filtering. Regenerate only their two WebPs. Measure their alpha bounds and update only the corresponding `goalContactOffsetX` and `goalVisualLeftOffsetX` in `src/assets.js` when the regenerated measured bounds differ from the active values.

- [ ] **Step 4: Verify GREEN and geometry**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs tests/journey-scene.test.mjs
python tools/test_prepare_storybook_assets.py
python tools/verify-storybook-assets.py
```

Expected: all pass; car and train visual gaps are positive at 0/50/90 percent and exactly zero at 100 percent.

- [ ] **Step 5: Report without Git mutation**

Write `.superpowers/sdd/2026-08-08-journey-destination-corrections/task-1-report.md` with source paths, measured anchors, RED/GREEN command outputs, verifier result and any concern. Do not stage or commit.

### Task 2: Repeat the visual Journey gate

**Files:**
- Modify: `docs/releases/experience-recovery/status.md`
- Modify: `docs/releases/experience-recovery/progress.md`
- Modify: `docs/releases/experience-recovery/verifier.md`

**Interfaces:**
- Consumes: the regenerated car/train destinations and the existing active Journey UI.
- Produces: observed visual evidence for corrected routes; records only what was actually observed.

- [ ] **Step 1: Start each corrected route in a fresh local origin**

At 360, 390 and 430 px, start `Auto llega a la meta` and `Tren llega a la estación`. Confirm the car begins apart from the finish line and the train begins apart from the station; neither has baked UI/text, clipping, overlap with controls, or a generic fallback.

- [ ] **Step 2: Confirm visual arrival**

At each width, use the visible completion control and confirm that each protagonist reaches its own destination at `0:00`, with the destination rendered behind the protagonist. Capture screenshot evidence.

- [ ] **Step 3: Run complementary checks**

Run the full Node suite and `git diff --check`. Record that device/PWA/offline/reduced-motion checks remain pending unless directly observed.

- [ ] **Step 4: Update the release evidence**

Replace the two-asset blocker with the observed outcome in the three release documents. Preserve any unrelated pending gates; do not claim phone, PWA, offline, audio or reduced-motion success without direct evidence.

- [ ] **Step 5: Report without Git mutation**

Write `.superpowers/sdd/2026-08-08-journey-destination-corrections/task-2-report.md` with requested versus actual viewport sizes, screenshots, route/arrival observations, command results and remaining gates. Do not stage or commit.

### Task 3: Keep the completed Journey world clear of controls

**Files:**
- Modify: `src/ui.js`
- Modify: `styles/screens.css`
- Modify: `tests/ui-security.test.mjs`

**Interfaces:**
- Consumes: `renderTimerScreen(state)`, `renderTimerDone(timer, activity)` and the Journey `timer-journey-reading` safe reading zone.
- Produces: completed Journey copy and its only return action in the upper reading zone, while `journey-stage-layered` remains unobscured below it.

- [ ] **Step 1: Write the failing UI test**

Add a test for a completed Journey timer that asserts the `timer-home` button is rendered inside the `.timer-journey-reading` markup and no completed Journey timer renders `timer-home` inside `.timer-journey-controls`.

- [ ] **Step 2: Observe RED**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs
```

Expected: failure because current completed Journey markup puts `timer-home` in `.timer-journey-controls`, whose bottom placement overlays the painted world.

- [ ] **Step 3: Apply the minimal completion layout**

For completed Journey timers only, render the completion heading and `timer-home` button within `timer-journey-reading`, after the time and supporting sentence. Render no completion content in `timer-journey-controls`. Keep the active timer controls, non-Journey timers, semantics and action unchanged. Add a compact completion modifier that preserves the upper reading zone and does not introduce a bottom overlay.

- [ ] **Step 4: Verify GREEN**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs tests/journey-scene.test.mjs tests/contracts.test.mjs
```

Expected: completion action is structurally in the upper reading zone; all focused tests pass.

- [ ] **Step 5: Report without Git mutation**

Write `.superpowers/sdd/2026-08-08-journey-destination-corrections/task-3-report.md` with RED/GREEN evidence, changed files and confirmation that no storage/release scope changed. Do not stage or commit.

### Task 4: Keep every painted Journey layer inside the mobile stage

**Files:**
- Modify: `src/assets.js`
- Modify: `src/journeyScene.js`
- Modify: `tests/journey-scene.test.mjs`

**Interfaces:**
- Consumes: the existing transparent local character and goal WebPs, whose alpha bounds are the source of visual truth.
- Produces: contact anchors that keep the painted character and painted destination within the stage at the observed 360, 390 and 430 px mobile widths, without changing art or the layer order.

- [x] **Step 1: Reproduce from real painted bounds**

  Measure the alpha bounding boxes of every active Journey character and goal. The initial anchors positioned the asset canvases but allowed painted pixels outside the stage; for example, the airplane character's painted left edge reached -19.6% at start and the dinosaur goal's painted right edge reached 117.5%.

- [x] **Step 2: Write and observe the failing mobile geometry test**

  Add an independent test that derives painted edges from registry percentages and checks observed stage widths 313, 343 and 383 px (the stages seen at 360, 390 and 430 px viewports) at progress 0, .5, .9 and 1. RED: `puppy-home character left at 0 in 313px` failed before the anchor correction.

- [x] **Step 3: Centralize real painted edges and adjust anchors**

  Add declared left/right painted-bound offsets to each Journey registry entry, expose them in `getJourneySceneLayout`, and validate the visible bounds in `assertJourneySceneContract`. Shift only `startContactX` and `goalContactX`, preserving a positive gap before arrival, exact painted-edge contact at arrival, and existing destination-behind-character order.

- [x] **Step 4: Verify focused geometry**

  `node --test --test-isolation=none --test-concurrency=1 tests/journey-scene.test.mjs` passes 9/9. The focused registry-contract test also passes. Full-suite status is recorded separately because concurrent audio work temporarily has its own expected RED test.

- [x] **Step 5: Report without Git mutation**

  Write `.superpowers/sdd/2026-08-08-journey-destination-corrections/task-4-report.md` with alpha evidence, RED/GREEN results, changed files and the remaining airplane-background-art concern. Do not stage or commit.

## Plan self-review

- Coverage: both incorrect assets, their job provenance, real anchors, responsive visual result and release evidence are covered.
- Scope: no unrelated restyle or release/cache/version change is included.
- Ambiguity resolved: the existing cutout pipeline, not a one-off manual image edit, creates the final WebPs.
