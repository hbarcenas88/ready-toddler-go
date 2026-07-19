# Modo para mostrar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar el lock overlay por un Modo para mostrar persistente, accesible y resistente a los ticks, migrando datos v1→v2 sin perder timers ni romper storage/PWA.

**Architecture:** El dato durable será `activeTimer.presentationMode`; la ventana adulta será estado de sesión. Una isla DOM estable, hermana de `#app`, alojará el escudo y la banda para que el render de `runtime` no destruya hold ni foco. Las migraciones serán puras y `storage.js` conservará cualquier raw que no pueda migrarse con seguridad.

**Tech Stack:** HTML, CSS y módulos ES vanilla; Node `node:test`; Local Storage scoped; Service Worker offline-first; Browser integrado para validación real.

## Global Constraints

- Mantener `STORAGE.appStoragePrefix = "rtg:"` y `STORAGE.key = "rtg:app:v1"`.
- Cerrar el milestone con `STORAGE.dataVersion = 2`, `APP_INFO.version = "1.0.12"` y cache `ready-toddler-go-v1.0.12`.
- Centralizar `holdMs = 1250` y `autoHideMs = 8000` en `PRESENTATION_MODE`.
- No usar `localStorage.clear()`, `sessionStorage.clear()` ni eliminar keys ajenas.
- No cambiar aritmética, timestamps ni ownership del timer; journey consume únicamente `runtime.progress`.
- No mezclar sonidos, autoplay, vibración, assets, journeys, Settings, PIN, perfiles o rediseño general.
- No añadir frameworks, paquetes, CDNs, APIs remotas, analytics ni login.
- Toda UI nueva tiene paridad ES/EN, targets mínimos de 44 px y soporte de reduced motion.
- Validar 360, 390 y 430 px antes de cerrar.
- Cada commit propuesto requiere autorización en la sesión de ejecución. No hacer push, merge ni marcar PR ready sin autorización explícita.

## Execution Preflight

- [ ] Confirmar rama y alcance.

```powershell
git branch --show-current
git status --short --branch
git log -3 --oneline --decorate
```

Expected: rama `codex/presentation-mode`; solo `.superpowers/` y `migration_handoff/` permanecen locales sin seguimiento.

- [ ] Ejecutar baseline completo.

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
git diff --check
```

Expected: 42 tests pass, 0 fail; `git diff --check` exit 0.

---

## File Map

**Create**

- `src/dataMigrations.js`: registro puro de migraciones.
- `src/presentationMode.js`: controlador único de hold y auto-hide.
- `tests/data-migrations.test.mjs`: contrato v1→v2.
- `tests/presentation-mode.test.mjs`: controlador determinista sin esperar tiempo real.

**Modify**

- `src/config.js`: data version y constantes.
- `src/dataSchema.js`: schema actual usa `presentationMode`.
- `src/storage.js`: migración de carga/import y fallo protegido.
- `src/state.js`: visibilidad temporal de controles.
- `src/timerEngine.js`: lifecycle semántico del modo.
- `src/ui.js`: isla estable, eventos, foco e import preparado.
- `src/i18n.js`: copy ES/EN y recovery.
- `index.html`: raíz estable de controles.
- `styles/tokens.css`, `styles/components.css`, `styles/screens.css`: tokens y composición.
- `service-worker.js`: módulos nuevos y cache coordinado.
- `tests/storage-security.test.mjs`, `tests/timer-recovery.test.mjs`, `tests/ui-security.test.mjs`, `tests/contracts.test.mjs`: regresiones.
- `README.md`, `docs/README.md`, `docs/design-direction.md`, `docs/architecture-and-contracts.md`, `docs/quality-gates.md`, `docs/audits/2026-07-18-deep-consistency-audit.md`: fuente de verdad y evidencia.
- `docs/superpowers/plans/2026-07-19-presentation-mode-implementation.md`: checklist de ejecución; no cambia comportamiento de producto.

---

### Task 1: Data v2 migration and persisted timer contract

**Files:**

- Create: `src/dataMigrations.js`
- Create: `tests/data-migrations.test.mjs`
- Modify: `src/config.js`
- Modify: `src/dataSchema.js`
- Modify: `src/storage.js`
- Modify: `src/timerEngine.js`
- Modify: `src/ui.js`
- Modify: `src/i18n.js`
- Modify: `service-worker.js`
- Modify: `tests/storage-security.test.mjs`
- Modify: `tests/timer-recovery.test.mjs`
- Modify: `tests/ui-security.test.mjs`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**

- Produces: `migrateDataToCurrent(candidate) -> { data, sourceDataVersion, migrated } | null`
- Produces: `prepareImport(candidate) -> object | null`
- Produces: `enterPresentationMode() -> boolean`
- Produces: `exitPresentationMode() -> boolean`
- Persists: `activeTimer.presentationMode: boolean`

- [ ] **Step 1: Write pure migration tests**

Create `tests/data-migrations.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE } from "../src/config.js";
import { migrateDataToCurrent } from "../src/dataMigrations.js";

function legacyCandidate(screenLocked) {
  const activeTimer = {
    id: "timer-legacy",
    status: "running",
    screenLocked
  };
  if (screenLocked === undefined) delete activeTimer.screenLocked;
  return {
    dataVersion: 1,
    profiles: [{ id: "profile-1", name: "Keep me" }],
    history: [{ id: "history-1" }],
    activeTimer
  };
}

for (const [screenLocked, expected] of [[true, true], [false, false], [undefined, false]]) {
  test("v1 screenLocked " + String(screenLocked) + " migrates to presentationMode", () => {
    const original = legacyCandidate(screenLocked);
    const snapshot = JSON.stringify(original);
    const result = migrateDataToCurrent(original);

    assert.equal(result.sourceDataVersion, 1);
    assert.equal(result.migrated, true);
    assert.equal(result.data.dataVersion, STORAGE.dataVersion);
    assert.equal(result.data.activeTimer.presentationMode, expected);
    assert.equal(Object.hasOwn(result.data.activeTimer, "screenLocked"), false);
    assert.equal(JSON.stringify(original), snapshot);
    assert.deepEqual(result.data.profiles, original.profiles);
    assert.deepEqual(result.data.history, original.history);
  });
}

test("current data returns without mutation", () => {
  const current = { dataVersion: STORAGE.dataVersion, activeTimer: null };
  const result = migrateDataToCurrent(current);
  assert.equal(result.data, current);
  assert.equal(result.migrated, false);
});

test("future and unregistered versions are not migrated", () => {
  assert.equal(migrateDataToCurrent({ dataVersion: STORAGE.dataVersion + 1 }), null);
  assert.equal(migrateDataToCurrent({ dataVersion: 0 }), null);
  assert.equal(migrateDataToCurrent({}), null);
});
```

- [ ] **Step 2: Run the migration test and verify RED**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/data-migrations.test.mjs
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/dataMigrations.js`.

- [ ] **Step 3: Add the migration registry and bump only the data schema**

In `src/config.js`, change:

```js
export const STORAGE = {
  appStoragePrefix: "rtg:",
  key: "rtg:app:v1",
  legacyKey: "readyToddlerGo.v1",
  dataVersion: 2,
  historyLimit: 50
};
```

Create `src/dataMigrations.js`:

```js
import { STORAGE } from "./config.js";

const MIGRATIONS = new Map([
  [1, migrateV1ToV2]
]);

export function migrateDataToCurrent(candidate) {
  if (!isRecord(candidate) || !Number.isInteger(candidate.dataVersion)) return null;
  if (candidate.dataVersion > STORAGE.dataVersion) return null;

  const sourceDataVersion = candidate.dataVersion;
  let data = candidate;

  while (data.dataVersion < STORAGE.dataVersion) {
    const migrate = MIGRATIONS.get(data.dataVersion);
    if (!migrate) return null;
    data = migrate(data);
  }

  if (data.dataVersion !== STORAGE.dataVersion) return null;
  return {
    data,
    sourceDataVersion,
    migrated: sourceDataVersion !== STORAGE.dataVersion
  };
}

function migrateV1ToV2(candidate) {
  const next = {
    ...candidate,
    dataVersion: 2
  };

  if (isRecord(candidate.activeTimer)) {
    const activeTimer = { ...candidate.activeTimer };
    activeTimer.presentationMode = Boolean(activeTimer.screenLocked);
    delete activeTimer.screenLocked;
    next.activeTimer = activeTimer;
  }

  return next;
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
```

- [ ] **Step 4: Run the pure migration test and verify GREEN**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/data-migrations.test.mjs
```

Expected: 5 tests pass, 0 fail.

- [ ] **Step 5: Add storage migration and import regression tests**

In `tests/storage-security.test.mjs`, import `prepareImport` and add:

```js
test("v1 storage migrates once and preserves a protected active timer", () => {
  const legacy = createDefaultData("en");
  legacy.dataVersion = 1;
  legacy.activeTimer = countdownTimer({ screenLocked: true });
  delete legacy.activeTimer.presentationMode;
  const raw = JSON.stringify(legacy);
  const { storage } = installMinimalBrowserEnvironment({
    [STORAGE.key]: raw,
    "other-app:key": "KEEP"
  });

  const result = loadDataWithStatus();
  const stored = JSON.parse(storage.getItem(STORAGE.key));

  assert.equal(result.status, DATA_LOAD_STATUS.current);
  assert.equal(result.sourceDataVersion, 1);
  assert.equal(result.data.dataVersion, 2);
  assert.equal(result.data.activeTimer.presentationMode, true);
  assert.equal(Object.hasOwn(result.data.activeTimer, "screenLocked"), false);
  assert.equal(stored.dataVersion, 2);
  assert.equal(stored.activeTimer.presentationMode, true);
  assert.equal(storage.getItem("other-app:key"), "KEEP");
});

test("a failed v1 migration write preserves the raw value", () => {
  const legacy = createDefaultData("en");
  legacy.dataVersion = 1;
  const raw = JSON.stringify(legacy);
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: raw });
  const originalSetItem = storage.setItem.bind(storage);
  storage.setItem = (key, value) => {
    if (key === STORAGE.key) throw new Error("quota");
    originalSetItem(key, value);
  };

  const result = loadDataWithStatus();

  assert.equal(result.status, DATA_LOAD_STATUS.migrationFailed);
  assert.equal(result.sourceDataVersion, 1);
  assert.equal(storage.getItem(STORAGE.key), raw);
  assert.equal(saveData(result.data), false);
});

test("unsafe v1 data is quarantined before any migration write", () => {
  const legacy = createDefaultData("en");
  legacy.dataVersion = 1;
  legacy.profiles[0].name = "x".repeat(DATA_LIMITS.persistedTextLength + 1);
  const raw = JSON.stringify(legacy);
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: raw });

  const result = loadDataWithStatus();

  assert.equal(result.status, DATA_LOAD_STATUS.unsafeData);
  assert.equal(result.sourceDataVersion, 1);
  assert.equal(storage.getItem(STORAGE.key), raw);
});

test("a valid v1 export is prepared as v2 before import", () => {
  const legacyExport = exportData(createDefaultData("en"));
  legacyExport.dataVersion = 1;

  const prepared = prepareImport(legacyExport);

  assert.equal(prepared.dataVersion, STORAGE.dataVersion);
  assert.equal(validateImport(legacyExport), true);
});

test("v1 imports cannot smuggle an active timer", () => {
  const legacyExport = exportData(createDefaultData("en"));
  legacyExport.dataVersion = 1;
  legacyExport.activeTimer = countdownTimer({ screenLocked: true });

  assert.equal(prepareImport(legacyExport), null);
  assert.equal(validateImport(legacyExport), false);
});
```

Update the shared current timer helper to end with:

```js
    completedReason: null,
    presentationMode: false,
    ...overrides
```

Only the explicit legacy tests retain `screenLocked`.

- [ ] **Step 6: Run storage tests and verify RED**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/data-migrations.test.mjs tests/storage-security.test.mjs
```

Expected: FAIL because `prepareImport`, `migrationFailed` and v1 orchestration do not exist.

- [ ] **Step 7: Implement the storage migration boundary**

In `src/storage.js`, import `migrateDataToCurrent`, add `migrationFailed`, replace `loadDataWithStatus`, and expose `prepareImport`:

```js
import { migrateDataToCurrent } from "./dataMigrations.js";

export const DATA_LOAD_STATUS = Object.freeze({
  empty: "empty",
  current: "current",
  corrupt: "corrupt",
  unsafeData: "unsafe-data",
  unsupportedVersion: "unsupported-version",
  migrationFailed: "migration-failed"
});

export function loadDataWithStatus() {
  const language = detectLanguage();
  migrateLegacyStorageKeyIfNeeded();
  const raw = localStorage.getItem(STORAGE.key);
  if (raw === null) {
    return {
      data: createDefaultData(language),
      status: DATA_LOAD_STATUS.empty,
      sourceDataVersion: null
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return recoveryResult(language, DATA_LOAD_STATUS.corrupt, null);
  }

  const sourceDataVersion = parsed?.dataVersion ?? null;
  if (!isWithinPersistedSafetyLimits(parsed)) {
    return recoveryResult(
      language,
      DATA_LOAD_STATUS.unsafeData,
      sourceDataVersion
    );
  }
  const migration = migrateDataToCurrent(parsed);
  if (!migration) {
    return recoveryResult(
      language,
      DATA_LOAD_STATUS.unsupportedVersion,
      sourceDataVersion
    );
  }

  let normalized;
  try {
    normalized = normalizeData(migration.data, language);
  } catch {
    return recoveryResult(language, DATA_LOAD_STATUS.corrupt, sourceDataVersion);
  }

  if (migration.migrated) {
    try {
      writeData(normalized);
    } catch {
      return recoveryResult(
        language,
        DATA_LOAD_STATUS.migrationFailed,
        sourceDataVersion
      );
    }
  }

  return {
    data: normalized,
    status: DATA_LOAD_STATUS.current,
    sourceDataVersion
  };
}

export function prepareImport(candidate) {
  const migration = migrateDataToCurrent(candidate);
  if (!migration || !validateImportCandidate(migration.data)) return null;
  return migration.data;
}

export function validateImport(candidate) {
  return prepareImport(candidate) !== null;
}

function recoveryResult(language, status, sourceDataVersion) {
  return {
    data: createDefaultData(language),
    status,
    sourceDataVersion
  };
}
```

Keep `canOverwriteStoredData()` strict: ordinary saves may overwrite only current, safe data.

In `src/ui.js`, import `DATA_LOAD_STATUS` and `prepareImport`, then replace `importFromFile`:

```js
async function importFromFile(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const prepared = prepareImport(parsed);
    if (!prepared) throw new Error("invalid");
    if (!window.confirm(t("importConfirm"))) return;
    const data = replaceData({ ...prepared, activeTimer: null });
    acceptExplicitReplacement(data);
    setToast(t("importOk"));
  } catch {
    setToast(t("importError"));
  }
}
```

Replace the recovery message selection with:

```js
const STORAGE_RECOVERY_MESSAGE_KEYS = Object.freeze({
  [DATA_LOAD_STATUS.unsupportedVersion]: "storageRecoveryUnsupported",
  [DATA_LOAD_STATUS.unsafeData]: "storageRecoveryUnsafe",
  [DATA_LOAD_STATUS.migrationFailed]: "storageRecoveryMigrationFailed",
  [DATA_LOAD_STATUS.corrupt]: "storageRecoveryCorrupt"
});
```

Use `STORAGE_RECOVERY_MESSAGE_KEYS[state.storageRecovery.status] || "storageRecoveryCorrupt"`.

Add localized `storageRecoveryMigrationFailed`:

```js
storageRecoveryMigrationFailed: "No pudimos actualizar tus datos guardados. El original sigue intacto y los cambios nuevos están bloqueados.",
```

```js
storageRecoveryMigrationFailed: "We could not update your saved data. The original is still intact, and new changes are blocked.",
```

In `tests/contracts.test.mjs`, update the exact dictionary counts from 175 to 176 for this intermediate, fully tested data-boundary commit.

- [ ] **Step 8: Rename the current timer schema and lifecycle**

In `src/dataSchema.js`, the normalized active timer ends with:

```js
    status,
    completedReason,
    presentationMode: booleanValue(value.presentationMode, false)
```

In `src/timerEngine.js`:

```js
// startTimer activeTimer
presentationMode: false

export function enterPresentationMode() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status === TIMER_STATUS.completed) return false;
  timer.presentationMode = true;
  return saveAndRefresh();
}

export function exitPresentationMode() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer) return false;
  timer.presentationMode = false;
  return saveAndRefresh();
}
```

Replace every runtime assignment of `screenLocked = false` with `presentationMode = false`. Remove `setScreenLocked`.

As an interim compatibility step before Task 3 removes the overlay, update `src/ui.js` to read `timer.presentationMode`, call `enterPresentationMode()` on the existing lock action, and call `exitPresentationMode()` after the existing hold. Do not leave a runtime `screenLocked` reference outside `dataMigrations.js`.

Update all current-version fixtures in `tests/timer-recovery.test.mjs`, `tests/storage-security.test.mjs` and `tests/ui-security.test.mjs` to `presentationMode: false`. Legacy migration fixtures keep `screenLocked`.

- [ ] **Step 9: Precache the migration module without closing the release version yet**

Add this entry beside `dataSchema.js` in `service-worker.js`:

```js
"./src/dataMigrations.js",
```

Do not bump app/cache in this task; Task 4 performs the single coordinated release bump after both new modules exist.

- [ ] **Step 10: Run Task 1 verification**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/data-migrations.test.mjs tests/storage-security.test.mjs tests/timer-recovery.test.mjs tests/ui-security.test.mjs tests/contracts.test.mjs
Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }
node --check service-worker.js
git diff --check
```

Expected: exit 0 for every command; fail 0; contract test confirms every current module is precached.

- [ ] **Step 11: Review and commit the data boundary**

```powershell
git diff -- src/config.js src/dataMigrations.js src/dataSchema.js src/storage.js src/timerEngine.js src/ui.js src/i18n.js service-worker.js tests/data-migrations.test.mjs tests/storage-security.test.mjs tests/timer-recovery.test.mjs tests/ui-security.test.mjs tests/contracts.test.mjs
git status --short
```

After explicit authorization:

```powershell
git add -- src/config.js src/dataMigrations.js src/dataSchema.js src/storage.js src/timerEngine.js src/ui.js src/i18n.js service-worker.js tests/data-migrations.test.mjs tests/storage-security.test.mjs tests/timer-recovery.test.mjs tests/ui-security.test.mjs tests/contracts.test.mjs
git commit -m "feat: migrate timer presentation state"
```

---

### Task 2: Deterministic presentation-session controller

**Files:**

- Create: `src/presentationMode.js`
- Create: `tests/presentation-mode.test.mjs`
- Modify: `src/config.js`
- Modify: `src/state.js`
- Modify: `service-worker.js`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**

- Produces: `createPresentationModeController(dependencies)`
- Produces: `getPresentationModeController()`
- Produces: `resetPresentationModeSession()`
- Produces controller methods: `beginHold`, `cancelHold`, `hideControls`, `noteInteraction`, `reset`, `hasActiveHold`
- Consumes: `setPresentationControlsVisible(boolean)`

- [ ] **Step 1: Write deterministic controller tests**

Create `tests/presentation-mode.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { PRESENTATION_MODE } from "../src/config.js";
import { createPresentationModeController } from "../src/presentationMode.js";

function createHarness({ reducedMotion = false } = {}) {
  let clock = 0;
  let nextId = 1;
  let visible = false;
  const timeouts = new Map();
  const frames = new Map();
  const progress = [];
  const holding = [];
  const indicator = {
    dataset: {},
    style: {
      setProperty(name, value) {
        if (name === "--presentation-hold-progress") progress.push(Number(value));
      }
    }
  };

  const controller = createPresentationModeController({
    now: () => clock,
    setVisible: (value) => { visible = value; },
    getVisible: () => visible,
    setTimeoutFn(callback, delay) {
      const id = nextId++;
      timeouts.set(id, { callback, delay });
      return id;
    },
    clearTimeoutFn(id) {
      timeouts.delete(id);
    },
    requestFrameFn(callback) {
      const id = nextId++;
      frames.set(id, callback);
      return id;
    },
    cancelFrameFn(id) {
      frames.delete(id);
    },
    getIndicator: () => indicator,
    shouldReduceMotion: () => reducedMotion,
    setHolding: (value) => holding.push(value)
  });

  function fireTimeout(delay) {
    const entry = Array.from(timeouts.entries())
      .find(([, item]) => item.delay === delay);
    assert.ok(entry, "timeout " + delay + " must exist");
    timeouts.delete(entry[0]);
    entry[1].callback();
  }

  function paintAt(value) {
    clock = value;
    const entry = frames.entries().next().value;
    assert.ok(entry, "animation frame must exist");
    frames.delete(entry[0]);
    entry[1]();
  }

  return {
    controller,
    frames,
    getVisible: () => visible,
    holding,
    paintAt,
    progress,
    timeouts,
    fireTimeout
  };
}

test("a short hold cancels without revealing controls", () => {
  const harness = createHarness();
  assert.equal(harness.controller.beginHold(), true);
  harness.controller.cancelHold();

  assert.equal(harness.getVisible(), false);
  assert.equal(harness.timeouts.size, 0);
  assert.equal(harness.frames.size, 0);
  assert.deepEqual(harness.holding, [true, false]);
});

test("a complete hold reveals once and auto-hides", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);

  assert.equal(harness.getVisible(), true);
  assert.equal(
    Array.from(harness.timeouts.values())[0].delay,
    PRESENTATION_MODE.autoHideMs
  );

  harness.fireTimeout(PRESENTATION_MODE.autoHideMs);
  assert.equal(harness.getVisible(), false);
});

test("adult interaction replaces the auto-hide deadline", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  const firstId = harness.timeouts.keys().next().value;

  harness.controller.noteInteraction();
  const secondId = harness.timeouts.keys().next().value;

  assert.notEqual(secondId, firstId);
  assert.equal(harness.timeouts.size, 1);
});

test("a new gesture replaces the prior hold without parallel work", () => {
  const harness = createHarness();
  assert.equal(harness.controller.beginHold(), true);
  const firstTimeoutId = harness.timeouts.keys().next().value;
  const firstFrameId = harness.frames.keys().next().value;

  assert.equal(harness.controller.beginHold(), true);
  assert.equal(harness.timeouts.size, 1);
  assert.equal(harness.frames.size, 1);
  assert.notEqual(harness.timeouts.keys().next().value, firstTimeoutId);
  assert.notEqual(harness.frames.keys().next().value, firstFrameId);
  assert.deepEqual(harness.holding, [true, false, true]);

  harness.paintAt(PRESENTATION_MODE.holdMs / 2);
  assert.equal(harness.frames.size, 1);
  assert.ok(harness.progress.at(-1) >= 0.49);
  assert.ok(harness.progress.at(-1) <= 0.51);
});

test("reduced motion keeps the hold but skips continuous frames", () => {
  const harness = createHarness({ reducedMotion: true });
  harness.controller.beginHold();

  assert.equal(harness.timeouts.size, 1);
  assert.equal(harness.frames.size, 0);
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  assert.equal(harness.getVisible(), true);
});

test("reset clears hold, auto-hide, frames, and visibility", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  harness.controller.reset();

  assert.equal(harness.getVisible(), false);
  assert.equal(harness.timeouts.size, 0);
  assert.equal(harness.frames.size, 0);
  assert.equal(harness.controller.hasActiveHold(), false);
});
```

- [ ] **Step 2: Run controller tests and verify RED**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/presentation-mode.test.mjs
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/presentationMode.js`.

- [ ] **Step 3: Centralize timing and add session state**

In `src/config.js`:

```js
export const PRESENTATION_MODE = Object.freeze({
  holdMs: 1250,
  autoHideMs: 8000
});
```

In the state object in `src/state.js`:

```js
presentationControlsVisible: false,
```

Add:

```js
export function setPresentationControlsVisible(visible) {
  const next = Boolean(visible);
  if (state.presentationControlsVisible === next) return;
  state.presentationControlsVisible = next;
  notify();
}
```

- [ ] **Step 4: Implement the controller**

Create `src/presentationMode.js`:

```js
import { PRESENTATION_MODE } from "./config.js";
import {
  getState,
  setPresentationControlsVisible
} from "./state.js";

export function createPresentationModeController(dependencies = {}) {
  const holdMs = dependencies.holdMs ?? PRESENTATION_MODE.holdMs;
  const autoHideMs = dependencies.autoHideMs ?? PRESENTATION_MODE.autoHideMs;
  const now = dependencies.now ?? (() => performance.now());
  const setVisible = dependencies.setVisible
    ?? ((visible) => setPresentationControlsVisible(visible));
  const getVisible = dependencies.getVisible
    ?? (() => getState().presentationControlsVisible);
  const setTimeoutFn = dependencies.setTimeoutFn
    ?? ((callback, delay) => window.setTimeout(callback, delay));
  const clearTimeoutFn = dependencies.clearTimeoutFn
    ?? ((id) => window.clearTimeout(id));
  const requestFrameFn = dependencies.requestFrameFn
    ?? ((callback) => window.requestAnimationFrame(callback));
  const cancelFrameFn = dependencies.cancelFrameFn
    ?? ((id) => window.cancelAnimationFrame(id));
  const getIndicator = dependencies.getIndicator
    ?? (() => document.querySelector("[data-presentation-hold]"));
  const shouldReduceMotion = dependencies.shouldReduceMotion
    ?? (() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const setHolding = dependencies.setHolding
    ?? ((holding) => {
      const indicator = getIndicator();
      if (indicator) indicator.dataset.holding = String(holding);
    });

  let holdStartedAt = null;
  let holdTimeoutId = null;
  let animationFrameId = null;
  let autoHideTimeoutId = null;

  function writeProgress(progress) {
    const indicator = getIndicator();
    indicator?.style.setProperty(
      "--presentation-hold-progress",
      String(Math.max(0, Math.min(1, progress)))
    );
  }

  function cancelAnimation() {
    if (animationFrameId !== null) cancelFrameFn(animationFrameId);
    animationFrameId = null;
  }

  function paintProgress() {
    if (holdStartedAt === null) return;
    writeProgress((now() - holdStartedAt) / holdMs);
    animationFrameId = requestFrameFn(paintProgress);
  }

  function cancelHold() {
    if (holdTimeoutId !== null) clearTimeoutFn(holdTimeoutId);
    holdTimeoutId = null;
    cancelAnimation();
    if (holdStartedAt !== null) setHolding(false);
    holdStartedAt = null;
    writeProgress(0);
  }

  function clearAutoHide() {
    if (autoHideTimeoutId !== null) clearTimeoutFn(autoHideTimeoutId);
    autoHideTimeoutId = null;
  }

  function hideControls() {
    cancelHold();
    clearAutoHide();
    setVisible(false);
  }

  function scheduleAutoHide() {
    clearAutoHide();
    autoHideTimeoutId = setTimeoutFn(hideControls, autoHideMs);
  }

  function revealControls() {
    cancelHold();
    setVisible(true);
    scheduleAutoHide();
  }

  function beginHold() {
    if (holdStartedAt !== null) cancelHold();
    holdStartedAt = now();
    setHolding(true);
    holdTimeoutId = setTimeoutFn(revealControls, holdMs);
    if (!shouldReduceMotion()) {
      animationFrameId = requestFrameFn(paintProgress);
    }
    return true;
  }

  function noteInteraction() {
    if (getVisible()) scheduleAutoHide();
  }

  function reset() {
    hideControls();
  }

  return {
    beginHold,
    cancelHold,
    hideControls,
    noteInteraction,
    reset,
    hasActiveHold: () => holdStartedAt !== null
  };
}

let sharedController = null;

export function getPresentationModeController() {
  sharedController ??= createPresentationModeController();
  return sharedController;
}

export function resetPresentationModeSession() {
  if (sharedController) {
    sharedController.reset();
    return;
  }
  setPresentationControlsVisible(false);
}
```

- [ ] **Step 5: Run controller tests and verify GREEN**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/presentation-mode.test.mjs
```

Expected: 6 tests pass, 0 fail.

- [ ] **Step 6: Precache the controller and lock the no-parallel-timer contract**

Add to `service-worker.js`:

```js
"./src/presentationMode.js",
```

In `tests/contracts.test.mjs`, extend the first contract:

```js
assert.equal(countOccurrences(allSource, "setInterval("), 1);
assert.equal(PRESENTATION_MODE.holdMs, 1250);
assert.equal(PRESENTATION_MODE.autoHideMs, 8000);
```

Import `PRESENTATION_MODE` from `config.js`.

- [ ] **Step 7: Run Task 2 verification**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/presentation-mode.test.mjs tests/contracts.test.mjs
node --check src/presentationMode.js
node --check src/state.js
git diff --check
```

Expected: exit 0; fail 0; exactly one application `setInterval`, still owned by the timer engine.

- [ ] **Step 8: Review and commit the session controller**

```powershell
git diff -- src/config.js src/state.js src/presentationMode.js service-worker.js tests/presentation-mode.test.mjs tests/contracts.test.mjs
git status --short
```

After explicit authorization:

```powershell
git add -- src/config.js src/state.js src/presentationMode.js service-worker.js tests/presentation-mode.test.mjs tests/contracts.test.mjs
git commit -m "feat: add presentation mode controller"
```

---

### Task 3: Stable presentation UI and complete lifecycle

**Files:**

- Modify: `index.html`
- Modify: `src/config.js`
- Modify: `src/ui.js`
- Modify: `src/timerEngine.js`
- Modify: `src/i18n.js`
- Modify: `styles/tokens.css`
- Modify: `styles/components.css`
- Modify: `styles/screens.css`
- Modify: `tests/ui-security.test.mjs`
- Modify: `tests/timer-recovery.test.mjs`
- Modify: `tests/contracts.test.mjs`

**Interfaces:**

- Consumes: `activeTimer.presentationMode`
- Consumes: `getPresentationModeController()`
- Consumes: `state.presentationControlsVisible`
- Produces: stable `#presentation-controls`
- Produces actions: `enter-presentation-mode`, `hold-presentation-controls`, `hide-presentation-controls`, `exit-presentation-mode`
- Preserves existing timer action names and semantics.

- [ ] **Step 1: Write UI-state and lifecycle regressions**

In `tests/ui-security.test.mjs`, add a reusable timer and two-root environment:

```js
import {
  setPresentationControlsVisible,
  setTimerRuntime
} from "../src/state.js";
import { TIMER_STATUS, TIMER_TYPES } from "../src/config.js";

function activeCountdown(overrides = {}) {
  const startedAt = Date.now();
  return {
    id: "timer-presentation",
    type: TIMER_TYPES.countdown,
    name: "Presentation",
    label: "Presentation",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt,
    durationSeconds: 60,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: startedAt + 60_000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: true,
    ...overrides
  };
}

function installRenderRoots() {
  installMinimalBrowserEnvironment();
  const makeRoot = () => ({
    dataset: {},
    innerHTML: "",
    addEventListener() {},
    contains() { return false; },
    querySelector() { return null; }
  });
  const appRoot = makeRoot();
  const presentationRoot = makeRoot();
  globalThis.document = {
    activeElement: null,
    body: { dataset: {} },
    documentElement: { lang: "en" },
    hidden: false,
    addEventListener() {},
    getElementById(id) {
      if (id === "app") return appRoot;
      if (id === "presentation-controls") return presentationRoot;
      return null;
    },
    querySelector() { return null; }
  };
  return { appRoot, presentationRoot };
}
```

Add:

```js
test("protected presentation mode removes adult actions from the timer subtree", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);

  renderApp();

  assert.doesNotMatch(appRoot.innerHTML, /data-action="pause-timer"/);
  assert.doesNotMatch(appRoot.innerHTML, /data-action="add-minute"/);
  assert.match(presentationRoot.innerHTML, /data-action="hold-presentation-controls"/);
  assert.match(presentationRoot.innerHTML, /role="status"/);
  assert.doesNotMatch(appRoot.innerHTML + presentationRoot.innerHTML, /lock-overlay/);
});

test("the adult window exposes existing timer actions and explicit exits", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setData(data);
  setScreen(APP_SCREENS.timer);
  setPresentationControlsVisible(true);

  renderApp();

  assert.doesNotMatch(appRoot.innerHTML, /data-action="pause-timer"/);
  for (const action of [
    "pause-timer",
    "add-minute",
    "restart-timer",
    "finish-countdown",
    "timer-home",
    "hide-presentation-controls",
    "exit-presentation-mode"
  ]) {
    assert.match(presentationRoot.innerHTML, new RegExp('data-action="' + action + '"'));
  }
});

test("runtime ticks do not replace an unchanged presentation island", () => {
  const { presentationRoot } = installRenderRoots();
  let writes = 0;
  let html = "";
  Object.defineProperty(presentationRoot, "innerHTML", {
    get: () => html,
    set(value) {
      writes += 1;
      html = value;
    }
  });
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);

  renderApp();
  setTimerRuntime({ remainingSeconds: 59, progress: 1 / 60 });
  renderApp();

  assert.equal(writes, 1);
});
```

In `tests/timer-recovery.test.mjs`, import `completeTimer`, `restartTimer`, `finishAndGoHome`, `enterPresentationMode`, `exitPresentationMode`, `getState`, and `setPresentationControlsVisible`; add:

```js
test("presentation lifecycle persists mode and clears session on terminal actions", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  setData(data);
  startTimer({
    type: TIMER_TYPES.countdown,
    name: "Presentation lifecycle",
    durationSeconds: 60,
    journeyId: "puppy-home",
    visual: "journey"
  });
  stopTicker();

  assert.equal(enterPresentationMode(), true);
  assert.equal(data.activeTimer.presentationMode, true);
  assert.equal(exitPresentationMode(), true);
  assert.equal(data.activeTimer.presentationMode, false);

  enterPresentationMode();
  setPresentationControlsVisible(true);
  completeTimer("early");

  assert.equal(data.activeTimer.presentationMode, false);
  assert.equal(getState().presentationControlsVisible, false);
  assert.equal(data.history.length, 1);
});

test("restart exits presentation mode and preserves timer arithmetic", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  setData(data);
  startTimer({
    type: TIMER_TYPES.countdown,
    name: "Restart presentation",
    durationSeconds: 60,
    journeyId: "puppy-home",
    visual: "journey"
  });
  stopTicker();
  enterPresentationMode();
  setPresentationControlsVisible(true);

  restartTimer();
  stopTicker();

  assert.equal(data.activeTimer.presentationMode, false);
  assert.equal(getState().presentationControlsVisible, false);
  assert.equal(data.activeTimer.endsAt, data.activeTimer.startedAt + 60_000);
});

test("timer navigation clears the presentation session before Home", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  setData(data);
  startTimer({
    type: TIMER_TYPES.countdown,
    name: "Presentation navigation",
    durationSeconds: 60,
    journeyId: "puppy-home",
    visual: "journey"
  });
  stopTicker();
  enterPresentationMode();
  setPresentationControlsVisible(true);

  finishAndGoHome();

  assert.equal(getState().data.activeTimer, null);
  assert.equal(getState().presentationControlsVisible, false);
  assert.equal(getState().screen, APP_SCREENS.home);
});
```

- [ ] **Step 2: Run new UI/lifecycle tests and verify RED**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/ui-security.test.mjs tests/timer-recovery.test.mjs
```

Expected: FAIL because the stable root, session rendering and lifecycle cleanup are not integrated.

- [ ] **Step 3: Add the stable DOM root**

In `index.html`, immediately after `#app`:

```html
<div
  id="presentation-controls"
  class="presentation-controls-root"
  aria-live="off"
></div>
```

Do not place this element inside `#app`.

- [ ] **Step 4: Split reusable timer buttons from the main action row**

In `src/ui.js`, replace `renderTimerControls` with:

```js
function renderTimerActionButtons(timer) {
  const isPaused = timer.status === TIMER_STATUS.paused;
  const pauseAction = isPaused ? "resume-timer" : "pause-timer";
  const pauseLabel = isPaused ? t("resume") : t("pause");
  const finishAction = timer.type === TIMER_TYPES.activity
    ? "complete-timer"
    : "finish-countdown";
  const finishLabel = timer.type === TIMER_TYPES.activity
    ? t("completeActivity")
    : t("finishNow");
  return [
    '<button class="secondary-button" type="button" data-focus-key="pause-resume" data-action="' + pauseAction + '">' + pauseLabel + "</button>",
    '<button class="secondary-button" type="button" data-action="add-minute">' + t("addMinute") + "</button>",
    '<button class="secondary-button" type="button" data-action="restart-timer">' + t("restart") + "</button>",
    '<button class="primary-button" type="button" data-action="' + finishAction + '">' + finishLabel + "</button>"
  ].join("");
}

function renderTimerControls(timer) {
  return [
    '<div class="action-row">',
    renderTimerActionButtons(timer),
    '<button class="ghost-button" type="button" data-action="enter-presentation-mode">' + t("showChild") + "</button>",
    '<button class="ghost-button" type="button" data-action="timer-home">' + t("backHome") + "</button>",
    "</div>"
  ].join("");
}
```

In `renderTimerScreen`, compute:

```js
const presentationActive = timer.presentationMode && !isCompleted;
```

Use `timer-screen is-presentation-mode` when active, and replace the final controls expression with:

```js
${isCompleted
  ? renderTimerDone(timer, activity)
  : presentationActive
    ? ""
    : renderTimerControls(timer)}
```

The opening element must be exact:

```js
<main class="timer-screen${presentationActive ? " is-presentation-mode" : ""}">
```

- [ ] **Step 5: Render the stable presentation island**

At module scope in `src/ui.js`:

```js
const presentationRenderSignatures = new WeakMap();
const presentationEventRoots = new WeakSet();
let globalPresentationEventsBound = false;
```

Export the pure markup helper and add the layer renderer:

```js
export function renderPresentationControlsMarkup(state) {
  const timer = state.data?.activeTimer;
  const protectedTimer = state.screen === APP_SCREENS.timer
    && timer?.presentationMode
    && timer.status !== TIMER_STATUS.completed;
  if (!protectedTimer) return "";

  if (!state.presentationControlsVisible) {
    return `
      <section class="presentation-dock is-protected" data-presentation-state="protected">
        <p class="visually-hidden" role="status">${escapeHtml(t("presentationProtected"))}</p>
        <button
          class="presentation-shield"
          type="button"
          data-action="hold-presentation-controls"
          data-presentation-hold
          aria-describedby="presentation-hold-help"
          style="--presentation-hold-duration:${PRESENTATION_MODE.holdMs}ms"
        >
          <span class="presentation-shield-content">
            <span aria-hidden="true">🛡️</span>
            <span>${escapeHtml(t("presentationProtected"))}</span>
          </span>
        </button>
        <span id="presentation-hold-help" class="visually-hidden">${escapeHtml(t("holdToRevealControls"))}</span>
      </section>
    `;
  }

  return `
    <section
      class="presentation-dock presentation-band"
      data-presentation-state="revealed"
      role="region"
      aria-label="${escapeAttribute(t("presentationControlsLabel"))}"
    >
      <div class="presentation-action-grid">
        ${renderTimerActionButtons(timer)}
        <button class="ghost-button" type="button" data-action="timer-home">${t("backHome")}</button>
        <button class="ghost-button" type="button" data-action="hide-presentation-controls">${t("hideControls")}</button>
        <button class="ghost-button" type="button" data-action="exit-presentation-mode">${t("exitPresentationMode")}</button>
      </div>
    </section>
  `;
}

function presentationViewState(state) {
  const timer = state.data?.activeTimer;
  if (
    state.screen !== APP_SCREENS.timer
    || !timer?.presentationMode
    || timer.status === TIMER_STATUS.completed
  ) return "hidden";
  return state.presentationControlsVisible ? "revealed" : "protected";
}

function presentationSignature(state) {
  const timer = state.data?.activeTimer;
  return [
    getActiveLanguage(),
    timer?.id || "none",
    timer?.status || "idle",
    presentationViewState(state)
  ].join("|");
}

function renderPresentationLayer(state) {
  const root = document.getElementById("presentation-controls");
  if (!root) return;
  bindPresentationEvents(root);
  const signature = presentationSignature(state);
  if (presentationRenderSignatures.get(root) === signature) return;

  const previousState = root.dataset.presentationState || "hidden";
  const activeElement = document.activeElement;
  const previousFocusKey = root.contains(activeElement)
    ? activeElement.dataset.focusKey || activeElement.dataset.action || null
    : null;
  const nextState = presentationViewState(state);
  root.innerHTML = renderPresentationControlsMarkup(state);
  root.dataset.presentationState = nextState;
  presentationRenderSignatures.set(root, signature);
  syncPresentationFocus(root, previousState, nextState, previousFocusKey);
}

function syncPresentationFocus(root, previousState, nextState, previousFocusKey) {
  queueMicrotask(() => {
    if (nextState === previousState && previousFocusKey) {
      const focusSelector = '[data-focus-key="' + previousFocusKey
        + '"], [data-action="' + previousFocusKey + '"]';
      root.querySelector(focusSelector)?.focus();
      return;
    }
    if (nextState === "revealed" && previousState !== "revealed") {
      root.querySelector('[data-action="pause-timer"], [data-action="resume-timer"]')?.focus();
      return;
    }
    if (nextState === "protected" && previousState === "revealed") {
      root.querySelector("[data-presentation-hold]")?.focus();
      return;
    }
    if (nextState === "hidden" && previousState !== "hidden") {
      document.querySelector('[data-action="enter-presentation-mode"]')?.focus();
    }
  });
}
```

Import `PRESENTATION_MODE`, `getPresentationModeController`, `resetPresentationModeSession`, `enterPresentationMode`, and `exitPresentationMode`.

At the end of `renderApp()`, after assigning `root.innerHTML`, call:

```js
renderPresentationLayer(state);
```

Delete `renderLockOverlay`, `unlockTimer`, the old hold handlers, and the overlay call from `renderApp`. Replace `bindEvents` so the main root no longer references deleted press handlers:

```js
function bindEvents(root) {
  if (eventsBound) return;
  eventsBound = true;
  root.addEventListener("click", handleClick);
  root.addEventListener("change", handleChange);
  root.addEventListener("submit", handleSubmit);
}
```

Remove the interim `lock-timer` and `hold-unlock` action branches.

- [ ] **Step 6: Bind pointer, keyboard and visibility lifecycle**

Add to `src/ui.js`:

```js
function bindPresentationEvents(root) {
  if (!presentationEventRoots.has(root)) {
    presentationEventRoots.add(root);
    root.addEventListener("click", handleClick);
    root.addEventListener("pointerdown", handlePresentationPointerDown);
    root.addEventListener("pointerleave", cancelPresentationHold);
    root.addEventListener("lostpointercapture", cancelPresentationHold);
    root.addEventListener("keydown", handlePresentationKeyDown);
    root.addEventListener("keyup", handlePresentationKeyUp);
    root.addEventListener("focusin", notePresentationInteraction);
  }
  if (globalPresentationEventsBound) return;
  globalPresentationEventsBound = true;
  window.addEventListener("pointerup", cancelPresentationHold);
  window.addEventListener("pointercancel", cancelPresentationHold);
  window.addEventListener("blur", protectPresentationControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) protectPresentationControls();
  });
}

function handlePresentationPointerDown(event) {
  const shield = event.target.closest('[data-action="hold-presentation-controls"]');
  if (!shield) {
    notePresentationInteraction();
    return;
  }
  event.preventDefault();
  shield.setPointerCapture?.(event.pointerId);
  getPresentationModeController().beginHold();
}

function handlePresentationKeyDown(event) {
  if (event.key === "Escape" && getState().presentationControlsVisible) {
    event.preventDefault();
    getPresentationModeController().hideControls();
    return;
  }
  notePresentationInteraction();
  if (
    !event.target.closest('[data-action="hold-presentation-controls"]')
    || ![" ", "Enter"].includes(event.key)
    || event.repeat
  ) return;
  event.preventDefault();
  getPresentationModeController().beginHold();
}

function handlePresentationKeyUp(event) {
  if (![" ", "Enter"].includes(event.key)) return;
  cancelPresentationHold();
}

function cancelPresentationHold() {
  getPresentationModeController().cancelHold();
}

function protectPresentationControls() {
  getPresentationModeController().hideControls();
}

function notePresentationInteraction() {
  if (getState().presentationControlsVisible) {
    getPresentationModeController().noteInteraction();
  }
}
```

In `handleClick`, immediately after resolving `action`:

```js
const presentationRoot = button.closest("#presentation-controls");
if (presentationRoot && getState().presentationControlsVisible) {
  getPresentationModeController().noteInteraction();
}
```

Add exact action branches:

```js
if (action === "enter-presentation-mode") enterPresentationMode();
if (action === "hide-presentation-controls") {
  getPresentationModeController().hideControls();
}
if (action === "exit-presentation-mode") exitPresentationMode();
```

There is intentionally no click branch for `hold-presentation-controls`.

- [ ] **Step 7: Complete timer lifecycle cleanup**

In `src/timerEngine.js`, import `resetPresentationModeSession`.

Call `resetPresentationModeSession()`:

- before assigning a newly started timer;
- when entering presentation mode, before persisting `true`;
- when exiting presentation mode, before persisting `false`;
- after setting `presentationMode = false` in restart and completion;
- before clearing `activeTimer` in `finishAndGoHome`.

The semantic functions become:

```js
export function enterPresentationMode() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status === TIMER_STATUS.completed) return false;
  resetPresentationModeSession();
  timer.presentationMode = true;
  return saveAndRefresh();
}

export function exitPresentationMode() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer) return false;
  resetPresentationModeSession();
  timer.presentationMode = false;
  return saveAndRefresh();
}
```

Pause/reanudar and `+1` do not reset the session; UI interaction only restarts auto-hide.

- [ ] **Step 8: Replace lock copy with localized presentation copy**

Remove `lockScreen`, `locked`, and `holdToUnlock` from both dictionaries. Add:

```js
showChild: "Mostrar al niño",
presentationProtected: "Controles protegidos",
holdToRevealControls: "Mantén presionado para mostrar los controles",
hideControls: "Ocultar controles",
exitPresentationMode: "Salir de Modo para mostrar",
presentationControlsLabel: "Controles adultos del temporizador",
```

```js
showChild: "Show to child",
presentationProtected: "Controls protected",
holdToRevealControls: "Press and hold to show controls",
hideControls: "Hide controls",
exitPresentationMode: "Exit Show to child mode",
presentationControlsLabel: "Adult timer controls",
```

Update `tutorialLock` in both languages to describe hold 1.25 s and auto-hide. With the migration recovery key from Task 1, the final dictionary count is 179 in each language; update the exact contract count.

Remove `PIN.unlockHoldMs` from `src/config.js`. `PIN.salt` and `PIN.minLength` remain unchanged; all presentation timing now belongs only to `PRESENTATION_MODE`.

- [ ] **Step 9: Add centralized visual tokens and responsive layout**

In `styles/tokens.css`, add:

```css
--color-protected: #3f7c67;
--color-protected-soft: #e3f3eb;
--touch-target-min: 44px;
--presentation-protected-space: 6rem;
--presentation-revealed-space: 13rem;
--z-presentation: 25;
```

Remove `--z-lock` after deleting its final consumer.

In `renderPresentationLayer`, set the central DOM state:

```js
document.body.dataset.presentationControls = nextState;
```

In `styles/components.css`, add:

```css
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.presentation-controls-root {
  position: fixed;
  right: var(--space-4);
  bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
  left: var(--space-4);
  z-index: var(--z-presentation);
  max-width: 680px;
  margin: 0 auto;
  pointer-events: none;
}

.presentation-controls-root:empty {
  display: none;
}

.presentation-dock {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  pointer-events: auto;
}

.presentation-shield {
  --presentation-hold-progress: 0;
  position: relative;
  display: grid;
  min-height: var(--touch-target-min);
  min-width: var(--touch-target-min);
  place-items: center;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: conic-gradient(
    var(--color-protected) calc(var(--presentation-hold-progress) * 1turn),
    var(--color-protected-soft) 0
  );
  box-shadow: var(--shadow-small);
  touch-action: none;
}

.presentation-shield-content {
  display: inline-flex;
  min-height: var(--touch-target-min);
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-protected);
  font-weight: 900;
}

.presentation-shield[data-holding="true"] .presentation-shield-content {
  background: var(--color-protected-soft);
}

.presentation-band {
  width: 100%;
  padding: var(--space-3);
  border: 1px solid var(--color-protected-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-soft);
}

.presentation-action-grid {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
}

.presentation-action-grid button {
  min-height: var(--touch-target-min);
  height: auto;
  padding: var(--space-2);
  font-size: var(--font-size-xs);
  line-height: 1.15;
}

.presentation-shield:focus-visible,
.presentation-action-grid button:focus-visible {
  outline: 3px solid var(--color-ink);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .presentation-shield,
  .presentation-shield-content {
    transition: none;
  }
}
```

In `styles/screens.css`, delete `.lock-overlay` and `.lock-panel`; add:

```css
.timer-screen.is-presentation-mode {
  padding-bottom: var(--presentation-protected-space);
}

body[data-presentation-controls="revealed"] .timer-screen.is-presentation-mode {
  padding-bottom: var(--presentation-revealed-space);
}
```

- [ ] **Step 10: Lock final source and dictionary contracts**

In `tests/contracts.test.mjs`, set the exact dictionary counts:

```js
assert.equal(esKeys.length, 179);
assert.equal(enKeys.length, 179);
```

Add:

```js
test("legacy screenLocked exists only inside the v1 migration", () => {
  const migrationSource = readProjectFile("src/dataMigrations.js");
  const runtimeSource = readdirSync(new URL("../src/", import.meta.url))
    .filter((name) => name.endsWith(".js") && name !== "dataMigrations.js")
    .map((name) => readProjectFile("src/" + name))
    .join("\n");

  assert.equal(countOccurrences(runtimeSource, "screenLocked"), 0);
  assert.match(migrationSource, /screenLocked/);
});
```

Extend `tests/ui-security.test.mjs` with static accessibility assertions:

```js
test("presentation controls expose stable accessible semantics", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const uiSource = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");
  const screenCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(html, /id="presentation-controls"/);
  assert.match(uiSource, /role="status"/);
  assert.match(uiSource, /role="region"/);
  assert.match(uiSource, /data-presentation-hold/);
  assert.match(uiSource, /setPointerCapture/);
  assert.doesNotMatch(uiSource, /renderLockOverlay|lock-overlay/);
  assert.doesNotMatch(screenCss, /\.lock-overlay|\.lock-panel/);
});
```

- [ ] **Step 11: Run Task 3 verification**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/presentation-mode.test.mjs tests/ui-security.test.mjs tests/timer-recovery.test.mjs tests/contracts.test.mjs
Get-ChildItem src -Filter *.js | ForEach-Object { node --check $_.FullName }
node --check service-worker.js
git diff --check
```

Expected: exit 0; fail 0; dictionaries have 179 keys each; no runtime source except `dataMigrations.js` contains `screenLocked`.

- [ ] **Step 12: Inspect protected-action and old-overlay removal**

```powershell
rg -n "screenLocked|lock-overlay|lock-panel|lockScreen|holdToUnlock|setScreenLocked|lock-timer|hold-unlock|unlockHoldMs" src styles index.html
rg -n "presentationMode|presentation-controls|hold-presentation-controls" src styles index.html
```

Expected: the first command finds `screenLocked` only in `src/dataMigrations.js`; it finds no old overlay, copy, or function. The second command finds the new centralized implementation.

- [ ] **Step 13: Review and commit the UI replacement**

```powershell
git diff -- index.html src/config.js src/ui.js src/timerEngine.js src/i18n.js styles/tokens.css styles/components.css styles/screens.css tests/ui-security.test.mjs tests/timer-recovery.test.mjs tests/contracts.test.mjs
git status --short
```

After explicit authorization:

```powershell
git add -- index.html src/config.js src/ui.js src/timerEngine.js src/i18n.js styles/tokens.css styles/components.css styles/screens.css tests/ui-security.test.mjs tests/timer-recovery.test.mjs tests/contracts.test.mjs
git commit -m "feat: replace timer lock with presentation controls"
```

---

### Task 4: Coordinated PWA release and source-of-truth synchronization

**Files:**

- Modify: `src/config.js`
- Modify: `service-worker.js`
- Modify: `tests/contracts.test.mjs`
- Modify: `README.md`
- Modify: `docs/README.md`
- Modify: `docs/design-direction.md`
- Modify: `docs/architecture-and-contracts.md`
- Modify: `docs/quality-gates.md`

**Interfaces:**

- Produces: app/cache version `1.0.12`
- Preserves: storage key `rtg:app:v1`
- Documents: exact 1.25 s hold, 8 s auto-hide, v1→v2 migration and stable island.

- [ ] **Step 1: Tighten coordinated-release tests and verify RED**

In `tests/contracts.test.mjs`, extend the version test:

```js
assert.equal(APP_INFO.version, "1.0.12");
assert.equal(STORAGE.dataVersion, 2);
assert.equal(appVersion, "1.0.12");
assert.equal(cacheName, "ready-toddler-go-v1.0.12");
```

Run:

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/contracts.test.mjs
```

Expected: FAIL because app and cache still report `1.0.11`.

- [ ] **Step 2: Apply one coordinated version/cache bump**

In `src/config.js`:

```js
export const APP_INFO = {
  fullName: "Ready, Toddler, Go!",
  shortName: "Toddler Go!",
  version: "1.0.12",
  themeName: "pastelAdventure"
};
```

At the top of `service-worker.js`:

```js
const PWA_CACHE = {
  appVersion: "1.0.12",
  cacheName: "ready-toddler-go-v1.0.12",
```

Confirm its asset list contains both:

```js
"./src/dataMigrations.js",
"./src/presentationMode.js",
```

Keep the atomic `cache.addAll` plus `cache: "reload"` install strategy unchanged.

- [ ] **Step 3: Update the user-facing checklist**

In `README.md`, replace the temporary lock checklist item with:

```markdown
- “Modo para mostrar” keeps scene/time visible, ignores casual taps, reveals adult controls after a 1.25-second hold, and hides them after 8 seconds of inactivity.
```

Replace the tutorial/testing references to “lock screen” and “long-press unlock” with “Modo para mostrar”, protected reload, explicit hide and exit. Do not change audio, PIN or Settings wording.

- [ ] **Step 4: Synchronize design and architecture contracts**

In `docs/design-direction.md`, make the approved interaction exact:

```markdown
Revelado adulto:

- mantener 1.25 segundos el escudo; el tiempo no es un target interactivo;
- feedback progresivo sin destellos ni blur;
- al completar, aparece una banda compacta de controles;
- cada interacción adulta reinicia un auto-ocultado central de 8 segundos;
- “Ocultar controles” protege inmediatamente y “Salir de Modo para mostrar” vuelve al estado adulto;
- el timer continúa sin saltos y el gesto sobrevive a los ticks de UI.
```

In `docs/architecture-and-contracts.md`, replace the variable-duration contract with:

```markdown
- `activeTimer.presentationMode` es el único estado persistido del modo.
- `state.presentationControlsVisible` es sesión efímera y nunca se exporta.
- Un hold de 1.25 segundos sobre el escudo revela la banda.
- La banda se oculta tras 8 segundos sin interacción, por acción explícita, blur o pestaña oculta.
- El escudo y la banda viven en `#presentation-controls`, fuera del subtree actualizado por `runtime`.
- Data v1 migra `screenLocked` a `presentationMode`; versiones futuras o fallos conservan el raw.
```

Add `src/dataMigrations.js` and `src/presentationMode.js` to the ownership table with their single responsibilities.

- [ ] **Step 5: Synchronize quality gates and documentation index**

In `docs/quality-gates.md`, make the row:

```markdown
| Modo para mostrar | activar; tap casual inocuo; hold <1.25 s cancela; hold completo revela; interacción reinicia 8 s; auto-hide; ocultar; salir; blur protege; |
```

Add protected reload and v1→v2 upgrade to timer/PWA gates. Keep ES/EN and 360/390/430 requirements.

In `docs/README.md`, add:

```markdown
- [`superpowers/specs/2026-07-18-presentation-mode-design.md`](superpowers/specs/2026-07-18-presentation-mode-design.md): contrato aprobado de migración, interacción, accesibilidad y cierre de “Modo para mostrar”.
```

- [ ] **Step 6: Run full automated release verification**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
$failed = $false
Get-ChildItem src -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE -ne 0) { $failed = $true }
}
node --check service-worker.js
if ($LASTEXITCODE -ne 0) { $failed = $true }
if ($failed) { exit 1 }
git diff --check
```

Expected: all tests pass, fail 0; every syntax check and diff check exits 0.

- [ ] **Step 7: Review and commit the coordinated release**

```powershell
git diff -- src/config.js service-worker.js tests/contracts.test.mjs README.md docs/README.md docs/design-direction.md docs/architecture-and-contracts.md docs/quality-gates.md
git status --short
```

After explicit authorization:

```powershell
git add -- src/config.js service-worker.js tests/contracts.test.mjs README.md docs/README.md docs/design-direction.md docs/architecture-and-contracts.md docs/quality-gates.md
git commit -m "chore: coordinate presentation mode release"
```

---

### Task 5: Browser, upgrade, offline and final evidence gate

**Files:**

- Modify after evidence exists: `docs/audits/2026-07-18-deep-consistency-audit.md`
- Modify after evidence exists: `docs/quality-gates.md`
- Modify while executing: `docs/superpowers/plans/2026-07-19-presentation-mode-implementation.md` checkboxes only
- Test: all `tests/*.test.mjs`

**Interfaces:**

- Consumes the completed app at `http://127.0.0.1:8809/`.
- Produces reproducible evidence for desktop mobile emulation, v1→v2 upgrade and offline reload.
- Does not deploy, push, merge or modify phone storage.

- [ ] **Step 1: Run the fresh final automated gate**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
$failed = $false
Get-ChildItem src -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE -ne 0) { $failed = $true }
}
node --check service-worker.js
if ($LASTEXITCODE -ne 0) { $failed = $true }
if ($failed) { exit 1 }
git diff --check
git status --short --branch
```

Expected: tests exit 0 with fail 0; syntax and diff checks exit 0; only expected milestone files differ plus the two intentionally untracked local directories.

- [ ] **Step 2: Start the current app locally without installing anything**

In a dedicated PowerShell terminal:

```powershell
Set-Location 'C:\Users\analu\OneDrive\Documents\Timmer for Kids'
python -m http.server 8809 --bind 127.0.0.1
```

In another terminal:

```powershell
(Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8809/').StatusCode
```

Expected: HTTP 200. Use the Browser plugin; do not add Playwright or any browser package to the repository.

- [ ] **Step 3: Execute the responsive interaction matrix**

For each viewport 360×800, 390×844 and 430×932, run in Spanish and English:

1. Start a 60-second journey countdown.
2. Confirm normal pause, resume, `+1`, restart, early finish and Home remain available before protection.
3. Activate “Mostrar al niño”.
4. Tap scene, time and shield casually; assert no timer field changes.
5. Hold the shield for less than 1.25 s; assert the band stays hidden.
6. Start another hold, move the pointer off the shield or force capture loss, and assert it cancels without revealing.
7. Hold for at least 1.25 s; assert the band appears and focus moves to pause/resume.
8. Use pause/resume and `+1`; assert the band remains for a new 8-second interval.
9. Wait 8 seconds without interaction; assert the shield returns.
10. Reveal and use “Ocultar controles”; assert immediate protection.
11. Reveal and use “Salir de Modo para mostrar”; assert normal controls remain visible.
12. Repeat with an activity timer.
13. Capture timer-adult, protected, revealed and completed screenshots.

For every state assert:

- zero horizontal overflow;
- scene, time and narrative remain visible;
- all actionable targets are at least 44×44 CSS px;
- no overlay, blur or flash;
- no console errors or unhandled promise rejections.

- [ ] **Step 4: Execute keyboard, focus and reduced-motion checks**

Using Browser keyboard controls:

1. Tab to “Mostrar al niño” and activate it.
2. Tab to the shield.
3. Hold Space for less than 1.25 s and release; no reveal.
4. Hold Enter for at least 1.25 s; reveal.
5. Confirm focus lands on pause/resume and survives multiple timer ticks.
6. Press Escape; focus returns to the shield.
7. Reveal again, then switch tab/window; on return, controls are protected.
8. Emulate `prefers-reduced-motion: reduce`; confirm the hold duration remains 1.25 s and no continuous ring animation runs.

Expected: all steps pass without leaving hidden adult controls focusable.

- [ ] **Step 5: Validate running, paused and protected reload**

On the current origin:

1. Reload while running in adult mode; timer restores by timestamp.
2. Enter protected mode and reload; scene returns protected, never revealed.
3. Reveal, pause, wait for protection, then reload; timer remains paused and protected.
4. Resume, reveal, and let the timer expire; history increments exactly once.
5. Reload the completion screen; history does not duplicate.

Inspect `rtg:app:v1` after each reload. Expected: `dataVersion: 2`, `presentationMode` is boolean, and `screenLocked` is absent.

- [ ] **Step 6: Perform a real same-origin 1.0.11 → 1.0.12 upgrade**

Create a detached, read-only validation worktree from Gate A:

```powershell
$existingListener = Get-NetTCPConnection -LocalPort 8811 -State Listen -ErrorAction SilentlyContinue
if ($existingListener) {
  throw "Port 8811 is already in use"
}
$upgradeRoot = Join-Path $env:TEMP 'rtg-gate-a-ccd12bf'
if (Test-Path -LiteralPath $upgradeRoot) {
  throw "Temporary upgrade path already exists: $upgradeRoot"
}
git worktree add --detach $upgradeRoot ccd12bf
$oldServer = Start-Process -FilePath 'python' -ArgumentList '-m','http.server','8811','--bind','127.0.0.1' -WorkingDirectory $upgradeRoot -WindowStyle Hidden -PassThru
Write-Output ("OLD_SERVER_PID=" + $oldServer.Id)
(Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8811/').StatusCode
```

Open `http://127.0.0.1:8811/`. In 1.0.11:

1. Complete onboarding if necessary.
2. Start a 60-second timer.
3. Activate the old lock so raw v1 contains `screenLocked: true`.
4. Through Browser evaluation, set only `localStorage.setItem("other-app:key", "KEEP")`.
5. Confirm the service worker/cache reports 1.0.11.

Stop the old server and serve the feature branch on the same origin:

```powershell
$listener = Get-NetTCPConnection -LocalPort 8811 -State Listen -ErrorAction Stop
$listener | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
  Stop-Process -Id $_
}
$newServer = Start-Process -FilePath 'python' -ArgumentList '-m','http.server','8811','--bind','127.0.0.1' -WorkingDirectory 'C:\Users\analu\OneDrive\Documents\Timmer for Kids' -WindowStyle Hidden -PassThru
Write-Output ("NEW_SERVER_PID=" + $newServer.Id)
(Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8811/').StatusCode
```

Reload until the 1.0.12 worker controls the page. Assert through Browser evaluation:

```js
const migrated = JSON.parse(localStorage.getItem("rtg:app:v1"));
({
  dataVersion: migrated.dataVersion,
  presentationMode: migrated.activeTimer?.presentationMode,
  hasScreenLocked: Object.hasOwn(migrated.activeTimer || {}, "screenLocked"),
  otherAppValue: localStorage.getItem("other-app:key")
});
```

Expected:

```js
{
  dataVersion: 2,
  presentationMode: true,
  hasScreenLocked: false,
  otherAppValue: "KEEP"
}
```

Also assert the active timer continued by timestamp and returned protected.

- [ ] **Step 7: Validate offline and clean temporary resources**

With the 1.0.12 worker controlling the page:

```powershell
$listener = Get-NetTCPConnection -LocalPort 8811 -State Listen -ErrorAction Stop
$listener | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
  Stop-Process -Id $_
}
```

Reload `http://127.0.0.1:8811/` offline. Expected: timer UI, shield/band module, styles and local assets load; no blank screen or mixed module error.

After evidence is captured:

```powershell
git worktree list
$upgradeRoot = Join-Path $env:TEMP 'rtg-gate-a-ccd12bf'
$temporaryStatus = git -C $upgradeRoot status --short
if ($temporaryStatus) {
  throw "Temporary validation worktree has unexpected modifications"
}
git worktree remove $upgradeRoot
git worktree list
```

Expected: only the project worktrees that existed before this validation remain. Do not remove the temporary worktree if it contains unexpected modifications; report them instead.

- [ ] **Step 8: Request code review and resolve findings scientifically**

Invoke `superpowers:requesting-code-review` against the complete branch diff from `ccd12bf`. For any reported defect:

1. reproduce it;
2. invoke `superpowers:systematic-debugging`;
3. add a failing regression test;
4. implement the smallest scoped fix;
5. rerun the relevant focused test and the full gate;
6. request authorization before an additional focused commit.

Do not accept speculative feedback without verification.

- [ ] **Step 9: Record literal evidence only after all gates pass**

In `docs/audits/2026-07-18-deep-consistency-audit.md`, append:

```markdown
### Modo para mostrar — validación 2026-07-19

- Automatización: se copiaron las líneas literales `tests`, `pass` y `fail 0` de la ejecución final.
- Sintaxis y diff: exit 0.
- Responsive: PASS en 360, 390 y 430 px, ES y EN.
- Interacción: PASS para tap casual, hold corto, hold 1.25 s, reinicio de auto-hide, auto-hide 8 s, ocultar, salir y blur.
- Persistencia: PASS para running, paused, protected reload y finalización única.
- Upgrade: PASS de 1.0.11/data v1 a 1.0.12/data v2; `other-app:key` conservada.
- PWA: PASS para actualización atómica y reload offline.
- Dispositivo real: pendiente únicamente si el teléfono de uso no estuvo disponible durante esta validación; bloquea merge, no el commit de implementación.
```

Replace “pendiente” in the final bullet with PASS and the tested browser/device when the phone check is performed. If it remains pending, report it as an explicit merge blocker rather than declaring the milestone fully complete.

In `docs/quality-gates.md`, mark only the rows proven by the captured evidence.

- [ ] **Step 10: Commit validation evidence after authorization**

```powershell
git diff -- docs/audits/2026-07-18-deep-consistency-audit.md docs/quality-gates.md docs/superpowers/plans/2026-07-19-presentation-mode-implementation.md
git diff --check
git status --short
```

After explicit authorization:

```powershell
git add -- docs/audits/2026-07-18-deep-consistency-audit.md docs/quality-gates.md docs/superpowers/plans/2026-07-19-presentation-mode-implementation.md
git commit -m "docs: record presentation mode validation"
```

- [ ] **Step 11: Final branch verification before any push**

```powershell
node --test --test-isolation=none --test-concurrency=1 tests/*.test.mjs
git diff --check ccd12bf..HEAD
git status --short --branch
git log --oneline --decorate ccd12bf..HEAD
```

Expected: fail 0; diff check exit 0; only `.superpowers/` and `migration_handoff/` remain untracked; focused commits are visible. Stop and request explicit authorization before push or PR creation.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-19-presentation-mode-implementation.md`. Two execution options:

**1. Subagent-Driven (recommended)** — dispatch a fresh subagent per task with two-stage review between tasks.

**2. Inline Execution** — execute in this session with `superpowers:executing-plans` and review checkpoints.

Whichever option is selected, use GPT-5.6 Sol Max for Tasks 1, 3, review and final gates; do not change model mid-task.
