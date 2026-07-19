import { setActiveLanguage, t } from "./i18n.js";
import { getState, setData, setStorageRecovery, setToast } from "./state.js";
import { DATA_LOAD_STATUS, loadDataWithStatus, saveData } from "./storage.js";

const HEALTHY_LOAD_STATUSES = new Set([
  DATA_LOAD_STATUS.empty,
  DATA_LOAD_STATUS.current
]);

export function applyLoadedData(loadResult) {
  const recovery = HEALTHY_LOAD_STATUSES.has(loadResult.status)
    ? null
    : {
        status: loadResult.status,
        sourceDataVersion: loadResult.sourceDataVersion
      };
  setActiveLanguage(loadResult.data.settings.language);
  setStorageRecovery(recovery);
  setData(loadResult.data);
  return loadResult.data;
}

export function acceptExplicitReplacement(data) {
  setActiveLanguage(data.settings.language);
  setStorageRecovery(null);
  setData(data);
  return data;
}

export function persistCurrentData() {
  const state = getState();
  if (saveData(state.data)) {
    setData(state.data);
    return true;
  }

  applyLoadedData(loadDataWithStatus());
  setToast(t("storageWriteBlocked"));
  return false;
}
