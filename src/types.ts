export type ItemType = 'box' | 'spool';
export type Material = 'PLA' | 'PETG' | 'ABS' | 'TPU' | 'Nylon' | 'ASA' | 'PC';
export type AISource = 'BARCODE' | 'AI' | null;

export interface InventoryItem {
  id: string;
  type: ItemType;
  brand: string;
  material: Material;
  color: string;
  weightGrams: number;
  serial: string;
  diameter?: number;
  remainingPct?: number;
  aiDetected: boolean;
  aiSource: AISource;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserPresence {
  name: string;
  lastSeen: number;
  status: 'online' | 'offline';
}
