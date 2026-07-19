import test from "node:test";
import assert from "node:assert/strict";
import { APP_SCREENS, TIMER_STATUS, TIMER_TYPES } from "../src/config.js";
import { createDefaultData } from "../src/seedData.js";
import { setData } from "../src/state.js";
import { initializeTimerRuntime, stopTicker } from "../src/timerEngine.js";
import { resolveInitialScreen } from "../src/startup.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

test("startup restores every valid active timer before Home", () => {
  assert.equal(
    resolveInitialScreen({ onboardingCompleted: false, activeTimer: null }),
    APP_SCREENS.onboarding
  );
  assert.equal(
    resolveInitialScreen({ onboardingCompleted: true, activeTimer: null }),
    APP_SCREENS.home
  );

  for (const status of [TIMER_STATUS.running, TIMER_STATUS.paused, TIMER_STATUS.completed]) {
    assert.equal(
      resolveInitialScreen({ onboardingCompleted: true, activeTimer: { status } }),
      APP_SCREENS.timer
    );
  }

  assert.equal(
    resolveInitialScreen({ onboardingCompleted: true, activeTimer: { status: "invalid" } }),
    APP_SCREENS.home
  );
});

test("an expired restored timer completes and records history exactly once", () => {
  installMinimalBrowserEnvironment();
  const now = Date.now();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.activeTimer = {
    id: `timer-${now - 10_000}`,
    type: TIMER_TYPES.countdown,
    name: "Recovered countdown",
    label: "Recovered countdown",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt: now - 10_000,
    durationSeconds: 5,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: now - 5_000,
    status: TIMER_STATUS.running,
    completedReason: null,
    screenLocked: false
  };

  setData(data);
  initializeTimerRuntime();
  initializeTimerRuntime();
  stopTicker();

  assert.equal(data.activeTimer.status, TIMER_STATUS.completed);
  assert.equal(data.history.length, 1);
  assert.equal(resolveInitialScreen(data), APP_SCREENS.timer);
});
