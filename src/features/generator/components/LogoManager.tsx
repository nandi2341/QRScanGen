import React, { useRef } from 'react';
import { useGeneratorStore } from '../../../stores/useGeneratorStore';
import { Upload, X, Image as ImageIcon, ShieldCheck } from 'lucide-react';

// Preset logo SVGs as data URLs
const PRESET_LOGOS = [
  {
    id: 'none',
    name: 'Tanpa Logo',
    url: '',
  },
  {
    id: 'wifi',
    name: 'Wi-Fi',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%230284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
  },
  {
    id: 'contact',
    name: 'Kontak',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%230284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="%2325D366" stroke="none"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.149 4.198 4.292-1.127z"/></svg>',
  },
  {
    id: 'email',
    name: 'Email',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23ea4335" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  },
  {
    id: 'globe',
    name: 'Website',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%230284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
  },
];

export const LogoManager: React.FC = () => {
  const { qrStyle, setQrStyle } = useGeneratorStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectPreset = (url: string) => {
    if (!url) {
      setQrStyle({ logoUrl: undefined });
    } else {
      // Auto-set High Error Correction when logo is added
      setQrStyle({
        logoUrl: url,
        errorCorrectionLevel: 'H',
        logoSize: qrStyle.logoSize || 0.25,
        logoMargin: qrStyle.logoMargin || 4,
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Resize image to max 200x200 canvas to optimize offline storage
        const canvas = document.createElement('canvas');
        const maxDim = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/png');
        setQrStyle({
          logoUrl: compressedDataUrl,
          errorCorrectionLevel: 'H',
          logoSize: qrStyle.logoSize || 0.25,
          logoMargin: qrStyle.logoMargin || 4,
        });
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
          Logo Tengah QR Code
        </h4>
        {qrStyle.logoUrl && (
          <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            <ShieldCheck className="w-3 h-3" /> Auto ECC-H Active
          </span>
        )}
      </div>

      {/* Preset grid */}
      <div className="grid grid-cols-4 gap-2">
        {PRESET_LOGOS.map((preset) => {
          const isSelected = preset.url === '' ? !qrStyle.logoUrl : qrStyle.logoUrl === preset.url;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.url)}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-xs ${
                isSelected
                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300 font-semibold shadow-md'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {preset.url ? (
                <img src={preset.url} alt={preset.name} className="w-6 h-6 object-contain" />
              ) : (
                <X className="w-5 h-5 text-slate-500" />
              )}
              <span className="text-[10px]">{preset.name}</span>
            </button>
          );
        })}
      </div>

      {/* Custom upload button & logo controls */}
      <div className="pt-2 border-t border-slate-800/80 space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Upload Logo Kustom (PNG/SVG)</span>
          </button>
          {qrStyle.logoUrl && (
            <button
              type="button"
              onClick={() => setQrStyle({ logoUrl: undefined })}
              className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-colors"
              title="Hapus Logo"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {qrStyle.logoUrl && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Ukuran Logo:</span>
                <span className="font-mono text-cyan-400">{Math.round((qrStyle.logoSize || 0.25) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.30"
                step="0.02"
                value={qrStyle.logoSize || 0.25}
                onChange={(e) => setQrStyle({ logoSize: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Margin Padding Logo:</span>
                <span className="font-mono text-cyan-400">{qrStyle.logoMargin ?? 4}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={qrStyle.logoMargin ?? 4}
                onChange={(e) => setQrStyle({ logoMargin: parseInt(e.target.value) })}
                className="w-full accent-cyan-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
