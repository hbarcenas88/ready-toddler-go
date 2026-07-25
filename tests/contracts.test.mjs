import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  APP_INFO,
  COUNTDOWN_VISUALS,
  PRESENTATION_MODE,
  SOUND,
  STORAGE
} from "../src/config.js";
import {
  ASSETS,
  getCountdownScene,
  getCountdownSceneAssetList,
  getJourneyAssetList,
  getSoundAssetList,
  getTimerSoundCue
} from "../src/assets.js";
import { getDictionaries } from "../src/i18n.js";
import { getFallbackDurationMs } from "../src/sounds.js";
import { assertJourneySceneContract } from "../src/journeyScene.js";
import { rearmLionStageCue } from "../src/timerEngine.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function readProjectFile(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

function resolveProject(relativePath) {
  return `${projectRoot}${relativePath}`;
}

function sourceFiles() {
  return readdirSync(new URL("../src/", import.meta.url))
    .filter((name) => name.endsWith(".js"))
    .map((name) => readProjectFile(`src/${name}`));
}

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

function wavDurationMs(relativePath) {
  const bytes = readFileSync(new URL(`../${relativePath}`, import.meta.url));
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", relativePath);
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE", relativePath);
  const sampleRate = bytes.readUInt32LE(24);
  const byteRate = bytes.readUInt32LE(28);
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkName = bytes.toString("ascii", offset, offset + 4);
    const chunkSize = bytes.readUInt32LE(offset + 4);
    if (chunkName === "data") return Math.round((chunkSize / byteRate) * 1000);
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  throw new Error(`Missing data chunk: ${relativePath} at ${sampleRate}Hz`);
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

  assert.equal(esKeys.length, 189);
  assert.equal(enKeys.length, 189);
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
    ...getCountdownSceneAssetList(),
    ...Object.values(ASSETS.activities),
    ...getSoundAssetList()
  ];
  const uniqueCached = Array.from(new Set(cachedAssets)).sort();
  const uniqueRegistry = Array.from(new Set(registryAssets)).sort();

  assert.equal(uniqueRegistry.length, 37);
  assert.deepEqual(uniqueCached, uniqueRegistry);
  uniqueRegistry.forEach((asset) => assert.equal(existsSync(`${projectRoot}${asset}`), true, asset));
});

test("airplane uses a local approved boarding-ramp goal asset", () => {
  const rampAsset = "assets/illustrations/journeys/airplane-airport/ramp.webp";
  const scene = ASSETS.journeyScenes["airplane-airport"];
  const serviceWorker = readProjectFile("service-worker.js");
  const cachedRampOccurrences = countOccurrences(serviceWorker, `./${rampAsset}`);

  assert.equal(scene.goal, rampAsset);
  assert.ok(getJourneyAssetList().includes(scene.goal));
  assert.equal(existsSync(resolveProject(scene.goal)), true);
  assert.equal(cachedRampOccurrences, 1);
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

  assert.equal(APP_INFO.version, "1.0.15");
  assert.equal(STORAGE.dataVersion, 2);
  assert.equal(appVersion, "1.0.15");
  assert.equal(cacheName, "ready-toddler-go-v1.0.15");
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

test("countdown scenes and timer sound cues resolve from the central registry", () => {
  assert.equal(COUNTDOWN_VISUALS.lionBreathing, "lionBreathing");
  assert.equal(getCountdownScene(COUNTDOWN_VISUALS.lionBreathing).stages.length, 4);

  assert.equal(
    getTimerSoundCue(
      { type: "countdown", visual: COUNTDOWN_VISUALS.lionBreathing, journeyId: "puppy-home" },
      SOUND.events.complete
    ),
    SOUND.ids.lionComplete
  );
  assert.equal(
    getTimerSoundCue(
      { type: "countdown", visual: COUNTDOWN_VISUALS.journey, journeyId: "airplane-airport" },
      SOUND.events.progress
    ),
    SOUND.ids.airplaneProgress
  );
  assert.equal(
    getTimerSoundCue({ type: "activity", visual: null, journeyId: null }, SOUND.events.complete),
    SOUND.ids.finish
  );
});

test("layered journey scenes define valid arrival anchors", () => {
  ["dinosaur-cave", "airplane-airport"].forEach((sceneId) => {
    assert.doesNotThrow(() => assertJourneySceneContract(ASSETS.journeyScenes[sceneId], sceneId));
  });
});

test("journey completion cues are a friendly five-second sequence while cues stay brief", () => {
  const completionIds = [
    SOUND.ids.defaultComplete,
    SOUND.ids.dinosaurComplete,
    SOUND.ids.airplaneComplete,
    SOUND.ids.lionComplete
  ];
  completionIds.forEach((soundId) => {
    const duration = wavDurationMs(ASSETS.sounds[soundId]);
    assert.ok(duration >= SOUND.durationMs.completionMin, `${soundId} too short`);
    assert.ok(duration <= SOUND.durationMs.completionMax, `${soundId} too long`);
  });

  [SOUND.ids.dinosaurStart, SOUND.ids.airplaneProgress, SOUND.ids.lionStageCalm].forEach((soundId) => {
    assert.ok(wavDurationMs(ASSETS.sounds[soundId]) <= SOUND.durationMs.briefMax, soundId);
  });
});

test("adding time rearms only future lion stages after its visual progress moves back", () => {
  assert.equal(rearmLionStageCue(2, 0.375), 0);
  assert.equal(rearmLionStageCue(2, 0.125), -1);
  assert.equal(rearmLionStageCue(1, 0.625), 1);
});

test("completion fallbacks preserve the five-second audio contract", () => {
  [
    SOUND.ids.defaultComplete,
    SOUND.ids.dinosaurComplete,
    SOUND.ids.airplaneComplete,
    SOUND.ids.lionComplete
  ].forEach((soundId) => {
    const duration = getFallbackDurationMs(soundId);
    assert.ok(duration >= SOUND.durationMs.completionMin, `${soundId} fallback too short`);
    assert.ok(duration <= SOUND.durationMs.completionMax, `${soundId} fallback too long`);
  });
});
