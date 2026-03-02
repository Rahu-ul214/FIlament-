import { useState } from 'react';

const TEAM_MEMBERS = ['Benjamin', 'Christian', 'Rahul'];

interface Props {
  onLogin: (name: string) => void;
}

export function LoginScreen({ onLogin }: Props) {
  const [selected, setSelected] = useState('');

  const handleLogin = () => {
    if (selected) onLogin(selected);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🧵</div>
          <h1 className="text-3xl font-bold text-white">SpoolVault</h1>
          <p className="text-gray-400 mt-2">Lindner Filament Inventory</p>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 shadow-xl">
          <h2 className="text-white text-lg font-semibold mb-4">Who are you?</h2>

          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full bg-gray-700 text-white rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
          >
            <option value="">Select team member…</option>
            {TEAM_MEMBERS.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <button
            onClick={handleLogin}
            disabled={!selected}
            className="w-full bg-blue-600 text-white rounded-xl py-3 text-base font-semibold disabled:opacity-40 disabled:cursor-not-allowed active:bg-blue-700 transition-colors"
          >
            Enter Vault
          </button>
        </div>
      </div>
    </div>
  );
}
