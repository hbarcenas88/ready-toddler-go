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
