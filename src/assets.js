import { COUNTDOWN_VISUALS, SOUND, TIMER_TYPES } from "./config.js";

export const ACTIVITY_VISUAL_FAMILIES = Object.freeze([
  { id: "brush-teeth", labelKey: "activityVisualBrushTeeth" },
  { id: "wash-hands", labelKey: "activityVisualWashHands" },
  { id: "get-dressed", labelKey: "activityVisualGetDressed" },
  { id: "clean-toys", labelKey: "activityVisualCleanToys" },
  { id: "eat", labelKey: "activityVisualEat" },
  { id: "potty", labelKey: "activityVisualPotty" },
  { id: "calm-down", labelKey: "activityVisualCalmDown" },
  { id: "leave-home", labelKey: "activityVisualLeaveHome" }
]);

const ACTIVITY_VISUAL_FAMILY_IDS = new Set(
  ACTIVITY_VISUAL_FAMILIES.map((family) => family.id)
);

export const ASSETS = {
  icons: {
    app: "assets/icons/icon.svg",
    maskable: "assets/icons/icon-maskable.svg"
  },
  journeys: {
    "puppy-home": "assets/illustrations/journeys/puppy-home.svg",
    "airplane-airport": "assets/illustrations/journeys/airplane-airport.svg",
    "car-finish": "assets/illustrations/journeys/car-finish.svg",
    "rocket-moon": "assets/illustrations/journeys/rocket-moon.svg",
    "train-station": "assets/illustrations/journeys/train-station.svg",
    "dinosaur-cave": "assets/illustrations/journeys/dinosaur-cave.svg"
  },
  journeyScenes: {
    "puppy-home": {
      background: "assets/illustrations/journeys/puppy-home/background.webp",
      character: "assets/illustrations/journeys/puppy-home/character.webp",
      goal: "assets/illustrations/journeys/puppy-home/goal.webp",
      gallery: "assets/illustrations/journeys/puppy-home/gallery.webp",
      fallback: "assets/illustrations/journeys/puppy-home.svg",
      precache: true,
      characterSize: "34%",
      startContactX: "31%",
      goalContactX: "64%",
      characterContactOffsetX: "90.43%",
      goalContactOffsetX: "6.05%",
      characterVisualLeftOffsetX: "9.38%",
      characterVisualRightOffsetX: "90.43%",
      goalVisualLeftOffsetX: "6.05%",
      goalVisualRightOffsetX: "91.8%",
      bottom: "10%",
      goalRight: "6%",
      goalBottom: "10%",
      goalSize: "38%",
      celebrationEmoji: "✨"
    },
    "airplane-airport": {
      background: "assets/illustrations/journeys/airplane-airport/background.webp",
      character: "assets/illustrations/journeys/airplane-airport/character.webp",
      goal: "assets/illustrations/journeys/airplane-airport/goal.webp",
      gallery: "assets/illustrations/journeys/airplane-airport/gallery.webp",
      fallback: "assets/illustrations/journeys/airplane-airport.svg",
      precache: true,
      characterSize: "46%",
      startContactX: "41%",
      goalContactX: "70%",
      characterContactOffsetX: "90.43%",
      characterVisualLeftOffsetX: "8.59%",
      characterVisualRightOffsetX: "90.43%",
      bottom: "7%",
      goalRight: "3%",
      goalBottom: "5%",
      goalSize: "48%",
      goalContactOffsetX: "21.48%",
      goalVisualLeftOffsetX: "21.48%",
      goalVisualRightOffsetX: "77.54%",
      celebrationEmoji: "✨"
    },
    "car-finish": {
      background: "assets/illustrations/journeys/car-finish/background.webp",
      character: "assets/illustrations/journeys/car-finish/character.webp",
      goal: "assets/illustrations/journeys/car-finish/goal.webp",
      gallery: "assets/illustrations/journeys/car-finish/gallery.webp",
      fallback: "assets/illustrations/journeys/car-finish.svg",
      precache: true,
      characterSize: "36%",
      startContactX: "34%",
      goalContactX: "68%",
      characterContactOffsetX: "92.77%",
      goalContactOffsetX: "11.91%",
      characterVisualLeftOffsetX: "7.03%",
      characterVisualRightOffsetX: "92.77%",
      goalVisualLeftOffsetX: "11.91%",
      goalVisualRightOffsetX: "88.28%",
      bottom: "10%",
      goalRight: "5%",
      goalBottom: "10%",
      goalSize: "38%",
      celebrationEmoji: "✨"
    },
    "rocket-moon": {
      background: "assets/illustrations/journeys/rocket-moon/background.webp",
      character: "assets/illustrations/journeys/rocket-moon/character.webp",
      goal: "assets/illustrations/journeys/rocket-moon/goal.webp",
      gallery: "assets/illustrations/journeys/rocket-moon/gallery.webp",
      fallback: "assets/illustrations/journeys/rocket-moon.svg",
      precache: true,
      characterSize: "34%",
      startContactX: "30%",
      goalContactX: "66%",
      characterContactOffsetX: "88.87%",
      goalContactOffsetX: "11.33%",
      characterVisualLeftOffsetX: "9.18%",
      characterVisualRightOffsetX: "88.87%",
      goalVisualLeftOffsetX: "11.33%",
      goalVisualRightOffsetX: "87.89%",
      bottom: "12%",
      goalRight: "6%",
      goalBottom: "18%",
      goalSize: "40%",
      celebrationEmoji: "✨"
    },
    "train-station": {
      background: "assets/illustrations/journeys/train-station/background.webp",
      character: "assets/illustrations/journeys/train-station/character.webp",
      goal: "assets/illustrations/journeys/train-station/goal.webp",
      gallery: "assets/illustrations/journeys/train-station/gallery.webp",
      fallback: "assets/illustrations/journeys/train-station.svg",
      precache: true,
      characterSize: "36%",
      startContactX: "35%",
      goalContactX: "73%",
      characterContactOffsetX: "93.95%",
      goalContactOffsetX: "18.55%",
      characterVisualLeftOffsetX: "5.47%",
      characterVisualRightOffsetX: "93.95%",
      goalVisualLeftOffsetX: "18.55%",
      goalVisualRightOffsetX: "81.84%",
      bottom: "8%",
      goalRight: "6%",
      goalBottom: "10%",
      goalSize: "38%",
      celebrationEmoji: "✨"
    },
    "dinosaur-cave": {
      background: "assets/illustrations/journeys/dinosaur-cave/background.webp",
      character: "assets/illustrations/journeys/dinosaur-cave/character.webp",
      goal: "assets/illustrations/journeys/dinosaur-cave/goal.webp",
      gallery: "assets/illustrations/journeys/dinosaur-cave/gallery.webp",
      fallback: "assets/illustrations/journeys/dinosaur-cave.svg",
      precache: true,
      characterSize: "45%",
      startContactX: "39%",
      goalContactX: "61%",
      characterContactOffsetX: "89.65%",
      characterVisualLeftOffsetX: "10.16%",
      characterVisualRightOffsetX: "89.65%",
      bottom: "9%",
      goalRight: "5%",
      goalBottom: "9%",
      goalSize: "42%",
      goalContactOffsetX: "8.01%",
      goalVisualLeftOffsetX: "8.01%",
      goalVisualRightOffsetX: "92.58%",
      celebrationEmoji: "✨"
    }
  },
  countdownScenes: {
    [COUNTDOWN_VISUALS.trafficLight]: {
      background: "assets/illustrations/countdowns/traffic-light/background.webp",
      signal: "assets/illustrations/countdowns/traffic-light/signal.webp"
    }
  },
  activities: {
    "activity-placeholder": "assets/illustrations/activities/activity-placeholder.svg"
  },
  activityScenes: {
    "activity-generic": {
      id: "activity-generic",
      background: "assets/illustrations/activities/activity-generic/background.webp",
      subject: null,
      legacyFallback: true,
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    "brush-teeth": {
      id: "brush-teeth",
      background: "assets/illustrations/activities/brush-teeth/background.webp",
      subject: "assets/illustrations/activities/brush-teeth/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    "wash-hands": {
      id: "wash-hands",
      background: "assets/illustrations/activities/wash-hands/background.webp",
      subject: "assets/illustrations/activities/wash-hands/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    "get-dressed": {
      id: "get-dressed",
      background: "assets/illustrations/activities/get-dressed/background.webp",
      subject: "assets/illustrations/activities/get-dressed/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    "clean-toys": {
      id: "clean-toys",
      background: "assets/illustrations/activities/clean-toys/background.webp",
      subject: "assets/illustrations/activities/clean-toys/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    eat: {
      id: "eat",
      background: "assets/illustrations/activities/eat/background.webp",
      subject: "assets/illustrations/activities/eat/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    potty: {
      id: "potty",
      background: "assets/illustrations/activities/potty/background.webp",
      subject: "assets/illustrations/activities/potty/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    },
    "calm-down": {
      id: "calm-down",
      background: "assets/illustrations/activities/calm-down/background.webp",
      subject: "assets/illustrations/activities/calm-down/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom",
      ambient: "lion-breathe"
    },
    "leave-home": {
      id: "leave-home",
      background: "assets/illustrations/activities/leave-home/background.webp",
      subject: "assets/illustrations/activities/leave-home/subject.webp",
      subjectSize: "48%",
      subjectLeft: "26%",
      subjectBottom: "10%",
      readingZone: "bottom"
    }
  },
  sounds: {
    start: "assets/sounds/timers/start.wav",
    almostDone: "assets/sounds/timers/almost-done.wav",
    finish: "assets/sounds/timers/finish.wav",
    progressSoft: "assets/sounds/timers/progress-soft.wav",
    completeSoft: "assets/sounds/timers/finish.wav",
    completeNoticeable: "assets/sounds/timers/finish.wav",
    tap: "assets/sounds/ui/tap.wav",
    defaultComplete: "assets/sounds/timers/complete-friendly.wav",
    dinosaurStart: "assets/sounds/journeys/dinosaur/start.wav",
    dinosaurProgress: "assets/sounds/journeys/dinosaur/progress.wav",
    dinosaurComplete: "assets/sounds/journeys/dinosaur/complete.wav",
    airplaneStart: "assets/sounds/journeys/airplane/start.wav",
    airplaneProgress: "assets/sounds/journeys/airplane/progress.wav",
    airplaneComplete: "assets/sounds/journeys/airplane/complete.wav",
  },
  soundProfiles: {
    default: {
      [SOUND.events.start]: SOUND.ids.start,
      [SOUND.events.progress]: SOUND.ids.progressSoft,
      [SOUND.events.stage]: SOUND.ids.almostDone,
      [SOUND.events.complete]: SOUND.ids.defaultComplete
    },
    "dinosaur-cave": {
      [SOUND.events.start]: SOUND.ids.dinosaurStart,
      [SOUND.events.progress]: SOUND.ids.dinosaurProgress,
      [SOUND.events.complete]: SOUND.ids.dinosaurComplete
    },
    "airplane-airport": {
      [SOUND.events.start]: SOUND.ids.airplaneStart,
      [SOUND.events.progress]: SOUND.ids.airplaneProgress,
      [SOUND.events.complete]: SOUND.ids.airplaneComplete
    }
  }
};

export function getJourneyAsset(journeyId) {
  return ASSETS.journeys[journeyId] || ASSETS.journeys["puppy-home"];
}

export function getJourneyScene(journeyId) {
  return ASSETS.journeyScenes[journeyId] || ASSETS.journeyScenes["puppy-home"];
}

export function getJourneySceneAsset(scene, key) {
  if (!scene) return null;
  if (scene[key]) return scene[key];
  if (key === "character" && scene.fallback) return scene.fallback;
  return null;
}

export function getCountdownScene(visual) {
  return ASSETS.countdownScenes[visual] || null;
}

export function getCountdownSceneAssetList() {
  return Array.from(new Set(
    Object.values(ASSETS.countdownScenes).flatMap((scene) =>
      [scene.background, scene.signal].filter(Boolean)
    )
  ));
}

export function getJourneyAssetList() {
  return Array.from(new Set(
    Object.values(ASSETS.journeyScenes).flatMap((scene) =>
      [
        scene.fallback,
        scene.gallery,
        ...(scene.precache ? (scene.precacheAssets || [scene.background, scene.character, scene.goal]) : [])
      ].filter(Boolean)
    )
  ));
}

export function getActivityAsset(activityId) {
  return ASSETS.activities[activityId] || ASSETS.activities["activity-placeholder"];
}

export function getActivityScene(assetId) {
  return ASSETS.activityScenes[assetId] || ASSETS.activityScenes["activity-generic"];
}

export function getActivitySceneAssetList() {
  return Array.from(new Set(
    Object.values(ASSETS.activityScenes).flatMap((scene) =>
      [scene.background, scene.subject].filter(Boolean)
    )
  ));
}

export function normalizeActivityAssetId(activityId, assetId) {
  if (ACTIVITY_VISUAL_FAMILY_IDS.has(activityId)) return activityId;
  if (ACTIVITY_VISUAL_FAMILY_IDS.has(assetId)) return assetId;
  return "activity-generic";
}

export function getSoundAsset(soundId) {
  return ASSETS.sounds[soundId] || null;
}

export function getSoundAssetList() {
  return Array.from(new Set(Object.values(ASSETS.sounds).filter(Boolean)));
}

function getTimerSoundProfile(timer) {
  if (timer?.type !== TIMER_TYPES.countdown) {
    return {
      [SOUND.events.start]: SOUND.ids.start,
      [SOUND.events.complete]: SOUND.ids.finish
    };
  }
  if (timer?.journeyId && ASSETS.soundProfiles[timer.journeyId]) {
    return ASSETS.soundProfiles[timer.journeyId];
  }
  return ASSETS.soundProfiles.default;
}

export function getTimerSoundCue(timer, event, stageIndex = 0) {
  const profile = getTimerSoundProfile(timer);
  const cue = profile[event] ?? ASSETS.soundProfiles.default[event] ?? null;
  if (!Array.isArray(cue)) return cue;
  return cue[Math.max(0, Math.min(cue.length - 1, stageIndex))] || null;
}
