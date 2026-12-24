const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("reqtestaiSecrets", {
  status: () => ipcRenderer.invoke("secrets:status"),
  save: (values) => ipcRenderer.invoke("secrets:save", values),
  clear: () => ipcRenderer.invoke("secrets:clear"),
});
