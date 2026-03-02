import React, { useState } from 'react';
import type { InventoryItem, Material, ItemType, AISource } from '../types';

const MATERIALS: Material[] = ['PLA', 'PETG', 'ABS', 'TPU', 'Nylon', 'ASA', 'PC'];

interface Props {
  item?: InventoryItem | null;
  prefill?: Partial<InventoryItem>;
  currentUser: string;
  onSave: (item: Omit<InventoryItem, 'id'> | Omit<InventoryItem, 'id'>[]) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const defaultForm = {
  type: 'box' as ItemType,
  brand: '',
  material: 'PLA' as Material,
  color: '',
  weightGrams: 1000,
  serial: '',
  diameter: 1.75,
  remainingPct: 100,
  batchQty: 1,
};

function buildInitialForm(item?: InventoryItem | null, prefill?: Partial<InventoryItem>) {
  if (item) {
    return {
      type: item.type,
      brand: item.brand,
      material: item.material,
      color: item.color,
      weightGrams: item.weightGrams,
      serial: item.serial,
      diameter: item.diameter ?? 1.75,
      remainingPct: item.remainingPct ?? 100,
      batchQty: 1,
    };
  }
  if (prefill) {
    return {
      ...defaultForm,
      ...prefill,
      diameter: prefill.diameter ?? 1.75,
      remainingPct: prefill.remainingPct ?? 100,
      batchQty: 1,
    };
  }
  return { ...defaultForm };
}

export function ItemModal({ item, prefill, currentUser, onSave, onDelete, onClose }: Props) {
  const [form, setForm] = useState(() => buildInitialForm(item, prefill));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.brand.trim()) errs.brand = 'Required';
    if (!form.color.trim()) errs.color = 'Required';
    if (!form.material) errs.material = 'Required';
    if (form.weightGrams <= 0) errs.weightGrams = 'Must be > 0';
    return errs;
  };

  const handleSave = () => {
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    const now = Date.now();
    const base: Omit<InventoryItem, 'id'> = {
      type: form.type,
      brand: form.brand.trim(),
      material: form.material,
      color: form.color.trim(),
      weightGrams: form.weightGrams,
      serial: form.serial.trim(),
      aiDetected: prefill?.aiDetected ?? item?.aiDetected ?? false,
      aiSource: prefill?.aiSource ?? item?.aiSource ?? null as AISource,
      createdBy: item?.createdBy ?? currentUser,
      createdAt: item?.createdAt ?? now,
      updatedAt: now,
    };

    if (form.type === 'spool') {
      base.diameter = form.diameter;
      base.remainingPct = form.remainingPct;
    }

    if (!item && form.type === 'box' && form.batchQty > 1) {
      const items = Array.from({ length: form.batchQty }, (_, i) => ({
        ...base,
        serial: form.serial ? `${form.serial}-${String(i + 1).padStart(2, '0')}` : `BATCH-${String(i + 1).padStart(2, '0')}`,
      }));
      onSave(items);
    } else {
      onSave(base);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-gray-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-900 px-4 pt-4 pb-2 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-white text-lg font-bold">{item ? 'Edit Item' : 'Add Item'}</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl leading-none p-1">✕</button>
        </div>

        <div className="p-4 space-y-4">
          {/* Type */}
          <div>
            <label className="text-gray-400 text-sm mb-1 block">Type</label>
            <div className="flex gap-2">
              {(['box', 'spool'] as ItemType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setForm((prev) => ({ ...prev, type: t }))}
                  className={`flex-1 py-2 rounded-xl font-semibold text-sm transition-colors ${form.type === t ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                >
                  {t === 'box' ? '📦 Unopened Box' : '🧵 Opened Spool'}
                </button>
              ))}
            </div>
          </div>

          {/* Brand */}
          <Field label="Brand" error={errors.brand}>
            <input
              type="text"
              value={form.brand}
              onChange={set('brand')}
              placeholder="e.g. Bambu Lab"
              className="input-field"
            />
          </Field>

          {/* Material */}
          <Field label="Material" error={errors.material}>
            <select value={form.material} onChange={set('material')} className="input-field">
              {MATERIALS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>

          {/* Color */}
          <Field label="Color" error={errors.color}>
            <input
              type="text"
              value={form.color}
              onChange={set('color')}
              placeholder="e.g. Matte Black"
              className="input-field"
            />
          </Field>

          {/* Weight */}
          <Field label="Weight (grams)" error={errors.weightGrams}>
            <input
              type="number"
              value={form.weightGrams}
              onChange={set('weightGrams')}
              min={1}
              className="input-field"
            />
          </Field>

          {/* Serial */}
          <Field label="Serial / Barcode">
            <input
              type="text"
              value={form.serial}
              onChange={set('serial')}
              placeholder="Optional"
              className="input-field"
            />
          </Field>

          {/* Spool-only fields */}
          {form.type === 'spool' && (
            <>
              <Field label="Diameter (mm)">
                <input
                  type="number"
                  value={form.diameter}
                  onChange={set('diameter')}
                  step={0.05}
                  min={0.1}
                  className="input-field"
                />
              </Field>
              <Field label="Remaining (%)">
                <input
                  type="range"
                  value={form.remainingPct}
                  onChange={set('remainingPct')}
                  min={0}
                  max={100}
                  className="w-full accent-blue-500"
                />
                <p className="text-center text-white font-bold text-lg">{form.remainingPct}%</p>
              </Field>
            </>
          )}

          {/* Box batch quantity */}
          {form.type === 'box' && !item && (
            <Field label="Batch Quantity">
              <input
                type="number"
                value={form.batchQty}
                onChange={set('batchQty')}
                min={1}
                max={100}
                className="input-field"
              />
              {form.batchQty > 1 && (
                <p className="text-gray-400 text-xs mt-1">Will create {form.batchQty} items with serial suffixes -01, -02…</p>
              )}
            </Field>
          )}
        </div>

        <div className="sticky bottom-0 bg-gray-900 p-4 border-t border-gray-700 flex gap-3">
          {item && onDelete && (
            <button
              onClick={() => { if (confirm('Delete this item?')) onDelete(item.id); }}
              className="px-4 py-3 rounded-xl bg-red-800 text-red-100 font-semibold text-sm"
            >
              Delete
            </button>
          )}
          <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-gray-700 text-gray-200 font-semibold">Cancel</button>
          <button onClick={handleSave} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-semibold">Save</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-gray-400 text-sm mb-1 block">{label}</label>
      {children}
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
