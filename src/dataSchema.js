import {
  AGE_MODES,
  APP_INFO,
  COUNTDOWN_VISUALS,
  DATA_LIMITS,
  HISTORY_REASONS,
  SOUND,
  STORAGE,
  THEME_REGISTRY,
  TIMER_LIMITS,
  TIMER_STATUS,
  TIMER_TYPES,
  USE_MODES
} from "./config.js";
import {
  createDefaultData,
  DEFAULT_JOURNEY_ID,
  JOURNEYS,
  ORIGINAL_ACTIVITIES
} from "./seedData.js";
import { ACTIVITY_VISUAL_FAMILIES, normalizeActivityAssetId } from "./assets.js";

const ID_PATTERN = /^[a-z0-9][a-z0-9_-]*$/i;
const LANGUAGE_VALUES = new Set(["es", "en"]);
const AGE_MODE_VALUES = new Set(Object.values(AGE_MODES));
const USE_MODE_VALUES = new Set(Object.values(USE_MODES));
const SOUND_INTENSITY_VALUES = new Set(Object.values(SOUND.intensity));
const COUNTDOWN_VISUAL_VALUES = new Set(Object.values(COUNTDOWN_VISUALS));
const TIMER_STATUS_VALUES = new Set([
  TIMER_STATUS.running,
  TIMER_STATUS.paused,
  TIMER_STATUS.completed
]);
const TIMER_TYPE_VALUES = new Set(Object.values(TIMER_TYPES));
const HISTORY_REASON_VALUES = new Set(Object.values(HISTORY_REASONS));
const JOURNEY_IDS = new Set(JOURNEYS.map((journey) => journey.id));
const ACTIVITY_COLORS = new Set(ORIGINAL_ACTIVITIES.map((activity) => activity.color));
const ACTIVITY_TYPES = new Set([
  ...ORIGINAL_ACTIVITIES.map((activity) => activity.type),
  "custom"
]);
const SOUND_PREFERENCES = new Set([
  ...ORIGINAL_ACTIVITIES.map((activity) => activity.soundPreference),
  "default"
]);
const ACTIVITY_ASSET_IDS = new Set([
  ...ACTIVITY_VISUAL_FAMILIES.map((family) => family.id),
  "activity-generic",
  "activity-placeholder"
]);
const ENABLED_THEMES = new Set(
  Object.entries(THEME_REGISTRY)
    .filter(([, theme]) => theme.enabled !== false)
    .map(([key]) => key)
);

export function normalizeData(data, language) {
  if (!isWithinPersistedSafetyLimits(data)) {
    throw new RangeError("Persisted data exceeds the supported safety limits");
  }
  const defaults = createDefaultData(validLanguage(language, "en"));
  const source = isPlainObject(data) ? data : {};
  const activities = normalizeActivities(source.activities, defaults.activities);
  const activityIds = new Set(activities.map((activity) => activity.id));
  const profiles = normalizeProfiles(source.profiles, defaults.profiles, activityIds);
  const profileIds = new Set(profiles.map((profile) => profile.id));
  const requestedProfileId = safeId(source.activeProfileId, null);
  const activeProfileId = requestedProfileId && profileIds.has(requestedProfileId)
    ? requestedProfileId
    : profiles[0].id;

  return {
    dataVersion: STORAGE.dataVersion,
    settings: normalizeSettings(source.settings, defaults.settings),
    profiles,
    activeProfileId,
    activities,
    countdownPreferences: normalizeCountdownPreferences(
      source.countdownPreferences,
      defaults.countdownPreferences
    ),
    journeys: defaults.journeys.map((journey) => ({ ...journey })),
    history: normalizeHistory(source.history, activeProfileId, profileIds),
    onboardingCompleted: booleanValue(source.onboardingCompleted, defaults.onboardingCompleted),
    activeTimer: normalizeActiveTimer(source.activeTimer, activityIds)
  };
}

export function validateImportCandidate(candidate) {
  if (!isPlainObject(candidate)) return false;
  if (candidate.app !== APP_INFO.fullName) return false;
  if (candidate.dataVersion !== STORAGE.dataVersion) return false;
  if (!isValidDate(candidate.exportedAt)) return false;
  if (!isValidSettingsInput(candidate.settings)) return false;
  if (!isBoundedArray(candidate.profiles, DATA_LIMITS.persistedProfiles, isValidProfileInput)) return false;
  if (!isBoundedArray(candidate.activities, DATA_LIMITS.persistedActivities, isValidActivityInput)) return false;
  if (!hasUniqueIds(candidate.profiles) || !hasUniqueIds(candidate.activities)) return false;

  const profileIds = new Set(candidate.profiles.map((profile) => profile.id));
  const activityIds = new Set(candidate.activities.map((activity) => activity.id));
  if (!profileIds.has(candidate.activeProfileId)) return false;
  if (!isValidCountdownPreferencesInput(candidate.countdownPreferences)) return false;
  if (!Array.isArray(candidate.history) || candidate.history.length > STORAGE.historyLimit) return false;
  if (!candidate.history.every((item) => isValidHistoryInput(item, profileIds))) return false;
  if (typeof candidate.onboardingCompleted !== "boolean") return false;
  if (candidate.activeTimer != null) return false;

  return candidate.profiles.every((profile) =>
    profile.favoriteActivities.every((id) => activityIds.has(id))
  );
}

export function isEditableText(value, maxLength, requireContent = false, existingValue = null) {
  return typeof value === "string"
    && (!requireContent || value.trim().length > 0)
    && value.length <= DATA_LIMITS.persistedTextLength
    && (value.length <= maxLength || value === existingValue);
}

export function isWithinPersistedSafetyLimits(data) {
  if (!isPlainObject(data)) return true;
  if (!arrayWithinLimit(data.profiles, DATA_LIMITS.persistedProfiles)) return false;
  if (!arrayWithinLimit(data.activities, DATA_LIMITS.persistedActivities)) return false;
  if (Array.isArray(data.profiles) && data.profiles.some((profile) =>
    isPlainObject(profile) && (
      !arrayWithinLimit(profile.favoriteActivities, DATA_LIMITS.persistedFavorites)
      || !arrayWithinLimit(profile.routines, DATA_LIMITS.persistedRoutines)
    )
  )) return false;
  return !containsOversizedString(data, DATA_LIMITS.persistedTextLength);
}

function normalizeSettings(value, fallback) {
  const source = isPlainObject(value) ? value : {};
  return {
    language: validLanguage(source.language, fallback.language),
    useMode: enumValue(source.useMode, USE_MODE_VALUES, fallback.useMode),
    soundEnabled: booleanValue(source.soundEnabled, fallback.soundEnabled),
    soundIntensity: enumValue(source.soundIntensity, SOUND_INTENSITY_VALUES, fallback.soundIntensity),
    intermediateSoundsEnabled: booleanValue(
      source.intermediateSoundsEnabled,
      fallback.intermediateSoundsEnabled
    ),
    vibrationEnabled: booleanValue(source.vibrationEnabled, fallback.vibrationEnabled),
    keepScreenAwake: booleanValue(source.keepScreenAwake, fallback.keepScreenAwake),
    countdownVisual: enumValue(source.countdownVisual, COUNTDOWN_VISUAL_VALUES, fallback.countdownVisual),
    showCountdownNumbers: booleanValue(source.showCountdownNumbers, fallback.showCountdownNumbers),
    theme: enumValue(source.theme, ENABLED_THEMES, APP_INFO.themeName),
    pinHash: nullableString(source.pinHash, fallback.pinHash, DATA_LIMITS.pinHashLength)
  };
}

function normalizeProfiles(value, fallbacks, activityIds) {
  const fallback = fallbacks[0];
  const candidates = Array.isArray(value) ? value.slice(0, DATA_LIMITS.persistedProfiles) : [];
  const profiles = uniqueById(candidates.map((profile) => normalizeProfile(profile, fallback, activityIds)));
  if (profiles.length) return profiles;
  return fallbacks.map((profile) => normalizeProfile(profile, profile, activityIds));
}

function normalizeProfile(value, fallback, activityIds) {
  if (!isPlainObject(value)) return null;
  const id = safeId(value.id, null);
  if (!id) return null;
  return {
    id,
    name: boundedString(value.name, fallback.name, DATA_LIMITS.persistedTextLength),
    avatar: boundedString(value.avatar, fallback.avatar, DATA_LIMITS.persistedTextLength),
    ageMode: enumValue(value.ageMode, AGE_MODE_VALUES, fallback.ageMode),
    preferredLanguage: nullableLanguage(value.preferredLanguage, fallback.preferredLanguage),
    favoriteActivities: normalizeIdList(
      value.favoriteActivities,
      fallback.favoriteActivities,
      DATA_LIMITS.persistedFavorites,
      activityIds
    ),
    routines: normalizeIdList(value.routines, fallback.routines, DATA_LIMITS.persistedRoutines)
  };
}

function normalizeActivities(value, fallbacks) {
  const candidates = Array.isArray(value) ? value.slice(0, DATA_LIMITS.persistedActivities) : [];
  const activities = uniqueById(candidates.map((activity) => normalizeActivity(activity)));
  if (activities.length) return activities;
  return fallbacks.map((activity) => normalizeActivity(activity));
}

function normalizeActivity(value) {
  if (!isPlainObject(value)) return null;
  const id = safeId(value.id, null);
  if (!id) return null;
  const original = ORIGINAL_ACTIVITIES.find((activity) => activity.id === id);
  const fallback = original || {
    id,
    name: { es: id, en: id },
    durationSeconds: 120,
    emoji: "⭐",
    favorite: false,
    color: "mint",
    phraseKey: "calmCountdown",
    finalKey: "timerDone",
    soundPreference: "default",
    assetId: "activity-generic",
    type: "custom",
    isDefault: false
  };
  const names = isPlainObject(value.name) ? value.name : {};

  return {
    id,
    name: {
      es: boundedString(names.es, fallback.name.es, DATA_LIMITS.persistedTextLength),
      en: boundedString(names.en, fallback.name.en, DATA_LIMITS.persistedTextLength)
    },
    durationSeconds: integerValue(
      value.durationSeconds,
      fallback.durationSeconds,
      1,
      DATA_LIMITS.activityDurationSeconds
    ),
    emoji: boundedString(value.emoji, fallback.emoji, DATA_LIMITS.persistedTextLength),
    favorite: booleanValue(value.favorite, fallback.favorite),
    color: enumValue(value.color, ACTIVITY_COLORS, fallback.color),
    phraseKey: safeId(value.phraseKey, fallback.phraseKey),
    finalKey: safeId(value.finalKey, fallback.finalKey),
    soundPreference: enumValue(value.soundPreference, SOUND_PREFERENCES, fallback.soundPreference),
    assetId: normalizeActivityAssetId(id, value.assetId),
    type: enumValue(value.type, ACTIVITY_TYPES, fallback.type),
    isDefault: Boolean(original)
  };
}

function normalizeCountdownPreferences(value, fallback) {
  const source = isPlainObject(value) ? value : {};
  return {
    lastUsedJourney: enumValue(source.lastUsedJourney, JOURNEY_IDS, fallback.lastUsedJourney),
    defaultVisual: enumValue(source.defaultVisual, COUNTDOWN_VISUAL_VALUES, fallback.defaultVisual),
    lastLabel: boundedString(source.lastLabel, fallback.lastLabel, DATA_LIMITS.persistedTextLength)
  };
}

function normalizeHistory(value, activeProfileId, profileIds) {
  if (!Array.isArray(value)) return [];
  return uniqueById(
    value
      .slice(0, STORAGE.historyLimit)
      .map((item) => normalizeHistoryItem(item, activeProfileId, profileIds))
  );
}

function normalizeHistoryItem(value, activeProfileId, profileIds) {
  if (!isPlainObject(value)) return null;
  const id = safeId(value.id, null);
  if (!id || !isValidDate(value.completedAt)) return null;
  const profileId = safeId(value.profileId, activeProfileId);
  return {
    id,
    completedAt: new Date(value.completedAt).toISOString(),
    profileId: profileIds.has(profileId) ? profileId : activeProfileId,
    type: enumValue(value.type, TIMER_TYPE_VALUES, TIMER_TYPES.countdown),
    name: boundedString(value.name, "", DATA_LIMITS.persistedTextLength),
    plannedDurationSeconds: integerValue(
      value.plannedDurationSeconds,
      1,
      1,
      DATA_LIMITS.activeTimerDurationSeconds
    ),
    completedReason: enumValue(value.completedReason, HISTORY_REASON_VALUES, HISTORY_REASONS.time)
  };
}

function normalizeActiveTimer(value, activityIds) {
  if (!isPlainObject(value)) return null;
  const id = safeId(value.id, null);
  const type = enumValue(value.type, TIMER_TYPE_VALUES, null);
  const status = enumValue(value.status, TIMER_STATUS_VALUES, null);
  const startedAt = safeTimestamp(value.startedAt);
  const endsAt = safeTimestamp(value.endsAt);
  const durationSeconds = integerInRange(
    value.durationSeconds,
    1,
    DATA_LIMITS.activeTimerDurationSeconds
  );
  const totalPausedMs = value.totalPausedMs == null
    ? 0
    : integerInRange(value.totalPausedMs, 0, Number.MAX_SAFE_INTEGER);
  if (
    !id
    || !type
    || !status
    || startedAt === null
    || endsAt === null
    || durationSeconds === null
    || totalPausedMs === null
  ) return null;

  const now = Date.now();
  const expectedEndsAt = startedAt + durationSeconds * 1000 + totalPausedMs;
  if (
    startedAt < TIMER_LIMITS.minPersistedTimestampMs
    || startedAt > now + TIMER_LIMITS.maxFutureStartSkewMs
    || endsAt < startedAt
    || !Number.isSafeInteger(expectedEndsAt)
    || endsAt !== expectedEndsAt
  ) return null;

  const activityId = nullableId(value.activityId);
  const journeyId = nullableEnum(value.journeyId, JOURNEY_IDS);
  const visual = value.visual === null
    ? null
    : enumValue(value.visual, COUNTDOWN_VISUAL_VALUES, COUNTDOWN_VISUALS.journey);
  if (type === TIMER_TYPES.activity && (!activityId || !activityIds.has(activityId))) return null;
  if (type === TIMER_TYPES.countdown && (!journeyId || !visual)) return null;

  const pausedAt = value.pausedAt === null ? null : safeTimestamp(value.pausedAt);
  if (
    pausedAt !== null
    && (
      pausedAt < startedAt
      || pausedAt > endsAt
      || pausedAt > now + TIMER_LIMITS.maxFutureStartSkewMs
    )
  ) return null;
  if (status === TIMER_STATUS.running && pausedAt !== null) return null;
  if (status === TIMER_STATUS.paused && pausedAt === null) return null;
  if (status === TIMER_STATUS.completed && pausedAt !== null) return null;
  const elapsedReference = status === TIMER_STATUS.paused ? pausedAt : now;
  if (totalPausedMs > Math.max(0, elapsedReference - startedAt)) return null;
  const completedReason = value.completedReason === null
    ? null
    : enumValue(value.completedReason, HISTORY_REASON_VALUES, null);
  if (status === TIMER_STATUS.completed && !completedReason) return null;
  if (status !== TIMER_STATUS.completed && completedReason !== null) return null;
  if (
    status === TIMER_STATUS.completed
    && completedReason === HISTORY_REASONS.time
    && endsAt > now + TIMER_LIMITS.maxFutureStartSkewMs
  ) return null;

  return {
    id,
    type,
    name: boundedString(value.name, "", DATA_LIMITS.persistedTextLength),
    label: boundedString(value.label, "", DATA_LIMITS.persistedTextLength),
    activityId: type === TIMER_TYPES.activity ? activityId : null,
    journeyId: type === TIMER_TYPES.countdown ? journeyId : null,
    visual: type === TIMER_TYPES.countdown ? visual : null,
    startedAt,
    durationSeconds,
    pausedAt,
    totalPausedMs,
    endsAt,
    status,
    completedReason,
    presentationMode: booleanValue(value.presentationMode, false)
  };
}

function isValidSettingsInput(value) {
  if (!isPlainObject(value)) return false;
  return LANGUAGE_VALUES.has(value.language)
    && USE_MODE_VALUES.has(value.useMode)
    && typeof value.soundEnabled === "boolean"
    && SOUND_INTENSITY_VALUES.has(value.soundIntensity)
    && typeof value.intermediateSoundsEnabled === "boolean"
    && typeof value.vibrationEnabled === "boolean"
    && typeof value.keepScreenAwake === "boolean"
    && COUNTDOWN_VISUAL_VALUES.has(value.countdownVisual)
    && typeof value.showCountdownNumbers === "boolean"
    && ENABLED_THEMES.has(value.theme)
    && (value.pinHash === null || isBoundedString(value.pinHash, DATA_LIMITS.pinHashLength));
}

function isValidProfileInput(value) {
  return isPlainObject(value)
    && Boolean(safeId(value.id, null))
    && isBoundedString(value.name, DATA_LIMITS.persistedTextLength, true)
    && isBoundedString(value.avatar, DATA_LIMITS.persistedTextLength)
    && AGE_MODE_VALUES.has(value.ageMode)
    && (value.preferredLanguage === null || LANGUAGE_VALUES.has(value.preferredLanguage))
    && isIdArray(value.favoriteActivities, DATA_LIMITS.persistedFavorites)
    && isIdArray(value.routines, DATA_LIMITS.persistedRoutines);
}

function isValidActivityInput(value) {
  return isPlainObject(value)
    && Boolean(safeId(value.id, null))
    && isPlainObject(value.name)
    && isBoundedString(value.name.es, DATA_LIMITS.persistedTextLength, true)
    && isBoundedString(value.name.en, DATA_LIMITS.persistedTextLength, true)
    && Number.isInteger(value.durationSeconds)
    && value.durationSeconds >= 1
    && value.durationSeconds <= DATA_LIMITS.activityDurationSeconds
    && isBoundedString(value.emoji, DATA_LIMITS.persistedTextLength)
    && typeof value.favorite === "boolean"
    && ACTIVITY_COLORS.has(value.color)
    && Boolean(safeId(value.phraseKey, null))
    && Boolean(safeId(value.finalKey, null))
    && SOUND_PREFERENCES.has(value.soundPreference)
    && ACTIVITY_ASSET_IDS.has(value.assetId)
    && ACTIVITY_TYPES.has(value.type)
    && typeof value.isDefault === "boolean";
}

function isValidCountdownPreferencesInput(value) {
  return isPlainObject(value)
    && JOURNEY_IDS.has(value.lastUsedJourney)
    && COUNTDOWN_VISUAL_VALUES.has(value.defaultVisual)
    && isBoundedString(value.lastLabel, DATA_LIMITS.persistedTextLength);
}

function isValidHistoryInput(value, profileIds) {
  return isPlainObject(value)
    && Boolean(safeId(value.id, null))
    && isValidDate(value.completedAt)
    && profileIds.has(value.profileId)
    && TIMER_TYPE_VALUES.has(value.type)
    && isBoundedString(value.name, DATA_LIMITS.persistedTextLength)
    && Number.isInteger(value.plannedDurationSeconds)
    && value.plannedDurationSeconds >= 1
    && value.plannedDurationSeconds <= DATA_LIMITS.activeTimerDurationSeconds
    && HISTORY_REASON_VALUES.has(value.completedReason);
}

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isBoundedArray(value, maxLength, validator) {
  return Array.isArray(value)
    && value.length > 0
    && value.length <= maxLength
    && value.every(validator);
}

function hasUniqueIds(values) {
  return new Set(values.map((value) => value.id)).size === values.length;
}

function isIdArray(value, maxLength) {
  return Array.isArray(value)
    && value.length <= maxLength
    && value.every((item) => Boolean(safeId(item, null)))
    && new Set(value).size === value.length;
}

function normalizeIdList(value, fallback, maxLength, allowedValues = null) {
  const source = Array.isArray(value) ? value : fallback;
  return Array.from(new Set(source.map((item) => safeId(item, null)).filter(Boolean)))
    .filter((item) => !allowedValues || allowedValues.has(item))
    .slice(0, maxLength);
}

function uniqueById(values) {
  const seen = new Set();
  return values.filter((value) => {
    if (!value || seen.has(value.id)) return false;
    seen.add(value.id);
    return true;
  });
}

function safeId(value, fallback) {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim();
  if (!normalized || normalized.length > DATA_LIMITS.idLength || !ID_PATTERN.test(normalized)) return fallback;
  return normalized;
}

function nullableId(value) {
  return value === null ? null : safeId(value, null);
}

function boundedString(value, fallback, maxLength) {
  return typeof value === "string" ? value.slice(0, maxLength) : fallback;
}

function nullableString(value, fallback, maxLength) {
  if (value === null) return null;
  return boundedString(value, fallback, maxLength);
}

function isBoundedString(value, maxLength, requireContent = false) {
  return typeof value === "string"
    && value.length <= maxLength
    && (!requireContent || value.trim().length > 0);
}

function arrayWithinLimit(value, maxLength) {
  return !Array.isArray(value) || value.length <= maxLength;
}

function containsOversizedString(value, maxLength, seen = new WeakSet()) {
  if (typeof value === "string") return value.length > maxLength;
  if (!value || typeof value !== "object") return false;
  if (seen.has(value)) return false;
  seen.add(value);
  const values = Array.isArray(value) ? value : Object.values(value);
  return values.some((item) => containsOversizedString(item, maxLength, seen));
}

function booleanValue(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function integerValue(value, fallback, min, max) {
  if (!Number.isInteger(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function integerInRange(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max ? value : null;
}

function safeTimestamp(value) {
  return integerInRange(value, 0, Number.MAX_SAFE_INTEGER);
}

function enumValue(value, allowed, fallback) {
  return allowed.has(value) ? value : fallback;
}

function nullableEnum(value, allowed) {
  return value === null ? null : enumValue(value, allowed, null);
}

function validLanguage(value, fallback) {
  return enumValue(value, LANGUAGE_VALUES, fallback);
}

function nullableLanguage(value, fallback) {
  return value === null ? null : validLanguage(value, fallback);
}

function isValidDate(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}
