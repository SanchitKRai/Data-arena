import React, { useState } from 'react';
import { AppSettings, UserProfile } from '../types';
import { saveSettings, saveProfile, INITIAL_PROFILE } from '../services/storage';
import { X, Sliders, Clock, Trash2, Check } from 'lucide-react';

interface SettingsModalProps {
  settings: AppSettings;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: AppSettings) => void;
  onProfileReset: (newProfile: UserProfile) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isOpen,
  onClose,
  onSave,
  onProfileReset
}) => {
  const [timerEnabled, setTimerEnabled] = useState<boolean>(settings.timerEnabled);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const dialog = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => {
    const element = dialog.current
    if (!isOpen || !element) return
    element.showModal()
    return () => element.close()
  }, [isOpen])

  if (!isOpen) return null;

  const handleSave = () => {
    const updated: AppSettings = {
      ...settings,
      aiProvider: 'local', apiKey: '',
      timerEnabled
    };
    saveSettings(updated);
    onSave(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  };

  const handleResetProgress = () => {
    if (confirm('Are you sure you want to reset library and Python path drafts, all XP, streak, rank, and weakness history? This action is permanent.')) {
      localStorage.removeItem('arena_practice_021');
      localStorage.removeItem('arena_path_v2');
      saveProfile(INITIAL_PROFILE);
      localStorage.removeItem('data_arena_mistakes_v1');
      onProfileReset(INITIAL_PROFILE);
      onClose();
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="settings-heading" onCancel={onClose}
      className="m-auto w-full max-w-sm bg-transparent p-4 backdrop:bg-black/40">
      <div className="relative w-full max-w-sm rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e4e4e1] pb-3">
          <div className="flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-[#5546d9]" />
            <h3 id="settings-heading" className="text-sm font-semibold text-[#242434] font-mono">Platform Settings</h3>
          </div>
          <button
            aria-label="Close settings" onClick={onClose}
            className="p-1 text-[#6c6c7a] hover:text-[#242434] hover:bg-[#f8f8f6] rounded-md cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 mt-4 text-xs font-mono">
          <div>
            <label className="flex items-center justify-between cursor-pointer py-1">
              <span className="flex items-center space-x-2 text-[#242434]">
                <Clock className="w-3.5 h-3.5 text-[#6c6c7a]" />
                <span>Time new revision sessions</span>
              </span>
              <input
                type="checkbox"
                checked={timerEnabled}
                onChange={(e) => setTimerEnabled(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-[#e4e4e1] text-[#5546d9] focus:ring-0 cursor-pointer accent-[#5546d9]"
              />
            </label>
          </div>

          {/* Reset Progress */}
          <div className="pt-2 border-t border-[#e4e4e1]">
            <button
              onClick={handleResetProgress}
              className="flex items-center space-x-1.5 text-[#6c6c7a] hover:text-rose-600 text-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Progress Data</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end space-x-2 pt-3 border-t border-[#e4e4e1]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] font-medium text-xs font-mono cursor-pointer border border-[#e4e4e1] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 rounded-md bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs font-mono transition-colors cursor-pointer flex items-center space-x-1.5 shadow-sm"
          >
            {savedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save</span>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
};
