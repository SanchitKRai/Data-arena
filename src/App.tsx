import React, { useState, useEffect } from 'react';
import { ArenaType, UserProfile, MistakeLogItem, AppSettings } from './types';
import { 
  getStoredProfile, 
  getStoredMistakes, 
  getStoredSettings, 
  saveProfile 
} from './services/storage';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { ArenaQuickRevision } from './components/ArenaQuickRevision';
import { ArenaDataAnalyst } from './components/ArenaDataAnalyst';
import { ArenaDataScience } from './components/ArenaDataScience';
import { ArenaInterviewBattle } from './components/ArenaInterviewBattle';
import { WeaknessTracker } from './components/WeaknessTracker';
import { ArenaPythonIDE } from './components/ArenaPythonIDE';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const [currentArena, setCurrentArena] = useState<ArenaType>('dashboard');
  const [profile, setProfile] = useState<UserProfile>(getStoredProfile());
  const [mistakes, setMistakes] = useState<MistakeLogItem[]>(getStoredMistakes());
  const [settings, setSettings] = useState<AppSettings>(getStoredSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  useEffect(() => {
    setProfile(getStoredProfile());
    setMistakes(getStoredMistakes());
  }, []);

  const handleUpdateProfile = (updated: UserProfile) => {
    setProfile(updated);
    saveProfile(updated);
  };

  const handleRefreshMistakes = () => {
    setMistakes(getStoredMistakes());
  };

  const handleQuickStart = () => {
    setCurrentArena('revision');
  };

  return (
    <div className="min-h-screen bg-[#f8f8f6] text-[#242434] flex flex-col font-sans selection:bg-[#eeecfb] selection:text-[#5546d9]">
      {/* Top Navbar */}
      <Navbar
        currentArena={currentArena}
        onNavigate={setCurrentArena}
        profile={profile}
        mistakeCount={mistakes.filter(m => m.status === 'Needs Practice').length}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 pt-4">
        {currentArena === 'dashboard' && (
          <Dashboard
            profile={profile}
            mistakes={mistakes}
            onNavigate={setCurrentArena}
            onQuickStart={handleQuickStart}
          />
        )}

        {currentArena === 'revision' && (
          <ArenaQuickRevision
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onMistakeLogged={handleRefreshMistakes}
          />
        )}

        {currentArena === 'analyst' && (
          <ArenaDataAnalyst
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onMistakeLogged={handleRefreshMistakes}
          />
        )}

        {currentArena === 'datascience' && (
          <ArenaDataScience
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onMistakeLogged={handleRefreshMistakes}
          />
        )}

        {currentArena === 'interview' && (
          <ArenaInterviewBattle
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onMistakeLogged={handleRefreshMistakes}
          />
        )}

        {currentArena === 'weaknesses' && (
          <WeaknessTracker
            mistakes={mistakes}
            profile={profile}
            onRefreshMistakes={handleRefreshMistakes}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {currentArena === 'ide' && (
          <ArenaPythonIDE
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
      </main>

      {/* Global Platform Settings Modal */}
      <SettingsModal
        settings={settings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={setSettings}
        onProfileReset={(newProfile) => {
          setProfile(newProfile);
          setMistakes([]);
        }}
      />

      {/* Footer from Figma */}
      <footer className="w-full bg-[#f8f8f6] border-t border-[#e4e4e1] py-8 text-[11px] text-[#6c6c7a] mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-[#242434] block mb-0.5">
              DATA SKILLS ARENA
            </span>
            <span>Don’t just learn data. Prove you can work with it.</span>
          </div>

          <div className="font-mono text-[#6c6c7a] text-[11px] flex flex-wrap items-center gap-2">
            <span>Learn</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Recall</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Apply</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Debug</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Explain</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Improve</span>
            <span className="text-[#a1a1aa]">→</span>
            <span>Repeat</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
