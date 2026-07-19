import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE } from "../src/config.js";
import { applyLoadedData, persistCurrentData } from "../src/persistence.js";
import { getState } from "../src/state.js";
import { loadDataWithStatus } from "../src/storage.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

test("a blocked write restores the temporary model and surfaces persistent recovery", () => {
  const futureRaw = JSON.stringify({
    dataVersion: STORAGE.dataVersion + 1,
    futureValue: "keep"
  });
  const { storage } = installMinimalBrowserEnvironment({ [STORAGE.key]: futureRaw });
  globalThis.document = { documentElement: { lang: "en" } };

  applyLoadedData(loadDataWithStatus());
  getState().data.onboardingCompleted = true;

  assert.equal(persistCurrentData(), false);
  assert.equal(storage.getItem(STORAGE.key), futureRaw);
  assert.equal(getState().data.onboardingCompleted, false);
  assert.equal(getState().storageRecovery.status, "unsupported-version");
  assert.match(getState().toast, /could not be saved/i);
});
