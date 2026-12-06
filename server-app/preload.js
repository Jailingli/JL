'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getStatus: () => ipcRenderer.invoke('get-status'),
  openUrl: (url) => ipcRenderer.invoke('open-url', url),
  copyText: (t) => ipcRenderer.invoke('copy-text', t),
  restart: (port) => ipcRenderer.invoke('restart', port),
  setAutostart: (on) => ipcRenderer.invoke('set-autostart', on),
  openPath: (p) => ipcRenderer.invoke('open-path', p),
  quitApp: () => ipcRenderer.invoke('quit-app'),
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  onStatus: (cb) => ipcRenderer.on('status', (e, data) => cb(data))
});
