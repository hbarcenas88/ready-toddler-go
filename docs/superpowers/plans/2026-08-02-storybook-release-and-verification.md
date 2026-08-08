# Storybook Release and Verification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the two approved local visual waves into one cache-safe, reviewable `1.0.16` release candidate, with evidence that distinguishes automated checks from real-device acceptance.

**Architecture:** The asset registry is the source of truth for paths, contract tests compare it with the static service-worker list, and all referenced files ship under one new cache name. The release preserves the v2 data format and scoped storage, then records browser and device observations separately so an untested phone/PWA/audio condition cannot be misrepresented as passed.

**Tech Stack:** Vanilla ES modules, static service worker, Web App Manifest, Node `node:test`, browser inspection, user device acceptance.

## Global Constraints

- Apply every constraint in [the rollout plan](2026-08-02-storybook-experience-rollout.md#global-constraints).
- Execute this plan only after all tasks in [Foundation and activities](2026-08-02-storybook-foundation-and-activities.md) and [Journeys and Quick Countdown](2026-08-02-storybook-journeys-and-quick-countdown.md) pass locally.
- Keep all app data at `dataVersion: 2`; this is an asset/UI release, not a data-format release.
- The target release version is exactly `1.0.16`; cache name is exactly `ready-toddler-go-v1.0.16`.
- No Git staging, commit, push, PR, or merge occurs without a new explicit authorization from the user.

---

## File map

| Path | Responsibility |
|---|---|
| `src/config.js` | Declares `APP_INFO.version = "1.0.16"` while leaving storage constants unchanged. |
| `service-worker.js` | Precaches every registry-referenced local art file and uses the matching `1.0.16` cache. |
| `manifest.webmanifest`, `index.html` | Uses the approved Storybook theme colors without external resources. |
| `tests/contracts.test.mjs` | Verifies registry/precache/version parity and absence of retired runtime art. |
| `docs/releases/experience-recovery/{status,progress,verifier}.md` | Captures observed local, review, release, and device evidence. |

### Task 1: Lock registry, service-worker, and version parity

**Files:**
- Modify: `src/config.js`
- Modify: `service-worker.js`
- Modify: `manifest.webmanifest`
- Modify: `index.html`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**
- Consumes: `getActivitySceneAssetList()`, `getJourneyAssetList()`, `getCountdownSceneAssetList()`, and `getSoundAssetList()`.
- Produces: one `1.0.16` `APP_INFO.version`, one matching `PWA_CACHE.appVersion`, and one matching `PWA_CACHE.cacheName`.

- [ ] **Step 1: Write failing cache/version parity tests**

```js
test("storybook release version and cache name move together", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  assert.equal(APP_INFO.version, "1.0.16");
  assert.match(serviceWorker, /appVersion:\s*"1\.0\.16"/);
  assert.match(serviceWorker, /cacheName:\s*"ready-toddler-go-v1\.0\.16"/);
});

test("service worker precaches every rendered Storybook asset exactly once", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  const paths = [
    ...getActivitySceneAssetList(),
    ...getJourneyAssetList(),
    ...getCountdownSceneAssetList()
  ];

  for (const path of paths) assert.match(serviceWorker, new RegExp(escapeRegex(`./${path}`)));
  assert.doesNotMatch(serviceWorker, /countdowns\/lion-breathing|activity-placeholder\.svg/);
});
```

- [ ] **Step 2: Run the contract tests and verify they fail**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: FAIL while version is `1.0.15` or while any final registry asset is absent from the precache list.

- [ ] **Step 3: Make the coordinated release edit**

Set `APP_INFO.version` to `"1.0.16"`; set `PWA_CACHE.appVersion` and `PWA_CACHE.cacheName` to matching values; add every local activity, Journey, gallery, and traffic-light derivative to `PWA_CACHE.assets`; remove retired lion-breathing and placeholder art from the precache. Update manifest and HTML theme colors to the new shared Storybook tokens while preserving the local-only CSP.

- [ ] **Step 4: Re-run cache/version parity tests**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs`

Expected: PASS for version, cache, asset parity, local-only CSP, and no retired visual asset precache.

- [ ] **Step 5: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation diff --check`

Expected: clean patch. Do not stage or commit.

### Task 2: Run automated regression and local PWA checks

**Files:**
- Modify: `docs/releases/experience-recovery/status.md`
- Modify: `docs/releases/experience-recovery/progress.md`
- Modify: `docs/releases/experience-recovery/verifier.md`

**Interfaces:**
- Consumes: completed source tree and a local server rooted in the safe worktree.
- Produces: a dated verification record with commands/results and separately marked unobserved device items.

- [ ] **Step 1: Run the complete automated suite**

Run: `node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs`

Expected: every test PASS. If the default isolated Node runner produces `spawn EPERM`, record that environmental condition and use the required non-isolated command above; do not call a test failure fixed until assertions pass.

- [ ] **Step 2: Check syntax and source boundaries**

Run: `Get-ChildItem .worktrees\journey-audio-foundation\src -Filter *.js | ForEach-Object { node --check $_.FullName }`

Then run: `node --check .worktrees\journey-audio-foundation\service-worker.js`

Then run: `rg -n "https?://|lh3\.googleusercontent|activity-placeholder|lionBreathing|data-visual=\"circle\"" .worktrees\journey-audio-foundation\src .worktrees\journey-audio-foundation\styles .worktrees\journey-audio-foundation\service-worker.js`

Expected: syntax commands succeed; the search finds no remote Stitch dependency or retired visual runtime route.

- [ ] **Step 3: Inspect the service worker on a fresh local origin**

Load the app over HTTP, verify a `ready-toddler-go-v1.0.16` cache is created, reload, then disable network and reload again. Record whether shell, current screen, and every selected local scene resolve from cache. Do not clear all browser storage; operate only on this app origin if an app-cache reset is necessary.

- [ ] **Step 4: Update release evidence**

Write exact commands, app version, cache name, browser, viewport checks, cache result, and test totals into the three release documents. Keep phone install, phone offline, audio listening, and upgrade from an installed `1.0.15` app marked pending until observed on a device.

- [ ] **Step 5: Hold Git changes for user authorization**

Run: `git -C .worktrees/journey-audio-foundation status --short --branch`

Expected: branch is `codex/experience-recovery` and only intentional changes appear. Do not stage or commit.

### Task 3: Obtain independent review and real-device acceptance

**Files:**
- Modify: `docs/releases/experience-recovery/verifier.md`

**Interfaces:**
- Consumes: local screenshots, test logs, registry contract, and a user-accessible release candidate after Git publication is explicitly authorized.
- Produces: reviewer findings and user-device evidence with passed, failed, or unobserved status.

- [ ] **Step 1: Request independent source and visual review**

The independent reviewer checks: every runtime image is local and approved; no baked source UI/text/checkerboard remains; activities have real scenes; one lion persists during Calm; Quick Countdown has two choices; all six journeys have separation before 100%; controls/readout do not cover protagonists; 360/390/430 layout is usable; keyboard/focus and reduced motion work; cache list matches registry. Record the reviewer identity/model, changed files examined, and each finding.

- [ ] **Step 2: Ask the user for authorization before Git publication**

Present the reviewer result, test count, version/cache pair, and changed-file summary in simple Spanish. Ask once for the explicit permission to stage, commit, push, open a PR, and merge; do not infer it from design approval.

- [ ] **Step 3: After authorization, publish through the approved Git workflow**

Stage only intentional app, test, asset, and documentation files from the safe worktree. Create a single descriptive commit, push `codex/experience-recovery`, open the PR, and do not merge until the user separately authorizes merging if that was not included in their approval. Record commit, PR URL, merge SHA, and Pages deployment URL.

- [ ] **Step 4: Run the user device checklist**

On the actual phone, verify: upgrade from existing `1.0.15` preserves routines/profiles/history; app install opens `1.0.16`; one selected activity and one selected journey run after offline reload; the dinosaur/nest and plane/ramp meet only at zero; the same lion remains throughout Calm; Quick Countdown shows only Viajes/Semáforo; reduced-motion preference is honored if available; and audio is marked unapproved/unverified unless the later audio plan has supplied licensed replacements.

- [ ] **Step 5: Record results without overstating them**

Mark each item passed only with device/browser/version evidence. A failed item gets reproduction steps; an unobserved item remains pending. Do not claim that PWA, offline, upgrade, or audio is complete merely from local tests or a successful deployment.

## Self-review

- Spec coverage: Task 1 provides the only version/cache boundary; Task 2 covers full automated regression, syntax, source, and local cache evidence; Task 3 provides independent review, user authorization, publication, and real-device gates.
- Placeholder scan: all target version strings, cache name, commands, files, reviewer checks, and user acceptance conditions are explicit.
- Interface consistency: Task 1 consumes the registry helpers named in earlier waves; release documents consistently distinguish observed results from pending device acceptance.
