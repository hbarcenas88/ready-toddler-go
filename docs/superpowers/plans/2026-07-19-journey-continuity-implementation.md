# Journey Continuity Implementation Plan

> **Execution status (2026-07-24):** Tasks 1–4 and the static portions of Task 5 were executed locally without commit. Browser, PWA/offline, device and audio evidence remains an explicit release blocker; the post-fix independent review remains pending.

**Goal:** Convert dinosaur and airplane countdowns into continuous narrative scenes whose arrival lands exactly at zero, expose the lion as a visible Countdown choice, and release all approved cached visual assets safely.

**Architecture:** Add a pure scene-layout module that turns the asset registry's contact anchors and runtime progress into CSS-safe positions. The registry remains the only owner of per-scene art, scale, route and arrival data; UI only renders its result and CSS supplies the reusable fluid shell. The visual-production gate blocks unreviewed art and requires a separate human approval record before a generated ramp can enter runtime assets.

**Tech Stack:** Vanilla ES modules, native Node test runner, CSS, local WebP/WAV assets, service worker precache, static GitHub Pages PWA.

## Global Constraints

- Keep APP_STORAGE_PREFIX = rtg:, STORAGE_KEY = rtg:app:v1 and dataVersion: 2 unchanged.
- Do not call localStorage.clear(), sessionStorage.clear() or enumerate/delete non-rtg keys.
- timerEngine.js remains the only clock; all scene movement derives from runtime.progress.
- Use only art that passes docs/visual-production-gate.md. Mockups use approved assets or marked-neutral wireframes.
- Preserve Spanish/English parity and use i18n keys for new visible copy.
- Every visual change is checked at 360, 390 and 430 CSS px and with prefers-reduced-motion.
- Any cached asset change ships with registry, service-worker precache, APP_INFO.version, appVersion and cacheName coordinated at 1.0.15.
- Keep .superpowers/ untracked and out of any future commit.
- Do not commit, push, create a PR or merge unless the user separately authorizes it.

---

## File map

| File | Responsibility in this milestone |
|---|---|
| src/journeyScene.js | Pure progress-to-layout calculation and contact-anchor invariants. |
| src/assets.js | Canonical paths, scene dimensions, anchors and getJourneyAssetList inventory. |
| src/ui.js | Renders visible visual-choice cards and consumes a scene layout without hardcoded journey coordinates. |
| styles/screens.css | Fluid journey canvas, readable overlay and dock; shared layered-scene positioning. |
| styles/components.css | Reusable selectable visual cards and selected/focus states. |
| src/i18n.js | ES/EN labels and descriptions for visible Countdown cards and arrival narration. |
| assets/illustrations/journeys/airplane-airport/ramp.webp | Final approved airport boarding-ramp cutout; not copied from exploratory mockup until it passes the gate. |
| service-worker.js | Precaches each new source/asset module and carries the coordinated 1.0.15 PWA versions. |
| src/config.js | APP_INFO version becomes 1.0.15 when the first cacheable source module is introduced; storage constants and dataVersion remain unchanged. |
| tests/journey-scene.test.mjs | Pure contact, progress and gap regressions. |
| tests/contracts.test.mjs | Registry, asset existence/precache, version and visual-gate contract assertions. |
| tests/ui-security.test.mjs | Safe markup and visible selectable Countdown-card behavior. |
| docs/visual-asset-reviews/2026-07-19-airplane-ramp.md | Human review evidence for the final ramp asset. |

## Task 1: Define and test the arrival-anchor contract

**Files:**
- Create: src/journeyScene.js
- Create: tests/journey-scene.test.mjs
- Modify: src/assets.js
- Modify: tests/contracts.test.mjs
- Modify: src/config.js
- Modify: service-worker.js

**Interfaces:**
- Consumes: a registry scene with characterSize, goalSize, startContactX, goalContactX, characterContactOffsetX, characterVisualRightOffsetX, goalContactOffsetX and goalVisualLeftOffsetX.
- Produces: getJourneySceneLayout(scene, progress) returning semantic anchors plus character/goal visual boundaries and their gap.
- Produces: assertJourneySceneContract(scene, sceneId) throwing a descriptive Error for invalid contact data.

- [x] **Step 1: Add failing pure-layout tests**

```js
import assert from "node:assert/strict";
import test from "node:test";
import { getJourneySceneLayout } from "../src/journeyScene.js";

const airplane = {
  characterSize: "46%",
  startContactX: "20%",
  goalContactX: "82%",
  characterContactOffsetX: "74%"
};

test("arrival contact reaches the goal only at progress one", () => {
  const almostThere = getJourneySceneLayout(airplane, 0.9);
  const arrived = getJourneySceneLayout(airplane, 1);

  assert.ok(almostThere.characterContactX < almostThere.goalContactX);
  assert.equal(arrived.characterContactX, arrived.goalContactX);
  assert.equal(arrived.arrived, true);
});
```

Add a second test for dinosaur at 0, 0.5, 0.9 and 1, asserting a positive contact gap before 1 and equality at 1. Add invalid-scene tests for missing/non-percentage contact fields and offsets outside 0..100.

- [x] **Step 2: Run the focused test and verify failure**

Run: node --test tests/journey-scene.test.mjs

Expected: FAIL because src/journeyScene.js does not yet exist.

- [x] **Step 3: Add minimal pure layout module**

```js
function percent(value, name) {
  const parsed = Number.parseFloat(String(value));
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new Error(`Invalid ${name}`);
  }
  return parsed;
}

export function getJourneySceneLayout(scene, progress) {
  const startContactX = percent(scene.startContactX, "startContactX");
  const goalContactX = percent(scene.goalContactX, "goalContactX");
  const characterSize = percent(scene.characterSize, "characterSize");
  const characterContactOffsetX = percent(scene.characterContactOffsetX, "characterContactOffsetX");
  const normalizedProgress = Math.min(1, Math.max(0, Number(progress) || 0));
  const characterContactX = startContactX + ((goalContactX - startContactX) * normalizedProgress);

  return {
    progress: normalizedProgress,
    goalContactX,
    characterContactX,
    characterLeftX: characterContactX - ((characterSize * characterContactOffsetX) / 100),
    arrived: normalizedProgress === 1
  };
}
```

Export assertJourneySceneContract(scene, sceneId) from the same module. It calls getJourneySceneLayout(scene, 0) and getJourneySceneLayout(scene, 1), then throws when the arrival layout fails equality within 0.001 percentage points.

- [x] **Step 4: Register anchors and keep the new module offline-safe**

For dinosaur-cave and airplane-airport in src/assets.js, replace startX/endX with registry-owned semantic anchors, meta-internal offsets and visible-boundary offsets. Keep scale and bottom positions registry-owned. Assert a positive visual gap at 0 %, 50 % and 90 %, and exact visible-boundary contact only at 100 %.

Because src/journeyScene.js is cacheable application code, add ./src/journeyScene.js to the service-worker critical shell in this same task. Set APP_INFO.version, PWA_CACHE.appVersion and PWA_CACHE.cacheName to 1.0.15 and update the exact coordinated-version assertions in tests/contracts.test.mjs. This is the one release bump for the uncommitted milestone; Task 5 must retain these values rather than bump a second time.

- [x] **Step 5: Run focused and full static tests**

Run:

```powershell
node --test tests/journey-scene.test.mjs
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
```

Expected: all focused assertions pass and the full suite reports zero failures.

- [x] **Step 6: Review checkpoint**

Run git diff --check and inspect only src/journeyScene.js, src/assets.js and the two test files. Do not commit without authorization.

## Task 2: Review and add the final airport-ramp asset

**Files:**
- Create: docs/visual-asset-reviews/2026-07-19-airplane-ramp.md
- Create: assets/illustrations/journeys/airplane-airport/ramp.webp
- Modify: src/assets.js
- Modify: tests/contracts.test.mjs

**Interfaces:**
- Consumes: the approved airport background and airplane character references plus docs/visual-production-gate.md.
- Produces: scene.goal pointing to the approved local ramp.webp and a review record that identifies source, asset role and checklist evidence.

- [x] **Step 1: Write the failing asset-contract test**

```js
test("airplane uses a local approved boarding-ramp goal asset", () => {
  const scene = ASSETS.journeyScenes["airplane-airport"];
  assert.equal(scene.goal, "assets/illustrations/journeys/airplane-airport/ramp.webp");
  assert.ok(getJourneyAssetList().includes(scene.goal));
  assert.equal(existsSync(resolveProject(scene.goal)), true);
});
```

Extend the existing registry/precache parity assertion so the same asset must appear exactly once in the service-worker asset list.

- [x] **Step 2: Run the focused contract and verify failure**

Run: node --test tests/contracts.test.mjs

Expected: FAIL because ramp.webp and the registry entry are absent.

- [x] **Step 3: Complete the visual-production review before saving production art**

Create docs/visual-asset-reviews/2026-07-19-airplane-ramp.md with these filled sections: source references, intended role, generated/exploratory status, coherence with the approved visual direction, proportion, explicit human approval and export/alpha quality. This is an isolated asset review: it must not ask a reviewer to validate runtime positions, timers or phone viewports from one static image.

Use this exact art brief for the final candidate: a softly painterly children’s-storybook airport boarding ramp, cream steps and soft blue rails, correct child-scale accessory, no building/hangar, no text, transparent or cleanly separable background, and visual language matching the approved airport background and cream/turquoise airplane. Runtime gap/contact and mobile evidence belong to the later scene-integration review.

Stop if the reviewer does not approve the candidate. Keep it outside runtime assets and retain it as exploration only.

- [x] **Step 4: Add the approved optimized asset and registry path**

Save the approved WebP at assets/illustrations/journeys/airplane-airport/ramp.webp. Add its path as the airplane scene goal; do not retain goal.webp as a live runtime path. Preserve the prior file until the user authorizes deletion, but remove it from getJourneyAssetList by removing the registry reference.

- [x] **Step 5: Run asset, MIME and contract verification**

Run:

```powershell
Get-Item assets\illustrations\journeys\airplane-airport\ramp.webp | Select-Object Length
node --test tests/contracts.test.mjs
```

Expected: nonzero asset byte length and all contract tests pass before any service-worker update.

- [x] **Step 6: Review checkpoint**

Present the review record and isolated ramp asset to the user. Do not integrate further if visual approval is withheld. Validate the 0, 90 and 100% runtime states only after Task 3 renders the scene. Do not commit without authorization.

## Task 3: Render a fluid journey canvas from the central layout

**Files:**
- Modify: src/ui.js:353-454
- Modify: styles/screens.css:212-286
- Modify: tests/ui-security.test.mjs
- Modify: tests/journey-scene.test.mjs

**Interfaces:**
- Consumes: getJourneySceneLayout(scene, progress), layered scene asset paths and runtime.progress.
- Produces: renderJourneyScene and renderCompletedVisual markup that uses scene CSS variables only; no journey-id CSS selector or UI coordinate literal.

- [x] **Step 1: Add failing renderer assertions**

Add a UI test that starts an airplane countdown at 90% progress and verifies the rendered stage includes journey-stage-layered, a data-arrived="false" state and style variables named --journey-character-left and --journey-goal-contact. Add the completion case at 1 and assert data-arrived="true". Add a negative assertion that the old global goal width selector cannot determine a scene-specific goal size.

- [x] **Step 2: Run the focused UI test and verify failure**

Run: node --test tests/ui-security.test.mjs

Expected: FAIL because the stage has neither data-arrived nor contact-layout CSS variables.

- [x] **Step 3: Replace the legacy style helper**

In src/ui.js, import getJourneySceneLayout. Replace journeySceneStyle(scene, progress) with a helper that uses its result and returns only these scene variables:

```js
const layout = getJourneySceneLayout(scene, progress);
return [
  `--journey-character-left:${layout.characterLeftX.toFixed(4)}%`,
  `--journey-goal-left:${layout.goalLeftX.toFixed(4)}%`,
  `--journey-character-size:${scene.characterSize}`,
  `--journey-bottom:${scene.bottom}`,
  `--journey-goal-right:${scene.goalRight}`,
  `--journey-goal-bottom:${scene.goalBottom}`
].join(";");
```

Set data-arrived from layout.arrived on each layered journey stage, including renderCompletedVisual. Keep fallback journeys functional through their existing renderJourneyFallback path.

- [x] **Step 4: Replace card-like stage rules with the shared fluid canvas**

In styles/screens.css, remove the fixed journey-goal width cap that applies globally. Position .journey-character from --journey-character-left and size it from --journey-character-size. Add reusable classes for a full-width scene canvas, a bottom reading gradient and a compact controls dock. Keep component colors in tokens and scope journey-specific scale to variables supplied by the registry.

Position the goal from `--journey-goal-left`, derived from its internal anchor; do not center it with a CSS transform. Add reduced-motion rules that remove transform transitions but retain the arrived state and visual contact.

- [x] **Step 5: Run tests and syntax checks**

Run:

```powershell
node --test tests/journey-scene.test.mjs tests/ui-security.test.mjs
node --check src/ui.js
node --check src/journeyScene.js
```

Expected: zero failures and no syntax output.

- [ ] **Step 6: Browser review checkpoint**

> Pendiente: observar en una superficie fiable los estados 0/50/90/100 de dinosaurio y avión a 360/390/430 px y con reduced-motion. El contrato automatizado ya protege sus límites visuales, pero no sustituye esta evidencia.

Serve the worktree over HTTP and inspect dinosaur and airplane at 360, 390 and 430 px. For each, record 0%, 50%, 10-seconds-left and zero: clear gap before arrival, exact contact at zero, no horizontal overflow, visible time and usable controls. Repeat with prefers-reduced-motion.

## Task 4: Replace the Countdown visual select with visible cards

**Files:**
- Modify: src/ui.js:225-250 and src/ui.js:760-770
- Modify: styles/components.css
- Modify: src/i18n.js
- Modify: tests/ui-security.test.mjs

**Interfaces:**
- Consumes: COUNTDOWN_VISUALS and t(key).
- Produces: four visible buttons using data-action="select-countdown-visual" and data-visual values journey, lionBreathing, trafficLight and circle.
- Preserves: settings.countdownVisual and countdownPreferences.defaultVisual values and schema validation.

- [x] **Step 1: Write failing markup and interaction tests**

```js
test("countdown presents four visible visual choices with lion breathing highlighted", () => {
  const markup = renderCountdownOptions({ defaultVisual: "journey" });
  assert.match(markup, /data-visual="journey"/);
  assert.match(markup, /data-visual="lionBreathing"/);
  assert.match(markup, /data-visual="trafficLight"/);
  assert.match(markup, /data-visual="circle"/);
  assert.match(markup, /Calma y respiración/);
});
```

Rename and export the existing helper as renderCountdownVisualOptions, then test that named export. Add a test that selecting lionBreathing updates only the existing visual preference and leaves journeyId unchanged.

- [x] **Step 2: Run the focused test and verify failure**

Run: node --test tests/ui-security.test.mjs

Expected: FAIL because the current implementation uses a select element rather than four visible cards.

- [x] **Step 3: Implement semantic visible cards**

Render the fixed four-card fieldset with this shape; values come from COUNTDOWN_VISUALS and all copy comes from i18n keys:

```js
return `<fieldset class="countdown-visual-options" aria-label="${escapeAttribute(t("visualMode"))}">
  ${renderCountdownVisualCard(COUNTDOWN_VISUALS.journey, "countdownVisualJourney", "countdownVisualJourneyDescription", prefs)}
  ${renderCountdownVisualCard(COUNTDOWN_VISUALS.lionBreathing, "countdownVisualLion", "countdownVisualLionDescription", prefs)}
  ${renderCountdownVisualCard(COUNTDOWN_VISUALS.trafficLight, "countdownVisualTrafficLight", "countdownVisualTrafficLightDescription", prefs)}
  ${renderCountdownVisualCard(COUNTDOWN_VISUALS.circle, "countdownVisualCircle", "countdownVisualCircleDescription", prefs)}
</fieldset>`;
```

Each helper output is a button with role="radio", aria-checked, data-action="select-countdown-visual" and data-visual. Lion uses its existing local happy.webp thumbnail through getCountdownScene. Journey, traffic-light and circle use their registered visual markup only; do not introduce new character art for this task.

Route the delegated action through the existing preference-update path. Persist only countdownVisual/defaultVisual and retain journeyId, timer math and schema behavior unchanged.

- [x] **Step 4: Add CSS for one coherent selection group**

Create a responsive two-column card group at phone widths, selected/focus-visible states, 44px minimum targets and a distinct but palette-consistent lion card caption “Calma y respiración”. Do not use emoji or random icon substitutes.

- [x] **Step 5: Run regression checks**

Run:

```powershell
node --test tests/ui-security.test.mjs tests/storage-security.test.mjs
node --check src/ui.js
```

Expected: zero failures; invalid/unknown visual values still normalize through dataSchema.js as before.

- [ ] **Step 6: Browser review checkpoint**

> Pendiente: comprobar manualmente las cuatro tarjetas, foco y legibilidad final a 360/390/430 px. La corrección estática deja 360 px en una columna; falta evidencia visual fresca.

At 360, 390 and 430 px, confirm all four choices are discoverable without native-select interaction, lion reads as Calma y respiración, keyboard focus is visible, and selection survives opening the custom countdown without discarding its draft.

## Task 5: Ship assets and PWA version as one release

**Files:**
- Modify: service-worker.js
- Modify: tests/contracts.test.mjs
- Modify: README.md if the asset maintenance inventory lists the changed goal asset

**Interfaces:**
- Consumes: final getJourneyAssetList inventory.
- Produces: final asset precache parity while retaining APP_INFO.version = 1.0.15, service-worker appVersion = 1.0.15 and cacheName = ready-toddler-go-v1.0.15 established in Task 1.

- [x] **Step 1: Add failing final-asset precache assertions**

Keep the existing 1.0.15 version assertions and add an assertion that final ramp.webp appears in both the registry-derived asset inventory and the parsed service-worker list exactly once.

- [x] **Step 2: Run contracts and verify failure**

Run: node --test tests/contracts.test.mjs

Expected: FAIL until the final ramp asset is added to the service-worker precache list.

- [x] **Step 3: Add the final asset to the coordinated release**

Retain APP_INFO.version, PWA_CACHE.appVersion and PWA_CACHE.cacheName at 1.0.15. Add ./assets/illustrations/journeys/airplane-airport/ramp.webp to the same critical asset collection that includes the other layered scene assets. Do not change cache-prefix cleanup scope.

- [x] **Step 4: Run full automated verification**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }
node --check service-worker.js
git diff --check
```

Expected: all tests pass, syntax checks emit no errors and diff check emits no whitespace errors.

- [ ] **Step 5: Run browser, storage and PWA release gates**

> Bloqueado hasta disponer de una superficie que permita observar service worker, cache offline, upgrade, dispositivo y audio. No se limpiará ni manipulará storage del navegador para forzar esta validación.

Use a clean local origin and validate: airplane/dinosaur/lion journeys; all 4 visual cards; normal and Modo para mostrar; pause/resume/restart/+1/finish/reload; ES/EN; 360/390/430; sound; scoped reset preserving a foreign key; online/offline reload; client upgrade from 1.0.14; and an installed-PWA/device listening pass.

Record failures before any release decision. Do not claim offline/device success without observed evidence.

- [ ] **Step 6: Independent review and authorization checkpoint**

> Pendiente tras la corrección final de límites visuales. Aun con revisión limpia, se requerirá autorización explícita nueva antes de stage, commit, push, PR o merge.

Inspect git diff --name-only, git diff --stat and git status --short --branch. Confirm only planned product and documentation files changed and .superpowers remains untracked. Request separate user authorization before staging, committing, pushing, opening a PR or merging.
