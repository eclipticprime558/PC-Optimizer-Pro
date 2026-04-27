'use strict';

const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

function runPS(script) {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: 30000, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err && !stdout) return reject(new Error(stderr || err.message));
        resolve(stdout.trim());
      }
    );
  });
}

async function createRestorePoint(description) {
  try {
    const safe = description.replace(/'/g, '');
    await runPS(`
      try {
        Enable-ComputerRestore -Drive 'C:\\' -ErrorAction SilentlyContinue
        Checkpoint-Computer -Description '${safe}' -RestorePointType MODIFY_SETTINGS -ErrorAction Stop
        Write-Output 'SUCCESS'
      } catch { Write-Output "ERROR: $_" }
    `);
    return { success: true };
  } catch (err) {
    // Non-fatal — continue even if restore point fails (requires admin)
    return { success: false, error: err.message };
  }
}

async function getRegistryValue(hive, regPath, name) {
  try {
    const psPath = `${hive}:\\${regPath}`;
    const out = await runPS(`
      try {
        $v = (Get-ItemProperty -Path '${psPath}' -Name '${name}' -ErrorAction Stop).'${name}'
        Write-Output $v
      } catch { Write-Output '__NOT_FOUND__' }
    `);
    return out === '__NOT_FOUND__' ? null : out;
  } catch {
    return null;
  }
}

async function setRegistryValue(hive, regPath, name, type, value) {
  const psPath = `${hive}:\\${regPath}`;
  const psType = type === 'REG_DWORD' ? 'DWord'
    : type === 'REG_SZ' ? 'String'
    : type === 'REG_BINARY' ? 'Binary'
    : 'DWord';

  const out = await runPS(`
    try {
      if (-not (Test-Path '${psPath}')) { New-Item -Path '${psPath}' -Force | Out-Null }
      Set-ItemProperty -Path '${psPath}' -Name '${name}' -Value ${value} -Type ${psType} -Force -ErrorAction Stop
      Write-Output 'SUCCESS'
    } catch { Write-Output "ERROR: $_" }
  `);

  if (out.startsWith('ERROR:')) throw new Error(out.slice(7));
  return { success: true };
}

async function deleteRegistryValue(hive, regPath, name) {
  const psPath = `${hive}:\\${regPath}`;
  await runPS(`
    try { Remove-ItemProperty -Path '${psPath}' -Name '${name}' -Force -ErrorAction SilentlyContinue } catch {}
  `);
  return { success: true };
}

async function getServiceStartType(serviceName) {
  try {
    const out = await runPS(`(Get-Service -Name '${serviceName}' -ErrorAction SilentlyContinue).StartType`);
    return out || null;
  } catch {
    return null;
  }
}

async function setServiceStartType(serviceName, startType) {
  const out = await runPS(`
    try {
      Set-Service -Name '${serviceName}' -StartupType ${startType} -ErrorAction Stop
      Write-Output 'SUCCESS'
    } catch { Write-Output "ERROR: $_" }
  `);
  if (out.startsWith('ERROR:')) throw new Error(out.slice(7));
  return { success: true };
}

async function getCurrentPowerPlan() {
  try {
    const out = await runPS(`(powercfg /getactivescheme) -replace '.*GUID: ([a-f0-9-]+).*','$1'`);
    return out.trim();
  } catch {
    return null;
  }
}

async function setPowerPlan(planName) {
  const guids = {
    balanced: '381b4222-f694-41f0-9685-ff5bb260df2e',
    high_performance: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c',
    power_saver: 'a1841308-3541-4fab-bc81-f71556f20b4a',
  };
  const guid = guids[planName] ?? guids.balanced;
  await runPS(`powercfg /s ${guid}`);
  return { success: true };
}

async function getTempSize() {
  const tempDir = process.env.TEMP ?? path.join(os.homedir(), 'AppData', 'Local', 'Temp');
  const winTemp = 'C:\\Windows\\Temp';
  let total = 0;

  function dirSize(dir) {
    let size = 0;
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        try {
          if (e.isDirectory()) size += dirSize(path.join(dir, e.name));
          else size += fs.statSync(path.join(dir, e.name)).size;
        } catch {}
      }
    } catch {}
    return size;
  }

  total += dirSize(tempDir);
  total += dirSize(winTemp);
  return { bytes: total, mb: Math.round(total / 1024 / 1024) };
}

async function cleanTempFiles() {
  const tempDir = process.env.TEMP ?? path.join(os.homedir(), 'AppData', 'Local', 'Temp');

  const out = await runPS(`
    $freed = 0
    $dirs = @($env:TEMP, 'C:\\Windows\\Temp')
    foreach ($d in $dirs) {
      if (Test-Path $d) {
        $items = Get-ChildItem -Path $d -Recurse -Force -ErrorAction SilentlyContinue
        $freed += ($items | Measure-Object -Property Length -Sum -ErrorAction SilentlyContinue).Sum
        $items | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
      }
    }
    Write-Output $freed
  `);

  const bytes = parseInt(out, 10) || 0;
  return { success: true, freedMB: Math.round(bytes / 1024 / 1024) };
}

module.exports = {
  createRestorePoint,
  getRegistryValue,
  setRegistryValue,
  deleteRegistryValue,
  getServiceStartType,
  setServiceStartType,
  getCurrentPowerPlan,
  setPowerPlan,
  getTempSize,
  cleanTempFiles,
};
