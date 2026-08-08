# Storybook Journeys and Quick Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver six large, precise, Storybook journey scenes and a Quick Countdown that offers only a journey gallery and an illustrated traffic light.

**Architecture:** The Journey gallery selects a semantic journey id; `src/assets.js` owns each scene’s local layers and physical contact anchors. `journeyScene.js` converts the real elapsed `runtime.progress` into positions that remain visibly separate until zero. Countdown visual selection is reduced to two durable values, while normalization safely remaps retired persisted values to `journey` without a data-version change.

**Tech Stack:** Vanilla ES modules, CSS custom properties, local WebP/PNG derivatives, Python/Pillow build tooling, Node `node:test`.

## Global Constraints

- Apply every constraint in [the rollout plan](2026-08-02-storybook-experience-rollout.md#global-constraints).
- Build on the local asset tooling and continuous scene primitives from [Foundation and activities](2026-08-02-storybook-foundation-and-activities.md).
- Use the user-approved plane ramp/stair behind the airplane; no small hangar, floating destination, second propeller, or forced decorative building.
- Use source components from the Journey exports, not their composed HTML screens; the Dinosaur composite foreground with checkerboard transparency is excluded.
- Do not release this wave alone; version/cache changes occur in the release plan after the registry is complete.

---

## File map

| Path | Responsibility |
|---|---|
| `tools/storybook-asset-jobs.json` | Adds validated journey/gallery/traffic-light source jobs. |
| `assets/illustrations/journeys/<journey-id>/*.webp` | Local background, character, destination, and gallery derivatives for all six journeys. |
| `assets/illustrations/countdowns/traffic-light/*.webp` | Illustrated traffic-light scene layers. |
| `src/config.js` | The two supported Countdown visual values. |
| `src/assets.js` | Layered journey registry, gallery artwork, traffic-light scene, and asset-list parity helpers. |
| `src/dataSchema.js` | Legacy Countdown value normalization. |
| `src/journeyScene.js` | Contact-aware geometry and separation assertion for every journey. |
| `src/ui.js` | Journey gallery, two-mode selector, layered journey/traffic rendering, and completion scene. |
| `src/i18n.js` | ES/EN copy for the gallery and two visual choices. |
| `styles/components.css`, `styles/screens.css` | Full-world gallery and scene composition. |
| `tests/contracts.test.mjs`, `tests/journey-scene.test.mjs`, `tests/ui-security.test.mjs`, `tests/storage-security.test.mjs` | Contract, geometry, rendering, accessibility, and legacy-data coverage. |

### Task 1: Register all six journeys as local layered scenes

**Files:**
- Modify: `tools/storybook-asset-jobs.json`
- Modify: `tools/prepare-storybook-assets.py`
- Create: `assets/illustrations/journeys/{puppy-home,airplane-airport,car-finish,rocket-moon,train-station,dinosaur-cave}/{background,character,goal,gallery}.webp`
- Modify: `src/assets.js`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**
- Produces: `ASSETS.journeyScenes[journeyId]` with `{ background, character, goal, gallery, characterSize, startContactX, goalContactX, characterContactOffsetX, goalContactOffsetX, characterVisualRightOffsetX, goalVisualLeftOffsetX, bottom, goalRight, goalBottom, goalSize }`.
- Consumes: each journey id from `JOURNEYS` and the shared asset build gate.

- [ ] **Step 1: Write failing layered-scene contract tests**

```js
test("every journey has local background, character, destination, gallery art, and visual contact anchors", () => {
  for (const journey of JOURNEYS) {
    const scene = ASSETS.journeyScenes[journey.id];
    for (const key of ["background", "character", "goal", "gallery"]) {
      assert.match(scene[key], /^assets\/illustrations\/journeys\//, `${journey.id} ${key}`);
    }
    for (const key of ["startContactX", "goalContactX", "characterContactOffsetX", "goalContactOffsetX", "characterVisualRightOffsetX", "goalVisualLeftOffsetX"]) {
      assert.ok(Number.parseFloat(scene[key]) >= 0, `${journey.id} ${key}`);
    }
  }
});
```

- [ ] **Step 2: Run the contract test and verify it fails**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: FAIL because four journeys still use SVG fallback-only entries and no gallery role exists.

- [ ] **Step 3: Create named journey jobs and derivatives**

Add four roles—`background`, `character`, `goal`, `gallery`—for each of `puppy-home`, `airplane-airport`, `car-finish`, `rocket-moon`, `train-station`, and `dinosaur-cave`. Use the specified source folders: `..._galeria_viajes`, `..._viaje_dinosaurio`, `..._avioncito`, `..._perrito_tren_cohete_carro`, and `..._storybook`.

For the airplane choose the approved plane and stair/ramp together; the stair/ramp belongs behind the aircraft and scales proportionally to its fuselage. For the dinosaur use the separate background, dinosaur, and nest; never use the checkerboard foreground source. For rocket cutouts verify that stars/flame have real alpha after conversion rather than a white rectangle.

- [ ] **Step 4: Define each scene geometry in the registry**

Populate every listed geometry field from visual measurement of the derivative bounds. `characterVisualRightOffsetX` and `goalVisualLeftOffsetX` must describe real painted bounds, not the transparent image edge. Leave `fallback` only for corrupt/missing asset recovery; a normal journey must always render the three local layers.

- [ ] **Step 5: Run asset and registry verification**

Run: `python tools/prepare-storybook-assets.py --downloads-root "C:\\Users\\analu\\Downloads" --jobs tools/storybook-asset-jobs.json --out .`

Then run: `python tools/verify-storybook-assets.py --jobs tools/storybook-asset-jobs.json --root .`

Then run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: all local journey asset and registry tests PASS.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short`

Expected: only named source jobs, derivatives, registry, and tests. Do not stage or commit.

### Task 2: Enforce true visual arrival at exactly 100 percent

**Files:**
- Modify: `src/journeyScene.js`
- Modify: `tests/journey-scene.test.mjs`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**
- Produces: `getJourneySceneLayout(scene, progress)` with `{ progress, arrived, characterLeftX, goalLeftX, visualGap }`.
- Consumes: the six scene anchor fields from Task 1.

- [ ] **Step 1: Write failing all-journey separation tests**

```js
test("every journey is visibly separate before zero and contacts only at zero", () => {
  for (const [journeyId, scene] of Object.entries(ASSETS.journeyScenes)) {
    for (const progress of [0, 0.5, 0.9]) {
      const layout = getJourneySceneLayout(scene, progress);
      assert.equal(layout.arrived, false, `${journeyId} at ${progress}`);
      assert.ok(layout.visualGap > 0, `${journeyId} visual gap at ${progress}`);
    }
    const completed = getJourneySceneLayout(scene, 1);
    assert.equal(completed.arrived, true, journeyId);
    assert.equal(completed.visualGap, 0, journeyId);
  }
});
```

- [ ] **Step 2: Run the journey geometry test and verify it fails**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/journey-scene.test.mjs`

Expected: FAIL until every new scene has measured visual anchors and returns `visualGap`.

- [ ] **Step 3: Calculate movement from contact anchors, not perceived image boxes**

Implement the layout rule:

```js
const contactX = lerp(percent(scene.startContactX), percent(scene.goalContactX), safeProgress);
const characterLeftX = contactX - percent(scene.characterContactOffsetX);
const goalLeftX = percent(scene.goalContactX) - percent(scene.goalContactOffsetX);
const visualGap = safeProgress >= 1
  ? 0
  : Math.max(0.01, goalLeftX + percent(scene.goalVisualLeftOffsetX) - (characterLeftX + percent(scene.characterVisualRightOffsetX)));
```

Clamp progress to `[0, 1]`. Set `arrived` only when `safeProgress >= 1`; do not round a clock value, start a second route timer, or move the goal early.

- [ ] **Step 4: Re-run journey geometry tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/journey-scene.test.mjs tests/contracts.test.mjs`

Expected: PASS for 0%, 50%, 90%, and 100% across all six journeys.

- [ ] **Step 5: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: clean patch. Do not stage or commit.

### Task 3: Reduce Quick Countdown to a gallery and an illustrated traffic light

**Files:**
- Modify: `src/config.js`
- Modify: `src/dataSchema.js`
- Modify: `src/seedData.js`
- Modify: `src/assets.js`
- Modify: `src/ui.js`
- Modify: `src/i18n.js`
- Modify: `tests/contracts.test.mjs`
- Modify: `tests/storage-security.test.mjs`
- Modify: `tests/ui-security.test.mjs`

**Interfaces:**
- Produces: `COUNTDOWN_VISUALS = { journey: "journey", trafficLight: "trafficLight" }`, `normalizeCountdownVisual(visual)`, `renderJourneyGallery(prefs)`, and `renderTrafficLightScene(progress)`.
- Consumes: persisted `countdownPreferences.lastUsedJourney`, current `JOURNEYS`, and `runtime.progress`.

- [ ] **Step 1: Write failing retirement/migration tests**

```js
test("Quick Countdown publishes only journeys and traffic light", () => {
  assert.deepEqual(Object.values(COUNTDOWN_VISUALS), ["journey", "trafficLight"]);
  const markup = renderCountdownVisualOptions({ defaultVisual: "journey" });
  assert.equal((markup.match(/data-action="select-countdown-visual"/g) || []).length, 2);
  assert.doesNotMatch(markup, /lionBreathing|data-visual="circle"/);
});

test("retired Countdown values normalize to journeys without changing data version", () => {
  const data = createDefaultData("es");
  data.settings.countdownVisual = "lionBreathing";
  data.countdownPreferences.defaultVisual = "circle";
  const normalized = normalizeData(data, "es");

  assert.equal(normalized.dataVersion, STORAGE.dataVersion);
  assert.equal(normalized.settings.countdownVisual, COUNTDOWN_VISUALS.journey);
  assert.equal(normalized.countdownPreferences.defaultVisual, COUNTDOWN_VISUALS.journey);
});
```

- [ ] **Step 2: Run focused tests and verify they fail**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs tests/storage-security.test.mjs tests/ui-security.test.mjs`

Expected: FAIL because four Countdown visual values and their cards are still present.

- [ ] **Step 3: Restrict configuration and normalize old values**

Delete `circle` and `lionBreathing` from `COUNTDOWN_VISUALS`; default unknown persisted visual values to `COUNTDOWN_VISUALS.journey`. Remove lion-specific Countdown sound routing and stage-cue branches from `assets.js` and `timerEngine.js`, without replacing it with unapproved audio. Preserve an active legacy Countdown timer by normalizing its visual to `journey` and keeping its existing `journeyId`.

- [ ] **Step 4: Add an illustrated traffic-light asset scene**

Create `assets/illustrations/countdowns/traffic-light/{background,signal}.webp`, register them as `ASSETS.countdownScenes.trafficLight`, and render them as a full scene. Its green/yellow/red state is derived from `runtime.progress`; no CSS-only three-dot icon is the final visual.

- [ ] **Step 5: Render a real Journey gallery instead of a select dropdown**

Replace `renderCountdownOptions`’ journey `<select>` with six accessible gallery buttons. Each has `data-journey-id`, local gallery artwork, text label, selected state, and a visible focus ring. The two main visual options remain `Viajes` and `Semáforo`; choosing `Viajes` exposes the gallery, while choosing `Semáforo` hides it without erasing `lastUsedJourney`.

- [ ] **Step 6: Add both languages and keyboard behavior**

Add exact ES/EN labels for `journeyGallery`, `chooseJourney`, `selectedJourney`, and the traffic-light description. Implement arrow/Home/End navigation for the two visual cards and gallery buttons, with one roving `tabindex="0"` per group.

- [ ] **Step 7: Re-run focused tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs tests/storage-security.test.mjs tests/ui-security.test.mjs`

Expected: PASS for two modes, legacy remapping, gallery semantics, and existing security tests.

- [ ] **Step 8: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short`

Expected: only intentional Countdown and asset changes. Do not stage or commit.

### Task 4: Compose gallery, active Journey, and completion as one world

**Files:**
- Modify: `src/ui.js`
- Modify: `styles/components.css`
- Modify: `styles/screens.css`
- Modify: `tests/ui-security.test.mjs`

**Interfaces:**
- Consumes: `getJourneyScene`, `getJourneySceneLayout`, gallery derivatives, and the shared scene classes.
- Produces: `renderJourneyGallery`, layered `renderJourneyScene`, `renderTrafficLightScene`, and journey completion markup without decorative emoji.

- [ ] **Step 1: Write failing markup tests**

```js
test("journey gallery uses six local illustrated choices and no select control", () => {
  const markup = renderJourneyGallery({ lastUsedJourney: "airplane-airport" });
  assert.equal((markup.match(/data-action="select-journey"/g) || []).length, 6);
  assert.match(markup, /airplane-airport\/gallery\.webp/);
  assert.doesNotMatch(markup, /<select[^>]*data-change="journey"/);
});

test("a completed journey keeps the same layered world at contact without an emoji celebration", () => {
  const markup = renderJourneyScene({ journeyId: "dinosaur-cave" }, 1);
  assert.match(markup, /data-arrived="true"/);
  assert.doesNotMatch(markup, /journey-celebration[^>]*>[^<]*[✨⭐]/);
});
```

- [ ] **Step 2: Run the renderer tests and verify they fail**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Expected: FAIL because the current view uses a select and completion inserts emoji.

- [ ] **Step 3: Implement gallery-to-route continuity**

The gallery card image must be a preview of the same background/character/destination arrangement used when its timer starts. `renderJourneyScene` keeps background at layer 0, destination at layer 1, character at layer 2, and time/copy/controls at layer 3. Place the readout in a declared safe zone; it must never cover the airplane, ramp, dinosaur, nest, puppy, car, rocket, or train.

- [ ] **Step 4: Use world-native completion details**

Replace `celebrationEmoji` and the generic star fallback with a non-textual local scene overlay: warm light, sparse confetti/motes only where the approved world supports them, and the already-arrived protagonist/destination. The visual must remain meaningful with reduced motion and cannot add a new character or destination.

- [ ] **Step 5: Re-run renderer tests and full suite**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Then run: `node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs`

Expected: PASS; no Journey uses emoji or an SVG fallback during normal rendering.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: clean patch. Do not stage or commit.

### Task 5: Execute the human visual and interaction gate for Wave 2

**Files:**
- Modify: `docs/releases/experience-recovery/status.md`
- Modify: `docs/releases/experience-recovery/progress.md`
- Modify: `docs/releases/experience-recovery/verifier.md`

**Interfaces:**
- Consumes: the complete local Journey gallery and all six active scenes.
- Produces: observed evidence required by the release plan.

- [ ] **Step 1: Inspect each Journey at 360 px, 390 px, and 430 px**

At each width start every journey from the gallery. Confirm that protagonist and destination are separate at 0%, 50%, and 90%, then touch only at `0:00`. Give special attention to the dinosaur/nest and plane/ramp relationship; the ramp stays behind the airplane and looks naturally scaled.

- [ ] **Step 2: Inspect Quick Countdown interaction end-to-end**

Verify there are only two top-level choices, selecting a journey persists the chosen route, selecting Semáforo preserves but does not show that gallery choice, old lion/circle stored preferences open as Viajes, and the countdown timer itself uses real runtime progress.

- [ ] **Step 3: Inspect accessibility and reduced motion**

Test ES/EN, focus order, selected state announcements, keyboard activation, modal/navigation return focus, and `prefers-reduced-motion`. Verify no important arrival state is communicated only by motion or color.

- [ ] **Step 4: Record observed results and request independent review**

Record screenshots, viewport/language evidence, and every failure in the verifier. Request fresh independent review of anchors, registry parity, no baked text/UI, and total-screen composition. Agree reviewer model with the user before dispatch; do not use Sol by default.

- [ ] **Step 5: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: clean patch. Do not stage or commit.

## Self-review

- Spec coverage: Tasks 1–2 cover all local Journey derivatives and exact arrival; Task 3 retires lion/circle from Quick Countdown while preserving persisted users; Task 4 covers gallery, active world, and completion; Task 5 covers required human visual, responsive, language, keyboard, motion, and independent review evidence.
- Placeholder scan: every Journey role, gallery role, view, keyboard path, and visual mode is explicitly named. No Journey uses a generic icon, supplied Stitch HTML, or a normal-path SVG fallback.
- Interface consistency: all functions use `journeyId`, `COUNTDOWN_VISUALS`, `runtime.progress`, and the anchored `getJourneySceneLayout` contract defined in this plan.
