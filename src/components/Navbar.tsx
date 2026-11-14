import React, { useState } from 'react';
import { ArenaType, UserProfile } from '../types';
import { ChevronDown } from 'lucide-react';

interface NavbarProps {
  currentArena: ArenaType;
  onNavigate: (arena: ArenaType) => void;
  profile: UserProfile;
  mistakeCount: number;
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentArena,
  onNavigate,
  profile,
  mistakeCount,
  onOpenSettings
}) => {
  const [arenasMenuOpen, setArenasMenuOpen] = useState(false);

  const arenaOptions: { id: ArenaType; label: string; number: string }[] = [
    { id: 'revision', label: 'Quick Revision', number: '01' },
    { id: 'analyst', label: 'Data Analyst Challenges', number: '02' },
    { id: 'datascience', label: 'Data Science Lab', number: '03' },
    { id: 'interview', label: 'Interview Battle', number: '04' },
    { id: 'ide', label: 'Python IDE (Pyodide)', number: 'IDE' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#e4e4e1]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between h-[88px]">
          {/* Logo & Tagline */}
          <div 
            onClick={() => onNavigate('dashboard')}
            className="flex items-center space-x-3 cursor-pointer select-none"
          >
            {/* Arena Mark 'A' */}
            <div className="flex items-center justify-center w-[40px] h-[40px] rounded-[12px] bg-[#5546d9] text-white flex-shrink-0 shadow-sm">
              <span className="font-semibold text-[25px] leading-none mb-0.5">A</span>
            </div>

            <div className="flex flex-col justify-center">
              <span className="font-semibold text-[16px] text-[#242434] tracking-tight leading-tight">
                Data Skills Arena
              </span>
              <span className="font-medium text-[9px] text-[#6c6c7a] tracking-wider uppercase mt-0.5">
                PROVE YOUR CRAFT
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-2 relative">
            {/* Dashboard Tab */}
            <button
              onClick={() => onNavigate('dashboard')}
              className={`h-[40px] px-4 rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer flex items-center ${
                currentArena === 'dashboard'
                  ? 'bg-[#eeecfb] text-[#5546d9]'
                  : 'text-[#6c6c7a] hover:text-[#242434]'
              }`}
            >
              Dashboard
            </button>

            {/* Practice Arenas Dropdown / Nav */}
            <div className="relative">
              <button
                onClick={() => setArenasMenuOpen(!arenasMenuOpen)}
                className={`h-[40px] px-3.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer flex items-center space-x-1 ${
                  ['revision', 'analyst', 'datascience', 'interview'].includes(currentArena)
                    ? 'text-[#5546d9] bg-[#eeecfb]/60 font-semibold'
                    : 'text-[#6c6c7a] hover:text-[#242434]'
                }`}
              >
                <span>Practice arenas</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {arenasMenuOpen && (
                <div 
                  className="absolute left-0 mt-1 w-56 bg-white border border-[#e4e4e1] rounded-xl shadow-lg py-1.5 z-50 animate-fadeIn"
                  onMouseLeave={() => setArenasMenuOpen(false)}
                >
                  {arenaOptions.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        onNavigate(opt.id);
                        setArenasMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-[12px] flex items-center justify-between text-[#242434] hover:bg-[#f6f6f4] transition-colors cursor-pointer"
                    >
                      <span className={currentArena === opt.id ? 'font-semibold text-[#5546d9]' : 'font-medium'}>
                        {opt.label}
                      </span>
                      <span className="text-[10px] font-mono text-[#6c6c7a] bg-[#f6f6f4] px-1.5 py-0.5 rounded">
                        {opt.number}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Weakness Tracker Tab */}
            <button
              onClick={() => onNavigate('weaknesses')}
              className={`h-[40px] px-3.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer flex items-center space-x-1.5 ${
                currentArena === 'weaknesses'
                  ? 'bg-[#eeecfb] text-[#5546d9] font-semibold'
                  : 'text-[#6c6c7a] hover:text-[#242434]'
              }`}
            >
              <span>Weakness tracker</span>
              {mistakeCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[#fee2e2] text-[#991b1b]">
                  {mistakeCount}
                </span>
              )}
            </button>

            {/* Python IDE Tab */}
            <button
              onClick={() => onNavigate('ide')}
              className={`h-[40px] px-3.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer flex items-center space-x-1.5 ${
                currentArena === 'ide'
                  ? 'bg-[#eeecfb] text-[#5546d9] font-semibold'
                  : 'text-[#6c6c7a] hover:text-[#242434]'
              }`}
            >
              <span>Python IDE</span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                Wasm
              </span>
            </button>
          </nav>

          {/* Right Metrics & Settings */}
          <div className="flex items-center space-x-4">
            {/* XP */}
            <div className="font-semibold text-[13px] text-[#5546d9]">
              {profile.xp.toLocaleString()} XP
            </div>

            {/* Streak */}
            <div className="font-medium text-[13px] text-[#946719]">
              {profile.streak} day streak
            </div>

            {/* Settings Button */}
            <button
              onClick={onOpenSettings}
              className="h-[40px] px-4 rounded-[8px] border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>

        {/* Mobile Submenu for Arenas */}
        <div className="md:hidden flex items-center overflow-x-auto space-x-2 pb-3 pt-1 text-xs">
          <button
            onClick={() => onNavigate('dashboard')}
            className={`px-3 py-1 rounded-[6px] text-[12px] font-medium whitespace-nowrap ${
              currentArena === 'dashboard' ? 'bg-[#eeecfb] text-[#5546d9] font-semibold' : 'text-[#6c6c7a]'
            }`}
          >
            Dashboard
          </button>
          {arenaOptions.map(opt => (
            <button
              key={opt.id}
              onClick={() => onNavigate(opt.id)}
              className={`px-3 py-1 rounded-[6px] text-[12px] font-medium whitespace-nowrap ${
                currentArena === opt.id ? 'bg-[#eeecfb] text-[#5546d9] font-semibold' : 'text-[#6c6c7a]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            onClick={() => onNavigate('weaknesses')}
            className={`px-3 py-1 rounded-[6px] text-[12px] font-medium whitespace-nowrap ${
              currentArena === 'weaknesses' ? 'bg-[#eeecfb] text-[#5546d9] font-semibold' : 'text-[#6c6c7a]'
            }`}
          >
            Weaknesses ({mistakeCount})
          </button>
        </div>
      </div>
    </header>
  );
};
