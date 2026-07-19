# Gate A Integrity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore valid timers after reload and make persisted/imported data safe to normalize and render.

**Architecture:** Add focused, dependency-free modules for startup routing, data schema normalization, HTML escaping, and persistence/recovery orchestration. Drive every behavior through Node's built-in test runner, then verify the real browser flows on an isolated origin.

**Tech Stack:** Vanilla ES modules, Node 24 built-in `node:test`, browser localStorage, Python static server, service worker.

## Global Constraints

- Preserve `APP_STORAGE_PREFIX = "rtg:"` and `STORAGE_KEY = "rtg:app:v1"`.
- Never call `localStorage.clear()` or `sessionStorage.clear()`.
- Keep exactly one timer interval and use `runtime.progress` for journey visuals.
- No framework, runtime dependency, CDN, remote API, analytics, or login.
- Do not change PIN, Modo para mostrar, audio behavior, Settings, navigation semantics, or SW strategy incidentally.
- Bump app/cache version together because cached HTML/JS changes.
- Do not commit or push until the user explicitly authorizes it. Commit commands below are checkpoints only.

## Execution record — 2026-07-18

- Tasks 1–6 were committed as `968d70f` (`fix: harden startup and persisted data`), pushed to `codex/gate-a`, and published in draft PR #1. This record is informational; it does not authorize merge or another commit.
- The post-review correction is currently uncommitted in the working tree and coordinates the offline shell at `1.0.11`.
- The canonical suite has 42 passing tests covering write protection, persistent recovery, non-destructive legacy text/collections, temporal timer invariants, export normalization, centralized limits, arbitrary-second legacy durations, atomic precache, and the original Gate A contracts.
- Browser acceptance covered running/paused reload, pause/resume, `+1`, early completion, a 10-second legacy activity edited without duration loss, upgrade from a mixed old cache to one complete fresh shell, and offline reload with the server stopped.
- Scoped storage and valid export round-trip are covered by the Node harness. The phone's storage was neither read nor modified.
- Responsive evidence differs by surface: the initial run saw 21–22 px overflow at 360, while calibrated Gate A runs saw none at 360/390/430. The only new CSS is the recovery warning; device-real responsive/PWA confirmation, audio and wake lock remain pending milestones.

The detailed checkboxes below preserve the RED/GREEN execution recipe and commit checkpoints; they are not commit authorization.

### Post-review corrective task

**Scope:** Address both technical-review passes and the cache-upgrade failure reproduced in the browser without touching Modo para mostrar, audio, Settings navigation, or assets.

- [x] Preserve incompatible/future raw storage and block ordinary overwrites.
- [x] Separate editable limits from persisted compatibility and guard UI writers.
- [x] Validate timestamp ordering, deadline equation, pause bounds, and status-specific timer fields.
- [x] Keep legacy activity duration equal between accepted data and the runtime.
- [x] Normalize ordinary writes/exports, cap `+1`, and centralize seed `dataVersion`.
- [x] Treat existing empty storage as corrupt and preserve it byte for byte.
- [x] Surface recovery persistently, roll back blocked writes, and offer the original raw backup.
- [x] Preserve legacy collections above editor limits and quarantine values above hard safety ceilings.
- [x] Close pause/deadline and backward-clock races; keep arbitrary-second legacy activities editable.
- [x] Precache one complete fresh shell and reproduce upgrade plus offline acceptance for `1.0.11`.
- [ ] Obtain separate authorization before commit or push.

---

### Task 1: Dependency-free contract harness

**Files:**
- Create: `tests/helpers/browser-env.mjs`
- Create: `tests/contracts.test.mjs`
- Modify: `docs/quality-gates.md`

**Interfaces:**
- Produces: `MemoryStorage`, `installMinimalBrowserEnvironment()` and the canonical command `node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs`.
- Consumes: current config, assets, i18n and source text without changing production behavior.

- [ ] **Step 1: Add a complete local Storage test double**

Implement `MemoryStorage` with `length`, `key(index)`, `getItem`, `setItem`, `removeItem`, `clear` and enumerable stored keys. `clear()` exists only to match the platform; production tests assert app code never calls it.

- [ ] **Step 2: Add passing baseline contracts**

Use `node:test`, `node:assert/strict`, `fs` and production exports to assert:

```js
assert.equal(STORAGE.appStoragePrefix, "rtg:");
assert.equal(STORAGE.key, "rtg:app:v1");
assert.equal(esKeys.length, 166);
assert.deepEqual(esKeys, enKeys);
assert.equal(sourceOccurrences("setInterval("), 1);
assert.equal(sourceOccurrences("localStorage.clear("), 0);
assert.equal(sourceOccurrences("sessionStorage.clear("), 0);
assert.deepEqual(registryAssets, cachedAssets);
```

Also parse `service-worker.js` and assert `APP_INFO.version`, `PWA_CACHE.appVersion` and the cache suffix match.

- [ ] **Step 3: Run the baseline**

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
```

Expected: all Task 1 tests pass on the unmodified app.

- [ ] **Step 4: Document the exact command**

Replace the future-tense runner paragraph in `docs/quality-gates.md` with the executable command and list of enforced contracts.

- [ ] **Step 5: Commit checkpoint — do not execute without authorization**

Suggested message: `test: add dependency-free app contracts`.

### Task 2: Timer startup recovery

**Files:**
- Create: `tests/timer-recovery.test.mjs`
- Create: `src/startup.js`
- Modify: `src/app.js`

**Interfaces:**
- Produces: `resolveInitialScreen(data): string`.
- Consumes: `APP_SCREENS`, `TIMER_STATUS`, normalized `data.activeTimer`, and existing `initializeTimerRuntime()`.

- [ ] **Step 1: Write the failing startup routing test**

Test the wished-for API before the module exists:

```js
assert.equal(resolveInitialScreen({ onboardingCompleted: false, activeTimer: null }), APP_SCREENS.onboarding);
assert.equal(resolveInitialScreen({ onboardingCompleted: true, activeTimer: null }), APP_SCREENS.home);
for (const status of [TIMER_STATUS.running, TIMER_STATUS.paused, TIMER_STATUS.completed]) {
  assert.equal(resolveInitialScreen({ onboardingCompleted: true, activeTimer: { status } }), APP_SCREENS.timer);
}
assert.equal(resolveInitialScreen({ onboardingCompleted: true, activeTimer: { status: "invalid" } }), APP_SCREENS.home);
```

- [ ] **Step 2: Verify RED**

Run `node --test --test-isolation=none --test-concurrency=1 tests/timer-recovery.test.mjs`.

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/startup.js`.

- [ ] **Step 3: Implement the minimal resolver**

Create a pure module with a Set of restorable statuses and return timer before onboarding/Home.

- [ ] **Step 4: Verify GREEN**

Run the timer test. Expected: routing assertions pass.

- [ ] **Step 5: Add timer idempotency characterization**

Using real `setData()`, `initializeTimerRuntime()` and a complete default model with sound/vibration disabled, create an expired running timer. Assert after two initializations:

```js
assert.equal(data.activeTimer.status, TIMER_STATUS.completed);
assert.equal(data.history.length, 1);
assert.equal(resolveInitialScreen(data), APP_SCREENS.timer);
```

This should pass before changing `timerEngine.js`; if it fails, stop and investigate before editing it.

- [ ] **Step 6: Reorder bootstrap**

In `app.js`, after `setData(data)`, call `initializeTimerRuntime()`, then `setScreen(resolveInitialScreen(data))`. Remove the earlier onboarding/Home expression and the final runtime initialization call.

- [ ] **Step 7: Run all tests**

Expected: timer tests and baseline contracts pass; exactly one interval remains.

- [ ] **Step 8: Commit checkpoint — do not execute without authorization**

Suggested message: `fix: restore active timer on startup`.

### Task 3: Strict data schema and allowlist normalization

**Files:**
- Create: `tests/storage-security.test.mjs`
- Create: `src/dataSchema.js`
- Modify: `src/config.js`
- Modify: `src/storage.js`

**Interfaces:**
- Produces: `normalizeData(data, language): AppData`, `validateImportCandidate(candidate): boolean`.
- Consumes: config enums/limits and `createDefaultData(language)`.

- [ ] **Step 1: Write failing import tests**

Assert the current shallow candidate is rejected:

```js
assert.equal(validateImport({
  app: APP_INFO.fullName,
  dataVersion: STORAGE.dataVersion,
  settings: {},
  profiles: [{}],
  activities: [{}]
}), false);
```

Create a real `exportData(createDefaultData("en"))` payload and assert it is accepted.

- [ ] **Step 2: Write failing normalization tests**

Add unknown properties at top level, settings, profile and activity. Run through `replaceData()` and assert none survive. Add `{ activeTimer: { status: "running" } }` and assert it normalizes to `null`. Seed `other-app:key` and assert it remains unchanged.

- [ ] **Step 3: Verify RED**

Run `node --test --test-isolation=none --test-concurrency=1 tests/storage-security.test.mjs`.

Expected: shallow invalid import is currently accepted, unknown properties survive, and malformed active timer survives.

- [ ] **Step 4: Add central data limits**

Add `DATA_LIMITS` to `config.js` for ids, profile/activity/history text, emoji, collection sizes and a bounded persisted timer duration. Reuse `TIMER_LIMITS` and existing enums instead of duplicating values.

- [ ] **Step 5: Implement pure normalizers**

In `dataSchema.js`, implement helpers for plain objects, bounded strings/numbers, safe ids, enums, booleans, unique arrays and valid dates. Build explicit output objects for settings, profiles, activities, countdown preferences, history and active timer. Never spread untrusted objects into output.

- [ ] **Step 6: Implement strict import validation**

Require the exported envelope, non-empty profiles/activities, valid active profile reference, complete names, numeric durations, known enums, history array and boolean onboarding state. Permit extra properties only because normalization drops them.

- [ ] **Step 7: Wire storage to the schema module**

Import the two public schema functions into `storage.js`, remove its private spread-based `normalizeData()`, and keep all storage key operations unchanged.

- [ ] **Step 8: Verify GREEN and regression suite**

Run the storage test, then the full test directory. Expected: all pass and `other-app:key` remains intact.

- [ ] **Step 9: Commit checkpoint — do not execute without authorization**

Suggested message: `fix: validate and normalize persisted data`.

### Task 4: Safe HTML rendering and CSP

**Files:**
- Create: `tests/ui-security.test.mjs`
- Create: `src/html.js`
- Modify: `src/ui.js`
- Modify: `index.html`

**Interfaces:**
- Produces: `escapeHtml(value): string`, `escapeAttribute(value): string`.
- Consumes: real `renderApp()` and normalized state.

- [ ] **Step 1: Write the failing real-render test**

Install a minimal document/root, set real default data, and use hostile values for profile name/avatar and activity names/emoji:

```js
profile.name = '<img src=x onerror="globalThis.pwned=1">';
activity.name.en = '<svg onload="globalThis.pwned=1">';
activity.emoji = '<b>boom</b>';
renderApp();
assert.doesNotMatch(root.innerHTML, /<img src=x|<svg onload|<b>boom<\/b>/);
assert.match(root.innerHTML, /&lt;img|&lt;svg|&lt;b&gt;boom/);
```

- [ ] **Step 2: Add a failing CSP contract**

Read `index.html` and assert a CSP meta exists with `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, local media/images/workers and the inline style allowance required by current progress variables.

- [ ] **Step 3: Verify RED**

Run `node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs`.

Expected: real render contains raw hostile tags and CSP assertion fails.

- [ ] **Step 4: Extract the central HTML helpers**

Move the existing escaping logic to `src/html.js`, export text and attribute variants, import them in `ui.js`, and remove local copies.

- [ ] **Step 5: Escape every persisted interpolation**

Cover profile greeting/avatar, both activity card variants, data attributes/ARIA labels, timer/activity emoji, storage-summary keys, activity modal ids, custom suggestion attributes and all other profile/activity/history/timer values that enter `innerHTML`.

- [ ] **Step 6: Add CSP meta**

Use a policy compatible with current local modules/assets/service worker and current inline style attributes. Do not add external origins.

- [ ] **Step 7: Verify GREEN and full suite**

Run the UI security test and all tests. Expected: hostile strings remain visible only as escaped text and all previous tests pass.

- [ ] **Step 8: Commit checkpoint — do not execute without authorization**

Suggested message: `fix: render persisted content safely`.

### Task 5: Coordinated cached-source version bump

**Files:**
- Modify: `src/config.js`
- Modify: `service-worker.js`
- Modify: `README.md` only if its current-version section requires it
- Test: `tests/contracts.test.mjs`

**Interfaces:**
- Produces: aligned app version, SW appVersion and cache name for the changed cached source.

- [ ] **Step 1: Change version atomically**

Bump `1.0.7` to `1.0.8` for the original Gate A commit. The authorized post-review correction coordinates `1.0.11` in `APP_INFO.version`, `PWA_CACHE.appVersion` and `ready-toddler-go-v1.0.11`; intermediate local bumps were never committed. Do not change the asset registry unless files are added or removed.

- [ ] **Step 2: Verify contract test**

Run the full suite. Expected: version/cache contract passes and asset parity remains 17/17.

- [ ] **Step 3: Verify syntax**

```powershell
Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }
node --check service-worker.js
```

Expected: every file exits 0.

- [ ] **Step 4: Commit checkpoint — do not execute without authorization**

Suggested message if Gate A is committed as one milestone: `fix: harden startup and persisted data`.

### Task 6: Browser, storage and offline acceptance

**Files:**
- Modify: `docs/audits/2026-07-18-deep-consistency-audit.md`
- Modify: `docs/quality-gates.md`

**Interfaces:**
- Consumes: completed Gate A implementation and isolated local origin.
- Produces: recorded evidence and remaining known limitations.

- [ ] **Step 1: Start an isolated origin**

Serve a fresh port and use a fresh browser origin; never use production/phone data.

- [ ] **Step 2: Validate timer recovery**

Exercise running reload, paused reload and expired reload. Confirm timer screen returns, actions work, completion appears once and history does not duplicate.

- [ ] **Step 3: Validate render/import safety**

Store/import harmless hostile-looking strings and confirm they render as text. Confirm malformed JSON/model is rejected and valid export round-trips.

- [ ] **Step 4: Validate scoped storage**

Seed an unrelated key; run import, reset and repair paths applicable to Gate A; confirm the key survives.

- [ ] **Step 5: Smoke interactions and widths**

At 360, 390 and 430 px verify onboarding/Home, preset, pause/resume, `+1`, restart, finish and no new horizontal overflow. Gate A should create no visual redesign.

- [ ] **Step 6: Validate PWA baseline**

Confirm SW registers, cache name is v1.0.11, all runtime assets remain reachable, upgrade an existing cached client, then perform one offline reload. Record that fallback-by-request-type and runtime cache lifetime remain P1.

- [ ] **Step 7: Update audit evidence**

Mark only P0-1/P0-2 resolved when browser evidence passes. Preserve P1/P2 findings and document any device-real checks still pending.

- [ ] **Step 8: Final verification**

Run tests, syntax, `git diff --check`, `git status --short --branch`, inspect every diff, and verify no staged changes or commit.
