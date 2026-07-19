import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_SCREENS,
  DATA_LIMITS,
  STORAGE,
  TIMER_STATUS,
  TIMER_TYPES
} from "../src/config.js";
import { createDefaultData } from "../src/seedData.js";
import { getState, setData, setPresentationControlsVisible } from "../src/state.js";
import { exportData, replaceData, validateImport } from "../src/storage.js";
import {
  addOneMinute,
  completeTimer,
  enterPresentationMode,
  exitPresentationMode,
  finishAndGoHome,
  initializeTimerRuntime,
  pauseTimer,
  restartTimer,
  resumeTimer,
  startTimer,
  stopTicker
} from "../src/timerEngine.js";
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
    presentationMode: false
  };

  setData(data);
  initializeTimerRuntime();
  initializeTimerRuntime();
  stopTicker();

  assert.equal(data.activeTimer.status, TIMER_STATUS.completed);
  assert.equal(data.history.length, 1);
  assert.equal(resolveInitialScreen(data), APP_SCREENS.timer);
});

test("an accepted legacy activity duration starts without runtime truncation", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  data.activities[0].durationSeconds = 7200;

  const exported = exportData(data);
  assert.equal(validateImport(exported), true);
  const normalized = replaceData(exported);
  setData(normalized);

  startTimer({
    type: TIMER_TYPES.activity,
    activityId: normalized.activities[0].id,
    name: normalized.activities[0].name.en,
    durationSeconds: normalized.activities[0].durationSeconds
  });
  stopTicker();

  assert.equal(normalized.activeTimer.durationSeconds, normalized.activities[0].durationSeconds);
  assert.equal(normalized.activeTimer.durationSeconds, 7200);
});

test("plus one minute never exceeds the persisted active-timer duration", () => {
  const { storage } = installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  const startedAt = Date.now();
  const durationSeconds = DATA_LIMITS.activeTimerDurationSeconds - 30;
  data.activeTimer = {
    id: `timer-${startedAt}`,
    type: TIMER_TYPES.countdown,
    name: "Long countdown",
    label: "Long countdown",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt,
    durationSeconds,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: startedAt + durationSeconds * 1000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: false
  };
  setData(data);

  addOneMinute();
  stopTicker();

  assert.equal(data.activeTimer.durationSeconds, DATA_LIMITS.activeTimerDurationSeconds);
  assert.equal(
    data.activeTimer.endsAt,
    startedAt + DATA_LIMITS.activeTimerDurationSeconds * 1000
  );
  const persisted = JSON.parse(storage.getItem(STORAGE.key));
  assert.equal(persisted.activeTimer.durationSeconds, DATA_LIMITS.activeTimerDurationSeconds);
});

test("pausing at or after the deadline completes instead of persisting an invalid pause", () => {
  const { storage } = installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  const now = Date.now();
  data.activeTimer = {
    id: `timer-${now - 60_000}`,
    type: TIMER_TYPES.countdown,
    name: "Deadline race",
    label: "Deadline race",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt: now - 60_000,
    durationSeconds: 60,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: now,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: false
  };
  setData(data);
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    pauseTimer();
  } finally {
    Date.now = originalNow;
    stopTicker();
  }

  assert.equal(data.activeTimer.status, TIMER_STATUS.completed);
  assert.equal(data.activeTimer.pausedAt, null);
  assert.equal(data.history.length, 1);
  assert.equal(JSON.parse(storage.getItem(STORAGE.key)).activeTimer.status, TIMER_STATUS.completed);
});

test("resuming never applies a negative pause interval when the clock moves backward", () => {
  installMinimalBrowserEnvironment();
  const data = createDefaultData("en");
  const now = Date.now();
  data.activeTimer = {
    id: `timer-${now - 10_000}`,
    type: TIMER_TYPES.countdown,
    name: "Clock shift",
    label: "Clock shift",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt: now - 10_000,
    durationSeconds: 60,
    pausedAt: now + 1_000,
    totalPausedMs: 0,
    endsAt: now + 50_000,
    status: TIMER_STATUS.paused,
    completedReason: null,
    presentationMode: false
  };
  setData(data);
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    resumeTimer();
  } finally {
    Date.now = originalNow;
    stopTicker();
  }

  assert.equal(data.activeTimer.status, TIMER_STATUS.paused);
  assert.equal(data.activeTimer.pausedAt, now + 1_000);
  assert.equal(data.activeTimer.totalPausedMs, 0);
  assert.equal(data.activeTimer.endsAt, now + 50_000);
});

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
