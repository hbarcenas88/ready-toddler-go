import { APP_SCREENS, TIMER_STATUS } from "./config.js";

const RESTORABLE_TIMER_STATUSES = new Set([
  TIMER_STATUS.running,
  TIMER_STATUS.paused,
  TIMER_STATUS.completed
]);

export function resolveInitialScreen(data) {
  if (RESTORABLE_TIMER_STATUSES.has(data?.activeTimer?.status)) {
    return APP_SCREENS.timer;
  }
  return data?.onboardingCompleted ? APP_SCREENS.home : APP_SCREENS.onboarding;
}
