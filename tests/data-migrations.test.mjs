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
