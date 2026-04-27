'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const STEAM_PATHS = [
  path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Steam'),
  path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Steam'),
  path.join(process.env.LOCALAPPDATA ?? '', 'Steam'),
];

const EPIC_MANIFEST_DIR = path.join(
  process.env.ProgramData ?? 'C:\\ProgramData',
  'Epic', 'EpicGamesLauncher', 'Data', 'Manifests'
);

// Games we have config write support for
const SUPPORTED_GAMES = new Set([
  'Valorant', 'VALORANT', 'Counter-Strike 2', 'CS2',
  'Fortnite', 'Apex Legends', 'Call of Duty',
  'Minecraft', 'League of Legends', 'Dota 2',
  'Cyberpunk 2077', 'Elden Ring', 'Warzone',
  'Overwatch 2', 'Destiny 2', 'Rainbow Six Siege',
  'Marathon',
  'World of Warcraft',
]);

function parseSteamVdf(content) {
  const paths = [];
  const re = /"path"\s+"([^"]+)"/gi;
  let m;
  while ((m = re.exec(content)) !== null) {
    paths.push(m[1].replace(/\\\\/g, '\\'));
  }
  return paths;
}

function parseSteamAcf(content) {
  const name = content.match(/"name"\s+"([^"]+)"/)?.[1];
  const appid = content.match(/"appid"\s+"([^"]+)"/)?.[1];
  const installDir = content.match(/"installdir"\s+"([^"]+)"/)?.[1];
  return name && appid ? { name, appid, installDir } : null;
}

function detectSteamGames() {
  const games = [];
  let steamRoot = null;

  for (const p of STEAM_PATHS) {
    if (fs.existsSync(p)) { steamRoot = p; break; }
  }
  if (!steamRoot) return games;

  const vdfPath = path.join(steamRoot, 'steamapps', 'libraryfolders.vdf');
  const libPaths = [path.join(steamRoot, 'steamapps')];

  if (fs.existsSync(vdfPath)) {
    const extra = parseSteamVdf(fs.readFileSync(vdfPath, 'utf8'));
    extra.forEach((p) => libPaths.push(path.join(p, 'steamapps')));
  }

  for (const lib of libPaths) {
    if (!fs.existsSync(lib)) continue;
    const acfFiles = fs.readdirSync(lib).filter((f) => f.startsWith('appmanifest_') && f.endsWith('.acf'));
    for (const acf of acfFiles) {
      try {
        const data = parseSteamAcf(fs.readFileSync(path.join(lib, acf), 'utf8'));
        if (data) {
          games.push({
            name: data.name,
            platform: 'Steam',
            appid: data.appid,
            supported: SUPPORTED_GAMES.has(data.name),
          });
        }
      } catch {}
    }
  }
  return games;
}

function detectEpicGames() {
  const games = [];
  if (!fs.existsSync(EPIC_MANIFEST_DIR)) return games;

  const items = fs.readdirSync(EPIC_MANIFEST_DIR).filter((f) => f.endsWith('.item'));
  for (const item of items) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(EPIC_MANIFEST_DIR, item), 'utf8'));
      if (data.DisplayName && data.InstallLocation) {
        games.push({
          name: data.DisplayName,
          platform: 'Epic Games',
          appid: data.AppName,
          supported: SUPPORTED_GAMES.has(data.DisplayName),
        });
      }
    } catch {}
  }
  return games;
}

function detectGogGames() {
  const games = [];
  try {
    const output = execSync(
      'reg query "HKCU\\Software\\GOG.com\\Games" /s /v gameName 2>nul',
      { encoding: 'utf8', timeout: 5000 }
    );
    const matches = output.matchAll(/gameName\s+REG_SZ\s+(.+)/g);
    for (const m of matches) {
      const name = m[1].trim();
      games.push({ name, platform: 'GOG', appid: null, supported: SUPPORTED_GAMES.has(name) });
    }
  } catch {}
  return games;
}

function detectBattleNetGames() {
  const games = [];

  // Find WoW install path via registry, then fall back to common paths
  let wowInstall = null;
  try {
    const out = execSync(
      'reg query "HKLM\\SOFTWARE\\WOW6432Node\\Blizzard Entertainment\\World of Warcraft" /v InstallPath 2>nul',
      { encoding: 'utf8', timeout: 5000 }
    );
    const m = out.match(/InstallPath\s+REG_SZ\s+(.+)/);
    if (m) wowInstall = m[1].trim();
  } catch {}

  if (!wowInstall) {
    const candidates = [
      path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'World of Warcraft'),
      'C:\\World of Warcraft',
      'D:\\World of Warcraft',
      'E:\\World of Warcraft',
    ];
    wowInstall = candidates.find((p) => fs.existsSync(path.join(p, '_retail_'))) ?? null;
  }

  if (wowInstall) {
    games.push({ name: 'World of Warcraft', platform: 'Battle.net', appid: 'wow', supported: true, installPath: wowInstall });
  }

  return games;
}

function detectRiotGames() {
  const games = [];
  const riotBase = path.join(process.env.LOCALAPPDATA ?? '', 'Riot Games');
  if (fs.existsSync(riotBase)) {
    const dirs = fs.readdirSync(riotBase, { withFileTypes: true }).filter((d) => d.isDirectory());
    for (const d of dirs) {
      if (d.name.includes('Valorant') || d.name.includes('VALORANT')) {
        games.push({ name: 'Valorant', platform: 'Riot', appid: 'valorant', supported: true });
      }
      if (d.name.includes('League')) {
        games.push({ name: 'League of Legends', platform: 'Riot', appid: 'lol', supported: true });
      }
    }
  }
  return games;
}

async function detectGames() {
  const all = [
    ...detectSteamGames(),
    ...detectEpicGames(),
    ...detectGogGames(),
    ...detectRiotGames(),
    ...detectBattleNetGames(),
  ];

  // Deduplicate by name
  const seen = new Set();
  return all.filter((g) => {
    if (seen.has(g.name)) return false;
    seen.add(g.name);
    return true;
  });
}

module.exports = { detectGames };
