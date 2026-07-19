import { STORAGE } from "./config.js";

const MIGRATIONS = new Map([
  [1, migrateV1ToV2]
]);

export function migrateDataToCurrent(candidate) {
  if (!isRecord(candidate) || !Number.isInteger(candidate.dataVersion)) return null;
  if (candidate.dataVersion > STORAGE.dataVersion) return null;

  const sourceDataVersion = candidate.dataVersion;
  let data = candidate;

  while (data.dataVersion < STORAGE.dataVersion) {
    const migrate = MIGRATIONS.get(data.dataVersion);
    if (!migrate) return null;
    data = migrate(data);
  }

  if (data.dataVersion !== STORAGE.dataVersion) return null;
  return {
    data,
    sourceDataVersion,
    migrated: sourceDataVersion !== STORAGE.dataVersion
  };
}

function migrateV1ToV2(candidate) {
  const next = {
    ...candidate,
    dataVersion: 2
  };

  if (isRecord(candidate.activeTimer)) {
    const activeTimer = { ...candidate.activeTimer };
    activeTimer.presentationMode = Boolean(activeTimer.screenLocked);
    delete activeTimer.screenLocked;
    next.activeTimer = activeTimer;
  }

  return next;
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
