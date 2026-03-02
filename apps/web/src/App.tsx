import { useState, useEffect } from 'react';
import LoginScreen from './components/LoginScreen';
import VaultScreen from './components/VaultScreen';
import AddEditModal from './components/AddEditModal';
import DeleteScreen from './components/DeleteScreen';
import CameraScreen from './components/CameraScreen';
import { FilamentItem, AIExtractResult } from './types';

export type Screen = 'vault' | 'delete' | 'camera';

export default function App() {
  const [user, setUser] = useState<string | null>(
    () => sessionStorage.getItem('spoolvault_user')
  );
  const [screen, setScreen] = useState<Screen>('vault');
  const [editItem, setEditItem] = useState<FilamentItem | null>(null);
  const [showAddEdit, setShowAddEdit] = useState(false);
  const [aiPrefill, setAiPrefill] = useState<Partial<AIExtractResult> | null>(null);

  useEffect(() => {
    if (user) sessionStorage.setItem('spoolvault_user', user);
    else sessionStorage.removeItem('spoolvault_user');
  }, [user]);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const handleAdd = (prefill?: Partial<AIExtractResult>) => {
    setEditItem(null);
    setAiPrefill(prefill || null);
    setShowAddEdit(true);
  };

  const handleEdit = (item: FilamentItem) => {
    setEditItem(item);
    setAiPrefill(null);
    setShowAddEdit(true);
  };

  const handleCameraScan = (result: Partial<AIExtractResult>) => {
    setScreen('vault');
    handleAdd(result);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      {/* Top nav */}
      <header style={{
        background: 'var(--purple)',
        color: 'white',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 8px rgba(108,71,255,0.3)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 22 }}>🧵</span>
          <span style={{ fontWeight: 700, fontSize: 18 }}>SpoolVault</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, opacity: 0.85 }}>{user}</span>
          <button
            onClick={() => setUser(null)}
            style={{
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: 8,
              padding: '4px 10px',
              fontSize: 12,
            }}
          >
            Logout
          </button>
        </div>
      </header>

      {/* Screen content */}
      <main style={{ flex: 1, overflow: 'auto' }}>
        {screen === 'vault' && (
          <VaultScreen
            user={user}
            onAdd={handleAdd}
            onEdit={handleEdit}
            onOpenCamera={() => setScreen('camera')}
            onOpenDelete={() => setScreen('delete')}
          />
        )}
        {screen === 'delete' && (
          <DeleteScreen
            user={user}
            onBack={() => setScreen('vault')}
          />
        )}
        {screen === 'camera' && (
          <CameraScreen
            user={user}
            onBack={() => setScreen('vault')}
            onScanResult={handleCameraScan}
          />
        )}
      </main>

      {/* Bottom nav */}
      <nav style={{
        background: 'white',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        position: 'sticky',
        bottom: 0,
        zIndex: 100,
      }}>
        {[
          { id: 'vault' as Screen, icon: '📦', label: 'Vault' },
          { id: 'camera' as Screen, icon: '📷', label: 'Scan' },
          { id: 'delete' as Screen, icon: '🗑️', label: 'Delete' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setScreen(tab.id)}
            style={{
              flex: 1,
              padding: '10px 4px',
              background: 'none',
              borderTop: screen === tab.id ? '2px solid var(--purple)' : '2px solid transparent',
              color: screen === tab.id ? 'var(--purple)' : 'var(--text-muted)',
              fontSize: 11,
              fontWeight: screen === tab.id ? 700 : 400,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <span style={{ fontSize: 20 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Add/Edit modal */}
      {showAddEdit && (
        <AddEditModal
          user={user}
          item={editItem}
          aiPrefill={aiPrefill}
          onClose={() => { setShowAddEdit(false); setEditItem(null); setAiPrefill(null); }}
        />
      )}
    </div>
  );
}
