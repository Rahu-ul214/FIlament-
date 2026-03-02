
import type { InventoryItem } from '../types';

interface Props {
  item: InventoryItem;
  onEdit: (item: InventoryItem) => void;
  selected?: boolean;
  onSelect?: (id: string) => void;
  selectionMode?: boolean;
}

const MATERIAL_COLORS: Record<string, string> = {
  PLA: 'bg-green-600',
  PETG: 'bg-blue-600',
  ABS: 'bg-orange-600',
  TPU: 'bg-purple-600',
  Nylon: 'bg-yellow-600',
  ASA: 'bg-red-600',
  PC: 'bg-cyan-600',
};

export function ItemCard({ item, onEdit, selected, onSelect, selectionMode }: Props) {
  const matColor = MATERIAL_COLORS[item.material] || 'bg-gray-600';

  return (
    <div
      className={`bg-gray-800 rounded-xl p-4 mb-3 active:bg-gray-700 transition-colors ${selected ? 'ring-2 ring-blue-500' : ''}`}
      onClick={() => selectionMode ? onSelect?.(item.id) : onEdit(item)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.type === 'box' ? 'bg-amber-700 text-amber-100' : 'bg-teal-700 text-teal-100'}`}>
              {item.type === 'box' ? 'BOX' : 'SPOOL'}
            </span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${matColor} text-white`}>
              {item.material}
            </span>
            {item.aiDetected && item.aiSource && (
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.aiSource === 'AI' ? 'bg-violet-700 text-violet-100' : 'bg-cyan-700 text-cyan-100'}`}>
                {item.aiSource}
              </span>
            )}
          </div>
          <p className="text-white font-semibold truncate">{item.brand} – {item.color}</p>
          <p className="text-gray-400 text-sm">{item.weightGrams}g {item.serial ? `· ${item.serial}` : ''}</p>
          {item.type === 'spool' && item.remainingPct !== undefined && (
            <div className="mt-2">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Remaining</span>
                <span>{item.remainingPct}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full ${item.remainingPct === 0 ? 'bg-red-500' : 'bg-green-500'}`}
                  style={{ width: `${item.remainingPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
        {selectionMode && (
          <div className={`ml-3 mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected ? 'border-blue-500 bg-blue-500' : 'border-gray-500'}`}>
            {selected && <span className="text-white text-xs">✓</span>}
          </div>
        )}
      </div>
    </div>
  );
}
