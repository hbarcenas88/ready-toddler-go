import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  APP_SCREENS,
  DATA_LIMITS,
  TIMER_STATUS,
  TIMER_TYPES
} from "../src/config.js";
import { setActiveLanguage } from "../src/i18n.js";
import { getActivityScene } from "../src/assets.js";
import { createDefaultData } from "../src/seedData.js";
import {
  setData,
  setModal,
  setPresentationControlsVisible,
  setScreen,
  setStorageRecovery,
  setTimerRuntime,
  subscribe,
  getState
} from "../src/state.js";
import { enterPresentationMode, exitPresentationMode, startTimer, stopTicker } from "../src/timerEngine.js";
import {
  renderApp,
  renderActivityFormModal,
  renderActivityTimerScene,
  renderCountdownVisualOptions,
  renderJourneyGallery,
  renderJourneyScene,
  renderTrafficLightScene,
  getCountdownVisualNavigation,
  getJourneyGalleryNavigation,
  selectCountdownVisual
} from "../src/ui.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

function activeCountdown(overrides = {}) {
  const startedAt = Date.now();
  return {
    id: "timer-presentation",
    type: TIMER_TYPES.countdown,
    name: "Presentation",
    label: "Presentation",
    activityId: null,
    journeyId: "puppy-home",
    visual: "journey",
    startedAt,
    durationSeconds: 60,
    pausedAt: null,
    totalPausedMs: 0,
    endsAt: startedAt + 60_000,
    status: TIMER_STATUS.running,
    completedReason: null,
    presentationMode: true,
    ...overrides
  };
}

function installRenderRoots() {
  installMinimalBrowserEnvironment();
  const makeRoot = () => ({
    dataset: {},
    innerHTML: "",
    addEventListener() {},
    contains() { return false; },
    querySelector() { return null; }
  });
  const appRoot = makeRoot();
  const presentationRoot = makeRoot();
  globalThis.document = {
    activeElement: null,
    body: { dataset: {} },
    documentElement: { lang: "en" },
    hidden: false,
    addEventListener() {},
    getElementById(id) {
      if (id === "app") return appRoot;
      if (id === "presentation-controls") return presentationRoot;
      return null;
    },
    querySelector() { return null; }
  };
  return { appRoot, presentationRoot };
}

test("Quick Countdown publishes only journeys and traffic light", () => {
  installMinimalBrowserEnvironment();
  globalThis.document = { documentElement: { lang: "en" } };
  setActiveLanguage("es");
  const markup = renderCountdownVisualOptions({ defaultVisual: "journey" });

  for (const visual of ["journey", "trafficLight"]) {
    assert.match(markup, new RegExp(`data-visual="${visual}"`));
  }
  assert.equal((markup.match(/data-action="select-countdown-visual"/g) || []).length, 2);
  assert.equal((markup.match(/role="radio"/g) || []).length, 2);
  assert.doesNotMatch(markup, /lionBreathing|data-visual="circle"/);
  assert.match(markup, /role="radiogroup"/);
  assert.match(markup, /data-visual="journey"[\s\S]*tabindex="0"/);
  assert.equal((markup.match(/tabindex="0"/g) || []).length, 1);
  assert.equal((markup.match(/tabindex="-1"/g) || []).length, 1);
  assert.match(markup, />Viajes</);
  assert.match(markup, /Semáforo/);
  assert.doesNotMatch(markup, /<select[^>]*data-change="countdown-visual"/);
});

test("Quick Countdown uses the approved Spanish visible labels", () => {
  installMinimalBrowserEnvironment();
  globalThis.document = { documentElement: { lang: "es" } };
  setActiveLanguage("es");
  const markup = renderCountdownVisualOptions({ defaultVisual: "journey" });

  assert.match(markup, />Viajes</);
  assert.match(markup, /Sem.foro/);
  assert.doesNotMatch(markup, />Viaje</);
});

test("custom activity form asks for a real visual family and never asks for an emoji", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("es");
  setData(createDefaultData("es"));
  const markup = renderActivityFormModal();

  assert.match(markup, /name="assetId"/);
  assert.match(markup, /activityVisualCalmDown/);
  assert.doesNotMatch(markup, /name="emoji"/);
});

test("calm-down timer keeps one canonical lion while its ambient state follows progress", () => {
  const scene = getActivityScene("calm-down");
  assert.equal(scene.subject, "assets/illustrations/activities/calm-down/subject.webp");

  const early = renderActivityTimerScene({ assetId: "calm-down" }, 0.1);
  const late = renderActivityTimerScene({ assetId: "calm-down" }, 0.9);
  assert.match(early, /calm-down\/subject\.webp/);
  assert.match(late, /calm-down\/subject\.webp/);
  assert.match(early, /--scene-progress:0\.1000/);
  assert.match(late, /--scene-progress:0\.9000/);
});

test("starting an activity timer resets document scroll immediately", () => {
  installMinimalBrowserEnvironment();
  const scrollCalls = [];
  globalThis.window.scrollTo = (...args) => scrollCalls.push(args);
  const data = createDefaultData("en");
  data.settings.soundEnabled = false;
  data.settings.vibrationEnabled = false;
  data.settings.keepScreenAwake = false;
  setData(data);
  setScreen(APP_SCREENS.activities);

  try {
    startTimer({
      type: TIMER_TYPES.activity,
      activityId: "calm-down",
      name: "Calm down",
      durationSeconds: 60
    });

    assert.deepEqual(scrollCalls, [[0, 0]]);
    assert.equal(getState().screen, APP_SCREENS.timer);
  } finally {
    stopTicker();
  }
});

test("activity timers do not render a progress-ring emoji fallback", () => {
  const markup = renderActivityTimerScene({ assetId: "wash-hands" }, 0.5);
  assert.doesNotMatch(markup, /progress-ring|activity-emoji|activity-placeholder/);
});

test("legacy generic activity timer renders its background without a null subject source", () => {
  const markup = renderActivityTimerScene({ assetId: "activity-generic" }, 0.5);
  assert.match(markup, /activity-generic\/background\.webp/);
  assert.doesNotMatch(markup, /src="null"/);
});

test("activity scene thumbnails have isolated layered CSS instead of unpositioned images", () => {
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");
  const uiSource = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");

  assert.match(screensCss, /\.activity-scene-thumbnail\s*\{[^}]*position:\s*relative;[^}]*overflow:\s*hidden;[^}]*isolation:\s*isolate;/s);
  assert.match(screensCss, /\.activity-scene-background\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;[^}]*object-fit:\s*cover;/s);
  assert.match(screensCss, /\.activity-scene-subject\s*\{[^}]*position:\s*absolute;[^}]*width:\s*var\(--activity-subject-size\);/s);
  assert.doesNotMatch(uiSource, /function renderActivityCard\(/);
  assert.doesNotMatch(uiSource, /activity\.emoji/);
});

test("activity and timer surfaces declare a continuous scene canvas instead of an emoji card", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "es" },
    getElementById: (id) => id === "app" ? root : null
  };
  setActiveLanguage("es");
  const data = createDefaultData("es");
  data.onboardingCompleted = true;
  setData(data);
  setScreen(APP_SCREENS.activities);
  renderApp();

  assert.match(root.innerHTML, /class="storybook-screen/);
  assert.match(root.innerHTML, /class="activity-scene-thumbnail/);
  assert.doesNotMatch(root.innerHTML, /class="activity-emoji/);
  assert.doesNotMatch(root.innerHTML, /activity-placeholder\.svg/);
  assert.match(root.innerHTML, /class="edit-chip"[^>]*aria-label="Editar"/);
});

test("modals use the complete Storybook scene frame", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "en" },
    getElementById: (id) => id === "app" ? root : null
  };
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  setActiveLanguage("en");
  setData(data);
  setScreen(APP_SCREENS.home);
  setModal({ type: "customCountdown" });
  renderApp();

  assert.match(root.innerHTML, /class="modal storybook-screen"/);
  assert.match(root.innerHTML, /class="modal storybook-screen"[\s\S]*class="scene-canvas"/);
  assert.match(root.innerHTML, /class="scene-canvas"[\s\S]*class="scene-reading-zone" data-reading-zone="modal"/);
  assert.match(root.innerHTML, /class="modal storybook-screen"[\s\S]*class="scene-controls"/);
  setModal(null);
});

test("global surfaces read as integrated Storybook zones", () => {
  const componentsCss = readFileSync(new URL("../styles/components.css", import.meta.url), "utf8");
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(componentsCss, /\.card\s*\{[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/s);
  assert.match(screensCss, /\.settings-section\s*\{[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/s);
});

test("timer reading zones override the canvas minimum so mobile controls remain reachable", () => {
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(
    screensCss,
    /\.timer-journey-shell\s*>\s*\.timer-journey-reading\s*,\s*\.timer-scene-shell\s*>\s*\.timer-journey-reading\s*\{[^}]*min-block-size:\s*0;/s
  );
});

test("activity timers keep the artwork and reading area on one continuous canvas", () => {
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(
    screensCss,
    /\.timer-scene-shell\s*\{[^}]*padding:\s*0;[^}]*overflow:\s*hidden;[^}]*background:\s*linear-gradient/s
  );
  assert.match(
    screensCss,
    /\.timer-scene-shell\s+\.timer-journey-reading\s*\{[^}]*background:\s*linear-gradient\(180deg,\s*transparent,/s
  );
  assert.doesNotMatch(
    screensCss,
    /\.activity-timer-scene\s*\{[^}]*\b(?:margin|border-radius)\s*:/s
  );
});

test("activity choices are open Storybook bands instead of floating cards", () => {
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(screensCss, /\.activity-card\s*\{[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/s);
  assert.match(screensCss, /\.activity-main-button\s*\{[^}]*min-height:\s*var\(--touch-target-min\);[^}]*border-radius:\s*0;[^}]*background:\s*transparent;/s);
});

test("mobile activity edit control stays compact when its label is hidden", () => {
  const screensCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(
    screensCss,
    /@media\s*\(max-width:\s*370px\)\s*\{[\s\S]*?\.edit-chip\s*\{[^}]*flex:\s*0\s+0\s+var\(--touch-target-min\);[^}]*min-width:\s*var\(--touch-target-min\);[^}]*padding:\s*0;[^}]*\}[\s\S]*?\.edit-chip\s+span:last-child\s*\{[^}]*display:\s*none;/s
  );
});

test("countdown visual keyboard navigation wraps and supports Home and End", () => {
  assert.equal(getCountdownVisualNavigation("journey", "ArrowRight"), "trafficLight");
  assert.equal(getCountdownVisualNavigation("journey", "ArrowLeft"), "trafficLight");
  assert.equal(getCountdownVisualNavigation("trafficLight", "Home"), "journey");
  assert.equal(getCountdownVisualNavigation("trafficLight", "End"), "trafficLight");
  assert.equal(getCountdownVisualNavigation("trafficLight", "ArrowDown"), "journey");
  assert.equal(getCountdownVisualNavigation("journey", "Tab"), null);
});

test("countdown visual cards use one readable column at the supported 360px viewport", () => {
  const componentsCss = readFileSync(new URL("../styles/components.css", import.meta.url), "utf8");

  assert.match(
    componentsCss,
    /@media\s*\(max-width:\s*374px\)\s*\{[\s\S]*?\.countdown-visual-options\s*\{[^}]*grid-template-columns:\s*1fr/s
  );
});

test("selecting a countdown visual preserves the selected journey", () => {
  const data = createDefaultData("es");
  data.countdownPreferences.defaultVisual = "journey";
  data.countdownPreferences.lastUsedJourney = "dinosaur-cave";

  selectCountdownVisual(data, "trafficLight");

  assert.equal(data.countdownPreferences.defaultVisual, "trafficLight");
  assert.equal(data.settings.countdownVisual, "trafficLight");
  assert.equal(data.countdownPreferences.lastUsedJourney, "dinosaur-cave");
});

test("journey gallery renders six local previews with a roving selected journey", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("en");
  const markup = renderJourneyGallery({ defaultVisual: "journey", lastUsedJourney: "dinosaur-cave" });

  assert.equal((markup.match(/data-action="select-countdown-journey"/g) || []).length, 6);
  assert.equal((markup.match(/tabindex="0"/g) || []).length, 1);
  assert.match(markup, /aria-checked="true"[\s\S]*data-journey-id="dinosaur-cave"/);
  assert.equal((markup.match(/class="journey-gallery-scene"/g) || []).length, 6);
  for (const journeyId of ["puppy-home", "airplane-airport", "car-finish", "rocket-moon", "train-station", "dinosaur-cave"]) {
    assert.match(markup, new RegExp(`journeys/${journeyId}/background\\.webp`));
    assert.match(markup, new RegExp(`journeys/${journeyId}/goal\\.webp`));
    assert.match(markup, new RegExp(`journeys/${journeyId}/character\\.webp`));
  }
  assert.doesNotMatch(markup, /gallery\.webp|\.svg/);
  assert.doesNotMatch(markup, /<select/);
});

test("journey gallery uses six local illustrated choices and no select control", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("en");
  const markup = renderJourneyGallery({ lastUsedJourney: "airplane-airport" });

  assert.equal((markup.match(/data-action="select-countdown-journey"/g) || []).length, 6);
  assert.match(markup, /journeys\/airplane-airport\/background\.webp/);
  assert.match(markup, /journeys\/airplane-airport\/goal\.webp/);
  assert.match(markup, /journeys\/airplane-airport\/character\.webp/);
  assert.doesNotMatch(markup, /<select[^>]*data-change="journey"/);
});

test("the normal Viajes choice uses the selected local layered world instead of an SVG", () => {
  installMinimalBrowserEnvironment();
  setActiveLanguage("en");
  const markup = renderCountdownVisualOptions({ defaultVisual: "journey" });

  assert.match(markup, /journeys\/puppy-home\/background\.webp/);
  assert.match(markup, /journeys\/puppy-home\/goal\.webp/);
  assert.match(markup, /journeys\/puppy-home\/character\.webp/);
  assert.doesNotMatch(markup, /\.svg/);
});

test("a completed journey keeps its layered world at contact with native arrival details", () => {
  const markup = renderJourneyScene({ journeyId: "dinosaur-cave" }, 1);

  assert.match(markup, /data-arrived="true"/);
  assert.match(markup, /class="journey-arrival-overlay"/);
  assert.doesNotMatch(markup, /journey-celebration[^>]*>[^<]*[✨⭐]/);
  assert.doesNotMatch(markup, /\.svg/);
});

test("arrival light stays behind the destination and character in its narrative safe zone", () => {
  const screenCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(screenCss, /\.journey-arrival-overlay\s*\{[^}]*inset:\s*10%\s+34%\s+40%\s+12%;[^}]*z-index:\s*0;/s);
  assert.match(screenCss, /\.journey-goal\s*\{[^}]*z-index:\s*1;/s);
  assert.match(screenCss, /\.journey-character\s*\{[^}]*z-index:\s*2;/s);
});

test("journey gallery navigation selects the replacement card after a rerender", () => {
  assert.equal(getJourneyGalleryNavigation("puppy-home", "ArrowRight"), "airplane-airport");
  assert.equal(getJourneyGalleryNavigation("dinosaur-cave", "ArrowRight"), "puppy-home");
  assert.equal(getJourneyGalleryNavigation("rocket-moon", "Home"), "puppy-home");
  assert.equal(getJourneyGalleryNavigation("puppy-home", "End"), "dinosaur-cave");
  assert.equal(getJourneyGalleryNavigation("puppy-home", "Tab"), null);
});

test("journey gallery keeps a visible focus indicator for roving keyboard focus", () => {
  const componentsCss = readFileSync(new URL("../styles/components.css", import.meta.url), "utf8");
  assert.match(
    componentsCss,
    /\.journey-gallery-card:focus-visible\s*\{[^}]*outline:\s*3px\s+solid\s+var\(--color-ink\)/s
  );
});

test("traffic light scene uses local illustrated background and signal assets", () => {
  const markup = renderTrafficLightScene(0.5);
  assert.match(markup, /traffic-light\/background\.webp/);
  assert.match(markup, /traffic-light\/signal\.webp/);
  assert.match(markup, /data-signal-state="yellow"/);
  assert.doesNotMatch(markup, /<span class="green/);
});

test("renderApp treats persisted profile and activity values as text", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "en" },
    getElementById: (id) => id === "app" ? root : null
  };
  setActiveLanguage("en");

  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.profiles[0].name = '<img src=x onerror="globalThis.pwned=1">';
  data.activities[0].name.en = '<svg onload="globalThis.pwned=1">';
  data.activities[1].name.en = "<b>boom</b>";
  setData(data);
  setScreen(APP_SCREENS.home);

  renderApp();

  assert.doesNotMatch(root.innerHTML, /<img src=x|<svg onload|<b>boom<\/b>/);
  assert.match(root.innerHTML, /&lt;img src=x/);
  assert.match(root.innerHTML, /&lt;svg onload/);
  assert.match(root.innerHTML, /&lt;b&gt;boom&lt;\/b&gt;/);
});

test("index applies a local-only content security policy", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const policy = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1];

  assert.ok(policy, "Content-Security-Policy meta is required");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /base-uri 'none'/);
  assert.match(policy, /script-src 'self'/);
  assert.match(policy, /style-src 'self' 'unsafe-inline'/);
  assert.match(policy, /worker-src 'self'/);
  assert.doesNotMatch(policy, /https?:/);
});

test("editable profile, countdown, and activity fields render centralized limits", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "en" },
    getElementById: (id) => id === "app" ? root : null
  };
  setActiveLanguage("en");
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  setData(data);

  setScreen(APP_SCREENS.profile);
  renderApp();
  assert.match(
    root.innerHTML,
    new RegExp(`name="name"[^>]*maxlength="${DATA_LIMITS.profileNameLength}"`)
  );

  setModal({ type: "customCountdown" });
  renderApp();
  assert.match(
    root.innerHTML,
    new RegExp(`name="label"[^>]*maxlength="${DATA_LIMITS.labelLength}"`)
  );

  setModal({ type: "activityForm", activityId: data.activities[0].id });
  renderApp();
  assert.match(
    root.innerHTML,
    new RegExp(`name="nameEs"[^>]*maxlength="${DATA_LIMITS.localizedNameLength}"`)
  );
  assert.match(
    root.innerHTML,
    new RegExp(`name="nameEn"[^>]*maxlength="${DATA_LIMITS.localizedNameLength}"`)
  );

  data.activities[0].durationSeconds = 7200;
  setData(data);
  setModal({ type: "activityForm", activityId: data.activities[0].id });
  renderApp();
  assert.match(root.innerHTML, /name="durationMinutes"[^>]*max="120"/);
});

test("activity forms keep arbitrary legacy seconds editable", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "en" },
    getElementById: (id) => id === "app" ? root : null
  };
  setActiveLanguage("en");
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  setData(data);

  for (const durationSeconds of [10, 3601]) {
    data.activities[0].durationSeconds = durationSeconds;
    setModal({ type: "activityForm", activityId: data.activities[0].id });
    renderApp();
    assert.match(root.innerHTML, /name="durationMinutes"[^>]*min="0\.016666666666666666"/);
    assert.match(root.innerHTML, /name="durationMinutes"[^>]*step="any"/);
    assert.match(
      root.innerHTML,
      new RegExp(`name="durationMinutes"[^>]*data-original-seconds="${durationSeconds}"`)
    );
  }
});

test("storage recovery is persistent, localized, and offers a raw backup", () => {
  installMinimalBrowserEnvironment();
  const root = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  globalThis.document = {
    documentElement: { lang: "en" },
    getElementById: (id) => id === "app" ? root : null
  };
  setActiveLanguage("en");
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  setData(data);
  setStorageRecovery({ status: "corrupt", sourceDataVersion: null });
  setScreen(APP_SCREENS.home);

  renderApp();

  assert.match(root.innerHTML, /class="storage-recovery"/);
  assert.match(root.innerHTML, /role="alert"/);
  assert.match(root.innerHTML, /data-action="export-raw-backup"/);
  assert.match(root.innerHTML, /saved data could not be opened/i);
  setStorageRecovery(null);
});

test("protected presentation mode removes adult actions from the timer subtree", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);

  renderApp();

  assert.doesNotMatch(appRoot.innerHTML, /data-action="pause-timer"/);
  assert.doesNotMatch(appRoot.innerHTML, /data-action="add-minute"/);
  assert.match(presentationRoot.innerHTML, /data-action="hold-presentation-controls"/);
  assert.match(presentationRoot.innerHTML, /role="status"/);
  assert.doesNotMatch(appRoot.innerHTML + presentationRoot.innerHTML, /lock-overlay/);
});

test("the adult window exposes existing timer actions and explicit exits", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setData(data);
  setScreen(APP_SCREENS.timer);
  setPresentationControlsVisible(true);

  renderApp();

  assert.doesNotMatch(appRoot.innerHTML, /data-action="pause-timer"/);
  for (const action of [
    "pause-timer",
    "add-minute",
    "restart-timer",
    "finish-countdown",
    "timer-home",
    "hide-presentation-controls",
    "exit-presentation-mode"
  ]) {
    assert.match(presentationRoot.innerHTML, new RegExp('data-action="' + action + '"'));
  }
});

test("runtime ticks do not replace an unchanged presentation island", () => {
  const { presentationRoot } = installRenderRoots();
  let writes = 0;
  let html = "";
  Object.defineProperty(presentationRoot, "innerHTML", {
    get: () => html,
    set(value) {
      writes += 1;
      html = value;
    }
  });
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown();
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);

  renderApp();
  setTimerRuntime({ remainingSeconds: 59, progress: 1 / 60 });
  renderApp();

  assert.equal(writes, 1);
});

test("layered journeys expose contact-layout state before and at arrival", () => {
  const { appRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown({
    journeyId: "airplane-airport",
    presentationMode: false
  });
  setActiveLanguage("en");
  setData(data);
  setScreen(APP_SCREENS.timer);
  setTimerRuntime({ remainingSeconds: 6, progress: 0.9, status: TIMER_STATUS.running });

  renderApp();

  assert.match(appRoot.innerHTML, /journey-stage journey-stage-layered/);
  assert.match(appRoot.innerHTML, /data-arrived="false"/);
  assert.match(appRoot.innerHTML, /--journey-character-left:/);
  assert.match(appRoot.innerHTML, /--journey-goal-left:/);

  data.activeTimer.status = TIMER_STATUS.completed;
  setData(data);
  setTimerRuntime({ remainingSeconds: 0, progress: 1, status: TIMER_STATUS.completed });
  renderApp();

  assert.match(appRoot.innerHTML, /data-arrived="true"/);
});

test("a completed Journey keeps its only return action in the upper reading zone", () => {
  const { appRoot } = installRenderRoots();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown({
    journeyId: "airplane-airport",
    presentationMode: false,
    status: TIMER_STATUS.completed
  });
  setActiveLanguage("en");
  setData(data);
  setScreen(APP_SCREENS.timer);
  setTimerRuntime({ remainingSeconds: 0, progress: 1, status: TIMER_STATUS.completed });

  renderApp();

  const readingStart = appRoot.innerHTML.indexOf('class="scene-reading-zone timer-journey-reading"');
  const controlsStart = appRoot.innerHTML.indexOf('class="scene-controls timer-journey-controls"');
  const readingMarkup = appRoot.innerHTML.slice(readingStart, controlsStart);
  const controlsMarkup = appRoot.innerHTML.match(
    /<div class="scene-controls timer-journey-controls">\s*([\s\S]*?)\s*<\/div>\s*<\/section>/
  )?.[1];
  const assertJourneyCompletionLayout = (reading, controls) => {
    assert.match(reading, /<h2 class="section-title">[^<]+<\/h2>/);
    assert.equal((reading.match(/data-action="timer-home"/g) || []).length, 1);
    assert.equal(controls?.trim(), "");
  };

  assert.match(appRoot.innerHTML, /journey-stage journey-stage-layered/);
  assertJourneyCompletionLayout(readingMarkup, controlsMarkup);
  assert.equal((appRoot.innerHTML.match(/data-action="timer-home"/g) || []).length, 1);
  assert.throws(
    () => assertJourneyCompletionLayout(readingMarkup, '<button data-action="timer-home"></button>'),
    /Expected values to be strictly equal/
  );
});

test("layered journey canvas sizes goals from registry variables, not a global cap", () => {
  const screenCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(screenCss, /left:\s*var\(--journey-character-left/);
  assert.match(screenCss, /left:\s*var\(--journey-goal-left/);
  assert.doesNotMatch(screenCss, /\.journey-goal\s*\{[^}]*transform:\s*translateX\(-50%\)/s);
  assert.match(screenCss, /width:\s*var\(--journey-goal-size/);
  assert.doesNotMatch(screenCss, /width:\s*min\(32%,\s*156px\)/);
});

test("presentation controls expose stable accessible semantics", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const uiSource = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");
  const screenCss = readFileSync(new URL("../styles/screens.css", import.meta.url), "utf8");

  assert.match(html, /id="presentation-controls"/);
  assert.match(uiSource, /role="status"/);
  assert.match(uiSource, /role="region"/);
  assert.match(uiSource, /data-presentation-hold/);
  assert.match(uiSource, /setPointerCapture/);
  assert.doesNotMatch(uiSource, /renderLockOverlay|lock-overlay/);
  assert.doesNotMatch(screenCss, /\.lock-overlay|\.lock-panel/);
});

test("a paused timer enters protected presentation mode immediately", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const pausedAt = Date.now();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown({
    pausedAt,
    status: TIMER_STATUS.paused,
    presentationMode: false
  });
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);
  setTimerRuntime({
    remainingSeconds: 60,
    progress: 0,
    status: TIMER_STATUS.paused
  });
  renderApp();
  const unsubscribe = subscribe(renderApp);

  try {
    assert.equal(enterPresentationMode(), true);
    assert.doesNotMatch(appRoot.innerHTML, /data-action="resume-timer"/);
    assert.match(presentationRoot.innerHTML, /data-action="hold-presentation-controls"/);
  } finally {
    unsubscribe();
  }
});

test("a paused timer exits presentation mode immediately", () => {
  const { appRoot, presentationRoot } = installRenderRoots();
  const pausedAt = Date.now();
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown({
    pausedAt,
    status: TIMER_STATUS.paused
  });
  setActiveLanguage("en");
  setPresentationControlsVisible(true);
  setData(data);
  setScreen(APP_SCREENS.timer);
  setTimerRuntime({
    remainingSeconds: 60,
    progress: 0,
    status: TIMER_STATUS.paused
  });
  renderApp();
  const unsubscribe = subscribe(renderApp);

  try {
    assert.equal(exitPresentationMode(), true);
    assert.match(appRoot.innerHTML, /data-action="resume-timer"/);
    assert.equal(presentationRoot.innerHTML, "");
  } finally {
    unsubscribe();
  }
});

test("entering protected presentation mode moves focus to the shield", async () => {
  installMinimalBrowserEnvironment();
  let shieldFocusCount = 0;
  const appRoot = {
    dataset: {},
    innerHTML: "",
    addEventListener() {}
  };
  const presentationRoot = {
    dataset: {},
    innerHTML: "",
    addEventListener() {},
    contains() { return false; },
    querySelector(selector) {
      if (selector === "[data-presentation-hold]") {
        return { focus() { shieldFocusCount += 1; } };
      }
      return null;
    }
  };
  globalThis.document = {
    activeElement: null,
    body: { dataset: {} },
    documentElement: { lang: "en" },
    hidden: false,
    addEventListener() {},
    getElementById(id) {
      if (id === "app") return appRoot;
      if (id === "presentation-controls") return presentationRoot;
      return null;
    },
    querySelector() { return null; }
  };
  const data = createDefaultData("en");
  data.onboardingCompleted = true;
  data.activeTimer = activeCountdown({ presentationMode: false });
  setActiveLanguage("en");
  setPresentationControlsVisible(false);
  setData(data);
  setScreen(APP_SCREENS.timer);

  renderApp();
  data.activeTimer.presentationMode = true;
  renderApp();
  await Promise.resolve();

  assert.equal(shieldFocusCount, 1);
});
