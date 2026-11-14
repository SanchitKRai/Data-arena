import React from 'react';
import { Terminal } from 'lucide-react';
import { ArenaType, UserProfile, MistakeLogItem } from '../types';
import { RANK_THRESHOLDS } from '../services/storage';

import quickRevisionIcon from '../assets/figma/quick-revision.svg';
import dataAnalystIcon from '../assets/figma/data-analyst.svg';
import dataScienceIcon from '../assets/figma/data-science.svg';
import interviewBattleIcon from '../assets/figma/interview-battle.svg';
import cleanSlateCheckIcon from '../assets/figma/clean-slate-check.svg';

interface DashboardProps {
  profile: UserProfile;
  mistakes: MistakeLogItem[];
  onNavigate: (arena: ArenaType) => void;
  onQuickStart: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  mistakes,
  onNavigate,
  onQuickStart
}) => {
  const openMistakes = mistakes.filter(m => m.status === 'Needs Practice');

  // Compute Rank details
  const currentRankIndex = RANK_THRESHOLDS.findIndex(r => r.rank === profile.rank);
  const nextRank = RANK_THRESHOLDS[currentRankIndex + 1];
  const currentMin = RANK_THRESHOLDS[currentRankIndex].minXp;
  const nextMin = nextRank ? nextRank.minXp : 18000;
  const range = nextMin - currentMin;
  const progressInCurrent = profile.xp - currentMin;
  const xpProgressPct = Math.min(100, Math.max(0, Math.round((progressInCurrent / (range || 1)) * 100)));

  const overallAccuracy = profile.totalAttempted > 0
    ? Math.round((profile.totalCorrect / profile.totalAttempted) * 100)
    : 0;

  const arenas = [
    {
      id: 'revision' as ArenaType,
      number: '01',
      title: 'Quick Revision',
      subtitle: 'Speed recall & syntax fluency',
      subtitleColor: 'text-[#946719]',
      description: 'Rapid-fire coding drills, predict output, error hunting, and approach comparisons across Python, NumPy, Pandas & Viz.',
      iconBg: 'bg-[#f9f2e5]',
      icon: quickRevisionIcon,
      tags: ['Python OOP & Lambdas', 'NumPy Broadcasting', 'Pandas GroupBy', 'Chart Pitfalls']
    },
    {
      id: 'analyst' as ArenaType,
      number: '02',
      title: 'Data Analyst Challenges',
      subtitle: 'Real dataset audit & SQL tasks',
      subtitleColor: 'text-[#327567]',
      description: 'Hands-on dataset investigations: cleanse corrupted vitals, diagnose e-commerce churn, execute live SQL queries, and pitch business insights.',
      iconBg: 'bg-[#eaf3ef]',
      icon: dataAnalystIcon,
      tags: ['Hospital Triage Audit', 'SQL Window Functions', 'Excel & Pivot Logic', 'Executive Dashboards']
    },
    {
      id: 'datascience' as ArenaType,
      number: '03',
      title: 'Data Science Lab',
      subtitle: 'Statistical thinking & ML models',
      subtitleColor: 'text-[#426f92]',
      description: 'Interactive threshold playground, leakage debugging in sklearn pipelines, imbalanced classification traps, and hypothesis testing.',
      iconBg: 'bg-[#ebf2f8]',
      icon: dataScienceIcon,
      tags: ['Threshold Tuner & Confusion Matrix', 'Leakage Detection', 'Cost Matrix Optimization', 'A/B Testing Rigor']
    },
    {
      id: 'interview' as ArenaType,
      number: '04',
      title: 'Interview Battle',
      subtitle: '4-round virtual technical onsite',
      subtitleColor: 'text-[#7752a3]',
      description: 'Tackle the ultimate trial: Technical screen, live coding, 6-part business case study, and dynamic follow-up questioning.',
      iconBg: 'bg-[#f2edf8]',
      icon: interviewBattleIcon,
      tags: ['Technical Screen', 'Live Coding Editor', 'Revenue Drop Case Study', 'Stress-Test Follow-ups']
    }
  ];

  const competencies: { name: keyof typeof profile.skillProficiency }[] = [
    { name: 'Python' },
    { name: 'NumPy' },
    { name: 'Pandas' },
    { name: 'Visualization' },
    { name: 'SQL' },
    { name: 'Excel/BI' },
    { name: 'Statistics' },
    { name: 'Machine Learning' }
  ];

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* 1. Welcome Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pt-3 pb-2">
        <div>
          <span className="font-semibold text-[11px] text-[#5546d9] tracking-wider uppercase block mb-1">
            YOUR PRACTICE, WITH PURPOSE
          </span>
          <h1 className="text-[32px] sm:text-[38px] font-semibold text-[#242434] tracking-tight leading-tight">
            Welcome to the Arena
          </h1>
          <p className="text-[14px] text-[#6c6c7a] leading-relaxed mt-2 max-w-[850px]">
            Don’t just memorize syntax. Audit messy datasets, debug leaky pipelines, execute queries, and defend your analytical conclusions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          <button
            onClick={() => onNavigate('ide')}
            className="flex-shrink-0 h-[48px] px-5 rounded-[9px] bg-white border border-[#e4e4e1] hover:bg-[#f8f8f6] text-[#242434] font-semibold text-[13px] flex items-center space-x-2 transition-colors cursor-pointer shadow-2xs"
          >
            <Terminal className="w-4 h-4 text-[#5546d9]" />
            <span>Python IDE</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Wasm
            </span>
          </button>

          <button
            onClick={onQuickStart}
            className="flex-shrink-0 h-[48px] px-6 rounded-[9px] bg-[#5546d9] hover:bg-[#4738c4] text-white font-semibold text-[14px] flex items-center space-x-3 transition-colors cursor-pointer shadow-sm"
          >
            <span>Continue practicing</span>
            <span className="text-[18px]">→</span>
          </button>
        </div>
      </div>

      {/* 2. Progress Overview Card */}
      <div className="bg-white border border-[#e4e4e1] rounded-[12px] p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#e4e4e1]">
          {/* Current Rank */}
          <div className="md:pr-6 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-semibold text-[#6c6c7a] tracking-wider uppercase block">
                CURRENT RANK
              </span>
              <h2 className="text-[24px] font-semibold text-[#242434] mt-1 leading-tight">
                {profile.rank}
              </h2>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-[12px] mb-2">
                <span className="font-medium text-[#5546d9]">
                  {profile.xp.toLocaleString()} / {nextMin.toLocaleString()} XP
                </span>
                <span className="text-[#6c6c7a]">
                  {nextRank ? `Next: ${nextRank.rank}` : 'Apex Master'}
                </span>
              </div>

              {/* Progress track */}
              <div className="h-[4px] w-full bg-[#eeecfb] rounded-[2px] overflow-hidden">
                <div
                  className="h-full bg-[#5546d9] rounded-[2px] transition-all duration-500"
                  style={{ width: `${Math.max(6, xpProgressPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Metric 1: Total Drills */}
          <div className="pt-4 md:pt-0 md:px-6 flex flex-col justify-between">
            <span className="text-[12px] text-[#6c6c7a]">Total drills</span>
            <div className="text-[28px] font-semibold text-[#242434] my-1">
              {profile.totalAttempted}
            </div>
            <span className="text-[11px] text-[#6c6c7a]">Practice starts here</span>
          </div>

          {/* Metric 2: Accurate Solutions */}
          <div className="pt-4 md:pt-0 md:px-6 flex flex-col justify-between">
            <span className="text-[12px] text-[#6c6c7a]">Accurate solutions</span>
            <div className="text-[28px] font-semibold text-[#242434] my-1">
              {profile.totalCorrect}
            </div>
            <span className="text-[11px] text-[#6c6c7a]">Build your confidence</span>
          </div>

          {/* Metric 3: Global Accuracy */}
          <div className="pt-4 md:pt-0 md:px-6 flex flex-col justify-between">
            <span className="text-[12px] text-[#6c6c7a]">Global accuracy</span>
            <div className="text-[28px] font-semibold text-[#242434] my-1">
              {overallAccuracy}%
            </div>
            <span className="text-[11px] text-[#6c6c7a]">Every attempt counts</span>
          </div>

          {/* Metric 4: Active Streak */}
          <div className="pt-4 md:pt-0 md:pl-6 flex flex-col justify-between">
            <span className="text-[12px] text-[#6c6c7a]">Active streak</span>
            <div className="text-[28px] font-semibold text-[#946719] my-1">
              {profile.streak} {profile.streak === 1 ? 'day' : 'days'}
            </div>
            <span className="text-[11px] text-[#6c6c7a]">Keep the momentum</span>
          </div>
        </div>
      </div>

      {/* 3. The Four Practice Arenas */}
      <div className="pt-3">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[24px] font-semibold text-[#242434] tracking-tight">
              The Four Practice Arenas
            </h2>
            <p className="text-[14px] text-[#6c6c7a] mt-0.5">
              Select an environment to sharpen specific technical capabilities.
            </p>
          </div>

          <span className="text-[11px] font-medium text-[#6c6c7a]">
            01 — 04
          </span>
        </div>

        {/* 2x2 Arenas Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {arenas.map(arena => (
            <div
              key={arena.id}
              onClick={() => onNavigate(arena.id)}
              className="bg-white border border-[#e4e4e1] rounded-[12px] p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center space-x-3.5 mb-2.5">
                  <div className={`flex items-center justify-center size-[40px] rounded-[10px] ${arena.iconBg} flex-shrink-0`}>
                    <img src={arena.icon} alt="" className="size-[24px]" />
                  </div>

                  <div>
                    <span className="text-[10px] font-medium text-[#6c6c7a] tracking-wider uppercase block">
                      ARENA {arena.number}
                    </span>
                    <h3 className="text-[20px] font-semibold text-[#242434] leading-tight">
                      {arena.title}
                    </h3>
                  </div>
                </div>

                <div className={`text-[11px] font-medium ${arena.subtitleColor} mb-1.5`}>
                  {arena.subtitle}
                </div>

                <p className="text-[13px] text-[#6c6c7a] leading-relaxed mb-4">
                  {arena.description}
                </p>

                {/* Minimal Tags */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {arena.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded-[5px] bg-[#f6f6f4] text-[#6c6c7a] text-[10px] leading-tight"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-3.5 border-t border-[#e4e4e1] flex items-center justify-between text-[11px]">
                <span className="text-[#6c6c7a]">
                  Adaptive Rubric Assessment
                </span>
                <span className="font-semibold text-[12px] text-[#5546d9] hover:underline flex items-center gap-1">
                  Enter arena →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Skills and Review Section (2-Column) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3">
        {/* Left: Technical Skill Proficiency */}
        <div className="bg-white border border-[#e4e4e1] rounded-[12px] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[19px] font-semibold text-[#242434]">
                Technical Skill Proficiency
              </h3>
              <span className="text-[11px] text-[#6c6c7a]">
                8 core competencies
              </span>
            </div>

            <div className="space-y-4">
              {competencies.map(item => {
                const data = profile.skillProficiency[item.name] || { attempted: 0, correct: 0, scoreSum: 0 };
                const accuracy = data.attempted > 0 ? Math.round((data.correct / data.attempted) * 100) : 0;
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex justify-between text-[12px]">
                      <span className="font-medium text-[#242434]">{item.name}</span>
                      <span className="text-[#6c6c7a] text-[10px]">
                        {data.attempted} drills / {accuracy}% accuracy
                      </span>
                    </div>

                    <div className="h-[3px] w-full bg-[#ecece9] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full bg-[#5546d9] rounded-[2px] transition-all duration-300"
                        style={{ width: `${Math.max(accuracy > 0 ? 5 : 0, accuracy)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: My Weakness Tracker */}
        <div className="bg-white border border-[#e4e4e1] rounded-[12px] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[19px] font-semibold text-[#242434]">
                My Weakness Tracker
              </h3>
              <span className="px-3 py-1 rounded-[20px] bg-[#f3f3f0] text-[#6c6c7a] text-[10px] font-medium">
                {openMistakes.length} pending review
              </span>
            </div>

            <p className="text-[13px] text-[#6c6c7a] leading-relaxed mb-6">
              Every incorrect answer or missed edge case is cataloged here for spaced repetition. We don’t just repeat questions—we generate concept variations until mastery is proven.
            </p>

            {/* Clean Slate State or Mistake List */}
            {openMistakes.length === 0 ? (
              <div className="bg-[#f5f8f6] rounded-[10px] p-6 text-center mb-6">
                <div className="size-[32px] mx-auto mb-3">
                  <img src={cleanSlateCheckIcon} alt="" className="size-full" />
                </div>
                <h4 className="font-semibold text-[14px] text-[#242434] mb-1">
                  Clean Slate! Zero Active Weaknesses
                </h4>
                <p className="text-[12px] text-[#6c6c7a]">
                  Mistakes from failed drills will appear here for systematic revision.
                </p>
              </div>
            ) : (
              <div className="space-y-2 mb-6 max-h-52 overflow-y-auto pr-1">
                {openMistakes.slice(0, 3).map(m => (
                  <div
                    key={m.id}
                    className="p-3 rounded-[8px] bg-[#f6f6f4] border border-[#e4e4e1] text-[12px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#242434]">{m.topic}</span>
                      <span className="text-[10px] text-[#6c6c7a] px-1.5 py-0.5 rounded bg-white border border-[#e4e4e1]">
                        {m.mistakeCategory}
                      </span>
                    </div>
                    <p className="text-[#6c6c7a] mt-1 line-clamp-1 text-[11px]">{m.questionText}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Button */}
          <button
            onClick={() => onNavigate('weaknesses')}
            className="w-full h-[45px] rounded-[8px] border border-[#e4e4e1] hover:bg-[#f8f8f6] text-[#5546d9] font-semibold text-[12px] transition-colors cursor-pointer flex items-center justify-center"
          >
            Open Weakness Queue & Spaced Repetition ({openMistakes.length})
          </button>
        </div>
      </div>
    </div>
  );
};
