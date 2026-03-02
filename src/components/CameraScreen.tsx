import { useEffect, useRef, useState, useCallback } from 'react';
import type { InventoryItem, AISource } from '../types';

interface Props {
  onCapture: (data: Partial<InventoryItem>) => void;
  onClose: () => void;
}

interface ConfidenceField {
  value: string | number;
  confidence: 'HIGH' | 'MED' | 'LOW';
}

type ParsedResult = Partial<Record<keyof InventoryItem, ConfidenceField>>;

const CONFIDENCE_COLORS = {
  HIGH: 'bg-green-700 text-green-100',
  MED: 'bg-yellow-700 text-yellow-100',
  LOW: 'bg-red-700 text-red-100',
};

export function CameraScreen({ onCapture, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [detectedBarcode, setDetectedBarcode] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedResult | null>(null);
  const [manualSerial, setManualSerial] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Start camera
  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      })
      .catch(() => setCameraError('Camera access denied or not available'));
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Barcode scanning loop
  useEffect(() => {
    if (!stream) return;
    if (!('BarcodeDetector' in window)) return;
    setScanning(true);

    // @ts-expect-error BarcodeDetector not in TS types
    const detector = new BarcodeDetector({ formats: ['ean_13', 'code_128', 'qr_code', 'data_matrix', 'code_39'] });

    intervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;
      try {
        const barcodes = await detector.detect(videoRef.current);
        if (barcodes.length > 0) {
          const code = barcodes[0].rawValue;
          setDetectedBarcode(code);
          if (intervalRef.current) clearInterval(intervalRef.current);
          setScanning(false);
        }
      } catch {
        // Silently ignore detection errors
      }
    }, 500);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [stream]);

  const captureFrame = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  }, []);

  const handleAICapture = async () => {
    const apiKey = localStorage.getItem('anthropicApiKey');
    if (!apiKey) {
      alert('Please set your Anthropic API key in Settings first.');
      return;
    }
    const imageData = captureFrame();
    if (!imageData) return;

    setAiLoading(true);
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-opus-4-5',
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: 'image/jpeg', data: imageData },
              },
              {
                type: 'text',
                text: `Analyze this filament spool/box label image and extract the following information. 
Return ONLY a JSON object with these fields (omit fields you cannot determine):
{
  "type": "box" or "spool",
  "brand": "brand name",
  "material": one of PLA/PETG/ABS/TPU/Nylon/ASA/PC,
  "color": "color name",
  "weightGrams": number in grams,
  "diameter": number in mm (usually 1.75 or 2.85),
  "serial": "serial number (dot-matrix format: 13 chars, M at position 4, e.g. ABC-M123456789)",
  "confidence": {
    "type": "HIGH"/"MED"/"LOW",
    "brand": "HIGH"/"MED"/"LOW",
    "material": "HIGH"/"MED"/"LOW",
    "color": "HIGH"/"MED"/"LOW",
    "weightGrams": "HIGH"/"MED"/"LOW",
    "diameter": "HIGH"/"MED"/"LOW",
    "serial": "HIGH"/"MED"/"LOW"
  }
}
Only return the JSON, no other text.`,
              },
            ],
          }],
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error((err as { error?: { message?: string } }).error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json() as { content: Array<{ type: string; text?: string }> };
      const text = data.content.find((c) => c.type === 'text')?.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');

      interface AIResponseData {
        type?: string;
        brand?: string;
        material?: string;
        color?: string;
        weightGrams?: number;
        diameter?: number;
        serial?: string;
        confidence?: Record<string, string>;
      }
      const parsed = JSON.parse(jsonMatch[0]) as AIResponseData;
      const confidence: Record<string, string> = parsed.confidence || {};

      const result: ParsedResult = {};
      const fields: (keyof AIResponseData)[] = ['type', 'brand', 'material', 'color', 'weightGrams', 'diameter', 'serial'];
      for (const field of fields) {
        if (parsed[field] !== undefined && field !== 'confidence') {
          (result as Record<string, ConfidenceField>)[field] = {
            value: parsed[field] as string | number,
            confidence: (confidence[field] as 'HIGH' | 'MED' | 'LOW') || 'LOW',
          };
        }
      }
      setParsedResult(result);
    } catch (err) {
      alert(`AI capture failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleUseBarcode = () => {
    onCapture({
      serial: detectedBarcode || undefined,
      type: 'box',
      aiDetected: true,
      aiSource: 'BARCODE' as AISource,
    });
    stopCamera();
  };

  const handleUseAI = () => {
    if (!parsedResult) return;
    const data: Partial<InventoryItem> = { aiDetected: true, aiSource: 'AI' as AISource };
    for (const [key, field] of Object.entries(parsedResult)) {
      (data as Record<string, unknown>)[key] = field.value;
    }
    onCapture(data);
    stopCamera();
  };

  const handleManualSerial = () => {
    onCapture({
      serial: manualSerial || undefined,
      type: 'box',
      aiDetected: false,
      aiSource: null,
    });
    stopCamera();
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-black/50 absolute top-0 left-0 right-0 z-10">
        <h2 className="text-white font-bold text-lg">Scan</h2>
        <button onClick={stopCamera} className="text-white text-2xl">✕</button>
      </div>

      {/* Camera view */}
      <div className="relative flex-1">
        {cameraError ? (
          <div className="flex flex-col items-center justify-center h-full text-white p-8 text-center gap-4">
            <div className="text-5xl">📷</div>
            <p className="text-red-400">{cameraError}</p>
            <p className="text-gray-400 text-sm">You can still enter a serial manually below.</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}
        <canvas ref={canvasRef} className="hidden" />

        {/* Scanning indicator */}
        {scanning && !detectedBarcode && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-blue-600/80 text-white text-sm px-4 py-2 rounded-full">
            🔍 Scanning for barcodes…
          </div>
        )}

        {/* No BarcodeDetector notice */}
        {!('BarcodeDetector' in window) && !cameraError && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-yellow-600/80 text-white text-xs px-4 py-2 rounded-full text-center w-5/6">
            Auto-scan not supported in this browser. Use AI Capture or enter manually.
          </div>
        )}

        {/* Detected barcode overlay */}
        {detectedBarcode && (
          <div className="absolute inset-x-4 bottom-48 bg-green-800 rounded-xl p-4 text-white">
            <p className="text-green-300 text-xs font-bold mb-1">BARCODE DETECTED</p>
            <p className="font-mono text-lg break-all">{detectedBarcode}</p>
            <button
              onClick={handleUseBarcode}
              className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg font-semibold"
            >
              Use this barcode →
            </button>
          </div>
        )}

        {/* AI result overlay */}
        {parsedResult && (
          <div className="absolute inset-x-4 bottom-48 bg-gray-900 rounded-xl p-4 text-white max-h-48 overflow-y-auto">
            <p className="text-violet-300 text-xs font-bold mb-2">AI CAPTURE RESULT</p>
            {Object.entries(parsedResult).map(([key, field]) => (
              <div key={key} className="flex items-center gap-2 mb-1">
                <span className="text-gray-400 text-xs w-20 flex-shrink-0">{key}</span>
                <span className="text-white text-sm flex-1">{String(field.value)}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${CONFIDENCE_COLORS[field.confidence]}`}>{field.confidence}</span>
              </div>
            ))}
            <button
              onClick={handleUseAI}
              className="mt-3 w-full bg-violet-600 text-white py-2 rounded-lg font-semibold"
            >
              Use AI data →
            </button>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="bg-gray-900 px-4 py-4 space-y-3">
        {/* AI Capture button */}
        <button
          onClick={handleAICapture}
          disabled={aiLoading || !!cameraError}
          className="w-full bg-violet-700 text-white py-3 rounded-xl font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
        >
          {aiLoading ? (
            <><span className="animate-spin">⏳</span> Analyzing…</>
          ) : (
            <><span>🤖</span> AI Capture</>
          )}
        </button>

        {/* Manual entry */}
        <div className="flex gap-2">
          <input
            type="text"
            value={manualSerial}
            onChange={(e) => setManualSerial(e.target.value)}
            placeholder="Enter serial manually…"
            className="flex-1 bg-gray-800 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleManualSerial}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-sm"
          >
            Use
          </button>
        </div>
      </div>
    </div>
  );
}
