const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("kadamPrint", {
  open: (html) => ipcRenderer.invoke("kadam-open-chrome-print", html)
});
