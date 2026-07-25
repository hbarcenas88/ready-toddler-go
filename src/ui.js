import {
  AGE_MODES,
  APP_INFO,
  APP_SCREENS,
  COUNTDOWN_LABEL_SUGGESTIONS,
  COUNTDOWN_PRESETS,
  COUNTDOWN_VISUALS,
  DATA_LIMITS,
  HISTORY_REASONS,
  PIN,
  PRESENTATION_MODE,
  SOUND,
  TIMER_LIMITS,
  TIMER_STATUS,
  TIMER_TYPES,
  USE_MODES
} from "./config.js";
import {
  getActivityAsset,
  getCountdownScene,
  getJourneyAsset,
  getJourneyScene,
  getJourneySceneAsset
} from "./assets.js";
import { isEditableText } from "./dataSchema.js";
import { escapeAttribute, escapeHtml } from "./html.js";
import { getActiveLanguage, setActiveLanguage, t } from "./i18n.js";
import { getJourneySceneLayout } from "./journeyScene.js";
import { acceptExplicitReplacement, persistCurrentData } from "./persistence.js";
import {
  getPresentationModeController,
  resetPresentationModeSession
} from "./presentationMode.js";
import { DEFAULT_JOURNEY_ID, JOURNEYS, ORIGINAL_ACTIVITIES } from "./seedData.js";
import {
  clearProtectedUnlocks,
  getState,
  markProtectedSectionUnlocked,
  setBottomSheetOpen,
  setData,
  setModal,
  setOnboardingStep,
  setScreen,
  setToast
} from "./state.js";
import {
  addOneMinute,
  completeTimer,
  enterPresentationMode,
  exitPresentationMode,
  finishAndGoHome,
  pauseTimer,
  restartTimer,
  resumeTimer,
  startTimer
} from "./timerEngine.js";
import {
  DATA_LOAD_STATUS,
  exportData,
  getAppStorageSummary,
  getStoredRawData,
  hasLegacyStorageKey,
  prepareImport,
  replaceData,
  removeLegacyStorageKey,
  resetData,
  restoreOriginalActivities
} from "./storage.js";
import { clearAppCaches } from "./pwa.js";

let eventsBound = false;
const presentationRenderSignatures = new WeakMap();
const presentationEventRoots = new WeakSet();
let globalPresentationEventsBound = false;

const STORAGE_RECOVERY_MESSAGE_KEYS = Object.freeze({
  [DATA_LOAD_STATUS.unsupportedVersion]: "storageRecoveryUnsupported",
  [DATA_LOAD_STATUS.unsafeData]: "storageRecoveryUnsafe",
  [DATA_LOAD_STATUS.migrationFailed]: "storageRecoveryMigrationFailed",
  [DATA_LOAD_STATUS.corrupt]: "storageRecoveryCorrupt"
});

export function renderApp() {
  const root = document.getElementById("app");
  const state = getState();
  if (!root || !state.data) return;

  root.dataset.theme = state.data.settings.theme;
  root.dataset.ageMode = activeProfile(state.data).ageMode;
  bindEvents(root);

  const screen = state.screen === APP_SCREENS.onboarding && state.data.onboardingCompleted
    ? APP_SCREENS.home
    : state.screen;

  root.innerHTML = `
    ${renderStorageRecovery(state)}
    ${screen === APP_SCREENS.timer ? renderTimerScreen(state) : renderAppFrame(state, screen)}
    ${state.bottomSheetOpen ? renderBottomSheet() : ""}
    ${state.modal ? renderModal(state.modal) : ""}
    ${state.toast ? `<div class="toast" role="status">${escapeHtml(state.toast)}</div>` : ""}
  `;
  renderPresentationLayer(state);
}

function renderStorageRecovery(state) {
  if (!state.storageRecovery) return "";
  const messageKey = STORAGE_RECOVERY_MESSAGE_KEYS[state.storageRecovery.status]
    || "storageRecoveryCorrupt";
  return `
    <aside class="storage-recovery" role="alert">
      <div>
        <strong>${escapeHtml(t("storageRecoveryTitle"))}</strong>
        <p>${escapeHtml(t(messageKey))}</p>
      </div>
      <button class="secondary-button" type="button" data-action="export-raw-backup">${escapeHtml(t("exportRawBackup"))}</button>
    </aside>
  `;
}

function renderAppFrame(state, screen) {
  return `
    ${renderHeader(state)}
    <main>
      ${screen === APP_SCREENS.onboarding ? renderOnboarding(state) : ""}
      ${screen === APP_SCREENS.home ? renderHome(state) : ""}
      ${screen === APP_SCREENS.countdown ? renderCountdownScreen(state) : ""}
      ${screen === APP_SCREENS.activities ? renderActivitiesScreen(state) : ""}
      ${screen === APP_SCREENS.settings ? renderSettingsScreen(state) : ""}
      ${screen === APP_SCREENS.profile ? renderProfileScreen(state) : ""}
      ${screen === APP_SCREENS.howTo ? renderHowToScreen() : ""}
      ${screen === APP_SCREENS.history ? renderHistoryScreen(state) : ""}
    </main>
  `;
}

function renderHeader(state) {
  const profile = activeProfile(state.data);
  return `
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">${escapeHtml(profile.avatar || "🌈")}</div>
        <div>
          <p class="eyebrow">${APP_INFO.shortName}</p>
          <h1 class="title">${escapeHtml(t("appGreeting", { name: profile.name }))}</h1>
        </div>
      </div>
      <div class="icon-row">
        <button class="icon-button" type="button" data-action="open-sheet" aria-label="${t("menu")}">☰</button>
        <button class="icon-button" type="button" data-action="nav" data-screen="${APP_SCREENS.settings}" aria-label="${t("settings")}">⚙</button>
      </div>
    </header>
  `;
}

function renderHome(state) {
  const data = state.data;
  const profile = activeProfile(data);
  const favorites = getFavoriteActivities(data, profile).slice(0, 4);
  return `
    <section class="home-hero">
      <article class="card countdown-card">
        <p class="eyebrow">${t("quickCountdown")}</p>
        <h2 class="section-title">${t("calmCountdown")}</h2>
        <div class="quick-countdown-grid" aria-label="${t("quickCountdown")}">
          ${COUNTDOWN_PRESETS.map((preset) => `
            <button class="chip" type="button" data-action="start-preset" data-seconds="${preset.seconds}">${t(preset.labelKey)}</button>
          `).join("")}
          <button class="chip" type="button" data-action="open-custom-countdown">${t("custom")}</button>
        </div>
        <div class="countdown-card-footer">
          <button class="secondary-button visual-mode-button" type="button" data-action="nav" data-screen="${APP_SCREENS.countdown}">${t("visualMode")}</button>
        </div>
      </article>

      <article class="card">
        <p class="eyebrow">${t("favoriteActivities")}</p>
        <h2 class="section-title">${t("activities")}</h2>
        <div class="activity-grid">${favorites.map(renderActivityCardV2).join("")}</div>
        <div class="action-row">
          <button class="secondary-button" type="button" data-action="nav" data-screen="${APP_SCREENS.activities}">${t("allActivities")}</button>
        </div>
      </article>
    </section>
  `;
}

function renderOnboarding(state) {
  const steps = [
    ["onboarding1Title", "onboarding1Body", "⏳"],
    ["onboarding2Title", "onboarding2Body", "🪥"],
    ["onboarding3Title", "onboarding3Body", "🔒"],
    ["onboarding4Title", "onboarding4Body", "⚙"]
  ];
  const step = steps[state.onboardingStep] || steps[0];
  const isLast = state.onboardingStep >= steps.length - 1;
  return `
    <section class="card grid">
      <div class="celebration" aria-hidden="true">${step[2]}</div>
      <p class="eyebrow">${state.onboardingStep + 1} / ${steps.length}</p>
      <h2 class="section-title">${t(step[0])}</h2>
      <p>${t(step[1])}</p>
      <div class="action-row">
        <button class="primary-button" type="button" data-action="${isLast ? "finish-onboarding" : "onboarding-next"}">${isLast ? t("done") : t("next")}</button>
        <button class="ghost-button" type="button" data-action="finish-onboarding">${t("skip")}</button>
      </div>
    </section>
  `;
}

function renderCountdownScreen(state) {
  const prefs = state.data.countdownPreferences;
  return `
    <section class="card grid">
      <p class="eyebrow">${t("quickCountdown")}</p>
      <h2 class="section-title">${t("visualMode")}</h2>
      ${renderCountdownOptions(prefs)}
      <div class="chip-row">
        ${COUNTDOWN_PRESETS.map((preset) => `<button class="chip" type="button" data-action="start-preset" data-seconds="${preset.seconds}">${t(preset.labelKey)}</button>`).join("")}
        <button class="chip" type="button" data-action="open-custom-countdown">${t("custom")}</button>
      </div>
    </section>
  `;
}

function renderCountdownOptions(prefs) {
  return `
    <fieldset class="form-grid">
      ${renderCountdownVisualOptions(prefs)}
      <label class="field">
        <span>${t("journey")}</span>
        <select data-change="journey">
          ${JOURNEYS.map((journey) => `<option value="${journey.id}" ${prefs.lastUsedJourney === journey.id ? "selected" : ""}>${journey.emoji} ${t(journey.nameKey)}</option>`).join("")}
        </select>
      </label>
    </fieldset>
  `;
}

function renderActivitiesScreen(state) {
  return `
    <section class="card grid">
      <div class="action-row">
        <h2 class="section-title">${t("allActivities")}</h2>
        <button class="secondary-button" type="button" data-action="open-activity-form">${t("createActivity")}</button>
      </div>
      <p class="eyebrow">${t("familyNote")}</p>
      <div class="activity-grid">${state.data.activities.map(renderActivityCardV2).join("")}</div>
    </section>
  `;
}

function renderActivityCard(activity) {
  const id = escapeAttribute(activity.id);
  const label = activityLabel(activity);
  return `
    <article class="activity-card" data-color="${escapeAttribute(activity.color)}">
      <button class="ghost-button" type="button" data-action="start-activity" data-id="${id}" aria-label="${escapeAttribute(label)}">
        <span class="emoji" aria-hidden="true">${escapeHtml(activity.emoji)}</span>
        <strong>${escapeHtml(label)}</strong>
        <span>${formatTime(activity.durationSeconds)}</span>
      </button>
      <div class="action-row">
        <button class="ghost-button" type="button" data-action="toggle-favorite" data-id="${id}" aria-label="${t("favorite")}">${activity.favorite ? "★" : "☆"}</button>
        <button class="ghost-button" type="button" data-action="open-activity-form" data-id="${id}">${t("edit")}</button>
      </div>
    </article>
  `;
}

function renderActivityCardV2(activity) {
  const id = escapeAttribute(activity.id);
  const label = activityLabel(activity);
  return `
    <article class="activity-card" data-color="${escapeAttribute(activity.color)}">
      <button class="activity-main-button" type="button" data-action="start-activity" data-id="${id}" aria-label="${escapeAttribute(label)}">
        <span class="activity-emoji" aria-hidden="true">${escapeHtml(activity.emoji)}</span>
        <span class="activity-title">${escapeHtml(label)}</span>
        <span class="duration-badge">${formatDurationBadge(activity.durationSeconds)}</span>
      </button>
      <div class="activity-actions">
        <button class="favorite-button ${activity.favorite ? "is-favorite" : ""}" type="button" data-action="toggle-favorite" data-id="${id}" aria-label="${t("favorite")}">
          <span aria-hidden="true">${activity.favorite ? "&#9829;" : "&#9825;"}</span>
        </button>
        <button class="edit-chip" type="button" data-action="open-activity-form" data-id="${id}">
          <span aria-hidden="true">&#9998;</span>
          <span>${t("edit")}</span>
        </button>
      </div>
    </article>
  `;
}

function renderTimerScreen(state) {
  const timer = state.data.activeTimer;
  if (!timer) return renderAppFrame(state, APP_SCREENS.home);
  const activity = timer.activityId ? state.data.activities.find((item) => item.id === timer.activityId) : null;
  const runtime = state.timerRuntime;
  const emoji = activity?.emoji || JOURNEYS.find((journey) => journey.id === timer.journeyId)?.emoji || "⏳";
  const isCountdown = timer.type === TIMER_TYPES.countdown;
  const title = timer.name || timer.label || t("quickCountdown");
  const isCompleted = timer.status === TIMER_STATUS.completed;
  const presentationActive = timer.presentationMode && !isCompleted;
  const isJourneyCanvas = timer.type === TIMER_TYPES.countdown
    && timer.visual === COUNTDOWN_VISUALS.journey;

  return `
    <main class="timer-screen${isJourneyCanvas ? " timer-screen-journey" : ""}${presentationActive ? " is-presentation-mode" : ""}">
      <section class="${isJourneyCanvas ? "timer-journey-shell" : "card grid"}">
        <div class="timer-journey-heading">
          <p class="eyebrow">${isCountdown ? t("quickCountdown") : t("activities")}</p>
          <h1 class="section-title">${escapeHtml(title)}</h1>
        </div>
        ${isCompleted ? renderCompletedVisual(timer) : renderTimerVisual(timer, activity, runtime, emoji)}
        <div class="timer-journey-reading">
          ${state.data.settings.showCountdownNumbers || !isCountdown ? `<div class="time-display">${formatTime(runtime.remainingSeconds)}</div>` : ""}
          <p>${escapeHtml(isCountdown ? (runtime.remainingSeconds <= 60 ? t("almostDone") : t("calmCountdown")) : t(activity?.phraseKey || "calmCountdown"))}</p>
        </div>
        <div class="timer-journey-controls">
          ${isCompleted
          ? renderTimerDone(timer, activity)
          : presentationActive
            ? ""
            : renderTimerControls(timer)}
        </div>
      </section>
    </main>
  `;
}

function renderTimerVisual(timer, activity, runtime, emoji) {
  const progress = runtime.progress.toFixed(4);
  if (timer.type === TIMER_TYPES.countdown && timer.visual === COUNTDOWN_VISUALS.journey) {
    return renderJourneyScene(timer, Number(progress));
  }
  if (timer.type === TIMER_TYPES.countdown && timer.visual === COUNTDOWN_VISUALS.lionBreathing) {
    return renderLionBreathingScene(Number(progress));
  }
  if (timer.type === TIMER_TYPES.countdown && timer.visual === COUNTDOWN_VISUALS.trafficLight) {
    const stage = runtime.progress > 0.72 ? "red" : runtime.progress > 0.42 ? "yellow" : "green";
    return `
      <div class="traffic-light" aria-hidden="true">
        <span class="green ${stage === "green" ? "is-on" : ""}"></span>
        <span class="yellow ${stage === "yellow" ? "is-on" : ""}"></span>
        <span class="red ${stage === "red" ? "is-on" : ""}"></span>
      </div>
    `;
  }
  return `
    <div class="progress-wrap">
      <div class="progress-ring" style="--progress:${progress}"><div class="progress-ring-inner">${escapeHtml(activity ? activity.emoji : emoji)}</div></div>
      ${activity ? `<img src="${escapeAttribute(getActivityAsset(activity.assetId))}" alt="" width="180" height="130">` : ""}
    </div>
  `;
}

function renderJourneyScene(timer, progress) {
  const journeyId = timer.journeyId || DEFAULT_JOURNEY_ID;
  const scene = getJourneyScene(journeyId);
  const background = getJourneySceneAsset(scene, "background");
  const character = getJourneySceneAsset(scene, "character");
  const goal = getJourneySceneAsset(scene, "goal");
  const hasLayeredScene = background && character && goal;

  if (!hasLayeredScene) {
    return renderJourneyFallback(journeyId, progress);
  }

  const layout = getJourneySceneLayout(scene, progress);
  return `
    <div class="journey-stage journey-stage-layered" data-arrived="${layout.arrived}" style="${journeySceneStyle(scene, progress)}">
      <img class="journey-background" src="${background}" alt="">
      <img class="journey-goal" src="${goal}" alt="">
      <div class="journey-character" aria-hidden="true">
        <img src="${character}" alt="">
      </div>
    </div>
  `;
}

function renderJourneyFallback(journeyId, progress) {
  return `
    <div class="journey-stage" style="--progress:${progress.toFixed(4)}">
      <img class="journey-fallback-character" src="${getJourneyAsset(journeyId)}" alt="">
      <div class="finish-flag" aria-hidden="true">🏁</div>
    </div>
  `;
}

function renderLionBreathingScene(progress) {
  const scene = getCountdownScene(COUNTDOWN_VISUALS.lionBreathing);
  const stageIndex = Math.min(3, Math.max(0, Math.floor(progress * 4)));
  const character = scene?.stages?.[stageIndex];
  if (!scene?.background || !character) return renderJourneyFallback(DEFAULT_JOURNEY_ID, progress);
  return `
    <div class="journey-stage journey-stage-layered breathing-stage" style="${breathingSceneStyle(scene, progress)}">
      <img class="journey-background" src="${scene.background}" alt="">
      <div class="journey-character" aria-hidden="true">
        <img src="${character}" alt="">
      </div>
    </div>
  `;
}

export function renderCountdownVisualOptions(prefs) {
  return `
    <fieldset class="countdown-visual-options" role="radiogroup" aria-label="${escapeAttribute(t("visualMode"))}">
      <legend class="visually-hidden">${escapeHtml(t("visualMode"))}</legend>
      ${renderCountdownVisualCard(COUNTDOWN_VISUALS.journey, "countdownVisualJourney", "countdownVisualJourneyDescription", prefs)}
      ${renderCountdownVisualCard(COUNTDOWN_VISUALS.lionBreathing, "countdownVisualLion", "countdownVisualLionDescription", prefs)}
      ${renderCountdownVisualCard(COUNTDOWN_VISUALS.trafficLight, "countdownVisualTrafficLight", "countdownVisualTrafficLightDescription", prefs)}
      ${renderCountdownVisualCard(COUNTDOWN_VISUALS.circle, "countdownVisualCircle", "countdownVisualCircleDescription", prefs)}
    </fieldset>
  `;
}

function renderCountdownVisualCard(visual, titleKey, descriptionKey, prefs) {
  const selected = prefs.defaultVisual === visual;
  return `
    <button
      class="countdown-visual-card ${visual === COUNTDOWN_VISUALS.lionBreathing ? "countdown-visual-card-lion" : ""}${selected ? " is-selected" : ""}"
      type="button"
      role="radio"
      aria-checked="${selected}"
      data-action="select-countdown-visual"
      data-visual="${visual}"
      tabindex="${selected ? "0" : "-1"}"
    >
      ${renderCountdownVisualThumbnail(visual)}
      <span class="countdown-visual-card-copy">
        <strong>${escapeHtml(t(titleKey))}</strong>
        <span>${escapeHtml(t(descriptionKey))}</span>
      </span>
    </button>
  `;
}

function renderCountdownVisualThumbnail(visual) {
  if (visual === COUNTDOWN_VISUALS.lionBreathing) {
    const scene = getCountdownScene(visual);
    const happyLion = scene?.stages?.at(-1);
    return happyLion
      ? `<img class="countdown-visual-thumbnail countdown-visual-thumbnail-lion" src="${escapeAttribute(happyLion)}" alt="">`
      : "";
  }
  if (visual === COUNTDOWN_VISUALS.journey) {
    return `<img class="countdown-visual-thumbnail" src="${escapeAttribute(getJourneyAsset(DEFAULT_JOURNEY_ID))}" alt="">`;
  }
  if (visual === COUNTDOWN_VISUALS.trafficLight) {
    return `<span class="countdown-visual-thumbnail countdown-visual-thumbnail-traffic" aria-hidden="true"><span></span><span></span><span></span></span>`;
  }
  return `<span class="countdown-visual-thumbnail countdown-visual-thumbnail-circle" aria-hidden="true"></span>`;
}

export function selectCountdownVisual(data, visual) {
  if (!Object.values(COUNTDOWN_VISUALS).includes(visual)) return false;
  data.settings.countdownVisual = visual;
  data.countdownPreferences.defaultVisual = visual;
  return true;
}

const COUNTDOWN_VISUAL_ORDER = Object.freeze([
  COUNTDOWN_VISUALS.journey,
  COUNTDOWN_VISUALS.lionBreathing,
  COUNTDOWN_VISUALS.trafficLight,
  COUNTDOWN_VISUALS.circle
]);

export function getCountdownVisualNavigation(currentVisual, key) {
  const currentIndex = COUNTDOWN_VISUAL_ORDER.indexOf(currentVisual);
  if (currentIndex === -1) return null;
  if (key === "Home") return COUNTDOWN_VISUAL_ORDER[0];
  if (key === "End") return COUNTDOWN_VISUAL_ORDER.at(-1);
  if (key !== "ArrowRight" && key !== "ArrowDown" && key !== "ArrowLeft" && key !== "ArrowUp") return null;
  const direction = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  return COUNTDOWN_VISUAL_ORDER[(currentIndex + direction + COUNTDOWN_VISUAL_ORDER.length) % COUNTDOWN_VISUAL_ORDER.length];
}

function renderCompletedVisual(timer) {
  if (timer.type === TIMER_TYPES.countdown && timer.visual === COUNTDOWN_VISUALS.lionBreathing) {
    return renderLionBreathingScene(1);
  }
  if (timer.type === TIMER_TYPES.countdown && timer.visual === COUNTDOWN_VISUALS.journey) {
    const journeyId = timer.journeyId || DEFAULT_JOURNEY_ID;
    const scene = getJourneyScene(journeyId);
    const background = getJourneySceneAsset(scene, "background");
    const character = getJourneySceneAsset(scene, "character");
    const goal = getJourneySceneAsset(scene, "goal");

    if (background && character && goal) {
      const layout = getJourneySceneLayout(scene, 1);
      return `
        <div class="journey-stage journey-stage-layered is-complete" data-arrived="${layout.arrived}" style="${journeySceneStyle(scene, 1)}">
          <img class="journey-background" src="${background}" alt="">
          <img class="journey-goal" src="${goal}" alt="">
          <div class="journey-character" aria-hidden="true">
            <img src="${character}" alt="">
          </div>
          <div class="journey-celebration" aria-hidden="true">${scene.celebrationEmoji || "✨"}</div>
        </div>
      `;
    }
  }

  return `<div class="celebration" aria-hidden="true">⭐ ✨ ⭐</div>`;
}

function breathingSceneStyle(scene, progress) {
  return [
    `--progress:${Math.max(0, Math.min(1, progress)).toFixed(4)}`,
    `--journey-character-size:${scene.characterSize || "52%"}`,
    `--journey-bottom:${scene.bottom || "7%"}`
  ].join(";");
}

function journeySceneStyle(scene, progress) {
  const layout = getJourneySceneLayout(scene, progress);
  return [
    `--progress:${layout.progress.toFixed(4)}`,
    `--journey-character-left:${layout.characterLeftX.toFixed(4)}%`,
    `--journey-goal-left:${layout.goalLeftX.toFixed(4)}%`,
    `--journey-character-size:${scene.characterSize}`,
    `--journey-bottom:${scene.bottom}`,
    `--journey-goal-right:${scene.goalRight}`,
    `--journey-goal-bottom:${scene.goalBottom}`,
    `--journey-goal-size:${scene.goalSize || "38%"}`
  ].join(";");
}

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
  document.body.dataset.presentationControls = nextState;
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
    if (nextState === "protected" && previousState !== "protected") {
      root.querySelector("[data-presentation-hold]")?.focus();
      return;
    }
    if (nextState === "hidden" && previousState !== "hidden") {
      document.querySelector('[data-action="enter-presentation-mode"]')?.focus();
    }
  });
}

function renderTimerDone(timer, activity) {
  const message = timer.type === TIMER_TYPES.activity ? t(activity?.finalKey || "timerDone") : t("timerDone");
  return `<div class="grid"><h2 class="section-title">${escapeHtml(message)}</h2><button class="primary-button" type="button" data-action="timer-home">${t("backHome")}</button></div>`;
}

function renderSettingsScreen(state) {
  const data = state.data;
  return `
    <section class="settings-list">
      <details class="settings-section" open>
        <summary>
          <span>
            <strong>${t("adultSettings")}</strong>
            <small>${t("adultSettingsDescription")}</small>
          </span>
        </summary>
        <div class="settings-section-body">
          <label class="field"><span>${t("language")}</span><select data-change="language"><option value="es" ${data.settings.language === "es" ? "selected" : ""}>${t("spanish")}</option><option value="en" ${data.settings.language === "en" ? "selected" : ""}>${t("english")}</option></select></label>
          <label class="field"><span>${t("usageMode")}</span><select data-change="use-mode"><option value="${USE_MODES.adultControls}" ${data.settings.useMode === USE_MODES.adultControls ? "selected" : ""}>${t("adultControls")}</option><option value="${USE_MODES.childCanTouch}" ${data.settings.useMode === USE_MODES.childCanTouch ? "selected" : ""}>${t("childCanTouch")}</option></select></label>
          <p class="eyebrow">${t("childModeNote")}</p>
          <button class="secondary-button" type="button" data-action="open-pin-setup">${data.settings.pinHash ? t("changePin") : t("setupPin")}</button>
        </div>
      </details>
      <details class="settings-section">
        <summary>
          <span>
            <strong>${t("soundAndVibration")}</strong>
            <small>${t("soundSettingsDescription")}</small>
          </span>
        </summary>
        <div class="settings-section-body">
          ${renderToggle("soundEnabled", t("soundEnabled"), data.settings.soundEnabled)}
          <label class="field"><span>${t("soundIntensity")}</span><select data-change="setting" data-key="soundIntensity"><option value="${SOUND.intensity.soft}" ${data.settings.soundIntensity === SOUND.intensity.soft ? "selected" : ""}>${t("soft")}</option><option value="${SOUND.intensity.noticeable}" ${data.settings.soundIntensity === SOUND.intensity.noticeable ? "selected" : ""}>${t("noticeable")}</option></select></label>
          ${renderToggle("intermediateSoundsEnabled", t("intermediateSounds"), data.settings.intermediateSoundsEnabled)}
          ${renderToggle("vibrationEnabled", t("vibration"), data.settings.vibrationEnabled)}
          ${renderToggle("keepScreenAwake", t("keepAwake"), data.settings.keepScreenAwake)}
        </div>
      </details>
      <details class="settings-section">
        <summary>
          <span>
            <strong>${t("activities")}</strong>
            <small>${t("activitySettingsDescription")}</small>
          </span>
        </summary>
        <div class="settings-section-body">
          ${renderProtectedGate("activities")}
          ${canUseSection("activities") ? `<div class="action-row"><button class="secondary-button" type="button" data-action="open-activity-form">${t("createActivity")}</button><button class="secondary-button" type="button" data-action="restore-activities">${t("restoreAllDefaults")}</button></div>` : ""}
        </div>
      </details>
      <details class="settings-section">
        <summary>
          <span>
            <strong>${t("dataMaintenance")}</strong>
            <small>${t("dataMaintenanceDescription")}</small>
          </span>
        </summary>
        <div class="settings-section-body">
          ${renderProtectedGate("data")}
          ${canUseSection("data") ? renderDataManagement(state) : ""}
        </div>
      </details>
      <details class="settings-section">
        <summary>
          <span>
            <strong>${t("aboutTitle")}</strong>
            <small>${t("aboutSettingsDescription")}</small>
          </span>
        </summary>
        <div class="settings-section-body">
          <p>${t("aboutBody")}</p>
          <p><strong>${t("familyNote")}</strong></p>
          <p class="eyebrow">${t("noMedicalAdvice")}</p>
        </div>
      </details>
    </section>
  `;
}

function renderProtectedGate(section) {
  const data = getState().data;
  if (data.settings.useMode !== USE_MODES.childCanTouch || canUseSection(section)) return "";
  return `<button class="secondary-button" type="button" data-action="unlock-section" data-section="${section}">${t("unlock")}</button>`;
}

function renderDataManagement(state) {
  const data = state.data;
  return `
    <div class="action-row">
      <button class="secondary-button" type="button" data-action="export-data">${t("exportData")}</button>
      <button class="secondary-button" type="button" data-action="trigger-import">${t("importData")}</button>
      <button class="secondary-button" type="button" data-action="repair-app">${t("repairApp")}</button>
      <button class="danger-button" type="button" data-action="reset-app">${t("resetApp")}</button>
      <input id="importFile" type="file" accept="application/json,.json" hidden>
    </div>
    <p class="eyebrow">${t("storageScopeNote")}</p>
    <div class="soft-card">
      <p><strong>${t("appVersion")}:</strong> ${APP_INFO.version}</p>
      <p><strong>${t("dataVersion")}:</strong> ${data.dataVersion}</p>
      <p><strong>${t("activityCount")}:</strong> ${data.activities.length}</p>
      <p><strong>${t("profileCount")}:</strong> ${data.profiles.length}</p>
      <p><strong>${t("historyCount")}:</strong> ${data.history.length}</p>
      <p><strong>${t("appStorageKeys")}:</strong> ${getAppStorageSummary().map((item) => `${escapeHtml(item.key)} (${item.bytes} bytes)`).join(", ")}</p>
    </div>
    ${hasLegacyStorageKey() ? `
      <div class="soft-card">
        <p>${t("oldStorageFound")}</p>
        <button class="danger-button" type="button" data-action="remove-old-storage-key">${t("removeOldStorageKey")}</button>
      </div>
    ` : ""}
  `;
}

function renderToggle(key, label, checked) {
  return `<label class="field"><span>${label}</span><select data-change="setting" data-key="${key}"><option value="true" ${checked ? "selected" : ""}>${t("done")}</option><option value="false" ${!checked ? "selected" : ""}>${t("no")}</option></select></label>`;
}

function renderProfileScreen(state) {
  const profile = activeProfile(state.data);
  return `
    <section class="card grid">
      <h2 class="section-title">${t("childProfile")}</h2>
      <form class="form-grid" data-submit="profile">
        <label class="field"><span>${t("activityName")}</span><input name="name" value="${escapeAttribute(profile.name)}" placeholder="${escapeAttribute(t("namePlaceholder"))}" maxlength="${DATA_LIMITS.profileNameLength}"></label>
        <label class="field"><span>${t("avatar")}</span><input name="avatar" value="${escapeAttribute(profile.avatar || "🌈")}" maxlength="${DATA_LIMITS.emojiLength}"></label>
        <label class="field"><span>${t("ageMode")}</span><select name="ageMode"><option value="${AGE_MODES.mini}" ${profile.ageMode === AGE_MODES.mini ? "selected" : ""}>${t("mini")}</option><option value="${AGE_MODES.kids}" ${profile.ageMode === AGE_MODES.kids ? "selected" : ""}>${t("kids")}</option></select></label>
        <button class="primary-button" type="submit">${t("save")}</button>
      </form>
    </section>
  `;
}

function renderHowToScreen() {
  return `<section class="card grid"><h2 class="section-title">${t("howToUse")}</h2>${["tutorialCountdown","tutorialActivity","tutorialLock","tutorialEdit","tutorialMode","tutorialExport","tutorialRepair"].map((key) => `<p>${t(key)}</p>`).join("")}</section>`;
}

function renderHistoryScreen(state) {
  const history = state.data.history;
  return `
    <section class="card grid">
      <h2 class="section-title">${t("simpleHistory")}</h2>
      ${history.length ? history.map((item) => `<article class="history-item"><strong>${escapeHtml(item.name || "")}</strong><span>${new Date(item.completedAt).toLocaleString()}</span><span>${formatTime(item.plannedDurationSeconds)} · ${t(item.completedReason === HISTORY_REASONS.time ? "completedByTime" : "completedEarly")}</span></article>`).join("") : `<p>${t("noHistory")}</p>`}
    </section>
  `;
}

function renderBottomSheet() {
  const items = [
    [APP_SCREENS.home, "home", "🏠"],
    [APP_SCREENS.countdown, "quickCountdown", "⏳"],
    [APP_SCREENS.activities, "activities", "🧸"],
    [APP_SCREENS.profile, "childProfile", "🌈"],
    [APP_SCREENS.howTo, "howToUse", "💡"],
    [APP_SCREENS.settings, "adultSettings", "⚙"],
    [APP_SCREENS.history, "simpleHistory", "⭐"]
  ];
  return `<div class="sheet-backdrop" data-action="close-sheet"></div><nav class="bottom-sheet" aria-label="${t("menu")}"><div class="action-row"><h2 class="section-title">${t("menu")}</h2><button class="ghost-button" type="button" data-action="close-sheet">${t("close")}</button></div><div class="grid">${items.map(([screen, key, icon]) => `<button class="secondary-button" type="button" data-action="nav" data-screen="${screen}">${icon} ${t(key)}</button>`).join("")}</div></nav>`;
}

function renderModal(modal) {
  return `<div class="modal-backdrop" data-action="close-modal"></div><section class="modal" role="dialog" aria-modal="true">${modal.type === "customCountdown" ? renderCustomCountdownModal() : ""}${modal.type === "activityForm" ? renderActivityFormModal(modal.activityId) : ""}${modal.type === "pinSetup" ? renderPinSetupModal(modal.pendingMode) : ""}${modal.type === "pinCheck" ? renderPinCheckModal(modal.section) : ""}</section>`;
}

function renderCustomCountdownModal() {
  const minuteOptions = Array.from({ length: TIMER_LIMITS.maxDurationMinutes + 1 }, (_, index) => index);
  const secondOptions = [0, 15, 30, 45];
  const prefs = getState().data.countdownPreferences;
  return `
    <form class="form-grid" data-submit="custom-countdown">
      <h2 class="section-title">${t("custom")} ${t("quickCountdown").toLowerCase()}</h2>
      <label class="field"><span>${t("minutes")}</span><select name="minutes">${minuteOptions.map((value) => `<option value="${value}">${value}</option>`).join("")}</select></label>
      <label class="field"><span>${t("seconds")}</span><select name="seconds">${secondOptions.map((value) => `<option value="${value}">${value}</option>`).join("")}</select></label>
      <label class="field"><span>${t("countdownLabel")}</span><input name="label" placeholder="${escapeAttribute(t("countdownLabelPlaceholder"))}" value="${escapeAttribute(prefs.lastLabel || "")}" maxlength="${DATA_LIMITS.labelLength}"></label>
      <div class="chip-row">${COUNTDOWN_LABEL_SUGGESTIONS.map((key) => `<button class="chip" type="button" data-action="label-suggestion" data-value="${escapeAttribute(t(key))}">${escapeHtml(t(key))}</button>`).join("")}</div>
      ${renderCountdownOptions(prefs)}
      <div class="action-row"><button class="primary-button" type="submit">${t("start")}</button><button class="ghost-button" type="button" data-action="close-modal">${t("cancel")}</button></div>
    </form>
  `;
}

function activityDurationLimitSeconds(activity) {
  const persistedDuration = Number.isInteger(activity?.durationSeconds)
    ? activity.durationSeconds
    : 0;
  return Math.min(
    DATA_LIMITS.activityDurationSeconds,
    Math.max(DATA_LIMITS.editableActivityDurationSeconds, persistedDuration)
  );
}

function renderActivityFormModal(activityId) {
  const data = getState().data;
  const activity = activityId
    ? data.activities.find((item) => item.id === activityId)
    : { id: "", name: { es: "", en: "" }, durationSeconds: 120, emoji: "⭐", favorite: false, color: "mint", phraseKey: "calmCountdown", finalKey: "timerDone", soundPreference: "default", assetId: "activity-placeholder", type: "custom", isDefault: false };
  const minimumDurationMinutes = 1 / 60;
  const maximumDurationMinutes = activityDurationLimitSeconds(activity) / 60;
  return `
    <form class="form-grid" data-submit="activity" data-id="${escapeAttribute(activity.id)}">
      <h2 class="section-title">${activity.id ? t("editActivity") : t("createActivity")}</h2>
      <label class="field"><span>${t("activityName")} ES</span><input name="nameEs" required value="${escapeAttribute(activity.name.es || "")}" maxlength="${DATA_LIMITS.localizedNameLength}"></label>
      <label class="field"><span>${t("activityName")} EN</span><input name="nameEn" required value="${escapeAttribute(activity.name.en || "")}" maxlength="${DATA_LIMITS.localizedNameLength}"></label>
      <label class="field"><span>${t("duration")}</span><input name="durationMinutes" type="number" min="${minimumDurationMinutes}" max="${maximumDurationMinutes}" step="any" value="${activity.durationSeconds / 60}" data-original-seconds="${activity.durationSeconds}"></label>
      <label class="field"><span>${t("activityIcon")}</span><input name="emoji" maxlength="${DATA_LIMITS.emojiLength}" value="${escapeAttribute(activity.emoji || "⭐")}"></label>
      <label class="field"><span>${t("favorite")}</span><select name="favorite"><option value="true" ${activity.favorite ? "selected" : ""}>${t("done")}</option><option value="false" ${!activity.favorite ? "selected" : ""}>${t("no")}</option></select></label>
      <div class="action-row">
        <button class="primary-button" type="submit">${t("save")}</button>
        ${activity.isDefault ? `<button class="secondary-button" type="button" data-action="restore-one-activity" data-id="${escapeAttribute(activity.id)}">${t("restoreDefault")}</button>` : ""}
        ${activity.id && !activity.isDefault ? `<button class="danger-button" type="button" data-action="delete-activity" data-id="${escapeAttribute(activity.id)}">${t("delete")}</button>` : ""}
        <button class="ghost-button" type="button" data-action="close-modal">${t("cancel")}</button>
      </div>
    </form>
  `;
}

function renderPinSetupModal(pendingMode) {
  return `<form class="form-grid" data-submit="pin-setup" data-pending-mode="${escapeAttribute(pendingMode || "")}"><h2 class="section-title">${t("setupPin")}</h2><label class="field"><span>${t("pin")}</span><input name="pin" type="password" inputmode="numeric" autocomplete="new-password" minlength="${PIN.minLength}" required></label><div class="action-row"><button class="primary-button" type="submit">${t("save")}</button><button class="ghost-button" type="button" data-action="close-modal">${t("cancel")}</button></div></form>`;
}

function renderPinCheckModal(section) {
  return `<form class="form-grid" data-submit="pin-check" data-section="${escapeAttribute(section)}"><h2 class="section-title">${t("protectedArea")}</h2><label class="field"><span>${t("enterPin")}</span><input name="pin" type="password" inputmode="numeric" autocomplete="current-password" required></label><div class="action-row"><button class="primary-button" type="submit">${t("unlock")}</button><button class="ghost-button" type="button" data-action="close-modal">${t("cancel")}</button></div></form>`;
}

function bindEvents(root) {
  if (eventsBound) return;
  eventsBound = true;
  root.addEventListener("click", handleClick);
  root.addEventListener("change", handleChange);
  root.addEventListener("keydown", handleCountdownVisualKeyDown);
  root.addEventListener("submit", handleSubmit);
}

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

function handleClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const presentationRoot = button.closest("#presentation-controls");
  if (presentationRoot && getState().presentationControlsVisible) {
    getPresentationModeController().noteInteraction();
  }
  const state = getState();
  const data = state.data;

  if (["open-activity-form", "restore-activities", "export-data", "trigger-import", "reset-app", "remove-old-storage-key"].includes(action) && actionNeedsProtection(action)) return;
  if (action === "nav") setScreen(button.dataset.screen);
  if (action === "open-sheet") setBottomSheetOpen(true);
  if (action === "close-sheet") setBottomSheetOpen(false);
  if (action === "close-modal") setModal(null);
  if (action === "onboarding-next") setOnboardingStep(state.onboardingStep + 1);
  if (action === "finish-onboarding") {
    data.onboardingCompleted = true;
    if (!persistCurrentData()) return;
    setScreen(APP_SCREENS.home);
  }
  if (action === "start-preset") startCountdown(Number(button.dataset.seconds));
  if (action === "open-custom-countdown") setModal({ type: "customCountdown" });
  if (action === "select-countdown-visual" && selectCountdownVisual(data, button.dataset.visual)) {
    persistCurrentData();
  }
  if (action === "label-suggestion") {
    const input = document.querySelector("input[name='label']");
    if (input) input.value = button.dataset.value;
  }
  if (action === "start-activity") startActivity(button.dataset.id);
  if (action === "toggle-favorite") toggleFavorite(button.dataset.id);
  if (action === "open-activity-form") setModal({ type: "activityForm", activityId: button.dataset.id || null });
  if (action === "restore-one-activity") restoreOneActivity(button.dataset.id);
  if (action === "delete-activity") deleteActivity(button.dataset.id);
  if (action === "restore-activities" && window.confirm(t("resetConfirm"))) {
    restoreOriginalActivities(data);
    persistCurrentData();
  }
  if (action === "pause-timer") pauseTimer();
  if (action === "resume-timer") resumeTimer();
  if (action === "restart-timer") restartTimer();
  if (action === "add-minute") addOneMinute();
  if (action === "complete-timer") completeTimer(HISTORY_REASONS.early);
  if (action === "finish-countdown") completeTimer(HISTORY_REASONS.early);
  if (action === "timer-home") finishAndGoHome();
  if (action === "enter-presentation-mode") enterPresentationMode();
  if (action === "hide-presentation-controls") {
    getPresentationModeController().hideControls();
  }
  if (action === "exit-presentation-mode") exitPresentationMode();
  if (action === "unlock-section") setModal({ type: "pinCheck", section: button.dataset.section });
  if (action === "open-pin-setup") setModal({ type: "pinSetup" });
  if (action === "export-data") exportCurrentData();
  if (action === "export-raw-backup") exportRawBackup();
  if (action === "trigger-import") document.getElementById("importFile")?.click();
  if (action === "repair-app") repairApp();
  if (action === "remove-old-storage-key" && window.confirm(t("removeOldStorageConfirm"))) {
    removeLegacyStorageKey();
    setToast(t("removeOldStorageOk"));
    setData(data);
  }
  if (action === "reset-app" && window.confirm(t("resetConfirm"))) {
    clearProtectedUnlocks();
    acceptExplicitReplacement(resetData());
    setScreen(APP_SCREENS.onboarding);
  }
}

function handleCountdownVisualKeyDown(event) {
  const button = event.target.closest('[data-action="select-countdown-visual"][role="radio"]');
  const group = button?.closest('[role="radiogroup"]');
  if (!button || !group) return;
  const nextVisual = getCountdownVisualNavigation(button.dataset.visual, event.key);
  if (!nextVisual) return;

  event.preventDefault();
  if (!selectCountdownVisual(getState().data, nextVisual)) return;
  if (!persistCurrentData()) return;
  document.querySelector(`[data-action="select-countdown-visual"][data-visual="${nextVisual}"]`)?.focus();
}

function actionNeedsProtection(action) {
  const section = ["open-activity-form", "restore-activities"].includes(action) ? "activities" : "data";
  if (canUseSection(section)) return false;
  setModal({ type: "pinCheck", section });
  return true;
}

function handleChange(event) {
  const target = event.target;
  const data = getState().data;
  if (target.id === "importFile") {
    importFromFile(target.files?.[0]);
    target.value = "";
    return;
  }
  if (!target.dataset.change) return;

  if (target.dataset.change === "language") {
    data.settings.language = target.value;
    activeProfile(data).preferredLanguage = target.value;
    setActiveLanguage(target.value);
  }
  if (target.dataset.change === "setting") {
    data.settings[target.dataset.key] = target.value === "true" ? true : target.value === "false" ? false : target.value;
  }
  if (target.dataset.change === "use-mode") {
    if (target.value === USE_MODES.childCanTouch && !data.settings.pinHash) {
      target.value = USE_MODES.adultControls;
      setModal({ type: "pinSetup", pendingMode: USE_MODES.childCanTouch });
      return;
    }
    data.settings.useMode = target.value;
    clearProtectedUnlocks();
  }
  if (target.dataset.change === "countdown-visual") data.countdownPreferences.defaultVisual = target.value;
  if (target.dataset.change === "journey") data.countdownPreferences.lastUsedJourney = target.value;
  persistCurrentData();
}

function handleSubmit(event) {
  event.preventDefault();
  const form = event.target;
  if (form.dataset.submit === "custom-countdown") submitCustomCountdown(form);
  if (form.dataset.submit === "activity") submitActivity(form);
  if (form.dataset.submit === "profile") submitProfile(form);
  if (form.dataset.submit === "pin-setup") submitPinSetup(form);
  if (form.dataset.submit === "pin-check") submitPinCheck(form);
}

function startCountdown(seconds, label = "") {
  const data = getState().data;
  startTimer({
    type: TIMER_TYPES.countdown,
    name: label || t("quickCountdown"),
    label,
    durationSeconds: seconds,
    journeyId: data.countdownPreferences.lastUsedJourney || DEFAULT_JOURNEY_ID,
    visual: data.countdownPreferences.defaultVisual || COUNTDOWN_VISUALS.journey
  });
}

function submitCustomCountdown(form) {
  const values = new FormData(form);
  const total = Number(values.get("minutes")) * 60 + Number(values.get("seconds"));
  if (total <= 0) {
    setToast(t("durationRequired"));
    return;
  }
  const label = String(values.get("label") || "");
  const data = getState().data;
  if (!isEditableText(
    label,
    DATA_LIMITS.labelLength,
    false,
    data.countdownPreferences.lastLabel
  )) {
    form.reportValidity?.();
    return;
  }
  data.countdownPreferences.lastLabel = label;
  if (!persistCurrentData()) return;
  setModal(null);
  startCountdown(total, data.countdownPreferences.lastLabel);
}

function startActivity(id) {
  const data = getState().data;
  const activity = data.activities.find((item) => item.id === id);
  if (!activity) return;
  startTimer({ type: TIMER_TYPES.activity, activityId: activity.id, name: activityLabel(activity), durationSeconds: activity.durationSeconds });
}

function toggleFavorite(id) {
  const data = getState().data;
  const activity = data.activities.find((item) => item.id === id);
  if (!activity) return;
  activity.favorite = !activity.favorite;
  syncProfileFavorites(data);
  persistCurrentData();
}

function submitActivity(form) {
  const data = getState().data;
  const values = new FormData(form);
  const id = form.dataset.id || `custom-${Date.now()}`;
  const existing = data.activities.find((item) => item.id === id);
  if (!existing && data.activities.length >= DATA_LIMITS.activities) {
    setToast(t("activityLimitReached", { limit: DATA_LIMITS.activities }));
    form.reportValidity?.();
    return;
  }
  const nameEs = String(values.get("nameEs") || "");
  const nameEn = String(values.get("nameEn") || "");
  const emoji = String(values.get("emoji") || "⭐");
  if (
    !isEditableText(nameEs, DATA_LIMITS.localizedNameLength, true, existing?.name.es)
    || !isEditableText(nameEn, DATA_LIMITS.localizedNameLength, true, existing?.name.en)
    || !isEditableText(emoji, DATA_LIMITS.emojiLength, false, existing?.emoji)
  ) {
    form.reportValidity?.();
    return;
  }
  const durationInput = form.elements?.namedItem?.("durationMinutes")
    || form.querySelector?.("[name='durationMinutes']");
  const originalDurationSeconds = Number(durationInput?.dataset?.originalSeconds);
  const durationMinutes = Number(values.get("durationMinutes"));
  const requestedDurationSeconds = existing
    && Number.isInteger(originalDurationSeconds)
    && Math.abs(durationMinutes * 60 - originalDurationSeconds) < Number.EPSILON * 100
      ? originalDurationSeconds
      : Math.round(durationMinutes * 60);
  if (!Number.isFinite(requestedDurationSeconds) || requestedDurationSeconds < 1) {
    form.reportValidity?.();
    return;
  }
  const next = {
    ...(existing || {}),
    id,
    name: { es: nameEs, en: nameEn },
    durationSeconds: Math.min(
      requestedDurationSeconds,
      activityDurationLimitSeconds(existing)
    ),
    emoji,
    favorite: values.get("favorite") === "true",
    color: existing?.color || "mint",
    phraseKey: existing?.phraseKey || "calmCountdown",
    finalKey: existing?.finalKey || "timerDone",
    soundPreference: existing?.soundPreference || "default",
    assetId: existing?.assetId || "activity-placeholder",
    type: existing?.type || "custom",
    isDefault: existing?.isDefault || false
  };
  data.activities = existing ? data.activities.map((item) => item.id === id ? next : item) : [next, ...data.activities];
  syncProfileFavorites(data);
  if (!persistCurrentData()) return;
  setModal(null);
}

function submitProfile(form) {
  const data = getState().data;
  const values = new FormData(form);
  const profile = activeProfile(data);
  const name = String(values.get("name") || "");
  const avatar = String(values.get("avatar") || "🌈");
  if (
    !isEditableText(name, DATA_LIMITS.profileNameLength, false, profile.name)
    || !isEditableText(avatar, DATA_LIMITS.emojiLength, false, profile.avatar)
  ) {
    form.reportValidity?.();
    return;
  }
  profile.name = name || "Peque";
  profile.avatar = avatar;
  profile.ageMode = String(values.get("ageMode"));
  if (!persistCurrentData()) return;
  setScreen(APP_SCREENS.home);
}

async function submitPinSetup(form) {
  const data = getState().data;
  const pin = String(new FormData(form).get("pin") || "");
  if (pin.length < PIN.minLength) {
    setToast(t("pinTooShort"));
    return;
  }
  data.settings.pinHash = await hashPin(pin);
  if (form.dataset.pendingMode) data.settings.useMode = form.dataset.pendingMode;
  if (!persistCurrentData()) return;
  setModal(null);
}

async function submitPinCheck(form) {
  const data = getState().data;
  const pin = String(new FormData(form).get("pin") || "");
  if ((await hashPin(pin)) !== data.settings.pinHash) {
    setToast(t("pinIncorrect"));
    return;
  }
  markProtectedSectionUnlocked(form.dataset.section);
  setModal(null);
}

function restoreOneActivity(id) {
  const data = getState().data;
  const original = ORIGINAL_ACTIVITIES.find((activity) => activity.id === id);
  if (!original) return;
  data.activities = data.activities.map((activity) => activity.id === id ? { ...original, name: { ...original.name } } : activity);
  syncProfileFavorites(data);
  if (!persistCurrentData()) return;
  setModal(null);
}

function deleteActivity(id) {
  const data = getState().data;
  const activity = data.activities.find((item) => item.id === id);
  if (!activity || activity.isDefault) return;
  data.activities = data.activities.filter((item) => item.id !== id);
  syncProfileFavorites(data);
  if (!persistCurrentData()) return;
  setModal(null);
}

function exportCurrentData() {
  if (getState().storageRecovery) {
    exportRawBackup();
    return;
  }
  const payload = exportData(getState().data);
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `toddler-go-export-${new Date().toISOString().slice(0, 10)}.json`,
    "application/json"
  );
  setToast(t("exportOk"));
}

function exportRawBackup() {
  const raw = getStoredRawData();
  if (raw === null) {
    setToast(t("rawBackupUnavailable"));
    return;
  }
  downloadBlob(
    raw,
    `toddler-go-original-${new Date().toISOString().slice(0, 10)}.txt`,
    "text/plain"
  );
  setToast(t("rawBackupOk"));
}

function downloadBlob(contents, filename, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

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

async function repairApp() {
  await clearAppCaches();
  setToast(t("repairOk"));
}

function canUseSection(section) {
  const state = getState();
  return state.data.settings.useMode !== USE_MODES.childCanTouch || state.unlockedProtectedSections.has(section);
}

function syncProfileFavorites(data) {
  const favoriteIds = data.activities.filter((activity) => activity.favorite).map((activity) => activity.id);
  data.profiles = data.profiles.map((profile) => ({ ...profile, favoriteActivities: favoriteIds }));
}

function activeProfile(data) {
  return data.profiles.find((profile) => profile.id === data.activeProfileId) || data.profiles[0];
}

function getFavoriteActivities(data, profile) {
  const ids = new Set(profile.favoriteActivities || data.activities.filter((activity) => activity.favorite).map((activity) => activity.id));
  const favorites = data.activities.filter((activity) => ids.has(activity.id) || activity.favorite);
  return favorites.length ? favorites : data.activities.slice(0, 4);
}

function activityLabel(activity) {
  const language = getActiveLanguage();
  return activity?.name?.[language] || activity?.name?.en || activity?.name?.es || "";
}

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds || 0));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function formatDurationBadge(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds || 0));
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60} min`;
  }
  return formatTime(seconds);
}

async function hashPin(pin) {
  const value = `${PIN.salt}:${pin}`;
  if (crypto.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) - hash) + value.charCodeAt(index);
    hash |= 0;
  }
  return `fallback-${hash}`;
}
