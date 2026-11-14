import React, { useState } from 'react';
import { MistakeLogItem, MistakeCategory, UserProfile } from '../types';
import { updateMistakeStatus, deleteMistake, addXpAndRecordAttempt } from '../services/storage';
import { 
  History, 
  Trash2, 
  Filter, 
  ChevronDown, 
  ChevronUp, 
  BrainCircuit
} from 'lucide-react';
import cleanSlateCheckSvg from '../assets/figma/clean-slate-check.svg';

interface WeaknessTrackerProps {
  mistakes: MistakeLogItem[];
  profile: UserProfile;
  onRefreshMistakes: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
}

export const WeaknessTracker: React.FC<WeaknessTrackerProps> = ({
  mistakes,
  profile,
  onRefreshMistakes,
  onUpdateProfile
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [activeRevisionItem, setActiveRevisionItem] = useState<MistakeLogItem | null>(null);
  const [revisionAnswer, setRevisionAnswer] = useState<string>('');
  const [revisionFeedback, setRevisionFeedback] = useState<{ passed: boolean; message: string } | null>(null);

  const categories: MistakeCategory[] = [
    'Conceptual misunderstanding',
    'Syntax error',
    'Logical error',
    'Incorrect method selection',
    'Poor data interpretation',
    'Incomplete explanation'
  ];

  const filteredMistakes = mistakes.filter(m => {
    const matchCat = selectedCategory === 'All' || m.mistakeCategory === selectedCategory;
    const matchStat = selectedStatus === 'All' || m.status === selectedStatus;
    return matchCat && matchStat;
  });

  const needsPracticeCount = mistakes.filter(m => m.status === 'Needs Practice').length;
  const reviewingCount = mistakes.filter(m => m.status === 'Reviewing').length;
  const masteredCount = mistakes.filter(m => m.status === 'Mastered').length;

  const handleStartRevision = (item: MistakeLogItem) => {
    setActiveRevisionItem(item);
    setRevisionAnswer('');
    setRevisionFeedback(null);
  };

  const handleSubmitRevision = () => {
    if (!activeRevisionItem) return;

    const words = revisionAnswer.trim().split(/\s+/).filter(Boolean);
    const passed = words.length >= 8 && !revisionAnswer.toLowerCase().includes('idk');

    if (passed) {
      updateMistakeStatus(activeRevisionItem.id, 'Mastered');
      setRevisionFeedback({
        passed: true,
        message: 'Mastery confirmed. Concept marked as Mastered.'
      });

      const { profile: updatedProfile } = addXpAndRecordAttempt(
        20,
        true,
        false,
        'Python',
        100
      );
      onUpdateProfile(updatedProfile);
      onRefreshMistakes();
    } else {
      updateMistakeStatus(activeRevisionItem.id, 'Reviewing');
      setRevisionFeedback({
        passed: false,
        message: 'Incomplete explanation. Elaborate more on the technical mechanics.'
      });
      onRefreshMistakes();
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-xl border border-[#e4e4e1] bg-white shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-[#eeecfb] flex items-center justify-center text-[#5546d9]">
            <History className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-[#5546d9] uppercase tracking-widest font-semibold block">
              SPACED REPETITION
            </span>
            <h2 className="text-lg font-semibold text-[#242434]">Weakness Tracker</h2>
            <p className="text-xs text-[#6c6c7a] mt-0.5">
              Review and clear technical concepts where edge cases or errors were logged.
            </p>
          </div>
        </div>

        {/* 3 Status Counters */}
        <div className="flex items-center space-x-2 text-xs font-mono">
          <div className="px-2.5 py-1 rounded-md bg-[#f8f8f6] border border-[#e4e4e1] text-[#6c6c7a]">
            <span className="text-rose-600 font-semibold">{needsPracticeCount}</span> Needs Practice
          </div>
          <div className="px-2.5 py-1 rounded-md bg-[#f8f8f6] border border-[#e4e4e1] text-[#6c6c7a]">
            <span className="text-amber-700 font-semibold">{reviewingCount}</span> Reviewing
          </div>
          <div className="px-2.5 py-1 rounded-md bg-[#f8f8f6] border border-[#e4e4e1] text-[#6c6c7a]">
            <span className="text-emerald-700 font-semibold">{masteredCount}</span> Mastered
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[#e4e4e1] bg-white text-xs font-mono shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-[#6c6c7a]" />
            <span className="text-[#6c6c7a] font-medium">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-white border border-[#e4e4e1] rounded px-2 py-1 text-[#242434] focus:outline-none focus:border-[#5546d9] cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-[#6c6c7a] font-medium">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-white border border-[#e4e4e1] rounded px-2 py-1 text-[#242434] focus:outline-none focus:border-[#5546d9] cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Needs Practice">Needs Practice</option>
              <option value="Reviewing">Reviewing</option>
              <option value="Mastered">Mastered</option>
            </select>
          </div>
        </div>

        <span className="text-[#6c6c7a] text-[11px]">
          {filteredMistakes.length} items logged
        </span>
      </div>

      {/* Spaced Repetition Revision Mode */}
      {activeRevisionItem && (
        <div className="p-5 rounded-xl border border-[#5546d9] bg-white shadow-sm animate-fadeIn">
          <div className="flex items-center justify-between border-b border-[#e4e4e1] pb-2.5 mb-3 font-mono text-xs">
            <div className="flex items-center space-x-2 text-[#242434] font-semibold">
              <BrainCircuit className="w-3.5 h-3.5 text-[#5546d9]" />
              <span>Concept Verification: {activeRevisionItem.topic}</span>
            </div>
            <button
              onClick={() => setActiveRevisionItem(null)}
              className="text-[#6c6c7a] hover:text-[#242434] cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="p-3 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1] text-xs text-[#242434] mb-3 font-mono">
            <span className="text-[#6c6c7a] block text-[10px] uppercase mb-1 font-semibold">
              Question Context:
            </span>
            <p className="text-[#242434] mb-2 font-sans">{activeRevisionItem.questionText}</p>
            <p className="text-[#6c6c7a] text-[11px]">
              <span className="font-semibold text-[#242434]">Correct solution:</span> {activeRevisionItem.correctSolution}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] font-medium">
              Explain why this rule applies in your own words:
            </label>
            <textarea
              rows={3}
              value={revisionAnswer}
              onChange={(e) => setRevisionAnswer(e.target.value)}
              placeholder="State the underlying principle and why your previous answer was inaccurate..."
              className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] font-mono"
            />

            {revisionFeedback && (
              <div className={`p-2.5 rounded-md text-xs font-mono border ${
                revisionFeedback.passed 
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                  : 'bg-amber-50 border-amber-300 text-amber-800'
              }`}>
                {revisionFeedback.message}
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-1">
              <button
                onClick={() => setActiveRevisionItem(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#e4e4e1] text-[#6c6c7a] text-xs font-mono hover:bg-[#f8f8f6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitRevision}
                className="px-4 py-1.5 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs font-mono cursor-pointer shadow-sm"
              >
                Verify Mastery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mistake Items List */}
      {filteredMistakes.length > 0 ? (
        <div className="space-y-2.5">
          {filteredMistakes.map(item => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#e4e4e1] bg-white shadow-sm overflow-hidden"
              >
                {/* Collapsed Header */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#fafaf8] transition-colors"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      item.status === 'Needs Practice'
                        ? 'bg-rose-500'
                        : item.status === 'Reviewing'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`} />

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2 font-mono text-xs">
                        <span className="font-semibold text-[#242434]">
                          {item.topic}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#f8f8f6] text-[#6c6c7a] border border-[#e4e4e1]">
                          {item.mistakeCategory}
                        </span>
                        <span className="text-[10px] text-[#92929e] hidden sm:inline">
                          {item.date}
                        </span>
                      </div>
                      <p className="text-xs text-[#6c6c7a] mt-0.5 truncate font-sans">
                        {item.questionText}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 flex-shrink-0 font-mono text-xs">
                    <span className="text-[10px] text-[#6c6c7a] px-2 py-0.5 rounded bg-[#f8f8f6] border border-[#e4e4e1]">
                      {item.status}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartRevision(item);
                      }}
                      className="px-2.5 py-1 rounded bg-[#eeecfb] hover:bg-[#5546d9] text-[#5546d9] hover:text-white border border-[#d8d3f8] text-xs font-medium cursor-pointer transition-colors"
                    >
                      Revise
                    </button>

                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#6c6c7a]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#6c6c7a]" />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="p-4 border-t border-[#e4e4e1] bg-[#f8f8f6] text-xs space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono">
                      <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
                        <span className="text-[10px] uppercase text-[#6c6c7a] block mb-1 font-semibold">
                          Your Attempt:
                        </span>
                        <pre className="text-rose-700 whitespace-pre-wrap">
                          {item.userAnswer}
                        </pre>
                      </div>

                      <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
                        <span className="text-[10px] uppercase text-[#6c6c7a] block mb-1 font-semibold">
                          Correct Solution:
                        </span>
                        <pre className="text-emerald-700 whitespace-pre-wrap font-medium">
                          {item.correctSolution}
                        </pre>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
                      <span className="text-[10px] uppercase text-[#6c6c7a] block mb-1 font-mono font-semibold">
                        Explanation:
                      </span>
                      <p className="text-[#242434] leading-relaxed font-sans">
                        {item.explanation}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-[#6c6c7a]">
                      <span>Reviews completed: {item.reviewCount}</span>
                      <button
                        onClick={() => {
                          deleteMistake(item.id);
                          onRefreshMistakes();
                        }}
                        className="text-[#6c6c7a] hover:text-rose-600 flex items-center space-x-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete Record</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 text-center rounded-xl border border-[#e4e4e1] bg-white shadow-sm">
          <img src={cleanSlateCheckSvg} alt="Clean Slate" className="w-10 h-10 mx-auto mb-2 opacity-90" />
          <h3 className="text-sm font-semibold text-[#242434] font-mono">Clean Slate · No Weaknesses Found</h3>
          <p className="text-xs text-[#6c6c7a] mt-1 max-w-xs mx-auto">
            Mistakes and edge cases from drills will automatically populate here for systematic spaced repetition.
          </p>
        </div>
      )}
    </div>
  );
};
