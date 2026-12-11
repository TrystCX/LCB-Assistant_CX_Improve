const { contextBridge, ipcRenderer } = require("electron");

function saveSlotRequest(operation, ...args) {
  const result = ipcRenderer.sendSync("lcb:save-slot", operation, ...args);
  if (!result.ok) throw new Error(result.message);
  return result.value;
}

// Deliberately capture-only. The renderer receives image data and cannot issue input.
contextBridge.exposeInMainWorld("LCBDesktop", Object.freeze({
  getShortcuts: () => ipcRenderer.invoke("lcb:get-shortcuts"),
  setShortcuts: (keys) => ipcRenderer.invoke("lcb:set-shortcuts", keys),
  listWindows: () => ipcRenderer.invoke("lcb:windows"),
  getHunterRates: () => ipcRenderer.invoke("lcb:hunter-rates"),
  getHunterConfig: () => ipcRenderer.invoke("lcb:hunter-config"),
  readSaveSlot: (edition, slot) => saveSlotRequest("read", edition, slot),
  writeSaveSlot: (edition, slot, record, expectedRevision) => saveSlotRequest("write", edition, slot, record, expectedRevision),
  selectDisplaySource: (sourceId) => ipcRenderer.invoke("lcb:set-display-source", sourceId),
  setWindowMonitoring: (active) => ipcRenderer.invoke("lcb:set-window-monitoring", active),
  onWindowSyncShortcut: (callback) => {
    if (typeof callback !== "function") return () => {};
    const listener = () => callback();
    ipcRenderer.on("lcb:window-sync-shortcut", listener);
    return () => ipcRenderer.removeListener("lcb:window-sync-shortcut", listener);
  },
  captureWindow: (sourceId) => ipcRenderer.invoke("lcb:capture-window", sourceId),
  captureSource: (sourceId) => ipcRenderer.invoke("lcb:capture-window", sourceId),
  captureAndRecognizeWindow: (sourceId, recognitionRequest) => ipcRenderer.invoke("lcb:capture-recognize-window", { sourceId, recognitionRequest }),
  readClipboardImage: () => ipcRenderer.invoke("lcb:read-clipboard-image"),
  matchNodeTemplates: (request) => ipcRenderer.invoke("lcb:match-node-templates", request),
  recognizeText: (request) => ipcRenderer.invoke("lcb:ocr-recognize", request),
  prepareRecognition: () => ipcRenderer.invoke("lcb:prepare-recognition"),
  releaseRecognitionWorkers: () => ipcRenderer.invoke("lcb:release-recognition-workers"),
  cvRuntimeStatus: () => ipcRenderer.invoke("lcb:cv-runtime-status"),
  chooseAssetFiles: () => ipcRenderer.invoke("lcb:choose-asset-files"),
  inspectAssetFiles: (files) => ipcRenderer.invoke("lcb:inspect-asset-files", files),
  chooseAssetDirectory: () => ipcRenderer.invoke("lcb:choose-asset-directory"),
  processAssets: (request) => ipcRenderer.invoke("lcb:process-assets", request),
  fetchAndImportOperators: (request) => ipcRenderer.invoke("lcb:fetch-and-import-operators", request),
  onOperatorFetchProgress: (callback) => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("lcb:operator-fetch-progress", listener);
    return () => ipcRenderer.removeListener("lcb:operator-fetch-progress", listener);
  },
  deleteImportedAsset: (request) => ipcRenderer.invoke("lcb:delete-imported-asset", request),
  startBilibiliDanmaku: (roomId) => ipcRenderer.invoke("lcb:bilibili-danmaku-start", roomId),
  stopBilibiliDanmaku: () => ipcRenderer.invoke("lcb:bilibili-danmaku-stop"),
  onBilibiliDanmaku: (callback) => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("lcb:bilibili-danmaku", listener);
    return () => ipcRenderer.removeListener("lcb:bilibili-danmaku", listener);
  }
}));
