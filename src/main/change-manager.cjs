'use strict';

const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const SystemActions = require('./system-actions.cjs');
const GameConfigs = require('./game-configs.cjs');

const HISTORY_PATH = path.join(app.getPath('userData'), 'change-history.json');
let restorePointCreated = false;

function loadHistory() {
  try {
    if (fs.existsSync(HISTORY_PATH)) return JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
  } catch {}
  return [];
}

function saveHistory(history) {
  fs.mkdirSync(path.dirname(HISTORY_PATH), { recursive: true });
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2));
}

function getHistory() {
  return loadHistory();
}

async function ensureRestorePoint() {
  if (restorePointCreated) return;
  await SystemActions.createRestorePoint('PC Optimizer Pro — Before Changes');
  restorePointCreated = true;
}

async function applyRegistryChange(change) {
  const prev = await SystemActions.getRegistryValue(change.hive, change.path, change.name);
  await SystemActions.setRegistryValue(change.hive, change.path, change.name, change.dataType, change.value);
  return { ...change, previousValue: prev };
}

async function rollbackRegistryChange(snapshot) {
  if (snapshot.previousValue === null) {
    await SystemActions.deleteRegistryValue(snapshot.hive, snapshot.path, snapshot.name);
  } else {
    await SystemActions.setRegistryValue(snapshot.hive, snapshot.path, snapshot.name, snapshot.dataType, snapshot.previousValue);
  }
}

async function applyServiceChange(change) {
  const prev = await SystemActions.getServiceStartType(change.serviceName);
  await SystemActions.setServiceStartType(change.serviceName, change.startType);
  return { ...change, previousStartType: prev };
}

async function rollbackServiceChange(snapshot) {
  if (snapshot.previousStartType) {
    await SystemActions.setServiceStartType(snapshot.serviceName, snapshot.previousStartType);
  }
}

async function applyPowerChange(change) {
  const prev = await SystemActions.getCurrentPowerPlan();
  await SystemActions.setPowerPlan(change.planName);
  return { ...change, previousPlan: prev };
}

async function rollbackPowerChange(snapshot) {
  if (snapshot.previousPlan) {
    await SystemActions.runPS?.(`powercfg /s ${snapshot.previousPlan}`).catch(() => {});
  }
}

async function applyChange(recommendation) {
  await ensureRestorePoint();

  const history = loadHistory();
  const snapshots = [];
  const errors = [];

  try {
    for (const change of (recommendation.changes ?? [])) {
      if (change.type === 'registry') {
        snapshots.push(await applyRegistryChange(change));
      } else if (change.type === 'service') {
        snapshots.push(await applyServiceChange(change));
      } else if (change.type === 'power') {
        snapshots.push(await applyPowerChange(change));
      } else if (change.type === 'cleanup') {
        const result = await SystemActions.cleanTempFiles();
        snapshots.push({ ...change, freedMB: result.freedMB });
      } else if (change.type === 'game_config') {
        const result = GameConfigs.writeConfig(change.gameName, { [change.configKey]: change.configValue });
        if (!result.success) errors.push(result.error);
        else snapshots.push({ ...change, backupPath: result.backupPath });
      }
    }

    const entry = {
      id: recommendation.id,
      title: recommendation.title,
      category: recommendation.category,
      riskLevel: recommendation.riskLevel,
      appliedAt: new Date().toISOString(),
      status: errors.length ? 'partial' : 'applied',
      snapshots,
      errors,
    };

    history.push(entry);
    saveHistory(history);

    return { success: true, id: recommendation.id, errors };
  } catch (err) {
    return { success: false, id: recommendation.id, error: err.message };
  }
}

async function rollbackChange(changeId) {
  const history = loadHistory();
  const entry = history.find((e) => e.id === changeId);
  if (!entry) return { success: false, error: 'Change not found in history' };
  if (entry.status === 'rolled_back') return { success: false, error: 'Already rolled back' };

  try {
    for (const snap of (entry.snapshots ?? [])) {
      if (snap.type === 'registry') await rollbackRegistryChange(snap);
      else if (snap.type === 'service') await rollbackServiceChange(snap);
      else if (snap.type === 'power') await rollbackPowerChange(snap);
      // cleanup and game_config rollback not supported (backups exist on disk)
    }

    entry.status = 'rolled_back';
    entry.rolledBackAt = new Date().toISOString();
    saveHistory(history);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

module.exports = { applyChange, rollbackChange, getHistory };
