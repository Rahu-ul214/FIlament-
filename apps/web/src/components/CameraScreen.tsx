import { useEffect, useRef, useState, useCallback } from 'react';
import { FUNCTIONS_BASE_URL } from '../firebase';
import { AIExtractResult } from '../types';

interface Props {
  user: string;
  onBack: () => void;
  onScanResult: (result: Partial<AIExtractResult> & { aiSource?: 'BARCODE' | 'VISION' }) => void;
}

type ScanMode = 'idle' | 'scanning' | 'processing';

// Extend Window for BarcodeDetector
declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => {
      detect: (source: HTMLVideoElement | HTMLCanvasElement | ImageBitmap) => Promise<Array<{
        rawValue: string;
        format: string;
      }>>;
    };
  }
}

export default function CameraScreen({ user: _user, onBack, onScanResult }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const barcodeDetectorRef = useRef<InstanceType<NonNullable<Window['BarcodeDetector']>> | null>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [mode, setMode] = useState<ScanMode>('idle');
  const [status, setStatus] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [lastBarcode, setLastBarcode] = useState('');
  const [torchOn, setTorchOn] = useState(false);

  // Start camera
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startCamera() {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setMode('scanning');

      // Init BarcodeDetector if available
      if (window.BarcodeDetector) {
        try {
          barcodeDetectorRef.current = new window.BarcodeDetector({
            formats: ['ean_13', 'code_128', 'qr_code', 'data_matrix', 'code_39', 'ean_8', 'upc_a'],
          });
          startBarcodeScanning();
        } catch {
          // BarcodeDetector not supported in this browser
        }
      }
    } catch (err) {
      setCameraError('Camera access denied or not available. ' + String(err));
    }
  }

  function stopCamera() {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }

  function startBarcodeScanning() {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    scanIntervalRef.current = setInterval(async () => {
      if (!barcodeDetectorRef.current || !videoRef.current) return;
      if (videoRef.current.readyState < 2) return;
      try {
        const barcodes = await barcodeDetectorRef.current.detect(videoRef.current);
        if (barcodes.length > 0) {
          const code = barcodes[0].rawValue;
          if (code !== lastBarcode) {
            setLastBarcode(code);
            handleBarcodeDetected(code);
          }
        }
      } catch {
        // ignore frame errors
      }
    }, 500);
  }

  const handleBarcodeDetected = useCallback((code: string) => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    setStatus(`✅ Barcode detected: ${code}`);
    setMode('idle');

    const result: Partial<AIExtractResult> & { aiSource: 'BARCODE' | 'VISION' } = {
      serial: code,
      aiSource: 'BARCODE',
    };
    setTimeout(() => {
      onScanResult(result);
    }, 800);
  }, [onScanResult]);

  function captureFrame(): string | null {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  async function handleAIScan() {
    if (mode === 'processing') return;
    setMode('processing');
    setStatus('📸 Capturing…');

    const dataUrl = captureFrame();
    if (!dataUrl) {
      setStatus('❌ Could not capture frame');
      setMode('scanning');
      return;
    }

    setStatus('🤖 Analyzing with AI…');
    try {
      const url = FUNCTIONS_BASE_URL
        ? `${FUNCTIONS_BASE_URL}/visionExtract`
        : '/visionExtract';

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageData: dataUrl }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const json = await res.json() as {
        success: boolean;
        fields?: AIExtractResult;
        rawText?: string;
        error?: string;
      };

      if (!json.success) {
        throw new Error(json.error || 'AI extraction failed');
      }

      if (json.fields) {
        setStatus('✅ AI extraction complete!');
        const result: Partial<AIExtractResult> & { aiSource: 'BARCODE' | 'VISION' } = {
          ...json.fields,
          aiSource: 'VISION',
        };
        setTimeout(() => onScanResult(result), 600);
      } else {
        setStatus(`⚠️ AI returned unstructured text. Raw: ${(json.rawText || '').substring(0, 80)}…`);
        setMode('scanning');
      }
    } catch (err) {
      setStatus(`❌ AI scan failed: ${String(err)}`);
      setMode('scanning');
    }
  }

  async function toggleTorch() {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (track as any).applyConstraints({ advanced: [{ torch: !torchOn }] });
      setTorchOn(t => !t);
    } catch {
      // torch not supported
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 110px)', background: '#000' }}>
      {/* Header */}
      <div style={{
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: '#111',
        color: 'white',
      }}>
        <button
          onClick={onBack}
          style={{ background: 'none', color: 'white', fontSize: 22 }}
        >
          ←
        </button>
        <span style={{ fontWeight: 700, fontSize: 16 }}>Dual Scan</span>
        <span style={{ fontSize: 12, color: '#aaa', marginLeft: 4 }}>
          {window.BarcodeDetector ? '⬛ Barcode auto-detect ON' : '⬛ Barcode not supported'}
        </span>
        <button
          onClick={toggleTorch}
          style={{
            marginLeft: 'auto',
            background: torchOn ? '#ffeb3b' : 'rgba(255,255,255,0.1)',
            color: torchOn ? '#333' : 'white',
            borderRadius: 8,
            padding: '4px 10px',
            fontSize: 14,
          }}
        >
          🔦
        </button>
      </div>

      {/* Camera view */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {cameraError ? (
          <div style={{
            color: '#ff5555', padding: 24, textAlign: 'center', fontSize: 14,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            height: '100%',
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📵</div>
            <div>{cameraError}</div>
            <button
              onClick={startCamera}
              style={{
                marginTop: 16, padding: '10px 24px',
                background: 'var(--purple)', color: 'white',
                borderRadius: 10, fontSize: 14, fontWeight: 700,
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%', height: '100%',
                objectFit: 'cover',
              }}
            />
            {/* Scan overlay */}
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none',
            }}>
              <div style={{
                width: '70%', maxWidth: 280,
                aspectRatio: '4/3',
                border: '2px solid rgba(108,71,255,0.8)',
                borderRadius: 12,
                boxShadow: '0 0 0 2000px rgba(0,0,0,0.3)',
              }} />
            </div>
            {mode === 'processing' && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontSize: 18, fontWeight: 700,
              }}>
                {status || 'Processing…'}
              </div>
            )}
          </>
        )}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      {/* Status bar */}
      {status && mode !== 'processing' && (
        <div style={{
          background: '#111', color: '#0f0',
          padding: '8px 16px', fontSize: 13,
          fontFamily: 'monospace',
        }}>
          {status}
        </div>
      )}

      {/* Controls */}
      <div style={{
        background: '#111',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleAIScan}
            disabled={mode === 'processing' || !!cameraError}
            style={{
              flex: 1, padding: '14px',
              background: mode === 'processing' ? '#333' : 'var(--purple)',
              color: 'white', borderRadius: 12,
              fontSize: 15, fontWeight: 700,
            }}
          >
            {mode === 'processing' ? '⏳ Processing…' : '🤖 AI Scan Label'}
          </button>
        </div>
        <p style={{ color: '#666', fontSize: 11, textAlign: 'center' }}>
          {window.BarcodeDetector
            ? 'Barcodes auto-detected · Tap "AI Scan" to extract label details with vision AI'
            : 'Tap "AI Scan" to extract label details with vision AI · Install Chrome for barcode auto-detect'}
        </p>
      </div>
    </div>
  );
}
