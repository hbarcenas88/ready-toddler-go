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
  ACTIVITY_VISUAL_FAMILIES,
  ASSETS,
  getActivityScene,
  getActivitySceneAssetList,
  getCountdownScene,
  getCountdownSceneAssetList,
  getJourneyAssetList,
  getSoundAssetList,
  getTimerSoundCue
} from "../src/assets.js";
import { JOURNEYS, ORIGINAL_ACTIVITIES } from "../src/seedData.js";
import { getDictionaries } from "../src/i18n.js";
import { getFallbackDurationMs } from "../src/sounds.js";
import { assertJourneySceneContract } from "../src/journeyScene.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function readProjectFile(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

function resolveProject(relativePath) {
  return `${projectRoot}${relativePath}`;
}

test("storybook activity jobs cover every production scene and reject the known bad vapor export", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));
  const ids = new Set(jobs.filter((job) => job.collection === "activities").map((job) => job.sceneId));

  for (const id of ["activity-generic", "brush-teeth", "wash-hands", "get-dressed", "clean-toys", "eat", "potty", "calm-down", "leave-home"]) {
    assert.ok(ids.has(id), `missing activity asset job: ${id}`);
  }
  assert.equal(jobs.some((job) => /environmental_1\/screen\.png$/i.test(job.source)), false);
});

test("storybook journey jobs provide every local layered role", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));

  for (const journey of JOURNEYS) {
    const roles = new Set(
      jobs
        .filter((job) => job.collection === "journeys" && job.sceneId === journey.id)
        .map((job) => job.role)
    );
    assert.deepEqual(roles, new Set(["background", "character", "goal", "gallery"]), journey.id);
  }
});

test("car and train destinations use the two approved clean storybook exports", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));
  const carGoal = jobs.find((job) => job.id === "car-finish-goal");
  const trainGoal = jobs.find((job) => job.id === "train-station-goal");

  assert.equal(
    carGoal.source,
    "stitch_ready_toddler_go_storybook/premium_children_s_storybook_illustration_in_gouache_style_a_small_and_charming/screen.png"
  );
  assert.equal(
    trainGoal.source,
    "stitch_ready_toddler_go_storybook/premium_children_s_storybook_illustration_in_gouache_style_a_small_and_cozy/screen.png"
  );
  assert.doesNotMatch(trainGoal.source, /ready_toddler_go_tren_llega_a_la_estaci_n_temporizador/);
});

test("rocket cutout jobs require real transparent pixels after conversion", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));
  const rocketCutouts = jobs.filter(
    (job) => job.collection === "journeys" && job.sceneId === "rocket-moon" && job.mode === "cutout"
  );

  assert.ok(rocketCutouts.length > 0);
  rocketCutouts.forEach((job) => assert.equal(job.requireTransparentPixels, true, job.id));
});

test("every built-in activity points to a layered local storybook scene", () => {
  for (const activity of ORIGINAL_ACTIVITIES) {
    const scene = getActivityScene(activity.assetId);
    assert.equal(activity.assetId, activity.id);
    assert.match(scene.background, /^assets\/illustrations\/activities\//);
    assert.match(scene.subject, /^assets\/illustrations\/activities\//);
  }
});

test("every journey has local background, character, destination, gallery art, and visual contact anchors", () => {
  for (const journey of JOURNEYS) {
    const scene = ASSETS.journeyScenes[journey.id];
    for (const key of ["background", "character", "goal", "gallery"]) {
      assert.match(scene[key], /^assets\/illustrations\/journeys\//, `${journey.id} ${key}`);
    }
    for (const key of ["startContactX", "goalContactX", "characterContactOffsetX", "goalContactOffsetX", "characterVisualRightOffsetX", "goalVisualLeftOffsetX"]) {
      assert.ok(Number.parseFloat(scene[key]) >= 0, `${journey.id} ${key}`);
    }
  }
});

test("the generic activity scene stays a legacy-only illustrated fallback", () => {
  const genericScene = getActivityScene("activity-generic");

  assert.equal(genericScene.legacyFallback, true);
  assert.equal(genericScene.subject, null);
  assert.equal(
    ACTIVITY_VISUAL_FAMILIES.some((family) => family.id === "activity-generic"),
    false
  );
});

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

  assert.deepEqual(esKeys, enKeys);
  assert.equal(esKeys.length, enKeys.length);
  for (const family of ACTIVITY_VISUAL_FAMILIES) {
    assert.ok(esKeys.includes(family.labelKey), `Spanish label missing for ${family.id}`);
    assert.ok(enKeys.includes(family.labelKey), `English label missing for ${family.id}`);
  }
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

test("runtime Countdown registry contains local assets while cache changes remain deferred", () => {
  const registryAssets = [
    ...Object.values(ASSETS.icons),
    ...getJourneyAssetList(),
    ...getCountdownSceneAssetList(),
    ...Object.values(ASSETS.activities),
    ...getSoundAssetList()
  ];
  const uniqueRegistry = Array.from(new Set(registryAssets)).sort();

  uniqueRegistry.forEach((asset) => assert.equal(existsSync(`${projectRoot}${asset}`), true, asset));
});

test("airplane uses a local approved boarding-ramp goal asset", () => {
  const rampAsset = "assets/illustrations/journeys/airplane-airport/goal.webp";
  const scene = ASSETS.journeyScenes["airplane-airport"];

  assert.equal(scene.goal, rampAsset);
  assert.equal(existsSync(resolveProject(scene.goal)), true);
});

test("airplane renders the job-produced ramp asset whose measured anchors it validates", () => {
  const jobs = JSON.parse(readProjectFile("tools/storybook-asset-jobs.json"));
  const scene = ASSETS.journeyScenes["airplane-airport"];
  const goalJob = jobs.find(
    (job) => job.collection === "journeys" && job.sceneId === "airplane-airport" && job.role === "goal"
  );

  assert.equal(scene.goal, goalJob.output);
  assert.doesNotThrow(() => assertJourneySceneContract(scene, "airplane-airport"));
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

  assert.equal(APP_INFO.version, "1.0.16");
  assert.equal(STORAGE.dataVersion, 2);
  assert.equal(appVersion, "1.0.16");
  assert.equal(cacheName, "ready-toddler-go-v1.0.16");
  assert.equal(appVersion, APP_INFO.version);
  assert.equal(cacheName, `ready-toddler-go-v${APP_INFO.version}`);
});

test("service worker precache mirrors the active scene registries without retired art", () => {
  const serviceWorker = readProjectFile("service-worker.js");
  const precacheRoutes = Array.from(
    serviceWorker.matchAll(/^\s+"\.\/([^"]+)",?$/gm),
    (match) => match[1]
  );
  const requiredRoutes = [
    ...getActivitySceneAssetList(),
    ...getJourneyAssetList(),
    ...getCountdownSceneAssetList(),
    ...getSoundAssetList()
  ];

  requiredRoutes.forEach((route) => {
    assert.equal(
      precacheRoutes.filter((cachedRoute) => cachedRoute === route).length,
      1,
      `expected one active precache route for ${route}`
    );
  });

  [
    "assets/illustrations/countdowns/lion-breathing/background.webp",
    "assets/illustrations/activities/activity-placeholder.svg",
    "assets/illustrations/journeys/airplane-airport/ramp.webp"
  ].forEach((route) => {
    assert.equal(
      precacheRoutes.includes(route),
      false,
      `retired art must not be precached: ${route}`
    );
  });
});

test("every Journey runtime gallery is included in the Journey precache registry", () => {
  const journeyPrecache = getJourneyAssetList();

  Object.entries(ASSETS.journeyScenes).forEach(([journeyId, scene]) => {
    assert.ok(scene.gallery, `${journeyId} must declare its runtime gallery`);
    assert.equal(
      journeyPrecache.filter((route) => route === scene.gallery).length,
      1,
      `${journeyId} gallery must be precached exactly once`
    );
  });
});

test("service worker only falls back to the app shell for navigation requests", () => {
  const serviceWorker = readProjectFile("service-worker.js");

  assert.match(
    serviceWorker,
    /catch\(\(\) => \{\s*if \(event\.request\.mode === "navigate"\) return caches\.match\("\.\/index\.html"\);/s
  );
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
  assert.deepEqual(Object.values(COUNTDOWN_VISUALS), ["journey", "trafficLight"]);
  assert.equal(getCountdownScene(COUNTDOWN_VISUALS.trafficLight).background, "assets/illustrations/countdowns/traffic-light/background.webp");

  assert.equal(
    getTimerSoundCue(
      { type: "countdown", visual: COUNTDOWN_VISUALS.trafficLight, journeyId: "puppy-home" },
      SOUND.events.complete
    ),
    SOUND.ids.defaultComplete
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
  Object.keys(ASSETS.journeyScenes).forEach((sceneId) => {
    assert.doesNotThrow(() => assertJourneySceneContract(ASSETS.journeyScenes[sceneId], sceneId));
  });
});

test("journey completion cues have room for four gentle calls while openings stay brief", () => {
  const completionIds = [
    SOUND.ids.defaultComplete,
    SOUND.ids.dinosaurComplete,
    SOUND.ids.airplaneComplete
  ];
  completionIds.forEach((soundId) => {
    const duration = wavDurationMs(ASSETS.sounds[soundId]);
    assert.ok(duration >= SOUND.durationMs.completionMin, `${soundId} too short`);
    assert.ok(duration <= SOUND.durationMs.completionMax, `${soundId} too long`);
  });

  [SOUND.ids.dinosaurStart, SOUND.ids.airplaneStart, SOUND.ids.airplaneProgress].forEach((soundId) => {
    assert.ok(wavDurationMs(ASSETS.sounds[soundId]) <= SOUND.durationMs.briefMax, soundId);
  });
});

test("Journey audio composition specifies four gentle completion calls and two clear opening calls", () => {
  const generator = readProjectFile("tools/generate-journey-audio.mjs");
  const completionIds = [
    SOUND.ids.defaultComplete,
    SOUND.ids.dinosaurComplete,
    SOUND.ids.airplaneComplete
  ];

  assert.ok(SOUND.audioPlan, "audio plan is declared centrally");
  assert.equal(SOUND.audioPlan.completion.calls, 4);
  assert.equal(SOUND.audioPlan.completion.durationMs, 6700);
  assert.equal(SOUND.audioPlan.dinosaurStart.calls, 2);
  assert.equal(SOUND.audioPlan.airplaneStart.calls, 2);
  assert.match(generator, /function addCompletionSequence\(/);
  assert.match(generator, /index < SOUND\.audioPlan\.completion\.calls/);
  assert.match(generator, /write\("assets\/sounds\/timers\/complete-friendly\.wav", SOUND\.audioPlan\.completion\.durationMs/);
  assert.match(generator, /write\("assets\/sounds\/journeys\/dinosaur\/complete\.wav", SOUND\.audioPlan\.completion\.durationMs/);
  assert.match(generator, /write\("assets\/sounds\/journeys\/airplane\/complete\.wav", SOUND\.audioPlan\.completion\.durationMs/);

  completionIds.forEach((soundId) => {
    const duration = wavDurationMs(ASSETS.sounds[soundId]);
    assert.ok(duration >= SOUND.durationMs.completionMin, `${soundId} too short`);
    assert.ok(duration <= SOUND.durationMs.completionMax, `${soundId} too long`);
  });
});

test("completion fallbacks preserve the four-call audio contract", () => {
  [
    SOUND.ids.defaultComplete,
    SOUND.ids.dinosaurComplete,
    SOUND.ids.airplaneComplete
  ].forEach((soundId) => {
    const duration = getFallbackDurationMs(soundId);
    assert.ok(duration >= SOUND.durationMs.completionMin, `${soundId} fallback too short`);
    assert.ok(duration <= SOUND.durationMs.completionMax, `${soundId} fallback too long`);
  });
});
