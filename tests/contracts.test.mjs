import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { APP_INFO, PRESENTATION_MODE, STORAGE } from "../src/config.js";
import {
  ASSETS,
  getJourneyAssetList,
  getSoundAssetList
} from "../src/assets.js";
import { getDictionaries } from "../src/i18n.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function readProjectFile(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

function sourceFiles() {
  return readdirSync(new URL("../src/", import.meta.url))
    .filter((name) => name.endsWith(".js"))
    .map((name) => readProjectFile(`src/${name}`));
}

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

test("storage namespace and timer ownership stay scoped", () => {
  assert.equal(STORAGE.appStoragePrefix, "rtg:");
  assert.equal(STORAGE.key, "rtg:app:v1");

  const allSource = [...sourceFiles(), readProjectFile("service-worker.js")].join("\n");
  assert.equal(countOccurrences(allSource, "localStorage.clear("), 0);
  assert.equal(countOccurrences(allSource, "sessionStorage.clear("), 0);
  assert.equal(countOccurrences(allSource, "setInterval("), 1);
  assert.equal(PRESENTATION_MODE.holdMs, 1250);
  assert.equal(PRESENTATION_MODE.autoHideMs, 8000);
});

test("Spanish and English dictionaries keep exact key parity", () => {
  const dictionaries = getDictionaries();
  const esKeys = Object.keys(dictionaries.es).sort();
  const enKeys = Object.keys(dictionaries.en).sort();

  assert.equal(esKeys.length, 179);
  assert.equal(enKeys.length, 179);
  assert.deepEqual(esKeys, enKeys);
});

test("legacy screenLocked exists only inside the v1 migration", () => {
  const migrationSource = readProjectFile("src/dataMigrations.js");
  const runtimeSource = readdirSync(new URL("../src/", import.meta.url))
    .filter((name) => name.endsWith(".js") && name !== "dataMigrations.js")
    .map((name) => readProjectFile("src/" + name))
    .join("\n");

  assert.equal(countOccurrences(runtimeSource, "screenLocked"), 0);
  assert.match(migrationSource, /screenLocked/);
});

test("runtime asset registry matches the service worker cache", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  const cachedAssets = Array.from(serviceWorker.matchAll(/"\.\/(assets\/[^"']+)"/g), (match) => match[1]);
  const registryAssets = [
    ...Object.values(ASSETS.icons),
    ...getJourneyAssetList(),
    ...Object.values(ASSETS.activities),
    ...getSoundAssetList()
  ];
  const uniqueCached = Array.from(new Set(cachedAssets)).sort();
  const uniqueRegistry = Array.from(new Set(registryAssets)).sort();

  assert.equal(uniqueRegistry.length, 17);
  assert.deepEqual(uniqueCached, uniqueRegistry);
  uniqueRegistry.forEach((asset) => assert.equal(existsSync(`${projectRoot}${asset}`), true, asset));
});

test("every application module is available in the offline shell", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  const cachedModules = Array.from(
    serviceWorker.matchAll(/"\.\/(src\/[^"']+\.js)"/g),
    (match) => match[1]
  ).sort();
  const sourceModules = readdirSync(new URL("../src/", import.meta.url))
    .filter((name) => name.endsWith(".js"))
    .map((name) => `src/${name}`)
    .sort();

  assert.deepEqual(cachedModules, sourceModules);
});

test("app and service worker versions remain coordinated", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  const appVersion = serviceWorker.match(/appVersion:\s*"([^"]+)"/)?.[1];
  const cacheName = serviceWorker.match(/cacheName:\s*"([^"]+)"/)?.[1];

  assert.equal(APP_INFO.version, "1.0.12");
  assert.equal(STORAGE.dataVersion, 2);
  assert.equal(appVersion, "1.0.12");
  assert.equal(cacheName, "ready-toddler-go-v1.0.12");
  assert.equal(appVersion, APP_INFO.version);
  assert.equal(cacheName, `ready-toddler-go-v${APP_INFO.version}`);
});

test("service worker precaches one complete fresh shell before activation", () => {
  const serviceWorker = readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");

  assert.match(serviceWorker, /cache\.addAll\(/);
  assert.match(serviceWorker, /cache:\s*["']reload["']/);
  assert.doesNotMatch(serviceWorker, /cache\.add\([^)]*\)\.catch/);
});

test("seed data consumes the centralized storage data version", () => {
  const seedSource = readProjectFile("src/seedData.js");

  assert.match(seedSource, /\bSTORAGE\b/);
  assert.match(seedSource, /dataVersion:\s*STORAGE\.dataVersion/);
  assert.doesNotMatch(seedSource, /dataVersion:\s*1\b/);
});
