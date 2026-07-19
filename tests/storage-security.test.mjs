import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_INFO,
  COUNTDOWN_VISUALS,
  STORAGE,
  TIMER_STATUS,
  TIMER_TYPES
} from "../src/config.js";
import { createDefaultData } from "../src/seedData.js";
import {
  exportData,
  replaceData,
  resetData,
  validateImport
} from "../src/storage.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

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
    screenLocked: false
  };

  const normalized = replaceData(validData);
  assert.equal(normalized.activeTimer.id, validData.activeTimer.id);
  assert.equal(normalized.activeTimer.status, TIMER_STATUS.running);
});

test("replace and reset preserve storage owned by another app", () => {
  const { storage } = installMinimalBrowserEnvironment({ "other-app:key": "KEEP" });
  replaceData(createDefaultData("en"));
  resetData();

  assert.equal(storage.getItem("other-app:key"), "KEEP");
  assert.notEqual(storage.getItem(STORAGE.key), null);
});
