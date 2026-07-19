import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_SCREENS, DATA_LIMITS } from "../src/config.js";
import { setActiveLanguage } from "../src/i18n.js";
import { createDefaultData } from "../src/seedData.js";
import { setData, setModal, setScreen, setStorageRecovery } from "../src/state.js";
import { renderApp } from "../src/ui.js";
import { installMinimalBrowserEnvironment } from "./helpers/browser-env.mjs";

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
