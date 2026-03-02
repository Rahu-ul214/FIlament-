import { useState } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { VaultScreen } from './components/VaultScreen';
import { CameraScreen } from './components/CameraScreen';
import { ItemModal } from './components/ItemModal';
import { SettingsModal } from './components/SettingsModal';
import { useUser } from './hooks/useUser';
import { useInventory } from './hooks/useInventory';
import type { InventoryItem } from './types';

type Screen = 'vault' | 'camera' | 'settings';

export default function App() {
  const { currentUser, login, logout } = useUser();
  const { items, loading, addItem, addItems, updateItem, deleteItem, deleteItems } = useInventory();
  const [screen, setScreen] = useState<Screen>('vault');
  const [cameraPreFill, setCameraPreFill] = useState<Partial<InventoryItem> | null>(null);

  if (!currentUser) {
    return <LoginScreen onLogin={login} />;
  }

  const handleAdd = async (data: Omit<InventoryItem, 'id'> | Omit<InventoryItem, 'id'>[]) => {
    if (Array.isArray(data)) {
      await addItems(data);
    } else {
      await addItem(data);
    }
  };

  const handleCameraCapture = (data: Partial<InventoryItem>) => {
    setCameraPreFill(data);
    setScreen('vault');
  };

  return (
    <>
      {screen === 'camera' ? (
        <CameraScreen
          onCapture={handleCameraCapture}
          onClose={() => setScreen('vault')}
        />
      ) : (
        <VaultScreen
          items={items}
          loading={loading}
          currentUser={currentUser}
          onAdd={handleAdd}
          onUpdate={updateItem}
          onDelete={deleteItem}
          onDeleteMany={deleteItems}
          onOpenCamera={() => setScreen('camera')}
          onOpenSettings={() => setScreen('settings')}
          onLogout={logout}
        />
      )}

      {cameraPreFill && currentUser && (
        <ItemModal
          prefill={cameraPreFill}
          currentUser={currentUser}
          onSave={async (data) => {
            await handleAdd(data);
            setCameraPreFill(null);
          }}
          onClose={() => setCameraPreFill(null)}
        />
      )}

      {screen === 'settings' && (
        <SettingsModal
          currentUser={currentUser}
          onClose={() => setScreen('vault')}
          onLogout={logout}
        />
      )}
    </>
  );
}
