'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Hardware
  scanHardware: () => ipcRenderer.invoke('scan:hardware'),

  // Games
  detectGames: () => ipcRenderer.invoke('scan:games'),
  readGameConfig: (gameName) => ipcRenderer.invoke('game:readConfig', gameName),
  writeGameConfig: (gameName, settings) => ipcRenderer.invoke('game:writeConfig', { gameName, settings }),

  // AI Recommendations
  getRecommendations: (profile, games, fpsTarget, qualityPreference) =>
    ipcRenderer.invoke('ai:recommendations', { profile, games, fpsTarget, qualityPreference }),

  // Change management
  applyChange: (change) => ipcRenderer.invoke('changes:apply', change),
  applyAll: (changes) => ipcRenderer.invoke('changes:applyAll', changes),
  rollbackChange: (changeId) => ipcRenderer.invoke('changes:rollback', changeId),
  getHistory: () => ipcRenderer.invoke('changes:history'),

  // System utilities
  createRestorePoint: () => ipcRenderer.invoke('system:restorePoint'),
  getTempSize: () => ipcRenderer.invoke('system:tempSize'),
  cleanTemp: () => ipcRenderer.invoke('system:cleanTemp'),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),

  // Event listeners
  on: (channel, callback) => {
    const safe = ['progress', 'change-applied', 'error-notify'];
    if (safe.includes(channel)) {
      const sub = (_, ...args) => callback(...args);
      ipcRenderer.on(channel, sub);
      return sub;
    }
  },
  off: (channel, listener) => {
    ipcRenderer.removeListener(channel, listener);
  },
});
