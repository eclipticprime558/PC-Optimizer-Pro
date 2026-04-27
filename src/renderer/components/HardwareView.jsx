import React from 'react';
import { Cpu, MonitorDot, MemoryStick, HardDrive, Globe } from 'lucide-react';

function Stat({ label, value, sub }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-200">{value ?? '—'}</p>
      {sub && <p className="text-xs text-slate-600">{sub}</p>}
    </div>
  );
}

function Section({ icon: Icon, color, title, children }) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-8 h-8 rounded-lg ${color} bg-opacity-20 flex items-center justify-center`}>
          <Icon size={16} className={color.replace('bg-', 'text-').replace('/20', '')} />
        </div>
        <h3 className="font-semibold text-slate-200">{title}</h3>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{children}</div>
    </div>
  );
}

const TIER_COLORS = {
  enthusiast: 'text-purple-400 bg-purple-950 border-purple-800',
  high:       'text-blue-400 bg-blue-950 border-blue-800',
  mid:        'text-green-400 bg-green-950 border-green-800',
  entry:      'text-slate-400 bg-slate-800 border-slate-700',
};

export default function HardwareView({ hardware }) {
  if (!hardware) {
    return (
      <div className="flex items-center justify-center h-full text-slate-600">
        <p>Run a scan to view hardware details.</p>
      </div>
    );
  }

  const { cpu, gpu, ram, storage, os } = hardware;
  const tierClass = TIER_COLORS[gpu?.tier] ?? TIER_COLORS.entry;

  return (
    <div className="max-w-3xl mx-auto p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-100">Hardware Profile</h2>
        {gpu?.tier && (
          <span className={`text-xs font-bold px-3 py-1 rounded-full border capitalize ${tierClass}`}>
            {gpu.tier} GPU Tier
          </span>
        )}
      </div>

      <Section icon={Cpu} color="bg-blue-500" title="Processor">
        <Stat label="Name" value={cpu?.brand} />
        <Stat label="Manufacturer" value={cpu?.manufacturer} />
        <Stat label="Cores / Threads" value={`${cpu?.physicalCores}C / ${cpu?.cores}T`} />
        <Stat label="Base Clock" value={`${cpu?.speedGHz} GHz`} />
        <Stat label="Max Clock" value={cpu?.speedMaxGHz ? `${cpu.speedMaxGHz} GHz` : '—'} />
      </Section>

      <Section icon={MonitorDot} color="bg-purple-500" title="Graphics">
        <Stat label="Model" value={gpu?.model} />
        <Stat label="Vendor" value={gpu?.vendor} />
        <Stat label="VRAM" value={gpu?.vramMB ? `${Math.round(gpu.vramMB / 1024)}GB` : '—'} />
        <Stat label="Driver" value={gpu?.driverVersion} />
        {gpu?.all?.length > 1 && (
          <Stat label="Additional GPUs" value={gpu.all.slice(1).map((g) => g.model).join(', ')} />
        )}
      </Section>

      <Section icon={MemoryStick} color="bg-green-500" title="Memory">
        <Stat label="Total RAM" value={`${ram?.totalGB} GB`} />
        <Stat label="Used" value={`${ram?.usedGB} GB`} />
        <Stat label="Free" value={`${ram?.freeGB} GB`} />
      </Section>

      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
            <HardDrive size={16} className="text-orange-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Storage</h3>
        </div>
        <div className="flex flex-col gap-2">
          {storage?.map((disk, i) => (
            <div key={i} className="flex items-center justify-between bg-slate-800 rounded-lg px-4 py-2.5">
              <div>
                <p className="text-sm font-medium text-slate-200">{disk.name || `Disk ${i + 1}`}</p>
                <p className="text-xs text-slate-500">{disk.interfaceType ?? disk.type}</p>
              </div>
              <p className="text-sm font-semibold text-slate-300">{disk.sizeGB} GB</p>
            </div>
          ))}
        </div>
      </div>

      <Section icon={Globe} color="bg-slate-500" title="Operating System">
        <Stat label="OS" value={os?.distro} />
        <Stat label="Version" value={os?.release} />
        <Stat label="Build" value={os?.build} />
        <Stat label="Architecture" value={os?.arch} />
      </Section>
    </div>
  );
}
