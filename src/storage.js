import { APP_INFO, STORAGE } from "./config.js";
import { createDefaultData, ORIGINAL_ACTIVITIES } from "./seedData.js";
import { detectLanguage } from "./i18n.js";
import {
  isWithinPersistedSafetyLimits,
  normalizeData,
  validateImportCandidate
} from "./dataSchema.js";

export const DATA_LOAD_STATUS = Object.freeze({
  empty: "empty",
  current: "current",
  corrupt: "corrupt",
  unsafeData: "unsafe-data",
  unsupportedVersion: "unsupported-version"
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

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || parsed.dataVersion !== STORAGE.dataVersion) {
      return {
        data: createDefaultData(language),
        status: DATA_LOAD_STATUS.unsupportedVersion,
        sourceDataVersion: parsed?.dataVersion ?? null
      };
    }
    if (!isWithinPersistedSafetyLimits(parsed)) {
      return {
        data: createDefaultData(language),
        status: DATA_LOAD_STATUS.unsafeData,
        sourceDataVersion: parsed.dataVersion
      };
    }
    return {
      data: normalizeData(parsed, language),
      status: DATA_LOAD_STATUS.current,
      sourceDataVersion: parsed.dataVersion
    };
  } catch {
    return {
      data: createDefaultData(language),
      status: DATA_LOAD_STATUS.corrupt,
      sourceDataVersion: null
    };
  }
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

export function validateImport(candidate) {
  return validateImportCandidate(candidate);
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
