const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("emiDesktop", {
  saveExport: (filename, data) => ipcRenderer.invoke("emi:save-export", filename, data),
});
