import { applyLoadedData } from "./persistence.js";
import { setScreen, subscribe } from "./state.js";
import { loadDataWithStatus } from "./storage.js";
import { renderApp } from "./ui.js";
import { registerServiceWorker } from "./pwa.js";
import { initializeTimerRuntime } from "./timerEngine.js";
import { preloadSounds, unlockAudioOnFirstUserGesture } from "./sounds.js";
import { resolveInitialScreen } from "./startup.js";

const data = applyLoadedData(loadDataWithStatus());
initializeTimerRuntime();
setScreen(resolveInitialScreen(data));
subscribe(renderApp);
renderApp();
registerServiceWorker();
preloadSounds();
unlockAudioOnFirstUserGesture();
