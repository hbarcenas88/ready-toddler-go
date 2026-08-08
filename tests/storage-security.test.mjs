import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_INFO,
  COUNTDOWN_VISUALS,
  DATA_LIMITS,
  HISTORY_REASONS,
  STORAGE,
  TIMER_STATUS,
  TIMER_TYPES
} from "../src/config.js";
import { createDefaultData, ORIGINAL_ACTIVITIES } from "../src/seedData.js";
import { isEditableText, normalizeData } from "../src/dataSchema.js";
import {
  DATA_LOAD_STATUS,
  exportData,
  getStoredRawData,
  loadData,
  loadDataWithStatus,
  prepareImport,
  replaceData,
  resetData,
  saveData,
  validateImport
} from "../src/storage.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

function countdownTimer(overrides = {}) {
  const startedAt = Date.now() - 10_000;
  const durationSeconds = 60;
  return {
    id: `timer-${startedAt}`,
    type: TIMER_TYPES.countdown,
    name: "Safe timer",
    label: "Safe timer",
    activityId: null,
    journeyId: "puppy-home",
    visual: COUNTDOWN_VISUALS.journey,
    startedAt,
    durationSeconds,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: startedAt + durationSeconds * 1000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: false,
    ...overrides
  };
}

test("import rejects records that only satisfy the old shallow envelope", () => {
  installMinimalBrowserEnvironment();
  const shallowCandidate = {
    app: APP_INFO.fullName,
    dataVersion: STORAGE.dataVersion,
    settings: {},
    profiles: [{}],
    activities: [{}]
  };

  assert.equal(validateImport(shallowCandidate), false);
  assert.equal(validateImport(exportData(createDefaultData("en"))), true);
});

test("custom activities persist the selected visual family", () => {
  const data = createDefaultData("en");
  const candidate = { ...data.activities[0], id: "custom-books", type: "custom", isDefault: false, assetId: "clean-toys" };

  assert.equal(validateImport(exportData({ ...data, activities: [...data.activities, candidate] })), true);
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

test("built-in activities normalize generic or invalid art back to their layered scene", () => {
  for (const original of ORIGINAL_ACTIVITIES) {
    for (const invalidAssetId of ["activity-generic", "invalid-activity-art"]) {
      const data = createDefaultData("en");
      const activity = data.activities.find((item) => item.id === original.id);
      activity.assetId = invalidAssetId;

      assert.equal(normalizeData(data, "en").activities.find((item) => item.id === original.id).assetId, original.id);
    }
  }
});

test("a valid export round-trips through strict normalization", () => {
  installMinimalBrowserEnvironment();
  const original = createDefaultData("en");
  original.onboardingCompleted = true;
  original.profiles[0].name = "Round-trip profile";
  original.countdownPreferences.lastLabel = "Round-trip label";

  const exported = exportData(original);
  assert.equal(validateImport(exported), true);

  const normalized = replaceData(exported);
  assert.deepEqual(normalized, original);
});

test("an export preserves legacy text above current editor limits", () => {
  installMinimalBrowserEnvironment();
  const original = createDefaultData("en");
  original.profiles[0].name = "p".repeat(DATA_LIMITS.profileNameLength + 1);
  original.activities[0].name.es = "a".repeat(DATA_LIMITS.localizedNameLength + 1);
  original.activities[0].name.en = "b".repeat(DATA_LIMITS.localizedNameLength + 1);
  original.countdownPreferences.lastLabel = "l".repeat(DATA_LIMITS.labelLength + 1);

  const exported = exportData(original);
  assert.equal(validateImport(exported), true);

  const normalized = replaceData(exported);
  assert.equal(normalized.profiles[0].name, original.profiles[0].name);
  assert.deepEqual(normalized.activities[0].name, original.activities[0].name);
  assert.equal(
    normalized.countdownPreferences.lastLabel,
    original.countdownPreferences.lastLabel
  );
});

test("export normalizes invalid in-memory values before producing a backup", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.useMode = "not-a-mode";
  data.activities[0].durationSeconds = DATA_LIMITS.activityDurationSeconds + 1;

  const exported = exportData(data);

  assert.equal(validateImport(exported), true);
  assert.notEqual(exported.settings.useMode, "not-a-mode");
  assert.equal(exported.activities[0].durationSeconds, DATA_LIMITS.activityDurationSeconds);
});

test("editable text accepts the configured maximum and rejects max plus one", () => {
  assert.equal(isEditableText("x".repeat(DATA_LIMITS.profileNameLength), DATA_LIMITS.profileNameLength), true);
  assert.equal(isEditableText("x".repeat(DATA_LIMITS.profileNameLength + 1), DATA_LIMITS.profileNameLength), false);
  const legacyValue = "x".repeat(DATA_LIMITS.profileNameLength + 1);
  assert.equal(
    isEditableText(legacyValue, DATA_LIMITS.profileNameLength, false, legacyValue),
    true
  );
  const unsafeLegacyValue = "x".repeat(DATA_LIMITS.persistedTextLength + 1);
  assert.equal(
    isEditableText(
      unsafeLegacyValue,
      DATA_LIMITS.profileNameLength,
      false,
      unsafeLegacyValue
    ),
    false
  );
  assert.equal(isEditableText("", DATA_LIMITS.localizedNameLength, true), false);
});

test("future schema data remains byte-for-byte intact during ordinary load and save", () => {
  const futureRaw = JSON.stringify({
    dataVersion: STORAGE.dataVersion + 1,
    settings: { language: "en", futureSetting: true },
    futureTopLevel: { keep: true }
  });
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: futureRaw });

  const loaded = loadData();
  assert.equal(loaded.dataVersion, STORAGE.dataVersion);
  assert.equal(storage.getItem(STORAGE.key), futureRaw);
  assert.equal(saveData(loaded), false);
  assert.equal(storage.getItem(STORAGE.key), futureRaw);
});

test("load exposes an unsupported-version recovery status without rewriting storage", () => {
  const futureRaw = JSON.stringify({ dataVersion: STORAGE.dataVersion + 1, futureValue: "keep" });
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: futureRaw });

  const result = loadDataWithStatus();
  assert.equal(result.status, DATA_LOAD_STATUS.unsupportedVersion);
  assert.equal(result.sourceDataVersion, STORAGE.dataVersion + 1);
  assert.equal(result.data.dataVersion, STORAGE.dataVersion);
  assert.equal(storage.getItem(STORAGE.key), futureRaw);
});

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

test("corrupt JSON remains intact until an explicit replacement", () => {
  const corruptRaw = "{not-valid-json";
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: corruptRaw });

  const result = loadDataWithStatus();
  assert.equal(result.status, DATA_LOAD_STATUS.corrupt);
  assert.equal(saveData(result.data), false);
  assert.equal(storage.getItem(STORAGE.key), corruptRaw);
});

test("deeply nested persisted JSON recovers without rewriting the raw value", () => {
  const depth = 6_000;
  const raw = `{"dataVersion":${STORAGE.dataVersion},"nested":${"{\"nested\":".repeat(depth)}0${"}".repeat(depth)}}`;
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: raw });

  let result;
  assert.doesNotThrow(() => {
    result = loadDataWithStatus();
  });

  assert.equal(result.status, DATA_LOAD_STATUS.corrupt);
  assert.equal(result.sourceDataVersion, STORAGE.dataVersion);
  assert.equal(storage.getItem(STORAGE.key), raw);
});

test("an existing empty storage value is corrupt data and is never overwritten", () => {
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: "" });

  const result = loadDataWithStatus();

  assert.equal(result.status, DATA_LOAD_STATUS.corrupt);
  assert.equal(getStoredRawData(), "");
  assert.equal(saveData(result.data), false);
  assert.equal(storage.getItem(STORAGE.key), "");
});

test("an empty current value blocks legacy-key migration", () => {
  const legacyRaw = JSON.stringify(createDefaultData("en"));
  const { storage } = installMinimalBrowserEnvironment({
    [STORAGE.key]: "",
    [STORAGE.legacyKey]: legacyRaw
  });

  const result = loadDataWithStatus();

  assert.equal(result.status, DATA_LOAD_STATUS.corrupt);
  assert.equal(storage.getItem(STORAGE.key), "");
  assert.equal(storage.getItem(STORAGE.legacyKey), legacyRaw);
});

test("current-version collections above editor limits round-trip without loss", () => {
  const original = createDefaultData("en");
  const base = original.activities[0];
  while (original.activities.length <= DATA_LIMITS.activities) {
    const index = original.activities.length;
    original.activities.push({
      ...base,
      id: `legacy-${index}`,
      name: { es: `Legado ${index}`, en: `Legacy ${index}` },
      assetId: "activity-placeholder",
      soundPreference: "default",
      type: "custom",
      isDefault: false
    });
  }
  const raw = JSON.stringify(original);
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: raw });

  const loaded = loadDataWithStatus();
  assert.equal(loaded.status, DATA_LOAD_STATUS.current);
  assert.equal(loaded.data.activities.length, DATA_LIMITS.activities + 1);

  const exported = exportData(loaded.data);
  assert.equal(validateImport(exported), true);
  assert.equal(exported.activities.length, DATA_LIMITS.activities + 1);
  assert.equal(saveData(loaded.data), true);
  assert.equal(JSON.parse(storage.getItem(STORAGE.key)).activities.length, DATA_LIMITS.activities + 1);
});

test("data beyond a persisted safety ceiling is quarantined without rewriting raw storage", () => {
  const original = createDefaultData("en");
  original.profiles[0].name = "x".repeat(DATA_LIMITS.persistedTextLength + 1);
  const raw = JSON.stringify(original);
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: raw });

  const loaded = loadDataWithStatus();

  assert.equal(loaded.status, DATA_LOAD_STATUS.unsafeData);
  assert.equal(saveData(loaded.data), false);
  assert.equal(storage.getItem(STORAGE.key), raw);
});

test("replaceData drops unknown properties at every persisted boundary", () => {
  installMinimalBrowserEnvironment();
  const payload = exportData(createDefaultData("en"));
  payload.unexpectedTopLevel = "drop-me";
  payload.settings.unexpectedSetting = true;
  payload.profiles[0].unexpectedProfileValue = "drop-me";
  payload.activities[0].unexpectedActivityValue = "drop-me";

  const normalized = replaceData({ ...payload, activeTimer: null });

  assert.equal(Object.hasOwn(normalized, "app"), false);
  assert.equal(Object.hasOwn(normalized, "exportedAt"), false);
  assert.equal(Object.hasOwn(normalized, "unexpectedTopLevel"), false);
  assert.equal(Object.hasOwn(normalized.settings, "unexpectedSetting"), false);
  assert.equal(Object.hasOwn(normalized.profiles[0], "unexpectedProfileValue"), false);
  assert.equal(Object.hasOwn(normalized.activities[0], "unexpectedActivityValue"), false);
});

test("malformed active timers are isolated while valid timers survive", () => {
  installMinimalBrowserEnvironment();
  const invalidData = createDefaultData("en");
  invalidData.activeTimer = { status: TIMER_STATUS.running };
  assert.equal(replaceData(invalidData).activeTimer, null);

  const now = Date.now();
  const validData = createDefaultData("en");
  validData.activeTimer = {
    id: `timer-${now}`,
    type: TIMER_TYPES.countdown,
    name: "Safe timer",
    label: "Safe timer",
    activityId: null,
    journeyId: "puppy-home",
    visual: COUNTDOWN_VISUALS.journey,
    startedAt: now,
    durationSeconds: 60,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: now + 60_000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: false
  };

  const normalized = replaceData(validData);
  assert.equal(normalized.activeTimer.id, validData.activeTimer.id);
  assert.equal(normalized.activeTimer.status, TIMER_STATUS.running);
});

test("retired Countdown values normalize to journeys without changing data version", () => {
  const data = createDefaultData("es");
  data.settings.countdownVisual = "lionBreathing";
  data.countdownPreferences.defaultVisual = "circle";
  data.activeTimer = countdownTimer({ visual: "lionBreathing", journeyId: "dinosaur-cave" });

  const normalized = normalizeData(data, "es");

  assert.equal(normalized.dataVersion, STORAGE.dataVersion);
  assert.equal(normalized.settings.countdownVisual, COUNTDOWN_VISUALS.journey);
  assert.equal(normalized.countdownPreferences.defaultVisual, COUNTDOWN_VISUALS.journey);
  assert.equal(normalized.activeTimer.visual, COUNTDOWN_VISUALS.journey);
  assert.equal(normalized.activeTimer.journeyId, "dinosaur-cave");
});

test("active timers reject a deadline unrelated to their duration and pauses", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const startedAt = Date.now() - 10_000;
  data.activeTimer = countdownTimer({
    startedAt,
    endsAt: startedAt + 10 * 365 * 24 * 60 * 60 * 1000
  });

  assert.equal(replaceData(data).activeTimer, null);
});

test("active timers reject timestamps that start far in the future", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const startedAt = Date.now() + 60 * 60 * 1000;
  data.activeTimer = countdownTimer({
    startedAt,
    endsAt: startedAt + 60_000
  });

  assert.equal(replaceData(data).activeTimer, null);
});

test("active timers reject timestamps outside the supported application epoch", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const startedAt = 1;
  data.activeTimer = countdownTimer({
    startedAt,
    endsAt: startedAt + 60_000
  });

  assert.equal(replaceData(data).activeTimer, null);
});

test("paused timers reject a pause timestamp after their deadline", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const timer = countdownTimer({ status: TIMER_STATUS.paused });
  timer.pausedAt = timer.endsAt + 1;
  data.activeTimer = timer;

  assert.equal(replaceData(data).activeTimer, null);
});

test("paused timers reject accumulated pause time longer than elapsed wall time", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const timer = countdownTimer({
    status: TIMER_STATUS.paused,
    totalPausedMs: 10_000
  });
  timer.pausedAt = timer.startedAt + 5_000;
  timer.endsAt += timer.totalPausedMs;
  data.activeTimer = timer;

  assert.equal(replaceData(data).activeTimer, null);
});

test("time-completed timers reject any retained pause timestamp", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const timer = countdownTimer({
    status: TIMER_STATUS.completed,
    completedReason: HISTORY_REASONS.time
  });
  timer.pausedAt = timer.startedAt + 5_000;
  data.activeTimer = timer;

  assert.equal(replaceData(data).activeTimer, null);
});

test("completed timers reject an impossible retained pause timestamp", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const timer = countdownTimer({
    status: TIMER_STATUS.completed,
    completedReason: HISTORY_REASONS.early
  });
  timer.pausedAt = timer.endsAt + 1;
  data.activeTimer = timer;

  assert.equal(replaceData(data).activeTimer, null);
});

test("temporally coherent paused and completed timers survive normalization", () => {
  installMinimalBrowserEnvironment();
  const pausedData = createDefaultData("en");
  const pausedTimer = countdownTimer({ status: TIMER_STATUS.paused });
  pausedTimer.pausedAt = pausedTimer.startedAt + 5_000;
  pausedData.activeTimer = pausedTimer;
  assert.equal(replaceData(pausedData).activeTimer?.status, TIMER_STATUS.paused);

  const completedData = createDefaultData("en");
  const completedTimer = countdownTimer({
    status: TIMER_STATUS.completed,
    completedReason: HISTORY_REASONS.early
  });
  completedData.activeTimer = completedTimer;
  assert.equal(replaceData(completedData).activeTimer?.status, TIMER_STATUS.completed);
});

test("replace and reset preserve storage owned by another app", () => {
  const { storage } = installMinimalBrowserEnvironment({ "other-app:key": "KEEP" });
  replaceData(createDefaultData("en"));
  resetData();

  assert.equal(storage.getItem("other-app:key"), "KEEP");
  assert.notEqual(storage.getItem(STORAGE.key), null);
});
