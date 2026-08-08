# Storybook Foundation and Activities Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the shared Storybook visual foundation and make the eight built-in activities, custom activities, and Calmarse feel like coherent full-screen illustrated experiences.

**Architecture:** Assets are processed locally into semantic scene layers and exposed through `src/assets.js`. Activities keep their existing persisted shape, but their `assetId` selects a real scene rather than a rendered emoji; legacy placeholder records normalize to a safe illustrated scene without touching storage keys or data version. `src/ui.js` renders a common activity scene from timer `runtime.progress`, while CSS provides the continuous canvas, safe zones, and reduced-motion behavior.

**Tech Stack:** Vanilla ES modules, CSS custom properties, Python/Pillow build-only asset tooling, Node `node:test`, local WebP/PNG assets.

## Global Constraints

- Apply every constraint in [the rollout plan](2026-08-02-storybook-experience-rollout.md#global-constraints).
- Use the approved source inventory in [the Storybook asset integration spec](../specs/2026-08-02-storybook-asset-integration-design.md); do not copy source HTML or remote image URLs.
- The canonical calm character is `stitch_ready_toddler_go_storybook_leoncito2/premium_children_s_storybook_illustration_in_gouache_style_the_exact_same_cute_2/screen.png`.
- Exclude `stitch_ready_toddler_go_storybook_casa_bano_comer/premium_children_s_storybook_illustration_in_gouache_style_environmental_1/screen.png` because it contains baked `detalles-vapor` text.
- Do not release this wave alone; version/cache changes occur once in the release plan after both visual waves are complete.

---

## File map

| Path | Responsibility |
|---|---|
| `tools/prepare-storybook-assets.py` | Converts user-source raster files into local, bounded production derivatives; never runs at app runtime. |
| `tools/verify-storybook-assets.py` | Rejects non-local roles, invalid dimensions, RGB-only cutouts, text/checkerboard filename markers, and missing output files. |
| `assets/illustrations/activities/<scene-id>/*.webp` | Approved background and subject layers for eight activity scenes plus the generic legacy scene. |
| `src/assets.js` | Activity scene registry, visual-family metadata, asset-list helpers, and safe fallback selection. |
| `src/seedData.js` | Maps each default activity to its own real scene id. |
| `src/dataSchema.js` | Normalizes legacy `activity-placeholder` values to a real visual scene while keeping imports and stored schema safe. |
| `src/ui.js` | Renders activity gallery cards, visual-family selection, active scenes, and the lion ambient state from progress. |
| `src/i18n.js` | ES/EN labels for visual families and non-emoji activity controls. |
| `styles/tokens.css`, `styles/base.css`, `styles/components.css`, `styles/screens.css` | Storybook tokens, continuous canvas, action controls, scene safe zones, and reduced-motion behavior. |
| `tests/contracts.test.mjs`, `tests/ui-security.test.mjs`, `tests/storage-security.test.mjs` | Registry, rendering, migration, and source-safety coverage. |

### Task 1: Make a reproducible local asset intake gate

**Files:**
- Create: `tools/prepare-storybook-assets.py`
- Create: `tools/verify-storybook-assets.py`
- Create: `tools/storybook-asset-jobs.json`
- Create: `assets/illustrations/activities/activity-generic/background.webp`
- Create: `assets/illustrations/activities/{brush-teeth,wash-hands,get-dressed,clean-toys,eat,potty,calm-down,leave-home}/{background,subject}.webp`
- Modify: `docs/superpowers/specs/2026-08-02-storybook-asset-integration-design.md`

**Interfaces:**
- Consumes: a `--downloads-root` path and each source folder named in the approved asset spec.
- Produces: `tools/storybook-asset-jobs.json` entries with `{ id, source, output, role, targetSize, matte }`, plus valid local output files.

- [ ] **Step 1: Write the failing asset-job contract test**

Add this test to `tests/contracts.test.mjs`:

```js
test("storybook activity jobs cover every production scene and reject the known bad vapor export", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));
  const ids = new Set(jobs.filter((job) => job.collection === "activities").map((job) => job.sceneId));

  for (const id of ["activity-generic", "brush-teeth", "wash-hands", "get-dressed", "clean-toys", "eat", "potty", "calm-down", "leave-home"]) {
    assert.ok(ids.has(id), `missing activity asset job: ${id}`);
  }
  assert.equal(jobs.some((job) => /environmental_1\\/screen\\.png$/i.test(job.source)), false);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: FAIL because `tools/storybook-asset-jobs.json` does not exist.

- [ ] **Step 3: Define all activity jobs and make output conversion deterministic**

Create one job per background/subject role. Use source-relative paths beneath `--downloads-root`, `mode: "background"` for opaque canvases, and `mode: "cutout"` only for an individually inspected subject. The conversion implementation must follow this shape:

```py
def write_derivative(source_path: Path, output_path: Path, mode: str, target_size: tuple[int, int]):
    image = Image.open(source_path).convert("RGBA")
    if mode == "cutout":
        image = remove_edge_connected_near_white_matte(image)
    image.thumbnail(target_size, Image.Resampling.LANCZOS)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(output_path, "WEBP", quality=88, method=6, lossless=False)

def remove_edge_connected_near_white_matte(image: Image.Image) -> Image.Image:
    # Flood only near-white pixels connected to an outer edge. Do not erase
    # interior white highlights on eyes, teeth, clouds, bubbles, or clothing.
    return flood_fill_edge_matte(image, lightness_min=244, chroma_max=12)
```

Use the same canonical lion source for `calm-down/subject.webp`. Derive `activity-generic` from the approved activities export as a full illustrated room, not an icon, empty swatch, or emoji.

- [ ] **Step 4: Add image verification and run the build gate**

Implement the validator so that every job output exists, is a WebP image, is at most its declared target dimensions, and has an alpha channel when `mode` is `cutout`. It must reject source strings containing `environmental_1/screen.png`.

Run: `python tools/prepare-storybook-assets.py --downloads-root "C:\\Users\\analu\\Downloads" --jobs tools/storybook-asset-jobs.json --out .`

Then run: `python tools/verify-storybook-assets.py --jobs tools/storybook-asset-jobs.json --root .`

Expected: both commands exit `0` and report every named activity role.

- [ ] **Step 5: Perform the visual matte gate before registry use**

Open a contact sheet containing every generated derivative at 100% scale. Confirm: no white rectangle around a cutout; no clipped face, mane, hands, bubbles, or clothing; no baked text; one same lion; and no checkerboard. Record accepted filenames in the asset spec’s inventory table.

- [ ] **Step 6: Re-run the focused contract test**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: PASS for the storybook activity jobs test.

- [ ] **Step 7: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short`

Expected: only intentional asset-pipeline and approved documentation changes. Do not stage or commit.

### Task 2: Replace placeholder activity IDs with a semantic scene registry

**Files:**
- Modify: `src/assets.js`
- Modify: `src/seedData.js`
- Modify: `src/dataSchema.js`
- Modify: `tests/contracts.test.mjs`
- Modify: `tests/storage-security.test.mjs`

**Interfaces:**
- Produces: `ASSETS.activityScenes`, `ACTIVITY_VISUAL_FAMILIES`, `getActivityScene(assetId)`, `getActivitySceneAssetList()`, and `normalizeActivityAssetId(activityId, assetId)`.
- Consumes: existing `activity.assetId` and the existing `runtime.progress` number in `[0, 1]`.

- [ ] **Step 1: Write failing registry and migration tests**

Add these tests:

```js
test("every built-in activity points to a layered local storybook scene", () => {
  for (const activity of ORIGINAL_ACTIVITIES) {
    const scene = getActivityScene(activity.assetId);
    assert.equal(activity.assetId, activity.id);
    assert.match(scene.background, /^assets\/illustrations\/activities\//);
    assert.match(scene.subject, /^assets\/illustrations\/activities\//);
  }
});

test("legacy placeholder activity art normalizes without changing app data version", () => {
  const data = createDefaultData("es");
  data.activities[0].assetId = "activity-placeholder";
  const normalized = normalizeData(data, "es");

  assert.equal(normalized.dataVersion, STORAGE.dataVersion);
  assert.equal(normalized.activities[0].assetId, "brush-teeth");
});

test("a custom legacy activity receives the illustrated generic scene, not an emoji placeholder", () => {
  const data = createDefaultData("en");
  data.activities.push({ ...data.activities[0], id: "custom-bed", type: "custom", isDefault: false, assetId: "activity-placeholder" });

  assert.equal(normalizeData(data, "en").activities.at(-1).assetId, "activity-generic");
});
```

- [ ] **Step 2: Run focused tests and verify they fail**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs tests/storage-security.test.mjs`

Expected: FAIL because the new helpers and scene IDs do not exist.

- [ ] **Step 3: Implement the registry with explicit scene safe zones**

Use this data shape for every scene:

```js
export const ACTIVITY_VISUAL_FAMILIES = Object.freeze([
  { id: "brush-teeth", labelKey: "activityVisualBrushTeeth" },
  { id: "wash-hands", labelKey: "activityVisualWashHands" },
  { id: "get-dressed", labelKey: "activityVisualGetDressed" },
  { id: "clean-toys", labelKey: "activityVisualCleanToys" },
  { id: "eat", labelKey: "activityVisualEat" },
  { id: "potty", labelKey: "activityVisualPotty" },
  { id: "calm-down", labelKey: "activityVisualCalmDown" },
  { id: "leave-home", labelKey: "activityVisualLeaveHome" }
]);

// One entry per id, with the paths generated in Task 1.
"calm-down": {
  background: "assets/illustrations/activities/calm-down/background.webp",
  subject: "assets/illustrations/activities/calm-down/subject.webp",
  subjectSize: "48%",
  subjectLeft: "26%",
  subjectBottom: "10%",
  readingZone: "bottom",
  ambient: "lion-breathe"
}
```

Give every other scene the same explicit `background`, `subject`, geometry, and `readingZone` fields. Default activity `assetId` values become their stable activity id; `activity-generic` is the fallback for unknown/custom legacy values. Retain legacy `emoji` values in persisted records, but do not consume them in presentation.

- [ ] **Step 4: Normalize old IDs without migrating storage version**

Implement the helper used by activity normalization:

```js
export function normalizeActivityAssetId(activityId, assetId) {
  if (ASSETS.activityScenes[assetId]) return assetId;
  if (assetId === "activity-placeholder" && ASSETS.activityScenes[activityId]) return activityId;
  return "activity-generic";
}
```

Keep `STORAGE.dataVersion` at `2`; do not add a broad storage migration and do not rewrite any unrelated local-storage key.

- [ ] **Step 5: Re-run registry/migration tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs tests/storage-security.test.mjs`

Expected: PASS for all new activity registry and legacy-normalization assertions.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: no whitespace errors other than already-known OneDrive line-ending notices. Do not stage or commit.

### Task 3: Establish one continuous Storybook canvas for every screen

**Files:**
- Modify: `styles/tokens.css`
- Modify: `styles/base.css`
- Modify: `styles/components.css`
- Modify: `styles/screens.css`
- Modify: `src/ui.js`
- Modify: `tests/ui-security.test.mjs`

**Interfaces:**
- Produces: `.storybook-screen`, `.scene-canvas`, `.scene-reading-zone`, `.scene-controls`, and `data-reading-zone` markup used by later Journey screens.
- Consumes: existing app screen names and `prefers-reduced-motion` media preference.

- [ ] **Step 1: Write failing structural rendering tests**

Add:

```js
test("activity and timer surfaces declare a continuous scene canvas instead of an emoji card", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("es");
  const data = createDefaultData("es");
  data.onboardingCompleted = true;
  setData(data);
  setScreen(APP_SCREENS.activities);
  renderApp();

  assert.match(root.innerHTML, /class="storybook-screen/);
  assert.match(root.innerHTML, /class="activity-scene-thumbnail/);
  assert.doesNotMatch(root.innerHTML, /class="activity-emoji/);
  assert.doesNotMatch(root.innerHTML, /activity-placeholder\.svg/);
});
```

- [ ] **Step 2: Run the UI test and verify it fails**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Expected: FAIL because current activity markup still contains `.activity-emoji` and generic cards.

- [ ] **Step 3: Define the Storybook system rather than reskinning old cards**

Replace the global pastel-card surface rules with the following layout contract:

```css
.storybook-screen {
  min-block-size: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr;
  overflow: clip;
  background: var(--world-background);
}

.scene-canvas {
  position: relative;
  isolation: isolate;
  min-block-size: clamp(25rem, 72dvh, 48rem);
  overflow: clip;
  background: var(--scene-background);
}

.scene-reading-zone,
.scene-controls {
  position: relative;
  z-index: 3;
}
```

Use color-rich world tokens with dark readable ink, warm paper light, foliage green, cobalt, clay, marigold, and berry accents. Do not use an external font or CDN; define a local serif display stack and a local rounded/sans utility stack. Buttons remain high-contrast, at least `44px`, and visually belong to the active world through scene variables rather than a white rounded rectangle.

- [ ] **Step 4: Render one common frame for home, Activities, timer, settings, profile, history, help, and modals**

Add a `storybook-screen` class in `renderAppFrame` and render fixed app controls as compact foreground surfaces. Replace only presentational emoji used as app decoration; keep text equivalents and accessible labels. Preserve existing actions, form names, modal semantics, navigation, and PIN boundaries.

- [ ] **Step 5: Add reduced-motion behavior and run the test**

Add this CSS rule:

```css
@media (prefers-reduced-motion: reduce) {
  .scene-canvas *, .storybook-screen * {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 1ms !important;
  }
}
```

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Expected: PASS for continuous-canvas markup and existing escaping/accessibility tests.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short`

Expected: CSS/UI files are intentional and no root-checkout file appears. Do not stage or commit.

### Task 4: Make activities and future routines choose illustrated scenes

**Files:**
- Modify: `src/ui.js`
- Modify: `src/i18n.js`
- Modify: `src/dataSchema.js`
- Modify: `tests/ui-security.test.mjs`
- Modify: `tests/storage-security.test.mjs`

**Interfaces:**
- Consumes: `ACTIVITY_VISUAL_FAMILIES` and `getActivityScene(assetId)`.
- Produces: `renderActivitySceneThumbnail(activity)`, `renderActivityVisualFamilyField(activity)`, and `assetId` values restricted to registered visual families plus `activity-generic` for old custom records.

- [ ] **Step 1: Write failing behavior tests**

```js
test("custom activity form asks for a real visual family and never asks for an emoji", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("es");
  const markup = renderActivityFormModal();

  assert.match(markup, /name="assetId"/);
  assert.match(markup, /activityVisualCalmDown/);
  assert.doesNotMatch(markup, /name="emoji"/);
});

test("custom activities persist the selected visual family", () => {
  const data = createDefaultData("en");
  const candidate = { ...data.activities[0], id: "custom-books", type: "custom", isDefault: false, assetId: "clean-toys" };

  assert.equal(validateImport(exportData({ ...data, activities: [...data.activities, candidate] })), true);
});
```

- [ ] **Step 2: Run the focused tests and verify they fail**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs tests/storage-security.test.mjs`

Expected: FAIL because the current form exposes `name="emoji"` and does not submit `assetId`.

- [ ] **Step 3: Render visual thumbnails instead of activity emojis**

Implement the card shell with local scene artwork and text:

```js
function renderActivitySceneThumbnail(activity) {
  const scene = getActivityScene(activity.assetId);
  return `<span class="activity-scene-thumbnail" aria-hidden="true">
    <img class="activity-scene-background" src="${escapeAttribute(scene.background)}" alt="">
    <img class="activity-scene-subject" src="${escapeAttribute(scene.subject)}" alt="">
  </span>`;
}
```

Call it from `renderActivityCardV2`. Do not place the title, duration, favorite, or edit controls over the child’s face or the routine’s key object; use the scene’s `readingZone` to position the copy.

- [ ] **Step 4: Replace the emoji field with a real-art visual-family selector**

Render one option for every entry in `ACTIVITY_VISUAL_FAMILIES`; existing default activities keep their fixed family while a new/custom activity can choose any existing scene. Submit the selected `assetId` and leave legacy `emoji` content untouched but unused:

```js
const assetId = String(values.get("assetId") || "activity-generic");
if (!ACTIVITY_ASSET_IDS.has(assetId)) {
  form.reportValidity?.();
  return;
}

nextActivity.assetId = assetId;
nextActivity.emoji = existing?.emoji || "";
```

Add ES/EN labels for the eight scene families and `activityVisual` as the field label. Preserve duration, favorite, edit, delete, restore, and activity-limit behavior.

- [ ] **Step 5: Re-run focused tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs tests/storage-security.test.mjs`

Expected: PASS for the real-art picker and persisted selected scene.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: no new whitespace errors. Do not stage or commit.

### Task 5: Render full activity timer scenes and a single-lion calm journey

**Files:**
- Modify: `src/ui.js`
- Modify: `styles/screens.css`
- Modify: `src/assets.js`
- Modify: `tests/ui-security.test.mjs`

**Interfaces:**
- Produces: `renderActivityTimerScene(activity, progress)`, with only `runtime.progress` as time input.
- Consumes: `getActivityScene`, timer `runtime.progress`, existing timer controls, and `prefers-reduced-motion` CSS.

- [ ] **Step 1: Write failing timer-scene tests**

```js
test("calm-down timer keeps one canonical lion while its ambient state follows progress", () => {
  const scene = getActivityScene("calm-down");
  assert.equal(scene.subject, "assets/illustrations/activities/calm-down/subject.webp");

  const early = renderActivityTimerScene({ assetId: "calm-down" }, 0.1);
  const late = renderActivityTimerScene({ assetId: "calm-down" }, 0.9);
  assert.match(early, /calm-down\/subject\.webp/);
  assert.match(late, /calm-down\/subject\.webp/);
  assert.match(early, /--scene-progress:0\.1000/);
  assert.match(late, /--scene-progress:0\.9000/);
});

test("activity timers do not render a progress-ring emoji fallback", () => {
  const markup = renderActivityTimerScene({ assetId: "wash-hands" }, 0.5);
  assert.doesNotMatch(markup, /progress-ring|activity-emoji|activity-placeholder/);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Expected: FAIL because no activity scene renderer exists and the current renderer uses `.progress-ring`.

- [ ] **Step 3: Implement a semantic activity scene renderer**

Implement a local layered scene:

```js
export function renderActivityTimerScene(activity, progress) {
  const scene = getActivityScene(activity?.assetId);
  const safeProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  return `<div class="activity-timer-scene scene-canvas" data-scene="${escapeAttribute(scene.id)}" data-reading-zone="${escapeAttribute(scene.readingZone)}" style="--scene-progress:${safeProgress.toFixed(4)};--scene-subject-size:${scene.subjectSize};--scene-subject-left:${scene.subjectLeft};--scene-subject-bottom:${scene.subjectBottom}">
    <img class="activity-scene-background" src="${escapeAttribute(scene.background)}" alt="">
    <img class="activity-scene-subject" src="${escapeAttribute(scene.subject)}" alt="">
    ${scene.ambient === "lion-breathe" ? '<span class="lion-breath-motes" aria-hidden="true"></span>' : ""}
  </div>`;
}
```

Route every `TIMER_TYPES.activity` through it. Keep the existing spoken/visible routine copy, numerical time option, pause/resume, add minute, restart, early finish, and child presentation controls.

- [ ] **Step 4: Implement the lion’s ambient progression in CSS only**

Use the same source image at every progress value. Drive a subtle `scale`/vertical-breathe transform, warmer overlay, and slow motes from `--scene-progress`; do not switch lion files, start an interval, or add a second timer. In `prefers-reduced-motion`, suppress the transform and motes while retaining the warm-state gradient.

- [ ] **Step 5: Re-run focused tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`

Expected: PASS for canonical-lion and no-emoji timer assertions.

- [ ] **Step 6: Run the full Node suite**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs`

Expected: PASS with no changed storage-safety, timer, or accessibility failures.

- [ ] **Step 7: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short`

Expected: only intentional wave files. Do not stage or commit.

### Task 6: Execute the human visual and interaction gate for Wave 1

**Files:**
- Modify: `docs/releases/experience-recovery/status.md`
- Modify: `docs/releases/experience-recovery/progress.md`
- Modify: `docs/releases/experience-recovery/verifier.md`

**Interfaces:**
- Consumes: the local app served from the safe worktree and the eight activity scenes.
- Produces: recorded observed evidence; no release claim and no Git operation.

- [ ] **Step 1: Run the local app on a fresh origin**

Run a local HTTP server rooted at `C:\Users\analu\OneDrive\Documents\Timmer for Kids\.worktrees\journey-audio-foundation`, then open it in the browser with cache disabled for the first inspection.

- [ ] **Step 2: Inspect every activity at the three required widths**

At 360 px, 390 px, and 430 px, inspect home favorites, the all-activities grid, each of the eight active timers, completion, and custom-activity selection. Confirm full worlds rather than nested white cards, readable controls, no clipped subjects, no art behind the time/readout, no emoji/placeholder art, and one same lion.

- [ ] **Step 3: Inspect accessibility and motion**

Switch ES/EN; use Tab/Enter/Space for cards, favorite, edit, and visual-family selection; check visible focus; then emulate `prefers-reduced-motion: reduce` and verify the lion remains legible without continual motion.

- [ ] **Step 4: Record only observed results**

Add viewport, language, browser, and result entries to the verifier. Mark an unobserved phone, PWA, offline, sound, or upgrade condition as pending rather than passed.

- [ ] **Step 5: Request independent review after implementation**

Give an independent reviewer the changed files, visual-contract checks, and screenshots. The reviewer rejects any screen that still reads as a small card, generic icon, or inconsistent lion. Do not use Sol by default; agree the model with the user before dispatch.

- [ ] **Step 6: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: clean patch. Do not stage or commit.

## Self-review

- Spec coverage: Tasks 1–2 cover approved source intake and durable asset registry; Tasks 3–4 cover continuous product shell, all eight activities, and future routines without emoji; Task 5 covers timer progress and the single-lion rule; Task 6 covers responsive, language, keyboard, motion, independent review, and release evidence.
- Placeholder scan: this plan contains no unassigned asset role, generic visual fallback, or open implementation marker. `activity-generic` is an explicitly required illustrated scene for legacy custom records, never a placeholder.
- Interface consistency: `getActivityScene`, `ACTIVITY_VISUAL_FAMILIES`, `normalizeActivityAssetId`, and `renderActivityTimerScene` are introduced before their consumers and use `assetId` consistently.
