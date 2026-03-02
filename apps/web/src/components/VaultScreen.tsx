import { useEffect, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';
import { FilamentItem, FilterTab, AIExtractResult } from '../types';

interface Props {
  user: string;
  onAdd: (prefill?: Partial<AIExtractResult>) => void;
  onEdit: (item: FilamentItem) => void;
  onOpenCamera: () => void;
  onOpenDelete: () => void;
}

function materialColor(m: string) {
  const map: Record<string, string> = {
    PLA: '#4caf50', PETG: '#2196f3', ABS: '#ff5722',
    TPU: '#9c27b0', Nylon: '#607d8b', ASA: '#ff9800', PC: '#795548',
  };
  return map[m] || '#999';
}

export default function VaultScreen({ user: _user, onAdd, onEdit, onOpenCamera, onOpenDelete }: Props) {
  const [items, setItems] = useState<FilamentItem[]>([]);
  const [tab, setTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const inventoryRef = ref(db, 'inventory');
    const unsub = onValue(inventoryRef, snap => {
      const data = snap.val() as Record<string, Omit<FilamentItem, 'id'>> | null;
      if (data) {
        setItems(Object.entries(data).map(([id, v]) => ({ id, ...v })));
      } else {
        setItems([]);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = items.filter(item => {
    if (tab === 'box' && item.type !== 'box') return false;
    if (tab === 'spool' && item.type !== 'spool') return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        item.brand?.toLowerCase().includes(q) ||
        item.material?.toLowerCase().includes(q) ||
        item.color?.toLowerCase().includes(q) ||
        item.serial?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const boxes = items.filter(i => i.type === 'box').length;
  const spools = items.filter(i => i.type === 'spool').length;
  const empty = items.filter(i => i.type === 'spool' && i.remainingPercent === 0).length;

  return (
    <div style={{ padding: '0 0 16px' }}>
      {/* Stats */}
      <div style={{
        display: 'flex',
        gap: 8,
        padding: '12px 12px 4px',
      }}>
        {[
          { label: 'Boxes', value: boxes, color: '#2196f3' },
          { label: 'Spools', value: spools, color: '#6c47ff' },
          { label: 'Empty', value: empty, color: '#e53935' },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1,
            background: 'white',
            borderRadius: 10,
            padding: '10px 8px',
            textAlign: 'center',
            boxShadow: 'var(--shadow)',
          }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ padding: '8px 12px' }}>
        <input
          type="search"
          placeholder="Search brand, material, color, serial…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 10,
            border: '1.5px solid var(--border)',
            fontSize: 14,
            background: 'white',
          }}
        />
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', padding: '4px 12px', gap: 6 }}>
        {(['all', 'box', 'spool'] as FilterTab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '7px 16px',
              borderRadius: 20,
              background: tab === t ? 'var(--purple)' : 'white',
              color: tab === t ? 'white' : 'var(--text-muted)',
              border: `1.5px solid ${tab === t ? 'var(--purple)' : 'var(--border)'}`,
              fontSize: 13,
              fontWeight: tab === t ? 700 : 400,
            }}
          >
            {t === 'all' ? 'All' : t === 'box' ? 'Boxes' : 'Spools'}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button
          onClick={() => onAdd()}
          style={{
            padding: '7px 14px',
            borderRadius: 20,
            background: 'var(--purple)',
            color: 'white',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          + Add
        </button>
        <button
          onClick={onOpenCamera}
          style={{
            padding: '7px 12px',
            borderRadius: 20,
            background: 'white',
            border: '1.5px solid var(--border)',
            fontSize: 18,
          }}
          title="Scan"
        >
          📷
        </button>
        <button
          onClick={onOpenDelete}
          style={{
            padding: '7px 12px',
            borderRadius: 20,
            background: 'white',
            border: '1.5px solid var(--border)',
            fontSize: 18,
          }}
          title="Delete"
        >
          🗑️
        </button>
      </div>

      {/* List */}
      <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {loading && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            Loading…
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
            {items.length === 0 ? 'No items yet. Add your first spool!' : 'No results.'}
          </div>
        )}
        {filtered.map(item => (
          <div
            key={item.id}
            onClick={() => onEdit(item)}
            style={{
              background: 'white',
              borderRadius: 12,
              padding: '12px 14px',
              boxShadow: 'var(--shadow)',
              cursor: 'pointer',
              display: 'flex',
              gap: 12,
              alignItems: 'flex-start',
              borderLeft: `4px solid ${materialColor(item.material)}`,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{item.brand}</span>
                <span style={{
                  background: materialColor(item.material),
                  color: 'white',
                  borderRadius: 6,
                  padding: '1px 7px',
                  fontSize: 11,
                  fontWeight: 700,
                }}>
                  {item.material}
                </span>
                <span style={{
                  background: item.type === 'box' ? '#e3f2fd' : '#ede9ff',
                  color: item.type === 'box' ? '#1565c0' : '#4527a0',
                  borderRadius: 6,
                  padding: '1px 7px',
                  fontSize: 11,
                  fontWeight: 600,
                }}>
                  {item.type === 'box' ? '📦 Box' : '🧵 Spool'}
                </span>
                {item.aiDetected && (
                  <span style={{
                    background: '#fff3e0',
                    color: '#e65100',
                    borderRadius: 6,
                    padding: '1px 7px',
                    fontSize: 10,
                  }}>
                    {item.aiSource === 'BARCODE' ? '⬛ BC' : '🤖 AI'}
                  </span>
                )}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 3 }}>
                {item.color} · {item.weightGrams}g
                {item.diameterMm ? ` · ⌀${item.diameterMm}mm` : ''}
                {item.type === 'spool' && item.remainingPercent !== undefined
                  ? ` · ${item.remainingPercent}%`
                  : ''}
              </div>
              {item.serial && (
                <div style={{ fontSize: 11, color: '#999', marginTop: 2, fontFamily: 'monospace' }}>
                  {item.serial}
                </div>
              )}
            </div>
            {item.type === 'spool' && item.remainingPercent !== undefined && (
              <div style={{ textAlign: 'center', minWidth: 44 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: `conic-gradient(${item.remainingPercent === 0 ? '#e53935' : 'var(--purple)'} ${item.remainingPercent * 3.6}deg, #eee 0deg)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  fontWeight: 700,
                  color: item.remainingPercent === 0 ? '#e53935' : 'var(--text)',
                }}>
                  {item.remainingPercent}%
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
