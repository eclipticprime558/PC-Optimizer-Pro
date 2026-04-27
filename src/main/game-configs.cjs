'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const LOCAL = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local');
const ROAMING = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
const DOCS = path.join(os.homedir(), 'Documents');
const SAVED = path.join(os.homedir(), 'Saved Games');

// Registry of known game config files
const GAME_REGISTRY = {
  'Valorant': {
    configDir: path.join(LOCAL, 'VALORANT', 'Saved', 'Config'),
    configFile: 'GameUserSettings.ini',
    format: 'ini',
    findFile(dir) {
      if (!fs.existsSync(dir)) return null;
      // Config is nested one folder deep (user hash)
      const sub = fs.readdirSync(dir, { withFileTypes: true }).find((d) => d.isDirectory());
      if (!sub) return null;
      return path.join(dir, sub.name, 'GameUserSettings.ini');
    },
  },
  'Fortnite': {
    configDir: path.join(LOCAL, 'FortniteGame', 'Saved', 'Config', 'WindowsClient'),
    configFile: 'GameUserSettings.ini',
    format: 'ini',
    findFile(dir) {
      const p = path.join(dir, 'GameUserSettings.ini');
      return fs.existsSync(p) ? p : null;
    },
  },
  'Apex Legends': {
    configDir: path.join(SAVED, 'Respawn', 'Apex', 'profile'),
    configFile: 'profile.cfg',
    format: 'cfg',
    findFile(dir) {
      const p = path.join(dir, 'profile.cfg');
      return fs.existsSync(p) ? p : null;
    },
  },
  'Minecraft': {
    configDir: path.join(ROAMING, '.minecraft'),
    configFile: 'options.txt',
    format: 'kv',
    findFile(dir) {
      const p = path.join(dir, 'options.txt');
      return fs.existsSync(p) ? p : null;
    },
  },
  'League of Legends': {
    configDir: path.join(DOCS, 'League of Legends', 'Config'),
    configFile: 'game.cfg',
    format: 'ini',
    findFile(dir) {
      const p = path.join(dir, 'game.cfg');
      return fs.existsSync(p) ? p : null;
    },
  },
  'Counter-Strike 2': {
    configDir: null, // Located in Steam userdata — detected dynamically
    configFile: 'cs2_video.txt',
    format: 'kv',
    findFile() {
      const steamPaths = [
        path.join(process.env['ProgramFiles(x86)'] ?? '', 'Steam', 'userdata'),
        path.join(LOCAL, 'Steam', 'userdata'),
      ];
      for (const base of steamPaths) {
        if (!fs.existsSync(base)) continue;
        const users = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory());
        for (const u of users) {
          const cfg = path.join(base, u.name, '730', 'local', 'cfg', 'cs2_video.txt');
          if (fs.existsSync(cfg)) return cfg;
        }
      }
      return null;
    },
  },
};

function parseIni(content) {
  const result = {};
  let section = '__root__';
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
    const sectionMatch = trimmed.match(/^\[(.+)\]$/);
    if (sectionMatch) { section = sectionMatch[1]; result[section] = result[section] ?? {}; continue; }
    const kv = trimmed.match(/^([^=]+)=(.*)$/);
    if (kv) {
      const key = kv[1].trim();
      const val = kv[2].trim();
      if (section === '__root__') { result[key] = val; } else { result[section][key] = val; }
    }
  }
  return result;
}

function serializeIni(original, patches) {
  const lines = original.split(/\r?\n/);
  const applied = new Set();

  const out = lines.map((line) => {
    const kv = line.match(/^([^=\[;#\r\n][^=]*)=(.*)/);
    if (!kv) return line;
    const key = kv[1].trim();
    if (key in patches) {
      applied.add(key);
      return `${kv[1]}=${patches[key]}`;
    }
    return line;
  });

  // Append any keys that weren't already in the file
  for (const [k, v] of Object.entries(patches)) {
    if (!applied.has(k)) out.push(`${k}=${v}`);
  }

  return out.join('\r\n');
}

function parseKv(content) {
  const result = {};
  for (const line of content.split(/\r?\n/)) {
    const kv = line.match(/^([^:]+):(.*)$/);
    if (kv) result[kv[1].trim()] = kv[2].trim();
  }
  return result;
}

function serializeKv(original, patches) {
  const lines = original.split(/\r?\n/);
  const applied = new Set();
  const out = lines.map((line) => {
    const kv = line.match(/^([^:]+):(.*)/);
    if (!kv) return line;
    const key = kv[1].trim();
    if (key in patches) { applied.add(key); return `${key}:${patches[key]}`; }
    return line;
  });
  for (const [k, v] of Object.entries(patches)) {
    if (!applied.has(k)) out.push(`${k}:${v}`);
  }
  return out.join('\r\n');
}

function readConfig(gameName) {
  const reg = GAME_REGISTRY[gameName];
  if (!reg) return { supported: false, exists: false, settings: {} };

  const filePath = reg.findFile(reg.configDir);
  if (!filePath) return { supported: true, exists: false, settings: {} };

  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const settings = reg.format === 'kv' ? parseKv(content) : parseIni(content);
    return { supported: true, exists: true, filePath, settings };
  } catch (err) {
    return { supported: true, exists: false, error: err.message, settings: {} };
  }
}

function writeConfig(gameName, patches) {
  const reg = GAME_REGISTRY[gameName];
  if (!reg) return { success: false, error: 'Game not supported for config writing' };

  const filePath = reg.findFile(reg.configDir);
  if (!filePath) return { success: false, error: 'Config file not found — is the game installed and has been run at least once?' };

  try {
    const original = fs.readFileSync(filePath, 'utf8');
    // Backup before writing
    fs.writeFileSync(filePath + '.bak', original);

    const updated = reg.format === 'kv'
      ? serializeKv(original, patches)
      : serializeIni(original, patches);

    fs.writeFileSync(filePath, updated, 'utf8');
    return { success: true, filePath, backupPath: filePath + '.bak' };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

module.exports = { readConfig, writeConfig, GAME_REGISTRY };
