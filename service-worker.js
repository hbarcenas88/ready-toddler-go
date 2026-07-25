const PWA_CACHE = {
  appVersion: "1.0.15",
  cacheName: "ready-toddler-go-v1.0.15",
  assets: [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./styles/tokens.css",
    "./styles/base.css",
    "./styles/components.css",
    "./styles/screens.css",
    "./src/app.js",
    "./src/config.js",
    "./src/dataSchema.js",
    "./src/dataMigrations.js",
    "./src/html.js",
    "./src/persistence.js",
    "./src/presentationMode.js",
    "./src/state.js",
    "./src/storage.js",
    "./src/seedData.js",
    "./src/startup.js",
    "./src/timerEngine.js",
    "./src/ui.js",
    "./src/i18n.js",
    "./src/journeyScene.js",
    "./src/assets.js",
    "./src/sounds.js",
    "./src/pwa.js",
    "./assets/icons/icon.svg",
    "./assets/icons/icon-maskable.svg",
    "./assets/illustrations/journeys/puppy-home.svg",
    "./assets/illustrations/journeys/airplane-airport.svg",
    "./assets/illustrations/journeys/airplane-airport/background.webp",
    "./assets/illustrations/journeys/airplane-airport/character.webp",
    "./assets/illustrations/journeys/airplane-airport/ramp.webp",
    "./assets/illustrations/journeys/car-finish.svg",
    "./assets/illustrations/journeys/rocket-moon.svg",
    "./assets/illustrations/journeys/train-station.svg",
    "./assets/illustrations/journeys/dinosaur-cave.svg",
    "./assets/illustrations/journeys/dinosaur-cave/background.webp",
    "./assets/illustrations/journeys/dinosaur-cave/character.webp",
    "./assets/illustrations/journeys/dinosaur-cave/goal.webp",
    "./assets/illustrations/countdowns/lion-breathing/background.webp",
    "./assets/illustrations/countdowns/lion-breathing/angry.webp",
    "./assets/illustrations/countdowns/lion-breathing/regulating.webp",
    "./assets/illustrations/countdowns/lion-breathing/calm.webp",
    "./assets/illustrations/countdowns/lion-breathing/happy.webp",
    "./assets/illustrations/activities/activity-placeholder.svg",
    "./assets/sounds/timers/start.wav",
    "./assets/sounds/timers/almost-done.wav",
    "./assets/sounds/timers/finish.wav",
    "./assets/sounds/timers/progress-soft.wav",
    "./assets/sounds/timers/complete-friendly.wav",
    "./assets/sounds/journeys/dinosaur/start.wav",
    "./assets/sounds/journeys/dinosaur/progress.wav",
    "./assets/sounds/journeys/dinosaur/complete.wav",
    "./assets/sounds/journeys/airplane/start.wav",
    "./assets/sounds/journeys/airplane/progress.wav",
    "./assets/sounds/journeys/airplane/complete.wav",
    "./assets/sounds/journeys/lion/start.wav",
    "./assets/sounds/journeys/lion/stage-regulating.wav",
    "./assets/sounds/journeys/lion/stage-calm.wav",
    "./assets/sounds/journeys/lion/stage-happy.wav",
    "./assets/sounds/journeys/lion/complete.wav",
    "./assets/sounds/ui/tap.wav"
  ]
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PWA_CACHE.cacheName).then((cache) =>
      cache.addAll(
        Array.from(
          new Set(PWA_CACHE.assets),
          (asset) => new Request(asset, { cache: "reload" })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("ready-toddler-go-") && key !== PWA_CACHE.cacheName)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          if (response.ok && new URL(event.request.url).origin === self.location.origin) {
            caches.open(PWA_CACHE.cacheName).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
