import React, { useState } from 'react';
import { DataScienceChallenge, StructuredFeedback, UserProfile } from '../types';
import { DATA_SCIENCE_CHALLENGES } from '../data/challengesDataScience';
import { ConfusionMatrixTool } from './ConfusionMatrixTool';
import { PythonWorkspace } from './PythonWorkspace';
import { FeedbackDisplay } from './FeedbackDisplay';
import { addXpAndRecordAttempt, logMistake } from '../services/storage';
import { evaluateOpenEndedAnswer } from '../services/evaluator';
import { Binary } from 'lucide-react';

interface ArenaDataScienceProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onMistakeLogged: () => void;
}

export const ArenaDataScience: React.FC<ArenaDataScienceProps> = ({
  profile,
  onUpdateProfile,
  onMistakeLogged
}) => {
  const [selectedChallengeIdx, setSelectedChallengeIdx] = useState<number>(0);
  const activeChallenge = DATA_SCIENCE_CHALLENGES[selectedChallengeIdx];

  const [activeTaskIdx, setActiveTaskIdx] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [taskFeedbacks, setTaskFeedbacks] = useState<Record<string, StructuredFeedback>>({});
  const [completed, setCompleted] = useState<boolean>(false);

  const currentTask = activeChallenge.tasks[activeTaskIdx];

  const handleTextChange = (taskId: string, val: string) => {
    setUserAnswers(prev => ({ ...prev, [taskId]: val }));
  };

  const handleEvaluateTask = (taskId: string) => {
    const task = activeChallenge.tasks.find(t => t.id === taskId);
    if (!task) return;

    const answer = (userAnswers[taskId] || '').trim();
    const evaluated = evaluateOpenEndedAnswer(
      task.prompt,
      answer,
      task.rubric.concepts
    );

    setTaskFeedbacks(prev => ({ ...prev, [taskId]: evaluated }));

    const earnedXp = Math.round((evaluated.score / 100) * 45);
    const { profile: updatedProfile } = addXpAndRecordAttempt(
      earnedXp,
      evaluated.isCorrect,
      Boolean(evaluated.isPartial),
      'Machine Learning',
      evaluated.score
    );
    onUpdateProfile(updatedProfile);

    if (!evaluated.isCorrect) {
      logMistake({
        arena: 'datascience',
        topic: activeChallenge.title,
        subtopic: activeChallenge.module,
        questionText: task.prompt,
        userAnswer: answer || '(Blank)',
        correctSolution: task.rubric.explanation,
        explanation: task.rubric.explanation,
        mistakeCategory: 'Conceptual misunderstanding'
      });
      onMistakeLogged();
    }
  };

  const handleNextTask = () => {
    if (activeTaskIdx < activeChallenge.tasks.length - 1) {
      setActiveTaskIdx(prev => prev + 1);
    } else {
      setCompleted(true);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-xl border border-[#e4e4e1] bg-white shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-[#ebf2f8] flex items-center justify-center text-[#426f92]">
            <Binary className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-[#426f92] uppercase tracking-widest font-semibold block">
              ARENA 03
            </span>
            <h2 className="text-lg font-semibold text-[#242434]">Data Science Lab</h2>
            <p className="text-xs text-[#6c6c7a] mt-0.5">
              Decision boundaries, leakage detection in pipelines, and statistical test interpretation.
            </p>
          </div>
        </div>

        <select
          value={selectedChallengeIdx}
          onChange={(e) => {
            setSelectedChallengeIdx(parseInt(e.target.value));
            setActiveTaskIdx(0);
            setUserAnswers({});
            setTaskFeedbacks({});
            setCompleted(false);
          }}
          className="bg-white border border-[#e4e4e1] text-[#242434] font-mono text-xs rounded-md px-3 py-1.5 focus:outline-none focus:border-[#5546d9] cursor-pointer"
        >
          {DATA_SCIENCE_CHALLENGES.map((ch, idx) => (
            <option key={ch.id} value={idx}>
              {ch.title} ({ch.difficulty})
            </option>
          ))}
        </select>
      </div>

      {/* Scenario Briefing */}
      <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a]">
            Module: {activeChallenge.module}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#f8f8f6] text-[#242434] border border-[#e4e4e1]">
            {activeChallenge.difficulty}
          </span>
        </div>

        <h3 className="text-base font-semibold text-[#242434] mb-2">
          {activeChallenge.title}
        </h3>
        <p className="text-xs text-[#6c6c7a] whitespace-pre-line leading-relaxed font-sans">
          {activeChallenge.scenario}
        </p>
      </div>

      {/* Interactive Tool */}
      {activeChallenge.interactiveTool === 'confusion-matrix' && (
        <ConfusionMatrixTool
          totalPatients={activeChallenge.initialState?.totalPatients || 10000}
          prevalence={activeChallenge.initialState?.prevalence || 0.04}
        />
      )}

      {/* Interactive Tasks */}
      <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#e4e4e1] pb-3 mb-4 font-mono text-xs">
          <span className="text-[#6c6c7a] font-medium">
            Analysis Question {activeTaskIdx + 1} of {activeChallenge.tasks.length}
          </span>
          <div className="flex space-x-1.5">
            {activeChallenge.tasks.map((t, idx) => {
              const done = taskFeedbacks[t.id]?.isCorrect;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTaskIdx(idx)}
                  className={`w-7 h-7 rounded text-[11px] font-mono transition-colors cursor-pointer border ${
                    activeTaskIdx === idx
                      ? 'bg-[#5546d9] text-white border-[#5546d9] font-bold shadow-2xs'
                      : done
                      ? 'bg-[#eeecfb] text-[#5546d9] border-[#d8d3f8]'
                      : 'bg-white text-[#6c6c7a] border-[#e4e4e1] hover:bg-[#f8f8f6]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <h4 className="text-xs sm:text-sm font-semibold text-[#242434] mb-3 leading-snug">
          {currentTask.prompt}
        </h4>

        {/* Code snippet if debugging task */}
        {currentTask.starterCode && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5 font-mono text-[11px]">
              <span className="text-[#6c6c7a] font-semibold">Executable Python Pipeline:</span>
              <span className="text-[#5546d9] font-medium">Pyodide WebAssembly Sandbox</span>
            </div>
            <PythonWorkspace
              key={currentTask.id}
              initialCode={currentTask.starterCode}
              height="300px"
              compact={true}
            />
          </div>
        )}

        {/* Input Area */}
        <div className="space-y-2">
          <textarea
            rows={4}
            value={userAnswers[currentTask.id] || ''}
            onChange={(e) => handleTextChange(currentTask.id, e.target.value)}
            disabled={Boolean(taskFeedbacks[currentTask.id])}
            placeholder="State your technical analysis, trade-offs, and underlying statistical principles..."
            className="w-full bg-white border border-[#e4e4e1] rounded-lg p-3 text-xs leading-relaxed text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] disabled:opacity-60"
          />

          <div className="flex justify-between text-[11px] font-mono text-[#6c6c7a]">
            <span>Evaluated on: Analytical reasoning, technical concepts & communication</span>
            <span>Words: {(userAnswers[currentTask.id] || '').trim().split(/\s+/).filter(Boolean).length}</span>
          </div>

          {!taskFeedbacks[currentTask.id] && (
            <div className="mt-4 flex justify-end">
              <button
                disabled={!userAnswers[currentTask.id]?.trim()} onClick={() => handleEvaluateTask(currentTask.id)}
                className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer shadow-sm"
              >
                Get rubric estimate
              </button>
            </div>
          )}
        </div>

        {/* Feedback Display */}
        {taskFeedbacks[currentTask.id] && (
          <FeedbackDisplay
            feedback={taskFeedbacks[currentTask.id]}
            onNext={handleNextTask}
            nextButtonLabel={
              activeTaskIdx < activeChallenge.tasks.length - 1
                ? 'Next Analysis'
                : 'Complete Lab Session'
            }
          />
        )}
      </div>

      {/* Completion Banner */}
      {completed && (
        <div className="p-5 rounded-xl bg-white border border-[#e4e4e1] shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2 mb-1 font-mono">
            <span className="text-[#242434] font-semibold text-sm">Lab Completed</span>
          </div>
          <p className="text-xs text-[#6c6c7a] leading-relaxed font-sans">
            You successfully analyzed decision thresholds, diagnosed model leakage risks, and evaluated statistical test validity under realistic constraints.
          </p>
        </div>
      )}
    </div>
  );
};
