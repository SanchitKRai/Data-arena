import React from 'react';
import { UserProfile } from '../types';
import { RANK_THRESHOLDS } from '../services/storage';

interface RankCardProps {
  profile: UserProfile;
}

export const RankCard: React.FC<RankCardProps> = ({ profile }) => {
  const currentRankIndex = RANK_THRESHOLDS.findIndex(r => r.rank === profile.rank);
  const nextRank = RANK_THRESHOLDS[currentRankIndex + 1];

  const overallAccuracy = profile.totalAttempted > 0
    ? Math.round((profile.totalCorrect / profile.totalAttempted) * 100)
    : 0;

  // Calculate XP progress percentage to next tier
  let xpProgressPct = 100;
  let xpNeeded = 0;
  if (nextRank) {
    const currentMin = RANK_THRESHOLDS[currentRankIndex].minXp;
    const nextMin = nextRank.minXp;
    const range = nextMin - currentMin;
    const progressInCurrent = profile.xp - currentMin;
    xpProgressPct = Math.min(100, Math.max(0, Math.round((progressInCurrent / range) * 100)));
    xpNeeded = nextMin - profile.xp;
  }

  return (
    <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        {/* Left: Rank & Title */}
        <div className="flex items-center space-x-3.5">
          <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#eeecfb] text-[#5546d9] font-mono text-sm font-semibold">
            {profile.rank.slice(0, 2).toUpperCase()}
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a]">Tier Status</span>
              {profile.rank === 'Arena Master' && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#eeecfb] text-[#5546d9] border border-[#d8d3f8] font-mono font-semibold uppercase">
                  Apex
                </span>
              )}
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-[#242434]">
              {profile.rank}
            </h2>
            <div className="flex items-center space-x-2 text-xs text-[#6c6c7a] mt-0.5 font-mono">
              <span className="text-[#5546d9] font-medium">{profile.xp.toLocaleString()} XP</span>
              <span className="text-[#e4e4e1]">•</span>
              <span>{profile.streak} Day Streak</span>
            </div>
          </div>
        </div>

        {/* Right: Progress bar to next rank */}
        <div className="flex-1 max-w-sm">
          <div className="flex justify-between text-[11px] font-mono mb-1.5">
            <span className="text-[#6c6c7a]">
              {nextRank ? `Next: ${nextRank.rank}` : 'Apex Master'}
            </span>
            <span className="text-[#6c6c7a]">
              {nextRank ? `${xpNeeded.toLocaleString()} XP needed` : '100%'}
            </span>
          </div>

          {/* Minimal progress bar */}
          <div className="h-1.5 w-full bg-[#ecece9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5546d9] rounded-full transition-all duration-500"
              style={{ width: `${xpProgressPct}%` }}
            />
          </div>

          {nextRank && nextRank.minAccuracy && (
            <p className="text-[10px] text-[#6c6c7a] font-mono mt-1">
              Minimum {nextRank.minAccuracy}% accuracy required (Current: {overallAccuracy}%)
            </p>
          )}
        </div>
      </div>

      {/* 4-Stat Minimal Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-[#e4e4e1]">
        <div className="p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
          <span className="text-[10px] uppercase font-mono text-[#6c6c7a] tracking-wider block">Total Drills</span>
          <span className="text-lg font-mono font-semibold text-[#242434] mt-0.5 block">{profile.totalAttempted}</span>
        </div>

        <div className="p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
          <span className="text-[10px] uppercase font-mono text-[#6c6c7a] tracking-wider block">Verified</span>
          <span className="text-lg font-mono font-semibold text-[#242434] mt-0.5 block">{profile.totalCorrect}</span>
        </div>

        <div className="p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
          <span className="text-[10px] uppercase font-mono text-[#6c6c7a] tracking-wider block">Accuracy</span>
          <span className="text-lg font-mono font-semibold text-[#242434] mt-0.5 block">{overallAccuracy}%</span>
        </div>

        <div className="p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
          <span className="text-[10px] uppercase font-mono text-[#6c6c7a] tracking-wider block">Active Streak</span>
          <span className="text-lg font-mono font-semibold text-[#946719] mt-0.5 block">{profile.streak} Days</span>
        </div>
      </div>
    </div>
  );
};
