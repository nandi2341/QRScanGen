import React, { useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';
import JsBarcode from 'jsbarcode';
import { useGeneratorStore } from '../../stores/useGeneratorStore';
import { Download, Star } from 'lucide-react';
import { jsPDF } from 'jspdf';

const loadImage = (source: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('Could not prepare the code image for PDF export.'));
  image.src = source;
});

const exportImageToPdf = async (source: string): Promise<void> => {
  const image = await loadImage(source);
  const pdf = new jsPDF();
  const maxWidth = 160;
  const maxHeight = 210;
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  pdf.text('QR / Barcode', 105, 24, { align: 'center' });
  pdf.addImage(source, 'PNG', (210 - width) / 2, (297 - height) / 2, width, height);
  pdf.save('code.pdf');
};

export const CodePreview: React.FC = () => {
  const { contentType, rawContent, qrStyle, barcodeStyle, saveToHistory, saveAsTemplate } = useGeneratorStore();
  const qrRef = useRef<HTMLDivElement | null>(null);
  const barcodeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrCodeStylingRef = useRef<QRCodeStyling | null>(null);
  const [exportError, setExportError] = React.useState('');

  useEffect(() => {
    if (contentType !== 'BARCODE') {
      if (!rawContent.trim()) {
        qrRef.current?.replaceChildren();
        qrCodeStylingRef.current = null;
      } else if (!qrCodeStylingRef.current) {
        qrCodeStylingRef.current = new QRCodeStyling({
          width: qrStyle.width,
          height: qrStyle.height,
          data: rawContent,
          image: qrStyle.logoUrl,
          dotsOptions: {
            color: qrStyle.dotsColor,
            type: qrStyle.dotsType
          },
          backgroundOptions: {
            color: qrStyle.backgroundColor
          },
          cornersSquareOptions: {
            color: qrStyle.cornersSquareColor,
            type: qrStyle.cornersSquareType
          },
          cornersDotOptions: {
            color: qrStyle.cornersDotColor,
            type: qrStyle.cornersDotType
          },
          imageOptions: {
            crossOrigin: 'anonymous',
            margin: qrStyle.logoMargin || 5
          },
          qrOptions: {
            errorCorrectionLevel: qrStyle.errorCorrectionLevel
          }
        });
        if (qrRef.current) {
          qrRef.current.replaceChildren();
          qrCodeStylingRef.current.append(qrRef.current);
        }
      } else {
        qrCodeStylingRef.current.update({
          width: qrStyle.width,
          height: qrStyle.height,
          data: rawContent,
          image: qrStyle.logoUrl,
          dotsOptions: {
            color: qrStyle.dotsColor,
            type: qrStyle.dotsType
          },
          backgroundOptions: {
            color: qrStyle.backgroundColor
          },
          cornersSquareOptions: {
            color: qrStyle.cornersSquareColor,
            type: qrStyle.cornersSquareType
          },
          cornersDotOptions: {
            color: qrStyle.cornersDotColor,
            type: qrStyle.cornersDotType
          },
          qrOptions: {
            errorCorrectionLevel: qrStyle.errorCorrectionLevel
          }
        });
      }
    } else {
      if (barcodeCanvasRef.current && rawContent.trim()) {
        try {
          JsBarcode(barcodeCanvasRef.current, rawContent, {
            format: barcodeStyle.format,
            lineColor: barcodeStyle.lineColor,
            background: barcodeStyle.background,
            width: barcodeStyle.width,
            height: barcodeStyle.height,
            displayValue: barcodeStyle.displayValue,
            fontSize: barcodeStyle.fontSize,
            margin: barcodeStyle.margin
          });
        } catch {
          // Barcode parse error
        }
      } else if (barcodeCanvasRef.current) {
        const context = barcodeCanvasRef.current.getContext('2d');
        context?.clearRect(0, 0, barcodeCanvasRef.current.width, barcodeCanvasRef.current.height);
      }
    }
  }, [contentType, rawContent, qrStyle, barcodeStyle]);

  const handleExport = async (ext: 'png' | 'svg' | 'jpg' | 'pdf') => {
    if (!rawContent.trim()) return;
    setExportError('');
    try {
      await saveToHistory(`${contentType} Code - ${new Date().toLocaleTimeString()}`);

      if (contentType !== 'BARCODE' && qrCodeStylingRef.current) {
        if (ext === 'pdf') {
          const blob = await qrCodeStylingRef.current.getRawData('png');
          if (!blob) throw new Error('Could not prepare the QR code for PDF export.');
          const imageBlob = blob instanceof Blob ? blob : new Blob([Uint8Array.from(blob)]);
          const source = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Could not read the generated QR image.'));
            reader.onerror = () => reject(reader.error || new Error('Could not read the generated QR image.'));
            reader.readAsDataURL(imageBlob);
          });
          await exportImageToPdf(source);
        } else {
          qrCodeStylingRef.current.download({ extension: ext === 'jpg' ? 'jpeg' : ext, name: 'qr_code' });
        }
      } else if (barcodeCanvasRef.current) {
        const dataUrl = barcodeCanvasRef.current.toDataURL(ext === 'jpg' ? 'image/jpeg' : 'image/png');
        if (ext === 'pdf') {
          await exportImageToPdf(barcodeCanvasRef.current.toDataURL('image/png'));
        } else {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `barcode.${ext}`;
          a.click();
        }
      }
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not export this code. Please try again.');
    }
  };

  return (
    <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col items-center justify-center space-y-6">
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-center min-h-[280px] min-w-[280px]">
        {contentType !== 'BARCODE' && rawContent.trim() ? (
          <div ref={qrRef} className="rounded-xl overflow-hidden shadow-xl" />
        ) : contentType === 'BARCODE' && rawContent.trim() ? (
          <canvas ref={barcodeCanvasRef} className="rounded-xl overflow-hidden shadow-xl max-w-full" />
        ) : (
          <p className="max-w-[220px] text-center text-sm leading-6 text-slate-400">
            Your code preview will appear here when you add content.
          </p>
        )}
      </div>
      {exportError && <p role="alert" className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{exportError}</p>}

      {/* Export & Save Buttons */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2">
        <button
          disabled={!rawContent.trim()}
          onClick={() => handleExport('png')}
          className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" /> PNG
        </button>
        {contentType !== 'BARCODE' && (
          <button
            disabled={!rawContent.trim()}
            onClick={() => handleExport('svg')}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> SVG
          </button>
        )}
        <button
          disabled={!rawContent.trim()}
          onClick={() => handleExport('jpg')}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" /> JPG
        </button>
        <button
          disabled={!rawContent.trim()}
          onClick={() => handleExport('pdf')}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" /> PDF
        </button>
        <button
          disabled={!rawContent.trim()}
          onClick={() => saveAsTemplate(`Template ${contentType} ${Date.now().toString().slice(-4)}`)}
          className="px-3.5 py-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Star className="w-3.5 h-3.5" /> Save Template
        </button>
      </div>
    </div>
  );
};
