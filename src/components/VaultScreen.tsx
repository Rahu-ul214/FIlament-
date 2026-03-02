import { useState, useMemo } from 'react';
import type { InventoryItem } from '../types';
import { ItemCard } from './ItemCard';
import { ItemModal } from './ItemModal';

type Tab = 'all' | 'boxes' | 'spools';

interface Props {
  items: InventoryItem[];
  loading: boolean;
  currentUser: string;
  onAdd: (item: Omit<InventoryItem, 'id'> | Omit<InventoryItem, 'id'>[]) => void;
  onUpdate: (id: string, updates: Partial<InventoryItem>) => void;
  onDelete: (id: string) => void;
  onDeleteMany: (ids: string[]) => void;
  onOpenCamera: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function VaultScreen({ items, loading, currentUser, onAdd, onUpdate, onDelete, onDeleteMany, onOpenCamera, onOpenSettings, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      if (tab === 'boxes' && item.type !== 'box') return false;
      if (tab === 'spools' && item.type !== 'spool') return false;
      if (!q) return true;
      return [item.brand, item.color, item.material, item.serial].some((f) => f?.toLowerCase().includes(q));
    });
  }, [items, tab, search]);

  const stats = useMemo(() => ({
    boxes: items.filter((i) => i.type === 'box').length,
    spools: items.filter((i) => i.type === 'spool').length,
    empty: items.filter((i) => i.type === 'spool' && i.remainingPct === 0).length,
  }), [items]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (!selected.size) return;
    if (confirm(`Delete ${selected.size} item(s)?`)) {
      onDeleteMany(Array.from(selected));
      setSelected(new Set());
      setSelectionMode(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-gray-900 border-b border-gray-700 px-4 pt-4 pb-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-white font-bold text-xl">SpoolVault</h1>
            <p className="text-gray-500 text-xs">Hello, {currentUser}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={onOpenSettings} className="p-2 text-gray-400 text-xl">⚙️</button>
            <button onClick={onLogout} className="p-2 text-gray-400 text-sm">Out</button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-3 mb-3">
          <StatBadge label="Boxes" value={stats.boxes} color="amber" />
          <StatBadge label="Spools" value={stats.spools} color="teal" />
          <StatBadge label="Empty" value={stats.empty} color="red" />
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, color, material, serial…"
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-2.5 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 -mx-4">
          {(['all', 'boxes', 'spools'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-semibold capitalize border-b-2 transition-colors ${tab === t ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-500'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
        {loading && (
          <div className="text-center text-gray-500 py-10">Loading…</div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-center text-gray-500 py-10">
            {search ? 'No items match your search.' : 'No items yet. Add your first spool!'}
          </div>
        )}
        {filtered.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            onEdit={setEditItem}
            selected={selected.has(item.id)}
            onSelect={toggleSelect}
            selectionMode={selectionMode}
          />
        ))}
      </div>

      {/* FAB area */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg p-4 bg-gradient-to-t from-gray-900 via-gray-900/90 to-transparent flex gap-3">
        {selectionMode ? (
          <>
            <button
              onClick={() => { setSelectionMode(false); setSelected(new Set()); }}
              className="flex-1 py-3 rounded-xl bg-gray-700 text-gray-200 font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={selected.size === 0}
              className="flex-1 py-3 rounded-xl bg-red-700 text-white font-semibold disabled:opacity-40"
            >
              Delete ({selected.size})
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setSelectionMode(true)}
              className="px-4 py-3 rounded-xl bg-gray-700 text-gray-300 font-semibold text-sm"
            >
              Select
            </button>
            <button
              onClick={onOpenCamera}
              className="px-4 py-3 rounded-xl bg-gray-700 text-gray-300 font-semibold text-sm"
            >
              📷 Scan
            </button>
            <button
              onClick={() => setShowAdd(true)}
              className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold text-lg"
            >
              + Add
            </button>
          </>
        )}
      </div>

      {/* Modals */}
      {(showAdd || editItem) && (
        <ItemModal
          item={editItem}
          currentUser={currentUser}
          onSave={(data) => {
            if (editItem) {
              const updates = data as Omit<InventoryItem, 'id'>;
              onUpdate(editItem.id, updates);
            } else {
              onAdd(data);
            }
            setShowAdd(false);
            setEditItem(null);
          }}
          onDelete={(id) => { onDelete(id); setEditItem(null); }}
          onClose={() => { setShowAdd(false); setEditItem(null); }}
        />
      )}
    </div>
  );
}

function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  const colorClasses: Record<string, string> = {
    amber: 'bg-amber-900/50 text-amber-300',
    teal: 'bg-teal-900/50 text-teal-300',
    red: 'bg-red-900/50 text-red-300',
  };
  return (
    <div className={`flex-1 rounded-xl px-3 py-2 text-center ${colorClasses[color]}`}>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs">{label}</p>
    </div>
  );
}
