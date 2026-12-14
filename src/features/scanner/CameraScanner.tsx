import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { AlertCircle, Camera, Flashlight, Power, RefreshCw, VideoOff } from 'lucide-react';
import { useScannerStore } from '../../stores/useScannerStore';

interface Props {
  onScanSuccess: (decodedText: string, formatName?: string) => void | Promise<void>;
}

export const CameraScanner: React.FC<Props> = ({ onScanSuccess }) => {
  const { facingMode, torchOn, setFacingMode, setTorchOn, setIsScanning } = useScannerStore();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement | null>(null);
  const scanRequestRef = useRef(0);
  const mountedRef = useRef(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [controlMessage, setControlMessage] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const isScanLockedRef = useRef(false);
  const lastScannedContentRef = useRef<string | null>(null);
  const lastScannedTimeRef = useRef(0);
  const onScanSuccessRef = useRef(onScanSuccess);

  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  const releaseScanner = useCallback(async (scanner: Html5Qrcode): Promise<Error | null> => {
    let cleanupError: Error | null = null;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (error) {
      cleanupError = error instanceof Error ? error : new Error('Could not stop the camera normally.');
    }

    if (cleanupError) {
      const video = scannerContainerRef.current?.querySelector('video');
      if (video?.srcObject instanceof MediaStream) {
        video.srcObject.getTracks().forEach((track) => track.stop());
        video.srcObject = null;
      }
    }

    try {
      scanner.clear();
    } catch (error) {
      cleanupError = cleanupError || (error instanceof Error ? error : new Error('Could not clear the camera preview.'));
    }

    return cleanupError;
  }, []);

  const stopCamera = useCallback(async () => {
    scanRequestRef.current += 1;
    isScanLockedRef.current = false;
    const scanner = scannerRef.current;
    scannerRef.current = null;

    if (mountedRef.current) {
      setIsInitializing(false);
      setIsCameraActive(false);
      setCameraError(null);
      setControlMessage('');
    }

    let cleanupError: Error | null = null;
    if (scanner) {
      cleanupError = await releaseScanner(scanner);
    }

    setTorchOn(false);
    setIsScanning(false);
    if (cleanupError && mountedRef.current) {
      setCameraError(`The camera was stopped, but its preview could not be fully cleared: ${cleanupError.message}`);
    }
  }, [releaseScanner, setIsScanning, setTorchOn]);

  const startCamera = useCallback(async (mode: 'environment' | 'user' = facingMode) => {
    if (scannerRef.current?.isScanning || isInitializing) return;

    const requestId = scanRequestRef.current + 1;
    scanRequestRef.current = requestId;
    isScanLockedRef.current = false;
    setIsInitializing(true);
    setCameraError(null);
    setControlMessage('');

    const scanner = new Html5Qrcode('qr-reader', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.QR_CODE,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.ITF,
        Html5QrcodeSupportedFormats.DATA_MATRIX,
        Html5QrcodeSupportedFormats.PDF_417
      ],
      verbose: false
    });
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: mode },
        { fps: 15, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        async (decodedText, decodedResult) => {
          const now = Date.now();
          if (isScanLockedRef.current) return;
          if (lastScannedContentRef.current === decodedText && now - lastScannedTimeRef.current < 15000) return;

          isScanLockedRef.current = true;
          lastScannedContentRef.current = decodedText;
          lastScannedTimeRef.current = now;
          try {
            const formatName = decodedResult?.result?.format?.formatName || 'QR_CODE';
            await onScanSuccessRef.current(decodedText, formatName);
          } catch (error) {
            console.error('Scan handling error:', error);
          } finally {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            isScanLockedRef.current = false;
          }
        },
        () => {
          if (Date.now() - lastScannedTimeRef.current > 1500) {
            lastScannedContentRef.current = null;
          }
        }
      );

      if (requestId !== scanRequestRef.current || !mountedRef.current) {
        await releaseScanner(scanner);
        if (scannerRef.current === scanner) scannerRef.current = null;
        return;
      }

      setIsCameraActive(true);
      setIsScanning(true);
    } catch (error) {
      if (requestId === scanRequestRef.current && mountedRef.current) {
        const message = error instanceof Error ? error.message : 'Camera access was denied or is unavailable.';
        setCameraError(message);
        setIsCameraActive(false);
        setIsScanning(false);
        if (scannerRef.current === scanner) scannerRef.current = null;
        await releaseScanner(scanner);
      }
    } finally {
      if (requestId === scanRequestRef.current && mountedRef.current) {
        setIsInitializing(false);
      }
    }
  }, [facingMode, isInitializing, releaseScanner, setIsScanning]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      void stopCamera();
    };
  }, [stopCamera]);

  const switchCamera = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    await stopCamera();
    setFacingMode(nextMode);
    await startCamera(nextMode);
  };

  const toggleTorch = async () => {
    const scanner = scannerRef.current;
    if (!scanner?.isScanning) return;

    try {
      const nextTorch = !torchOn;
      await scanner.applyVideoConstraints({
        advanced: [{ torch: nextTorch } as unknown as MediaTrackConstraints]
      });
      setTorchOn(nextTorch);
      setControlMessage('');
    } catch {
      setControlMessage('Flashlight control is not available for this camera.');
    }
  };

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-md flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-xl">
      <div ref={scannerContainerRef} id="qr-reader" className="h-full w-full object-cover" />

      {!isCameraActive && !isInitializing && !cameraError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-900 px-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-cyan-300">
            <VideoOff className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-100">Camera is off</h2>
            <p className="mt-1 max-w-xs text-sm leading-5 text-slate-400">
              Start it only when you are ready to scan. It will turn off when you leave this page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void startCamera()}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start camera
          </button>
        </div>
      )}

      {isInitializing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/95 text-cyan-300">
          <RefreshCw className="h-8 w-8 animate-spin" aria-hidden="true" />
          <span className="text-sm font-medium text-slate-200">Starting camera…</span>
          <button
            type="button"
            onClick={() => void stopCamera()}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 underline underline-offset-4 hover:text-white"
          >
            Cancel
          </button>
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-6 text-center">
          <AlertCircle className="h-9 w-9 text-rose-400" aria-hidden="true" />
          <h2 className="font-semibold text-slate-100">Camera unavailable</h2>
          <p className="text-sm text-slate-400">{cameraError}</p>
          <button
            type="button"
            onClick={() => void startCamera()}
            className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Try again
          </button>
        </div>
      )}

      {isCameraActive && (
        <>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-64 w-64 rounded-3xl border-2 border-cyan-300/80 shadow-[0_0_30px_rgba(56,189,248,0.2)]">
              <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-cyan-300" />
              <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-cyan-300" />
              <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-cyan-300" />
              <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-cyan-300" />
              <span className="absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 animate-pulse bg-cyan-300/70" />
            </div>
          </div>

          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-slate-700 bg-slate-950/90 p-2 shadow-lg">
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
              aria-pressed={torchOn}
              title={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
              className={`rounded-xl p-2.5 transition-colors ${torchOn ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-slate-800'}`}
            >
              <Flashlight className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void switchCamera()}
              aria-label="Switch camera"
              title="Switch camera"
              className="rounded-xl p-2.5 text-slate-200 transition-colors hover:bg-slate-800"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void stopCamera()}
              aria-label="Turn camera off"
              title="Turn camera off"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
            >
              <Power className="h-4 w-4" aria-hidden="true" />
              <span>Stop</span>
            </button>
          </div>
        </>
      )}

      {controlMessage && <p role="status" className="absolute bottom-20 rounded-lg bg-slate-950/90 px-3 py-2 text-xs text-amber-300">{controlMessage}</p>}
    </div>
  );
};
