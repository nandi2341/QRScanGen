import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, ShieldX, ChevronDown, ChevronUp, ExternalLink, Lock, Unlock } from 'lucide-react';
import { UrlSafetyChecker, SafetyAnalysisResult } from '../../../services/security/UrlSafetyChecker';

interface UrlSafetyBadgeProps {
  url: string;
}

export const UrlSafetyBadge: React.FC<UrlSafetyBadgeProps> = ({ url }) => {
  const [showDetails, setShowDetails] = useState(false);
  const analysis: SafetyAnalysisResult = UrlSafetyChecker.analyze(url);

  if (!analysis.isUrl) return null;

  const getStatusConfig = () => {
    switch (analysis.riskLevel) {
      case 'DANGEROUS':
        return {
          bg: 'bg-red-500/10 dark:bg-red-500/20 border-red-500/30 text-red-600 dark:text-red-400',
          badgeBg: 'bg-red-500 text-white',
          icon: <ShieldX className="w-5 h-5 text-red-500 animate-pulse" />,
          title: 'Perhatian: URL Berpotensi Bahaya',
          label: 'Bahaya',
        };
      case 'SUSPICIOUS':
        return {
          bg: 'bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/30 text-amber-600 dark:text-amber-400',
          badgeBg: 'bg-amber-500 text-white',
          icon: <ShieldAlert className="w-5 h-5 text-amber-500" />,
          title: 'Peringatan: URL Mencurigakan',
          label: 'Mencurigakan',
        };
      case 'SAFE':
      default:
        return {
          bg: 'bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
          badgeBg: 'bg-emerald-500 text-white',
          icon: <ShieldCheck className="w-5 h-5 text-emerald-500" />,
          title: 'URL Diverifikasi Offline (Aman)',
          label: 'Aman',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className={`mt-3 border rounded-xl p-3 transition-all ${config.bg}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {config.icon}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">{config.title}</span>
              <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${config.badgeBg}`}>
                {config.label}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs opacity-80 mt-0.5">
              <span className="font-mono">{analysis.cleanDomain}</span>
              {analysis.hasSsl ? (
                <span className="flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                  <Lock className="w-3 h-3" /> HTTPS
                </span>
              ) : (
                <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-medium text-[11px]">
                  <Unlock className="w-3 h-3" /> HTTP (Tidak Terenkripsi)
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-colors text-xs flex items-center gap-1 font-medium"
        >
          <span>Detail</span>
          {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {showDetails && (
        <div className="mt-3 pt-3 border-t border-current/10 space-y-2 text-xs">
          <div className="flex justify-between items-center text-xs opacity-90 font-medium">
            <span>Skor Risiko Heuristik:</span>
            <span className="font-bold">{analysis.score} / 100</span>
          </div>

          {analysis.reasons.length > 0 ? (
            <div className="space-y-1.5 mt-2">
              <span className="font-semibold text-[11px] uppercase tracking-wider block opacity-75">
                Indikator Deteksi Offline:
              </span>
              {analysis.reasons.map((reason, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-xs bg-black/5 dark:bg-white/5 p-2 rounded-md">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{reason.message}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs opacity-85">
              Tidak ditemukan pola tautan berbahaya, indikasi phishing, atau domain bermasalah pada pemeriksaan offline.
            </p>
          )}

          <div className="pt-1 text-[11px] opacity-70 italic flex items-center gap-1">
            <span>* Diuji 100% lokal tanpa melacak aktivitas atau koneksi internet.</span>
          </div>
        </div>
      )}
    </div>
  );
};
