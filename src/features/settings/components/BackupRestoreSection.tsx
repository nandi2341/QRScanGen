import React, { useRef, useState } from 'react';
import { Download, Upload, Database, CheckCircle2, AlertTriangle, RefreshCw, FileText, Info } from 'lucide-react';
import { BackupRestoreService, BackupStats } from '../../../services/export/backupRestoreService';

export const BackupRestoreSection: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [importedFileContent, setImportedFileContent] = useState<string | null>(null);
  const [inspectStats, setInspectStats] = useState<BackupStats | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [restoreMode, setRestoreMode] = useState<'MERGE' | 'OVERWRITE'>('MERGE');
  const [restoreStatus, setRestoreStatus] = useState<{ success: boolean; message: string } | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await BackupRestoreService.downloadBackupFile();
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreStatus(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportedFileContent(content);

      const inspection = BackupRestoreService.inspectBackupFile(content);
      if (inspection.valid && inspection.stats) {
        setInspectStats(inspection.stats);
        setInspectError(null);
      } else {
        setInspectStats(null);
        setInspectError(inspection.error || 'File tidak dapat dibaca.');
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteRestore = async () => {
    if (!importedFileContent) return;

    const result = await BackupRestoreService.importFullBackup(importedFileContent, restoreMode);
    setRestoreStatus(result);
    if (result.success) {
      setImportedFileContent(null);
      setInspectStats(null);
      // Optional page reload after 1.5s to reflect loaded stores
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    }
  };

  return (
    <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
      <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
        <Database className="w-4 h-4" />
        <span>Pencadangan & Pemulihan Data Lokal (Backup & Restore)</span>
      </div>
      <p className="text-xs text-slate-400">
        Cadangkan seluruh riwayat scan, templat QR kustom, dan preferensi aplikasi ke file JSON lokal untuk dipindahkan antar perangkat secara 100% offline.
      </p>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className="py-3 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-600/20 disabled:opacity-50"
        >
          {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          <span>Ekspor Cadangan Data (.json)</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleFileSelect}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-2xl border border-slate-700 flex items-center justify-center gap-2 transition-all"
        >
          <Upload className="w-4 h-4 text-cyan-400" />
          <span>Impor & Pulihkan Cadangan</span>
        </button>
      </div>

      {/* Restore Status Message */}
      {restoreStatus && (
        <div
          className={`p-3 rounded-2xl text-xs flex items-center gap-2 border ${
            restoreStatus.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {restoreStatus.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{restoreStatus.message}</span>
        </div>
      )}

      {/* Inspect Preview Modal / Box */}
      {inspectStats && (
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-cyan-400" /> Pratinjau File Cadangan
            </h4>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
              v{inspectStats.version}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-300">
            <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block">Riwayat Scan</span>
              <span className="text-sm font-bold text-cyan-400">{inspectStats.scanLogsCount}</span>
            </div>
            <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block">Templat Kustom</span>
              <span className="text-sm font-bold text-cyan-400">{inspectStats.templatesCount}</span>
            </div>
            <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block">Sesi Batch Scan</span>
              <span className="text-sm font-bold text-cyan-400">{inspectStats.sessionsCount}</span>
            </div>
            <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
              <span className="text-[10px] text-slate-400 block">Generator Log</span>
              <span className="text-sm font-bold text-cyan-400">{inspectStats.generatorHistoryCount}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <label className="text-xs text-slate-300 font-semibold block">Strategi Pemulihan Data:</label>
            <div className="flex gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  value="MERGE"
                  checked={restoreMode === 'MERGE'}
                  onChange={() => setRestoreMode('MERGE')}
                  className="accent-cyan-500"
                />
                <span>Gabungkan Data (Merge)</span>
              </label>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="restoreMode"
                  value="OVERWRITE"
                  checked={restoreMode === 'OVERWRITE'}
                  onChange={() => setRestoreMode('OVERWRITE')}
                  className="accent-cyan-500"
                />
                <span className="text-red-400 font-medium">Timpa Total (Overwrite)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleExecuteRestore}
              className="w-full mt-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20"
            >
              <CheckCircle2 className="w-4 h-4" /> Eksekusi Pemulihan Cadangan
            </button>
          </div>
        </div>
      )}

      {inspectError && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{inspectError}</span>
        </div>
      )}
    </div>
  );
};
