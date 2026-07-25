import { COUNTDOWN_VISUALS, SOUND, TIMER_TYPES } from "./config.js";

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
      fallback: "assets/illustrations/journeys/puppy-home.svg",
      characterSize: "34%",
      startX: "4%",
      endX: "68%",
      bottom: "10%",
      goalRight: "6%",
      goalBottom: "10%",
      celebrationEmoji: "✨"
    },
    "airplane-airport": {
      background: "assets/illustrations/journeys/airplane-airport/background.webp",
      character: "assets/illustrations/journeys/airplane-airport/character.webp",
      goal: "assets/illustrations/journeys/airplane-airport/ramp.webp",
      fallback: "assets/illustrations/journeys/airplane-airport.svg",
      characterSize: "46%",
      startContactX: "43%",
      goalContactX: "82%",
      characterContactOffsetX: "88.15%",
      characterVisualRightOffsetX: "88.15%",
      bottom: "7%",
      goalRight: "3%",
      goalBottom: "5%",
      goalSize: "48%",
      goalContactOffsetX: "21.09%",
      goalVisualLeftOffsetX: "21.09%",
      celebrationEmoji: "✨"
    },
    "car-finish": {
      fallback: "assets/illustrations/journeys/car-finish.svg",
      characterSize: "36%",
      startX: "4%",
      endX: "66%",
      bottom: "10%",
      goalRight: "5%",
      goalBottom: "10%",
      celebrationEmoji: "✨"
    },
    "rocket-moon": {
      fallback: "assets/illustrations/journeys/rocket-moon.svg",
      characterSize: "34%",
      startX: "5%",
      endX: "66%",
      bottom: "12%",
      goalRight: "6%",
      goalBottom: "18%",
      celebrationEmoji: "✨"
    },
    "train-station": {
      fallback: "assets/illustrations/journeys/train-station.svg",
      characterSize: "36%",
      startX: "4%",
      endX: "66%",
      bottom: "8%",
      goalRight: "6%",
      goalBottom: "10%",
      celebrationEmoji: "✨"
    },
    "dinosaur-cave": {
      background: "assets/illustrations/journeys/dinosaur-cave/background.webp",
      character: "assets/illustrations/journeys/dinosaur-cave/character.webp",
      goal: "assets/illustrations/journeys/dinosaur-cave/goal.webp",
      fallback: "assets/illustrations/journeys/dinosaur-cave.svg",
      characterSize: "45%",
      startContactX: "46%",
      goalContactX: "82%",
      characterContactOffsetX: "97.66%",
      characterVisualRightOffsetX: "97.66%",
      bottom: "9%",
      goalRight: "5%",
      goalBottom: "9%",
      goalSize: "42%",
      goalContactOffsetX: "2.03%",
      goalVisualLeftOffsetX: "2.03%",
      celebrationEmoji: "✨"
    }
  },
  countdownScenes: {
    [COUNTDOWN_VISUALS.lionBreathing]: {
      background: "assets/illustrations/countdowns/lion-breathing/background.webp",
      stages: [
        "assets/illustrations/countdowns/lion-breathing/angry.webp",
        "assets/illustrations/countdowns/lion-breathing/regulating.webp",
        "assets/illustrations/countdowns/lion-breathing/calm.webp",
        "assets/illustrations/countdowns/lion-breathing/happy.webp"
      ],
      characterSize: "52%",
      bottom: "7%"
    }
  },
  activities: {
    "activity-placeholder": "assets/illustrations/activities/activity-placeholder.svg"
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
    lionStart: "assets/sounds/journeys/lion/start.wav",
    lionStageRegulating: "assets/sounds/journeys/lion/stage-regulating.wav",
    lionStageCalm: "assets/sounds/journeys/lion/stage-calm.wav",
    lionStageHappy: "assets/sounds/journeys/lion/stage-happy.wav",
    lionComplete: "assets/sounds/journeys/lion/complete.wav"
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
    },
    [COUNTDOWN_VISUALS.lionBreathing]: {
      [SOUND.events.start]: SOUND.ids.lionStart,
      [SOUND.events.stage]: [SOUND.ids.lionStageRegulating, SOUND.ids.lionStageCalm, SOUND.ids.lionStageHappy],
      [SOUND.events.complete]: SOUND.ids.lionComplete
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
      [scene.background, ...(scene.stages || [])].filter(Boolean)
    )
  ));
}

export function getJourneyAssetList() {
  return Array.from(new Set(
    Object.values(ASSETS.journeyScenes).flatMap((scene) =>
      [scene.background, scene.character, scene.goal, scene.fallback].filter(Boolean)
    )
  ));
}

export function getActivityAsset(activityId) {
  return ASSETS.activities[activityId] || ASSETS.activities["activity-placeholder"];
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
  if (timer?.visual === COUNTDOWN_VISUALS.lionBreathing) {
    return ASSETS.soundProfiles[COUNTDOWN_VISUALS.lionBreathing];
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
