const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ops', {
  getState: () => ipcRenderer.invoke('get-state'),
  runCheck: () => ipcRenderer.invoke('run-check'),
  runAtlas: () => ipcRenderer.invoke('run-atlas'),
});
