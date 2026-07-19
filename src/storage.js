import { APP_INFO, STORAGE } from "./config.js";
import { createDefaultData, ORIGINAL_ACTIVITIES } from "./seedData.js";
import { detectLanguage } from "./i18n.js";
import {
  isWithinPersistedSafetyLimits,
  normalizeData,
  validateImportCandidate
} from "./dataSchema.js";
import { migrateDataToCurrent } from "./dataMigrations.js";

export const DATA_LOAD_STATUS = Object.freeze({
  empty: "empty",
  current: "current",
  corrupt: "corrupt",
  unsafeData: "unsafe-data",
  unsupportedVersion: "unsupported-version",
  migrationFailed: "migration-failed"
});

export function loadData() {
  return loadDataWithStatus().data;
}

export function loadDataWithStatus() {
  const language = detectLanguage();
  migrateLegacyStorageKeyIfNeeded();
  const raw = localStorage.getItem(STORAGE.key);
  if (raw === null) {
    return {
      data: createDefaultData(language),
      status: DATA_LOAD_STATUS.empty,
      sourceDataVersion: null
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return recoveryResult(language, DATA_LOAD_STATUS.corrupt, null);
  }

  const sourceDataVersion = parsed?.dataVersion ?? null;
  let isSafe;
  try {
    isSafe = isWithinPersistedSafetyLimits(parsed);
  } catch {
    return recoveryResult(language, DATA_LOAD_STATUS.corrupt, sourceDataVersion);
  }
  if (!isSafe) {
    return recoveryResult(
      language,
      DATA_LOAD_STATUS.unsafeData,
      sourceDataVersion
    );
  }
  const migration = migrateDataToCurrent(parsed);
  if (!migration) {
    return recoveryResult(
      language,
      DATA_LOAD_STATUS.unsupportedVersion,
      sourceDataVersion
    );
  }

  let normalized;
  try {
    normalized = normalizeData(migration.data, language);
  } catch {
    return recoveryResult(language, DATA_LOAD_STATUS.corrupt, sourceDataVersion);
  }

  if (migration.migrated) {
    try {
      writeData(normalized);
    } catch {
      return recoveryResult(
        language,
        DATA_LOAD_STATUS.migrationFailed,
        sourceDataVersion
      );
    }
  }

  return {
    data: normalized,
    status: DATA_LOAD_STATUS.current,
    sourceDataVersion
  };
}

export function prepareImport(candidate) {
  const migration = migrateDataToCurrent(candidate);
  if (!migration || !validateImportCandidate(migration.data)) return null;
  return migration.data;
}

export function validateImport(candidate) {
  return prepareImport(candidate) !== null;
}

function recoveryResult(language, status, sourceDataVersion) {
  return {
    data: createDefaultData(language),
    status,
    sourceDataVersion
  };
}

export function saveData(data) {
  if (!isWithinPersistedSafetyLimits(data) || !canOverwriteStoredData()) return false;
  writeData(normalizeData(data, detectLanguage()));
  return true;
}

export function replaceData(data) {
  if (!isWithinPersistedSafetyLimits(data)) {
    throw new RangeError("Replacement data exceeds the supported safety limits");
  }
  const normalized = normalizeData(data, detectLanguage());
  writeData(normalized);
  return normalized;
}

export function resetData() {
  const data = createDefaultData(detectLanguage());
  writeData(data);
  return data;
}

export function migrateLegacyStorageKeyIfNeeded() {
  const current = localStorage.getItem(STORAGE.key);
  const legacy = localStorage.getItem(STORAGE.legacyKey);
  if (current === null && legacy !== null) {
    localStorage.setItem(STORAGE.key, legacy);
  }
}

export function getStoredRawData() {
  return localStorage.getItem(STORAGE.key);
}

export function hasLegacyStorageKey() {
  return localStorage.getItem(STORAGE.legacyKey) !== null;
}

export function removeLegacyStorageKey() {
  localStorage.removeItem(STORAGE.legacyKey);
}

export function getAppStorageSummary() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(STORAGE.appStoragePrefix))
    .sort()
    .map((key) => ({
      key,
      bytes: localStorage.getItem(key)?.length || 0
    }));
}

export function restoreOriginalActivities(data) {
  data.activities = ORIGINAL_ACTIVITIES.map((activity) => ({ ...activity, name: { ...activity.name } }));
  data.profiles = data.profiles.map((profile) => ({
    ...profile,
    favoriteActivities: ORIGINAL_ACTIVITIES.filter((activity) => activity.favorite).map((activity) => activity.id)
  }));
  return data;
}

export function exportData(data) {
  if (!isWithinPersistedSafetyLimits(data)) {
    throw new RangeError("Export data exceeds the supported safety limits");
  }
  const normalized = normalizeData(data, detectLanguage());
  return {
    app: APP_INFO.fullName,
    dataVersion: STORAGE.dataVersion,
    exportedAt: new Date().toISOString(),
    settings: normalized.settings,
    profiles: normalized.profiles,
    activeProfileId: normalized.activeProfileId,
    activities: normalized.activities,
    countdownPreferences: normalized.countdownPreferences,
    history: normalized.history,
    onboardingCompleted: normalized.onboardingCompleted
  };
}

function canOverwriteStoredData() {
  const raw = localStorage.getItem(STORAGE.key);
  if (raw === null) return true;
  try {
    const parsed = JSON.parse(raw);
    return Boolean(
      parsed
      && typeof parsed === "object"
      && parsed.dataVersion === STORAGE.dataVersion
      && isWithinPersistedSafetyLimits(parsed)
    );
  } catch {
    return false;
  }
}

function writeData(data) {
  localStorage.setItem(STORAGE.key, JSON.stringify(data));
}
