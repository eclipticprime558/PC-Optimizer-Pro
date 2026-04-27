'use strict';

const Anthropic = require('@anthropic-ai/sdk');

// Hardcoded safety allowlist — Claude cannot recommend anything outside this list
const ALLOWED_HKCU_PATHS = new Set([
  'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VisualEffects',
  'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced',
  'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\People',
  'Control Panel\\Desktop',
  'Control Panel\\Desktop\\WindowMetrics',
  'System\\GameConfigStore',
  'Software\\Microsoft\\GameBar',
  'Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager',
  'Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Layers',
]);

const ALLOWED_HKLM_PATHS = new Set([
  'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile',
  'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games',
  'SYSTEM\\CurrentControlSet\\Services\\LanmanWorkstation\\Parameters',
  'SYSTEM\\CurrentControlSet\\Control\\PriorityControl',
]);

const ALLOWED_SERVICES = new Set([
  'SysMain', 'WSearch', 'DiagTrack', 'MapsBroker',
  'RetailDemo', 'XblAuthManager', 'XblGameSave', 'XboxNetApiSvc',
  'wuauserv', 'DoSvc', 'OneSyncSvc', 'Fax',
]);

function validateChange(change) {
  if (change.type === 'registry') {
    const allowed = change.hive === 'HKCU' ? ALLOWED_HKCU_PATHS : ALLOWED_HKLM_PATHS;
    return allowed.has(change.path);
  }
  if (change.type === 'service') {
    return ALLOWED_SERVICES.has(change.serviceName);
  }
  // power, cleanup, game_config are always allowed
  return true;
}

function buildPrompt(hardware, profile, games, fpsTarget, qualityPreference) {
  const gpuInfo = `${hardware.gpu.vendor ?? ''} ${hardware.gpu.model ?? 'Unknown GPU'} (${hardware.gpu.vramMB}MB VRAM, Tier: ${hardware.gpu.tier})`;
  const cpuInfo = `${hardware.cpu.manufacturer} ${hardware.cpu.brand} (${hardware.cpu.physicalCores}C/${hardware.cpu.cores}T @ ${hardware.cpu.speedGHz}GHz)`;
  const ramInfo = `${hardware.ram.totalGB}GB total`;
  const osInfo = `${hardware.os.distro} ${hardware.os.release} Build ${hardware.os.build}`;
  const storageInfo = hardware.storage.map((s) => `${s.sizeGB}GB ${s.interfaceType ?? s.type}`).join(', ');

  const isGaming = profile === 'gaming';
  const gameList = games?.length ? games.map((g) => (typeof g === 'string' ? g : g.name)).join(', ') : 'None specified';

  const schema = `
{
  "systemAnalysis": "string — 2 sentence summary of the system and its strengths/weaknesses",
  "gpuTier": "entry|mid|high|enthusiast",
  "recommendations": [
    {
      "id": "string — unique like rec_001",
      "title": "string — concise title",
      "description": "string — 2-3 sentences explaining what this does and why it helps",
      "category": "performance|gaming|visual|cleanup|network|startup",
      "riskLevel": "safe|moderate|advanced",
      "estimatedBenefit": "string — specific measurable benefit",
      "changes": [
        // Registry change:
        { "type": "registry", "hive": "HKCU|HKLM", "path": "exact\\registry\\path", "name": "ValueName", "dataType": "REG_DWORD|REG_SZ", "value": 1 }
        // OR Service change:
        { "type": "service", "serviceName": "ServiceName", "startType": "Disabled|Manual|Automatic" }
        // OR Power change:
        { "type": "power", "planName": "high_performance|balanced|power_saver" }
        // OR Cleanup:
        { "type": "cleanup", "cleanupType": "temp" }
      ]
    }
  ],
  ${isGaming ? `"gameSettings": {
    "GameName": {
      "summary": "string — why these settings work for this hardware",
      "recommendedPreset": "Low|Medium|High|Ultra|Custom",
      "targetFPS": ${fpsTarget},
      "settings": [
        { "name": "Setting Name", "value": "Value", "reason": "why" }
      ]
    }
  }` : '"gameSettings": {}'}
}`;

  const systemPrompt = isGaming
    ? `You are an expert PC gaming performance engineer. Generate safe, specific optimization recommendations for Windows gaming PCs.

CRITICAL RULES:
- Only recommend registry paths from this HKCU allowlist: ${JSON.stringify([...ALLOWED_HKCU_PATHS])}
- Only recommend registry paths from this HKLM allowlist: ${JSON.stringify([...ALLOWED_HKLM_PATHS])}
- Only recommend services from this allowlist: ${JSON.stringify([...ALLOWED_SERVICES])}
- Never recommend deleting user files, system files, or anything outside temp directories
- Provide at least 8 recommendations, up to 15
- Game settings must be specific per-game based on the GPU tier
- For the FPS target of ${fpsTarget}fps with ${qualityPreference} preference, calibrate settings accordingly
- Return ONLY valid JSON. No markdown, no explanation outside JSON.`
    : `You are an expert PC performance engineer specializing in business workstation optimization. Generate safe, specific recommendations for Windows business PCs.

CRITICAL RULES:
- Only recommend registry paths from this HKCU allowlist: ${JSON.stringify([...ALLOWED_HKCU_PATHS])}
- Only recommend registry paths from this HKLM allowlist: ${JSON.stringify([...ALLOWED_HKLM_PATHS])}
- Only recommend services from this allowlist: ${JSON.stringify([...ALLOWED_SERVICES])}
- Focus on: startup speed, RAM efficiency, junk cleanup, privacy, visual performance
- Never recommend deleting user files or system files
- Provide at least 8 recommendations, up to 15
- Return ONLY valid JSON. No markdown, no explanation outside JSON.`;

  const userMessage = `
PC Hardware Profile:
- CPU: ${cpuInfo}
- GPU: ${gpuInfo}
- RAM: ${ramInfo}
- Storage: ${storageInfo}
- OS: ${osInfo}

Optimization Profile: ${profile.toUpperCase()}
${isGaming ? `FPS Target: ${fpsTarget}\nQuality Preference: ${qualityPreference}\nInstalled Games: ${gameList}` : ''}

Respond with JSON matching this exact schema:
${schema}`;

  return { systemPrompt, userMessage };
}

async function getRecommendations(hardware, profile, games, fpsTarget, qualityPreference, apiKey) {
  const client = new Anthropic.default({ apiKey });

  const { systemPrompt, userMessage } = buildPrompt(hardware, profile, games, fpsTarget, qualityPreference);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  let raw = response.content[0]?.text ?? '';

  // Strip markdown code fences if present
  raw = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`AI returned invalid JSON: ${err.message}`);
  }

  // Safety filter: remove any recommendation whose changes include non-allowlisted paths
  const safe = (parsed.recommendations ?? []).filter((rec) => {
    if (!Array.isArray(rec.changes)) return true;
    return rec.changes.every(validateChange);
  });

  return {
    systemAnalysis: parsed.systemAnalysis ?? '',
    gpuTier: parsed.gpuTier ?? hardware.gpu.tier,
    recommendations: safe,
    gameSettings: parsed.gameSettings ?? {},
  };
}

module.exports = { getRecommendations };
