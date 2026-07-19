import {
  DATA_LIMITS,
  HISTORY_REASONS,
  STORAGE,
  TIMER_LIMITS,
  TIMER_STATUS,
  TIMER_TYPES
} from "./config.js";
import { persistCurrentData } from "./persistence.js";
import { resetPresentationModeSession } from "./presentationMode.js";
import { getState, setScreen, setTimerRuntime } from "./state.js";
import { vibrateCompletion, playTimerSound } from "./sounds.js";
import { SOUND, APP_SCREENS, COUNTDOWN_VISUALS } from "./config.js";
import { releaseWakeLock, requestWakeLock } from "./pwa.js";

let intervalId;
let startInProgress = false;
const timerAudioFlags = {
  timerId: null,
  progressPlayed: false,
  highestStagePlayed: -1,
  finishPlayed: false
};

export function startTimer(timerInput) {
  const state = getState();
  const existingTimer = state.data?.activeTimer;
  if (startInProgress || (existingTimer && existingTimer.status !== TIMER_STATUS.completed)) return;
  startInProgress = true;

  const now = Date.now();
  const durationSeconds = clampDuration(timerInput.durationSeconds, timerInput.type);
  const activeTimer = {
    id: `timer-${now}`,
    type: timerInput.type,
    name: timerInput.name,
    label: timerInput.label || "",
    activityId: timerInput.activityId || null,
    journeyId: timerInput.journeyId || null,
    visual: timerInput.visual || null,
    startedAt: now,
    durationSeconds,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: now + durationSeconds * 1000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: false
  };

  resetPresentationModeSession();
  state.data.activeTimer = activeTimer;
  resetTimerAudioFlags(activeTimer.id);
  if (!persistCurrentData()) {
    resetTimerAudioFlags();
    startInProgress = false;
    return;
  }
  setScreen(APP_SCREENS.timer);
  playTimerSound(activeTimer, SOUND.events.start);
  requestWakeLock(state.data.settings.keepScreenAwake);
  startTicker();
  startInProgress = false;
}

export function startTicker() {
  stopTicker();
  recalculateTimer();
  const timer = getState().data?.activeTimer;
  if (timer && timer.status === TIMER_STATUS.running) {
    intervalId = window.setInterval(recalculateTimer, TIMER_LIMITS.tickMs);
  }
}

export function stopTicker() {
  if (intervalId) window.clearInterval(intervalId);
  intervalId = null;
}

export function recalculateTimer() {
  const state = getState();
  const timer = state.data?.activeTimer;
  if (!timer) {
    stopTicker();
    setTimerRuntime({ remainingSeconds: 0, progress: 0, status: TIMER_STATUS.idle });
    return;
  }

  if (timer.status === TIMER_STATUS.paused) {
    const remainingSeconds = Math.max(0, Math.ceil((timer.endsAt - timer.pausedAt) / 1000));
    setTimerRuntime(runtimeFrom(timer, remainingSeconds));
    return;
  }

  if (timer.status === TIMER_STATUS.completed) {
    setTimerRuntime(runtimeFrom(timer, 0));
    return;
  }

  const remainingSeconds = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
  if (remainingSeconds <= 0) {
    completeTimer(HISTORY_REASONS.time);
    return;
  }
  playCountdownCues(timer, remainingSeconds);
  setTimerRuntime(runtimeFrom(timer, remainingSeconds));
}

export function pauseTimer() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status !== TIMER_STATUS.running) return;
  const now = Date.now();
  if (now >= timer.endsAt) {
    completeTimer(HISTORY_REASONS.time);
    return;
  }
  timer.pausedAt = now;
  timer.status = TIMER_STATUS.paused;
  saveAndRefresh();
  stopTicker();
}

export function resumeTimer() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status !== TIMER_STATUS.paused) return;
  const now = Date.now();
  if (now < timer.pausedAt) return;
  const pausedMs = now - timer.pausedAt;
  timer.totalPausedMs += pausedMs;
  timer.endsAt += pausedMs;
  timer.pausedAt = null;
  timer.status = TIMER_STATUS.running;
  if (!saveAndRefresh()) return;
  startTicker();
}

export function restartTimer() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer) return;
  const now = Date.now();
  timer.startedAt = now;
  timer.pausedAt = null;
  timer.totalPausedMs = 0;
  timer.endsAt = now + timer.durationSeconds * 1000;
  timer.status = TIMER_STATUS.running;
  timer.completedReason = null;
  timer.presentationMode = false;
  resetPresentationModeSession();
  resetTimerAudioFlags(timer.id);
  if (!saveAndRefresh()) return;
  requestWakeLock(state.data.settings.keepScreenAwake);
  startTicker();
}

export function addOneMinute() {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status === TIMER_STATUS.completed) return;
  const availableSeconds = DATA_LIMITS.activeTimerDurationSeconds - timer.durationSeconds;
  const addedSeconds = Math.min(TIMER_LIMITS.addMinuteSeconds, Math.max(0, availableSeconds));
  if (!addedSeconds) return;
  ensureTimerAudioFlags(timer);
  timer.durationSeconds += addedSeconds;
  timer.endsAt += addedSeconds * 1000;
  const remainingSeconds = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
  if (remainingSeconds > timer.durationSeconds / 2) timerAudioFlags.progressPlayed = false;
  if (timer.visual === COUNTDOWN_VISUALS.lionBreathing) {
    const progress = timer.durationSeconds
      ? Math.min(1, Math.max(0, 1 - remainingSeconds / timer.durationSeconds))
      : 0;
    timerAudioFlags.highestStagePlayed = rearmLionStageCue(timerAudioFlags.highestStagePlayed, progress);
  }
  if (!saveAndRefresh()) return;
  if (timer.status === TIMER_STATUS.running) startTicker();
}

export function completeTimer(reason = HISTORY_REASONS.early) {
  const state = getState();
  const timer = state.data.activeTimer;
  if (!timer || timer.status === TIMER_STATUS.completed) return;
  ensureTimerAudioFlags(timer);
  timer.status = TIMER_STATUS.completed;
  timer.completedReason = reason;
  timer.pausedAt = null;
  timer.presentationMode = false;
  resetPresentationModeSession();
  addHistory(state.data, timer, reason);
  if (!persistCurrentData()) {
    stopTicker();
    releaseWakeLock();
    return;
  }
  setTimerRuntime(runtimeFrom(timer, 0));
  stopTicker();
  releaseWakeLock();
  if (!timerAudioFlags.finishPlayed) {
    timerAudioFlags.finishPlayed = true;
    playTimerSound(timer, SOUND.events.complete);
  }
  vibrateCompletion();
}

export function finishAndGoHome() {
  const state = getState();
  stopTicker();
  resetPresentationModeSession();
  state.data.activeTimer = null;
  resetTimerAudioFlags();
  const persisted = persistCurrentData();
  releaseWakeLock();
  if (!persisted) {
    setScreen(APP_SCREENS.home);
    return;
  }
  setScreen(APP_SCREENS.home);
}

export function initializeTimerRuntime() {
  const timer = getState().data?.activeTimer;
  if (timer && timer.status === TIMER_STATUS.running) {
    startTicker();
    return;
  }
  recalculateTimer();
}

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

function saveAndRefresh() {
  if (!persistCurrentData()) {
    recalculateTimer();
    return false;
  }
  recalculateTimer();
  return true;
}

function resetTimerAudioFlags(timerId = null) {
  timerAudioFlags.timerId = timerId;
  timerAudioFlags.progressPlayed = false;
  timerAudioFlags.highestStagePlayed = -1;
  timerAudioFlags.finishPlayed = false;
}

function ensureTimerAudioFlags(timer) {
  if (timerAudioFlags.timerId === timer?.id) return;
  resetTimerAudioFlags(timer?.id || null);
}

function playCountdownCues(timer, remainingSeconds) {
  ensureTimerAudioFlags(timer);
  const settings = getState().data?.settings;
  if (timer.type !== TIMER_TYPES.countdown) return;
  if (!settings?.intermediateSoundsEnabled) return;

  const progress = timer.durationSeconds
    ? Math.min(1, Math.max(0, 1 - remainingSeconds / timer.durationSeconds))
    : 0;
  if (timer.visual === COUNTDOWN_VISUALS.lionBreathing) {
    const stageIndex = Math.min(2, Math.floor(progress * 4) - 1);
    if (stageIndex >= 0 && stageIndex > timerAudioFlags.highestStagePlayed) {
      timerAudioFlags.highestStagePlayed = stageIndex;
      playTimerSound(timer, SOUND.events.stage, stageIndex);
    }
    return;
  }

  if (!timerAudioFlags.progressPlayed && progress >= 0.5) {
    timerAudioFlags.progressPlayed = true;
    playTimerSound(timer, SOUND.events.progress);
  }
}

export function rearmLionStageCue(highestStagePlayed, progress) {
  const rearmedThroughStage = Math.min(2, Math.max(-1, Math.floor(progress * 4) - 1));
  return Math.min(highestStagePlayed, rearmedThroughStage);
}

function runtimeFrom(timer, remainingSeconds) {
  return {
    remainingSeconds,
    progress: timer.durationSeconds ? Math.min(1, Math.max(0, 1 - remainingSeconds / timer.durationSeconds)) : 0,
    status: timer.status
  };
}

function addHistory(data, timer, reason) {
  data.history = [
    {
      id: `history-${Date.now()}`,
      completedAt: new Date().toISOString(),
      profileId: data.activeProfileId,
      type: timer.type,
      name: timer.name || timer.label,
      plannedDurationSeconds: timer.durationSeconds,
      completedReason: reason
    },
    ...data.history
  ].slice(0, STORAGE.historyLimit);
}

function clampDuration(seconds, type) {
  const maximum = type === TIMER_TYPES.activity
    ? DATA_LIMITS.activityDurationSeconds
    : DATA_LIMITS.editableActivityDurationSeconds;
  return Math.max(1, Math.min(seconds, maximum));
}
