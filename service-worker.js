const PWA_CACHE = {
  appVersion: "1.0.16",
  cacheName: "ready-toddler-go-v1.0.16",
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
    "./assets/illustrations/activities/activity-generic/background.webp",
    "./assets/illustrations/activities/brush-teeth/background.webp",
    "./assets/illustrations/activities/brush-teeth/subject.webp",
    "./assets/illustrations/activities/wash-hands/background.webp",
    "./assets/illustrations/activities/wash-hands/subject.webp",
    "./assets/illustrations/activities/get-dressed/background.webp",
    "./assets/illustrations/activities/get-dressed/subject.webp",
    "./assets/illustrations/activities/clean-toys/background.webp",
    "./assets/illustrations/activities/clean-toys/subject.webp",
    "./assets/illustrations/activities/eat/background.webp",
    "./assets/illustrations/activities/eat/subject.webp",
    "./assets/illustrations/activities/potty/background.webp",
    "./assets/illustrations/activities/potty/subject.webp",
    "./assets/illustrations/activities/calm-down/background.webp",
    "./assets/illustrations/activities/calm-down/subject.webp",
    "./assets/illustrations/activities/leave-home/background.webp",
    "./assets/illustrations/activities/leave-home/subject.webp",
    "./assets/illustrations/journeys/puppy-home.svg",
    "./assets/illustrations/journeys/puppy-home/background.webp",
    "./assets/illustrations/journeys/puppy-home/character.webp",
    "./assets/illustrations/journeys/puppy-home/goal.webp",
    "./assets/illustrations/journeys/puppy-home/gallery.webp",
    "./assets/illustrations/journeys/airplane-airport.svg",
    "./assets/illustrations/journeys/airplane-airport/background.webp",
    "./assets/illustrations/journeys/airplane-airport/character.webp",
    "./assets/illustrations/journeys/airplane-airport/goal.webp",
    "./assets/illustrations/journeys/airplane-airport/gallery.webp",
    "./assets/illustrations/journeys/car-finish.svg",
    "./assets/illustrations/journeys/car-finish/background.webp",
    "./assets/illustrations/journeys/car-finish/character.webp",
    "./assets/illustrations/journeys/car-finish/goal.webp",
    "./assets/illustrations/journeys/car-finish/gallery.webp",
    "./assets/illustrations/journeys/rocket-moon.svg",
    "./assets/illustrations/journeys/rocket-moon/background.webp",
    "./assets/illustrations/journeys/rocket-moon/character.webp",
    "./assets/illustrations/journeys/rocket-moon/goal.webp",
    "./assets/illustrations/journeys/rocket-moon/gallery.webp",
    "./assets/illustrations/journeys/train-station.svg",
    "./assets/illustrations/journeys/train-station/background.webp",
    "./assets/illustrations/journeys/train-station/character.webp",
    "./assets/illustrations/journeys/train-station/goal.webp",
    "./assets/illustrations/journeys/train-station/gallery.webp",
    "./assets/illustrations/journeys/dinosaur-cave.svg",
    "./assets/illustrations/journeys/dinosaur-cave/background.webp",
    "./assets/illustrations/journeys/dinosaur-cave/character.webp",
    "./assets/illustrations/journeys/dinosaur-cave/goal.webp",
    "./assets/illustrations/journeys/dinosaur-cave/gallery.webp",
    "./assets/illustrations/countdowns/traffic-light/background.webp",
    "./assets/illustrations/countdowns/traffic-light/signal.webp",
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
        .catch(() => {
          if (event.request.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        });
    })
  );
});
