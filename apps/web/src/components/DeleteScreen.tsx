import { useEffect, useState } from 'react';
import { ref, onValue, remove } from 'firebase/database';
import { db } from '../firebase';
import { FilamentItem } from '../types';

interface Props {
  user: string;
  onBack: () => void;
}

export default function DeleteScreen({ user: _user, onBack }: Props) {
  const [items, setItems] = useState<FilamentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const inventoryRef = ref(db, 'inventory');
    const unsub = onValue(inventoryRef, snap => {
      const data = snap.val() as Record<string, Omit<FilamentItem, 'id'>> | null;
      if (data) {
        setItems(
          Object.entries(data)
            .map(([id, v]) => ({ id, ...v }))
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      } else {
        setItems([]);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function handleDelete(id: string) {
    if (!confirm('Delete this item?')) return;
    setDeleting(id);
    try {
      await remove(ref(db, `inventory/${id}`));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div style={{ padding: '0 0 16px' }}>
      <div style={{
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        borderBottom: '1px solid var(--border)',
        background: 'white',
      }}>
        <button
          onClick={onBack}
          style={{ background: 'none', fontSize: 22, color: 'var(--text-muted)' }}
        >
          ←
        </button>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>Delete Items</h2>
        <span style={{
          marginLeft: 'auto', fontSize: 12,
          color: 'var(--text-muted)', background: 'var(--bg)',
          borderRadius: 8, padding: '2px 8px',
        }}>
          {items.length} items
        </span>
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading…</div>}
        {!loading && items.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No items.</div>
        )}
        {items.map(item => (
          <div
            key={item.id}
            style={{
              background: 'white',
              borderRadius: 10,
              padding: '10px 12px',
              boxShadow: 'var(--shadow)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              opacity: deleting === item.id ? 0.5 : 1,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                {item.brand} {item.material} {item.color}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {item.type === 'box' ? '📦' : '🧵'} {item.weightGrams}g
                {item.serial ? ` · ${item.serial}` : ''}
              </div>
              <div style={{ fontSize: 10, color: '#bbb', marginTop: 2 }}>
                by {item.createdBy} · {new Date(item.createdAt).toLocaleDateString()}
              </div>
            </div>
            <button
              onClick={() => handleDelete(item.id)}
              disabled={deleting === item.id}
              style={{
                background: 'var(--danger)',
                color: 'white',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 13,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {deleting === item.id ? '…' : 'Delete'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
