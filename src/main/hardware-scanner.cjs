'use strict';

const si = require('systeminformation');

const GPU_TIER_PATTERNS = {
  enthusiast: [
    /4090|4080\s*super|3090\s*ti|3090|titan\s*rtx|rx\s*7900\s*xtx|rx\s*6950\s*xt/i,
  ],
  high: [
    /4080|4070\s*ti|4070\s*super|3080|3070\s*ti|rx\s*7900\s*xt|rx\s*7800\s*xt|rx\s*6800\s*xt|rx\s*6900/i,
  ],
  mid: [
    /4070|4060\s*ti|3070|3060\s*ti|3060|rx\s*7700|rx\s*7600|rx\s*6700\s*xt|rx\s*6600/i,
  ],
  entry: [
    /4060|3050|1660|1650|rx\s*580|rx\s*570|rx\s*6500|arc\s*a\d{3}/i,
  ],
};

function classifyGPU(model = '', vramMB = 0) {
  for (const [tier, patterns] of Object.entries(GPU_TIER_PATTERNS)) {
    if (patterns.some((p) => p.test(model))) return tier;
  }
  if (vramMB >= 16384) return 'enthusiast';
  if (vramMB >= 10240) return 'high';
  if (vramMB >= 6144) return 'mid';
  if (vramMB >= 4096) return 'entry';
  return 'entry';
}

async function scanHardware() {
  const [cpu, graphics, mem, diskLayout, osInfo] = await Promise.all([
    si.cpu(),
    si.graphics(),
    si.mem(),
    si.diskLayout(),
    si.osInfo(),
  ]);

  const primaryGPU = graphics.controllers?.[0] ?? {};
  const gpuTier = classifyGPU(primaryGPU.model, primaryGPU.vram);

  const toGB = (bytes) => Math.round((bytes / 1024 / 1024 / 1024) * 10) / 10;

  return {
    cpu: {
      manufacturer: cpu.manufacturer,
      brand: cpu.brand,
      physicalCores: cpu.physicalCores,
      cores: cpu.cores,
      speedGHz: cpu.speed,
      speedMaxGHz: cpu.speedMax,
    },
    gpu: {
      vendor: primaryGPU.vendor,
      model: primaryGPU.model,
      vramMB: primaryGPU.vram,
      driverVersion: primaryGPU.driverVersion,
      tier: gpuTier,
      all: graphics.controllers?.map((c) => ({ vendor: c.vendor, model: c.model, vramMB: c.vram })),
    },
    ram: {
      totalGB: toGB(mem.total),
      freeGB: toGB(mem.free),
      usedGB: toGB(mem.used),
    },
    storage: diskLayout.map((d) => ({
      name: d.name,
      type: d.type,
      interfaceType: d.interfaceType,
      sizeGB: toGB(d.size),
    })),
    os: {
      platform: osInfo.platform,
      distro: osInfo.distro,
      release: osInfo.release,
      build: osInfo.build,
      arch: osInfo.arch,
    },
    scannedAt: new Date().toISOString(),
  };
}

module.exports = { scanHardware };
