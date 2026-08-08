export const APP_INFO = {
  fullName: "Ready, Toddler, Go!",
  shortName: "Toddler Go!",
  version: "1.0.16",
  themeName: "pastelAdventure"
};

export const STORAGE = {
  appStoragePrefix: "rtg:",
  key: "rtg:app:v1",
  legacyKey: "readyToddlerGo.v1",
  dataVersion: 2,
  historyLimit: 50
};

export const TIMER_LIMITS = {
  maxDurationMinutes: 60,
  customSecondsStep: 15,
  addMinuteSeconds: 60,
  tickMs: 250,
  minPersistedTimestampMs: Date.UTC(2020, 0, 1),
  maxFutureStartSkewMs: 5 * 60 * 1000
};

export const PRESENTATION_MODE = Object.freeze({
  holdMs: 1250,
  autoHideMs: 8000
});

const MAX_PERSISTED_TEXT_LENGTH = 65_536;
const MAX_PERSISTED_DURATION_SECONDS = 24 * 60 * 60;
const MAX_PERSISTED_PROFILES = 200;
const MAX_PERSISTED_ACTIVITIES = 1_000;
const MAX_PERSISTED_RELATION_IDS = 1_000;

export const DATA_LIMITS = {
  idLength: 80,
  profileNameLength: 80,
  localizedNameLength: 120,
  labelLength: 160,
  emojiLength: 16,
  persistedTextLength: MAX_PERSISTED_TEXT_LENGTH,
  pinHashLength: 128,
  profiles: 20,
  activities: 100,
  favorites: 100,
  routines: 100,
  persistedProfiles: MAX_PERSISTED_PROFILES,
  persistedActivities: MAX_PERSISTED_ACTIVITIES,
  persistedFavorites: MAX_PERSISTED_RELATION_IDS,
  persistedRoutines: MAX_PERSISTED_RELATION_IDS,
  editableActivityDurationSeconds: TIMER_LIMITS.maxDurationMinutes * 60,
  activityDurationSeconds: MAX_PERSISTED_DURATION_SECONDS,
  activeTimerDurationSeconds: MAX_PERSISTED_DURATION_SECONDS
};

export const COUNTDOWN_PRESETS = [
  { id: "one", seconds: 60, labelKey: "preset1" },
  { id: "two", seconds: 120, labelKey: "preset2" },
  { id: "three", seconds: 180, labelKey: "preset3" },
  { id: "five", seconds: 300, labelKey: "preset5" },
  { id: "ten", seconds: 600, labelKey: "preset10" }
];

export const COUNTDOWN_LABEL_SUGGESTIONS = [
  "turnOffTv",
  "leaveHome",
  "bathTime",
  "changeActivity",
  "eat"
];

export const TIMER_TYPES = {
  activity: "activity",
  countdown: "countdown"
};

export const TIMER_STATUS = {
  idle: "idle",
  running: "running",
  paused: "paused",
  completed: "completed"
};

export const APP_SCREENS = {
  onboarding: "onboarding",
  home: "home",
  countdown: "countdown",
  activities: "activities",
  timer: "timer",
  settings: "settings",
  profile: "profile",
  howTo: "howTo",
  history: "history"
};

export const AGE_MODES = {
  mini: "mini",
  kids: "kids"
};

export const USE_MODES = {
  adultControls: "adultControls",
  childCanTouch: "childCanTouch"
};

export const COUNTDOWN_VISUALS = {
  journey: "journey",
  trafficLight: "trafficLight"
};

export const SOUND = {
  events: {
    start: "start",
    progress: "progress",
    stage: "stage",
    complete: "complete"
  },
  ids: {
    start: "start",
    almostDone: "almostDone",
    finish: "finish",
    progressSoft: "progressSoft",
    completeSoft: "completeSoft",
    completeNoticeable: "completeNoticeable",
    tap: "tap",
    defaultComplete: "defaultComplete",
    dinosaurStart: "dinosaurStart",
    dinosaurProgress: "dinosaurProgress",
    dinosaurComplete: "dinosaurComplete",
    airplaneStart: "airplaneStart",
    airplaneProgress: "airplaneProgress",
    airplaneComplete: "airplaneComplete",
    lionStart: "lionStart",
    lionStageRegulating: "lionStageRegulating",
    lionStageCalm: "lionStageCalm",
    lionStageHappy: "lionStageHappy",
    lionComplete: "lionComplete"
  },
  intensity: {
    soft: "soft",
    noticeable: "noticeable"
  },
  audioPlan: {
    completion: {
      calls: 4,
      durationMs: 6700,
      phraseSpacingMs: 1600
    },
    dinosaurStart: {
      calls: 2
    },
    airplaneStart: {
      calls: 2
    }
  },
  durationMs: {
    briefMax: 1500,
    completionMin: 6200,
    completionMax: 7000
  }
};

export const PIN = {
  salt: "ready-toddler-go-local-pin-v1",
  minLength: 4
};

export const WAKE_LOCK = {
  supportedName: "screen"
};

export const HISTORY_REASONS = {
  time: "time",
  early: "early"
};

export const THEME_REGISTRY = {
  pastelAdventure: {
    label: "Pastel adventure",
    supportsDark: false
  },
  darkPrepared: {
    label: "Dark mode placeholder",
    supportsDark: true,
    enabled: false
  }
};
