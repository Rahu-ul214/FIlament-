import { useState } from 'react';

interface Props {
  onClose: () => void;
  onLogout: () => void;
  currentUser: string;
}

export function SettingsModal({ onClose, onLogout, currentUser }: Props) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('anthropicApiKey') || '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (apiKey.trim()) {
      localStorage.setItem('anthropicApiKey', apiKey.trim());
    } else {
      localStorage.removeItem('anthropicApiKey');
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-gray-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl">
        <div className="px-4 pt-4 pb-2 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-white text-lg font-bold">Settings</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none p-1">✕</button>
        </div>

        <div className="p-4 space-y-5">
          {/* User info */}
          <div className="bg-gray-800 rounded-xl p-4">
            <p className="text-gray-400 text-sm mb-1">Logged in as</p>
            <p className="text-white font-semibold text-lg">{currentUser}</p>
            <button
              onClick={() => { onLogout(); onClose(); }}
              className="mt-3 w-full py-2 bg-gray-700 text-gray-200 rounded-lg text-sm font-semibold"
            >
              Switch User
            </button>
          </div>

          {/* API Key */}
          <div>
            <label className="text-gray-400 text-sm mb-2 block">Anthropic API Key (optional)</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-ant-…"
              className="w-full bg-gray-800 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            />
            <p className="text-gray-500 text-xs mt-2">
              🔒 Stored only in your browser's localStorage. Never sent anywhere except Anthropic's API when you use AI Capture.
            </p>
            <button
              onClick={handleSave}
              className={`mt-3 w-full py-2.5 rounded-xl font-semibold text-sm transition-colors ${saved ? 'bg-green-700 text-green-100' : 'bg-blue-600 text-white'}`}
            >
              {saved ? '✓ Saved!' : 'Save API Key'}
            </button>
          </div>
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
}
