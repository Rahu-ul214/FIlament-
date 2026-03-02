import { useState } from 'react';

const TEAM = ['Benjamin', 'Christian', 'Rahul'];

interface Props {
  onLogin: (name: string) => void;
}

export default function LoginScreen({ onLogin }: Props) {
  const [selected, setSelected] = useState('');

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      background: 'linear-gradient(135deg, #6c47ff 0%, #3b1fa8 100%)',
    }}>
      <div style={{
        background: 'white',
        borderRadius: 20,
        padding: 32,
        width: '100%',
        maxWidth: 360,
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🧵</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--purple)', marginBottom: 4 }}>
          SpoolVault
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 28, fontSize: 14 }}>
          Filament Inventory
        </p>

        <label style={{ display: 'block', textAlign: 'left', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>
          Who are you?
        </label>
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 14px',
            borderRadius: 10,
            border: '2px solid var(--border)',
            fontSize: 15,
            marginBottom: 20,
            background: 'white',
            color: selected ? 'var(--text)' : 'var(--text-muted)',
            appearance: 'auto',
          }}
        >
          <option value="">Select your name…</option>
          {TEAM.map(name => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>

        <button
          onClick={() => selected && onLogin(selected)}
          disabled={!selected}
          style={{
            width: '100%',
            padding: '14px',
            background: selected ? 'var(--purple)' : 'var(--border)',
            color: selected ? 'white' : 'var(--text-muted)',
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 700,
            transition: 'background 0.2s',
          }}
        >
          Enter Vault
        </button>
      </div>
    </div>
  );
}
