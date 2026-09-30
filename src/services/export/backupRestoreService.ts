import { ScanLogRepository } from '../repositories/ScanLogRepository';
import { GeneratorHistoryRepository } from '../repositories/GeneratorHistoryRepository';
import { TemplateRepository } from '../repositories/TemplateRepository';
import { SessionRepository } from '../repositories/SessionRepository';
import { SettingsRepository } from '../repositories/SettingsRepository';
import { AppBackupData } from '../../types/database';

export interface BackupStats {
  version: string;
  exportedAt: number;
  scanLogsCount: number;
  generatorHistoryCount: number;
  templatesCount: number;
  sessionsCount: number;
  hasSettings: boolean;
}

export class BackupRestoreService {
  /**
   * Generates a complete JSON backup payload of all application data
   */
  static async exportFullBackup(): Promise<string> {
    const scanLogs = await ScanLogRepository.getAllLogs();
    const generatorHistory = await GeneratorHistoryRepository.getAllHistory();
    const templates = await TemplateRepository.getAllTemplates();
    const sessions = await SessionRepository.getAllSessions();
    const settings = await SettingsRepository.getAllSettings();

    const backupData: AppBackupData = {
      version: '1.1.0',
      exportedAt: Date.now(),
      scanLogs,
      generatorHistory,
      templates,
      sessions,
      settings,
    };

    return JSON.stringify(backupData, null, 2);
  }

  /**
   * Triggers a local browser download for the backup file
   */
  static async downloadBackupFile(): Promise<void> {
    const jsonStr = await this.exportFullBackup();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `QRPro-Backup-${dateStr}.json`;

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Inspects a raw backup string and returns statistics without modifying DB
   */
  static inspectBackupFile(jsonString: string): { valid: boolean; stats?: BackupStats; error?: string } {
    try {
      const data: AppBackupData = JSON.parse(jsonString);

      if (!data || typeof data !== 'object' || !Array.isArray(data.scanLogs)) {
        return { valid: false, error: 'Format file cadangan tidak valid (bukan JSON QR Scanner Pro).' };
      }

      return {
        valid: true,
        stats: {
          version: data.version || '1.0.0',
          exportedAt: data.exportedAt || Date.now(),
          scanLogsCount: data.scanLogs.length,
          generatorHistoryCount: Array.isArray(data.generatorHistory) ? data.generatorHistory.length : 0,
          templatesCount: Array.isArray(data.templates) ? data.templates.length : 0,
          sessionsCount: Array.isArray(data.sessions) ? data.sessions.length : 0,
          hasSettings: Boolean(data.settings && Object.keys(data.settings).length > 0),
        },
      };
    } catch (err) {
      return { valid: false, error: `Format file rusak atau invalid: ${err instanceof Error ? err.message : 'Unknown JSON error'}` };
    }
  }

  /**
   * Restores data into IndexedDB with MERGE or OVERWRITE strategy
   */
  static async importFullBackup(jsonString: string, mode: 'MERGE' | 'OVERWRITE' = 'MERGE'): Promise<{ success: boolean; message: string }> {
    try {
      const data: AppBackupData = JSON.parse(jsonString);

      if (!data || !Array.isArray(data.scanLogs)) {
        return { success: false, message: 'Format file cadangan tidak valid' };
      }

      if (mode === 'OVERWRITE') {
        await ScanLogRepository.clearAllLogs();
        await GeneratorHistoryRepository.clearAll();
      }

      // Restore scan logs
      for (const log of data.scanLogs) {
        const { id, ...rest } = log;
        await ScanLogRepository.addLog(rest);
      }

      // Restore generator history
      if (Array.isArray(data.generatorHistory)) {
        for (const item of data.generatorHistory) {
          const { id, ...rest } = item;
          await GeneratorHistoryRepository.addHistory(rest);
        }
      }

      // Restore custom templates
      if (Array.isArray(data.templates)) {
        for (const tmpl of data.templates) {
          const { id, ...rest } = tmpl;
          await TemplateRepository.addTemplate(rest);
        }
      }

      // Restore batch sessions
      if (Array.isArray(data.sessions)) {
        for (const sess of data.sessions) {
          const { id, ...rest } = sess;
          await SessionRepository.addSession(rest);
        }
      }

      // Restore app settings
      if (data.settings && typeof data.settings === 'object') {
        await SettingsRepository.saveAllSettings(data.settings);
      }

      return {
        success: true,
        message: `Berhasil mengimpor ${data.scanLogs.length} riwayat scan, ${data.templates?.length || 0} template, dan ${data.sessions?.length || 0} sesi.`,
      };
    } catch (err) {
      return { success: false, message: `Gagal memulihkan cadangan: ${err instanceof Error ? err.message : 'Unknown error'}` };
    }
  }
}
