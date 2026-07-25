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
import { createDefaultData } from "../src/seedData.js";
import {
  setData,
  setModal,
  setPresentationControlsVisible,
  setScreen,
  setStorageRecovery,
  setTimerRuntime,
  subscribe
} from "../src/state.js";
import { enterPresentationMode, exitPresentationMode } from "../src/timerEngine.js";
import {
  renderApp,
  renderCountdownVisualOptions,
  getCountdownVisualNavigation,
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

test("countdown presents four visible visual choices with lion breathing highlighted", () => {
  installMinimalBrowserEnvironment();
  globalThis.document = { documentElement: { lang: "en" } };
  setActiveLanguage("es");
  const markup = renderCountdownVisualOptions({ defaultVisual: "journey" });

  for (const visual of ["journey", "lionBreathing", "trafficLight", "circle"]) {
    assert.match(markup, new RegExp(`data-visual="${visual}"`));
  }
  assert.equal((markup.match(/data-action="select-countdown-visual"/g) || []).length, 4);
  assert.equal((markup.match(/role="radio"/g) || []).length, 4);
  assert.match(markup, /role="radiogroup"/);
  assert.match(markup, /data-visual="journey"[\s\S]*tabindex="0"/);
  assert.equal((markup.match(/tabindex="0"/g) || []).length, 1);
  assert.equal((markup.match(/tabindex="-1"/g) || []).length, 3);
  assert.match(markup, /Calma y respiraci[oó]n/);
  assert.match(markup, /lion-breathing\/happy\.webp/);
  assert.doesNotMatch(markup, /<select[^>]*data-change="countdown-visual"/);
});

test("countdown visual keyboard navigation wraps and supports Home and End", () => {
  assert.equal(getCountdownVisualNavigation("journey", "ArrowRight"), "lionBreathing");
  assert.equal(getCountdownVisualNavigation("journey", "ArrowLeft"), "circle");
  assert.equal(getCountdownVisualNavigation("trafficLight", "Home"), "journey");
  assert.equal(getCountdownVisualNavigation("trafficLight", "End"), "circle");
  assert.equal(getCountdownVisualNavigation("circle", "ArrowDown"), "journey");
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

  selectCountdownVisual(data, "lionBreathing");

  assert.equal(data.countdownPreferences.defaultVisual, "lionBreathing");
  assert.equal(data.settings.countdownVisual, "lionBreathing");
  assert.equal(data.countdownPreferences.lastUsedJourney, "dinosaur-cave");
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
  data.profiles[0].avatar = '<i onclick="globalThis.pwned=1">';
  data.activities[0].name.en = '<svg onload="globalThis.pwned=1">';
  data.activities[0].emoji = "<b>boom</b>";
  setData(data);
  setScreen(APP_SCREENS.home);

  renderApp();

  assert.doesNotMatch(root.innerHTML, /<img src=x|<i onclick|<svg onload|<b>boom<\/b>/);
  assert.match(root.innerHTML, /&lt;img src=x/);
  assert.match(root.innerHTML, /&lt;i onclick/);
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
