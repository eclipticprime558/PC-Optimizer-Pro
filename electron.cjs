'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const HardwareScanner = require('./src/main/hardware-scanner.cjs');
const GameDetector = require('./src/main/game-detector.cjs');
const ClaudeClient = require('./src/main/claude-client.cjs');
const ChangeManager = require('./src/main/change-manager.cjs');
const SystemActions = require('./src/main/system-actions.cjs');
const GameConfigs = require('./src/main/game-configs.cjs');

const SETTINGS_PATH = path.join(app.getPath('userData'), 'settings.json');

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    }
  } catch {}
  return { apiKey: '', theme: 'dark' };
}

function saveSettings(settings) {
  fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#020617',
    show: false,
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  win.once('ready-to-show', () => win.show());

  return win;
}

app.whenReady().then(() => {
  const win = createWindow();

  // ── Hardware ────────────────────────────────────────────────
  ipcMain.handle('scan:hardware', async () => {
    return HardwareScanner.scanHardware();
  });

  // ── Games ───────────────────────────────────────────────────
  ipcMain.handle('scan:games', async () => {
    return GameDetector.detectGames();
  });

  ipcMain.handle('game:readConfig', async (_, gameName) => {
    return GameConfigs.readConfig(gameName);
  });

  ipcMain.handle('game:writeConfig', async (_, { gameName, settings }) => {
    return GameConfigs.writeConfig(gameName, settings);
  });

  // ── AI Recommendations ──────────────────────────────────────
  ipcMain.handle('ai:recommendations', async (_, { profile, games, fpsTarget, qualityPreference }) => {
    const settings = loadSettings();
    const apiKey = settings.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('Anthropic API key not configured. Go to Settings to add it.');

    const hardware = await HardwareScanner.scanHardware();
    return ClaudeClient.getRecommendations(hardware, profile, games, fpsTarget, qualityPreference, apiKey);
  });

  // ── Change Management ───────────────────────────────────────
  ipcMain.handle('changes:apply', async (_, change) => {
    return ChangeManager.applyChange(change);
  });

  ipcMain.handle('changes:applyAll', async (_, changes) => {
    const results = [];
    for (const change of changes) {
      results.push(await ChangeManager.applyChange(change));
    }
    return results;
  });

  ipcMain.handle('changes:rollback', async (_, changeId) => {
    return ChangeManager.rollbackChange(changeId);
  });

  ipcMain.handle('changes:history', async () => {
    return ChangeManager.getHistory();
  });

  // ── System Utilities ────────────────────────────────────────
  ipcMain.handle('system:restorePoint', async () => {
    return SystemActions.createRestorePoint('PC Optimizer Pro — Before Changes');
  });

  ipcMain.handle('system:tempSize', async () => {
    return SystemActions.getTempSize();
  });

  ipcMain.handle('system:cleanTemp', async () => {
    return SystemActions.cleanTempFiles();
  });

  // ── Settings ────────────────────────────────────────────────
  ipcMain.handle('settings:get', () => loadSettings());
  ipcMain.handle('settings:save', (_, settings) => {
    saveSettings(settings);
    return { success: true };
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
