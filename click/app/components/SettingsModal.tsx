'use client';

import { useState, useEffect } from 'react';
import { backupService } from '../../lib/backup-service';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentData?: any;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, currentData }) => {
  const [email, setEmail] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [scheduleTime, setScheduleTime] = useState('00:00');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Load current settings when modal opens
  useEffect(() => {
    if (isOpen) {
      const config = backupService.getConfig();
      setEmail(config.email);
      setEnabled(config.enabled);
      setScheduleTime(config.scheduleTime);
      setBackupStatus(null);
    }
  }, [isOpen]);

  const handleSave = () => {
    setIsSaving(true);
    
    // Update backup service configuration
    backupService.updateConfig({
      email,
      enabled,
      scheduleTime
    });
    
    // Reset success message after delay
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setIsSaving(false);
      onClose();
    }, 1500);
  };

  const handleManualBackup = async () => {
    console.log("Backup Triggered");
    setIsBackingUp(true);
    setBackupStatus(null);
    try {
      // Use currentData from props if available to ensure LATEST state
      await backupService.manualBackup(currentData);
      setBackupStatus({ type: 'success', message: 'Backup email sent successfully!' });
    } catch (error: any) {
      console.error("Manual Backup Error:", error);
      setBackupStatus({ type: 'error', message: `Backup failed: ${error.message || 'Unknown error'}` });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Safety Warning
    const confirmed = window.confirm("Kya aap purana data wapis lana chahte hain? This will replace all current data with the backup data.");
    if (!confirmed) {
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const backupData = JSON.parse(content);
        
        const success = await backupService.nuclearRestore(backupData);
        
        if (success) {
          alert("Data restored successfully! Software will now refresh.");
          window.location.reload();
        } else {
          alert("Restore failed. Please ensure the file is a valid Spider Station backup.");
        }
      } catch (error) {
        console.error("Restore error:", error);
        alert("Failed to parse the backup file.");
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border-2 border-cyan-500 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-cyan-400">Backup Settings</h2>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="your-email@example.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Backup Schedule Time
            </label>
            <input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 text-cyan-500 bg-slate-800 border-slate-600 rounded focus:ring-cyan-500"
            />
            <label htmlFor="enabled" className="ml-2 text-sm text-slate-300">
              Enable automatic backups
            </label>
          </div>
        </div>
        
        <div className="mt-6 flex flex-col space-y-3">
          <button
            onClick={handleManualBackup}
            disabled={isBackingUp}
            className="w-full px-4 py-2 bg-slate-800 border border-cyan-500/30 hover:bg-slate-700 text-cyan-400 rounded-lg transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isBackingUp ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-cyan-400 border-t-transparent rounded-full mr-2"></span>
                Sending...
              </>
            ) : (
              <>
                <span>📧</span>
                <span>Send Backup Now</span>
              </>
            )}
          </button>

          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={handleRestore}
              className="hidden"
              id="restore-upload"
            />
            <label
              htmlFor="restore-upload"
              className="w-full px-4 py-2 bg-slate-800 border border-emerald-500/30 hover:bg-slate-700 text-emerald-400 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>📥</span>
              <span>Import History (JSON)</span>
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>

        {backupStatus && (
          <div className={`mt-4 p-2 rounded-lg text-center text-sm ${
            backupStatus.type === 'success' ? 'bg-emerald-900/50 text-emerald-300' : 'bg-red-900/50 text-red-300'
          }`}>
            {backupStatus.message}
          </div>
        )}
        
        {saveSuccess && (
          <div className="mt-4 p-2 bg-emerald-900/50 text-emerald-300 rounded-lg text-center">
            Settings saved successfully!
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsModal;