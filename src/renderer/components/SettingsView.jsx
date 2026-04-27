import React, { useState } from 'react';
import { Key, Eye, EyeOff, Save, ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';

export default function SettingsView({ settings, onSave, onBack }) {
  const [apiKey, setApiKey] = useState(settings?.apiKey ?? '');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave({ ...settings, apiKey });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-xl mx-auto p-6 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="btn-secondary py-2 px-3">
          <ArrowLeft size={16} />
        </button>
        <h2 className="text-xl font-bold text-slate-100">Settings</h2>
      </div>

      {/* API Key */}
      <div className="card flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Key size={18} className="text-blue-400" />
          <div>
            <p className="font-semibold text-slate-200">Anthropic API Key</p>
            <p className="text-xs text-slate-500 mt-0.5">Required to generate AI recommendations</p>
          </div>
        </div>

        <div className="relative">
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-api03-..."
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-200 font-mono placeholder:text-slate-600 focus:outline-none focus:border-blue-500 pr-10"
          />
          <button
            onClick={() => setShowKey((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
          >
            {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-3 flex items-start gap-2">
          <ShieldCheck size={14} className="text-green-400 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-400 leading-relaxed">
            Your API key is stored locally on this machine in your AppData folder.
            It is only sent to Anthropic's API when you request recommendations.
            It is never uploaded anywhere else.
          </p>
        </div>

        <a
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 w-fit"
        >
          <ExternalLink size={12} /> Get an API key from console.anthropic.com
        </a>
      </div>

      {/* Pricing info */}
      <div className="card bg-slate-900/50">
        <p className="text-xs font-semibold text-slate-400 mb-2">Estimated cost per analysis</p>
        <p className="text-xs text-slate-500 leading-relaxed">
          Each full scan + AI analysis uses approximately 3,000–6,000 tokens total.
          At claude-sonnet-4-6 pricing this is <strong className="text-slate-300">less than $0.10 per scan</strong>.
          You pay only for what you use — no monthly subscription.
        </p>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {saving ? 'Saving...' : saved ? '✓ Saved!' : (
          <><Save size={16} /> Save Settings</>
        )}
      </button>
    </div>
  );
}
