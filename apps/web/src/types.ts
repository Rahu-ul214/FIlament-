export interface FilamentItem {
  id: string;
  type: 'box' | 'spool';
  brand: string;
  material: 'PLA' | 'PETG' | 'ABS' | 'TPU' | 'Nylon' | 'ASA' | 'PC';
  color: string;
  weightGrams: number;
  serial: string;
  // Spool-only
  diameterMm?: number;
  remainingPercent?: number;
  // Metadata
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  aiDetected?: boolean;
  aiSource?: 'BARCODE' | 'VISION' | null;
}

export type FilterTab = 'all' | 'box' | 'spool';

export interface AIFieldConfidence {
  brand?: 'HIGH' | 'MED' | 'LOW';
  material?: 'HIGH' | 'MED' | 'LOW';
  color?: 'HIGH' | 'MED' | 'LOW';
  weightGrams?: 'HIGH' | 'MED' | 'LOW';
  serial?: 'HIGH' | 'MED' | 'LOW';
  diameterMm?: 'HIGH' | 'MED' | 'LOW';
}

export interface AIExtractResult {
  brand?: string;
  material?: string;
  color?: string;
  weightGrams?: number;
  serial?: string;
  diameterMm?: number;
  type?: string;
  confidence?: AIFieldConfidence;
  aiSource?: 'BARCODE' | 'VISION';
}
