import { useState } from 'react';
import { ref, set, push, update } from 'firebase/database';
import { db } from '../firebase';
import { FilamentItem, AIExtractResult, AIFieldConfidence } from '../types';

interface Props {
  user: string;
  item: FilamentItem | null;
  aiPrefill: Partial<AIExtractResult> | null;
  onClose: () => void;
}

const MATERIALS = ['PLA', 'PETG', 'ABS', 'TPU', 'Nylon', 'ASA', 'PC'] as const;

function ConfBadge({ level }: { level?: string }) {
  if (!level) return null;
  const styles: Record<string, { bg: string; color: string }> = {
    HIGH: { bg: '#e8f5e9', color: '#2e7d32' },
    MED: { bg: '#fff8e1', color: '#f57f17' },
    LOW: { bg: '#ffebee', color: '#c62828' },
  };
  const s = styles[level] || styles.LOW;
  return (
    <span style={{
      fontSize: 10,
      padding: '1px 5px',
      borderRadius: 4,
      background: s.bg,
      color: s.color,
      fontWeight: 700,
      marginLeft: 4,
    }}>
      {level}
    </span>
  );
}

export default function AddEditModal({ user, item, aiPrefill, onClose }: Props) {
  const isEdit = !!item;
  const conf = (aiPrefill?.confidence || {}) as AIFieldConfidence;

  const [type, setType] = useState<'box' | 'spool'>(
    item?.type || (aiPrefill?.type === 'spool' ? 'spool' : 'box')
  );
  const [brand, setBrand] = useState(item?.brand || aiPrefill?.brand || '');
  const [material, setMaterial] = useState(item?.material || aiPrefill?.material || 'PLA');
  const [color, setColor] = useState(item?.color || aiPrefill?.color || '');
  const [weightGrams, setWeightGrams] = useState(
    String(item?.weightGrams || aiPrefill?.weightGrams || '')
  );
  const [serial, setSerial] = useState(item?.serial || aiPrefill?.serial || '');
  const [diameterMm, setDiameterMm] = useState(
    String(item?.diameterMm || aiPrefill?.diameterMm || '1.75')
  );
  const [remainingPercent, setRemainingPercent] = useState(
    String(item?.remainingPercent ?? 100)
  );
  const [batchQty, setBatchQty] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (!brand.trim()) { setError('Brand is required'); return; }
    if (!color.trim()) { setError('Color is required'); return; }
    setSaving(true);
    setError('');

    const now = Date.now();
    const base = {
      type,
      brand: brand.trim(),
      material,
      color: color.trim(),
      weightGrams: Number(weightGrams) || 0,
      serial: serial.trim(),
      createdBy: user,
      updatedAt: now,
      aiDetected: !!aiPrefill || !!item?.aiDetected,
      aiSource: aiPrefill
        ? (aiPrefill.serial && aiPrefill.aiSource === 'BARCODE' ? 'BARCODE' : 'VISION')
        : item?.aiSource || null,
    };

    try {
      if (isEdit && item) {
        await update(ref(db, `inventory/${item.id}`), {
          ...base,
          ...(type === 'spool' && {
            diameterMm: Number(diameterMm) || 1.75,
            remainingPercent: Number(remainingPercent) ?? 100,
          }),
        });
      } else {
        const qty = type === 'box' ? Math.max(1, Math.min(99, Number(batchQty) || 1)) : 1;
        if (qty === 1) {
          const newRef = push(ref(db, 'inventory'));
          await set(newRef, {
            ...base,
            createdAt: now,
            ...(type === 'spool' && {
              diameterMm: Number(diameterMm) || 1.75,
              remainingPercent: Number(remainingPercent) ?? 100,
            }),
          });
        } else {
          // Batch: create multiple with -01, -02 suffix serials
          for (let i = 1; i <= qty; i++) {
            const newRef = push(ref(db, 'inventory'));
            const sfx = String(i).padStart(2, '0');
            await set(newRef, {
              ...base,
              serial: serial.trim() ? `${serial.trim()}-${sfx}` : '',
              createdAt: now,
            });
          }
        }
      }
      onClose();
    } catch (e) {
      setError(String(e));
      setSaving(false);
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'white',
        borderRadius: '20px 20px 0 0',
        padding: '20px 16px 32px',
        width: '100%',
        maxWidth: 480,
        maxHeight: '90dvh',
        overflowY: 'auto',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>
            {isEdit ? 'Edit Item' : 'Add Item'}
          </h2>
          <button onClick={onClose} style={{ fontSize: 22, background: 'none', color: 'var(--text-muted)' }}>✕</button>
        </div>

        {aiPrefill && (
          <div style={{
            background: '#fff3e0', borderRadius: 8, padding: '8px 12px',
            fontSize: 12, color: '#e65100', marginBottom: 12,
          }}>
            🤖 Fields pre-filled by AI — please verify before saving.
          </div>
        )}

        {/* Type selector */}
        {!isEdit && (
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Type</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['box', 'spool'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 10,
                    background: type === t ? 'var(--purple)' : 'white',
                    color: type === t ? 'white' : 'var(--text)',
                    border: `1.5px solid ${type === t ? 'var(--purple)' : 'var(--border)'}`,
                    fontWeight: 700, fontSize: 14,
                  }}
                >
                  {t === 'box' ? '📦 Box' : '🧵 Spool'}
                </button>
              ))}
            </div>
          </div>
        )}

        <Field label="Brand" conf={conf.brand}>
          <input value={brand} onChange={e => setBrand(e.target.value)} style={inputStyle} placeholder="e.g. Prusament" />
        </Field>

        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>
            Material <ConfBadge level={conf.material} />
          </label>
          <select value={material} onChange={e => setMaterial(e.target.value)} style={inputStyle}>
            {MATERIALS.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>

        <Field label="Color" conf={conf.color}>
          <input value={color} onChange={e => setColor(e.target.value)} style={inputStyle} placeholder="e.g. Galaxy Black" />
        </Field>

        <Field label="Weight (g)" conf={conf.weightGrams}>
          <input type="number" value={weightGrams} onChange={e => setWeightGrams(e.target.value)} style={inputStyle} placeholder="1000" min={0} />
        </Field>

        <Field label="Serial" conf={conf.serial}>
          <input value={serial} onChange={e => setSerial(e.target.value)} style={{ ...inputStyle, fontFamily: 'monospace' }} placeholder="e.g. 1234567890123" />
        </Field>

        {type === 'spool' && (
          <>
            <Field label="Diameter (mm)" conf={conf.diameterMm}>
              <input type="number" value={diameterMm} onChange={e => setDiameterMm(e.target.value)} style={inputStyle} step="0.05" placeholder="1.75" />
            </Field>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Remaining %</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="range" min={0} max={100} step={5}
                  value={remainingPercent}
                  onChange={e => setRemainingPercent(e.target.value)}
                  style={{ flex: 1 }}
                />
                <span style={{ fontSize: 14, fontWeight: 700, minWidth: 36, textAlign: 'right' }}>
                  {remainingPercent}%
                </span>
              </div>
            </div>
          </>
        )}

        {type === 'box' && !isEdit && (
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Batch Quantity</label>
            <input
              type="number" min={1} max={99}
              value={batchQty}
              onChange={e => setBatchQty(e.target.value)}
              style={inputStyle}
              placeholder="1"
            />
            {Number(batchQty) > 1 && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                Will create {batchQty} boxes with serial suffix -01 to -{String(Number(batchQty)).padStart(2, '0')}
              </div>
            )}
          </div>
        )}

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 10 }}>{error}</div>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            width: '100%', padding: 14,
            background: saving ? 'var(--border)' : 'var(--purple)',
            color: saving ? 'var(--text-muted)' : 'white',
            borderRadius: 12, fontSize: 16, fontWeight: 700,
          }}
        >
          {saving ? 'Saving…' : isEdit ? 'Update' : 'Save'}
        </button>
      </div>
    </div>
  );
}

function Field({ label, conf, children }: { label: string; conf?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={labelStyle}>
        {label} <ConfBadge level={conf} />
      </label>
      {children}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 5,
  color: 'var(--text)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1.5px solid var(--border)',
  fontSize: 14,
  background: 'white',
};
