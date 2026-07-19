import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_SCREENS } from "../src/config.js";
import { setActiveLanguage } from "../src/i18n.js";
import { createDefaultData } from "../src/seedData.js";
import { setData, setScreen } from "../src/state.js";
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
