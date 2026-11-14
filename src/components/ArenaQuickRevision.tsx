import React, { useState, useEffect, useMemo } from 'react';
import { Question, StructuredFeedback, UserProfile, MistakeCategory, SkillDomain, DifficultyLevel, QuestionFormat } from '../types';
import { REVISION_QUESTIONS } from '../data/questionsRevision';
import { evaluateObjectiveAnswer, evaluateCodingAnswer, evaluateOpenEndedAnswer } from '../services/evaluator';
import { addXpAndRecordAttempt, logMistake } from '../services/storage';
import { pyodideService } from '../services/pyodideService';
import { FeedbackDisplay } from './FeedbackDisplay';
import { PythonWorkspace } from './PythonWorkspace';
import { 
  Zap, 
  Clock, 
  ArrowRight,
  Database,
  AlertCircle
} from 'lucide-react';

interface QuickRevisionProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onMistakeLogged: () => void;
}

// BUG 4: Question-specific realistic timer limits
function getQuestionTimeLimit(format: QuestionFormat): number {
  switch (format) {
    case 'write-code':
      return 180; // 3 minutes for writing & executing code
    case 'explain-concept':
    case 'compare-approaches':
      return 120; // 2 minutes for structured technical explanation
    case 'predict-output':
    case 'find-error':
    case 'complete-code':
    case 'mcq':
    default:
      return 60; // 60s for rapid objective recall
  }
}

export const ArenaQuickRevision: React.FC<QuickRevisionProps> = ({
  profile,
  onUpdateProfile,
  onMistakeLogged
}) => {
  const [sessionLength, setSessionLength] = useState<number>(10);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | 'All'>('All');
  const [selectedDomain, setSelectedDomain] = useState<SkillDomain | 'All'>('All');
  const [timerEnabled, setTimerEnabled] = useState<boolean>(true);
  const [sessionActive, setSessionActive] = useState<boolean>(false);

  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const [selectedOption, setSelectedOption] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [codeInput, setCodeInput] = useState<string>('');
  const [explanationInput, setExplanationInput] = useState<string>('');

  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [feedback, setFeedback] = useState<StructuredFeedback | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);

  // BUG 4 & BUG 5: Pyodide state tracking to pause countdown during initialization
  const [runtimeState, setRuntimeState] = useState(pyodideService.getRuntimeState());
  const [packageStates, setPackageStates] = useState(pyodideService.getPackageStates());

  useEffect(() => {
    const unRuntime = pyodideService.subscribeRuntimeState((st) => setRuntimeState(st));
    const unPackages = pyodideService.subscribePackageStates((ps) => setPackageStates(ps));
    return () => {
      unRuntime();
      unPackages();
    };
  }, []);

  const filteredPool = useMemo(() => {
    return REVISION_QUESTIONS.filter(q => {
      const matchDiff = selectedDifficulty === 'All' || q.difficulty === selectedDifficulty;
      const matchDomain = selectedDomain === 'All' || q.domain === selectedDomain;
      return matchDiff && matchDomain;
    });
  }, [selectedDifficulty, selectedDomain]);

  const currentQ = sessionQuestions[currentIndex];

  // BUG 4: Determine if Python runtime or packages are loading for this question
  const isRuntimeLoading = currentQ?.format === 'write-code' && (
    runtimeState !== 'READY' || Object.values(packageStates).some(p => p.state === 'LOADING')
  );

  const handleStartSession = () => {
    const shuffled = [...filteredPool].sort(() => 0.5 - Math.random());
    const picked = shuffled.slice(0, Math.min(sessionLength, shuffled.length));

    if (picked.length === 0) {
      alert('No questions match this filter combination. Resetting to All.');
      setSelectedDifficulty('All');
      setSelectedDomain('All');
      return;
    }

    setSessionQuestions(picked);
    setCurrentIndex(0);
    resetQuestionState(picked[0]);
    setSessionActive(true);
  };

  const resetQuestionState = (q?: Question) => {
    setSelectedOption('');
    setTextInput('');
    setCodeInput(q?.codeSnippet || '');
    setExplanationInput('');
    setRevealedHints(0);
    setFeedback(null);
    setValidationWarning(null);
    setTimeLeft(q ? getQuestionTimeLimit(q.format) : 60);
  };

  // BUG 4: Countdown timer decoupling - pauses when Pyodide/packages are loading
  useEffect(() => {
    if (!sessionActive || !timerEnabled || feedback !== null) return;
    if (isRuntimeLoading) return; // Do not decrement while environment is loading

    if (timeLeft <= 0) {
      handleSubmitAnswer(true); // Auto-timeout submission
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionActive, timerEnabled, timeLeft, feedback, isRuntimeLoading]);

  const handleRevealNextHint = () => {
    if (revealedHints < 3) {
      setRevealedHints(r => r + 1);
    }
  };

  // BUG 6: Validate explicit attempt before grading
  const handleSubmitAnswer = async (isAutoTimeout = false) => {
    if (!currentQ || feedback !== null) return;

    let submittedText = '';

    if (!isAutoTimeout) {
      // Validate non-empty submission
      if (currentQ.format === 'mcq' || currentQ.format === 'find-error' || currentQ.format === 'compare-approaches') {
        if (!selectedOption) {
          setValidationWarning('Please select an option before submitting.');
          return;
        }
        submittedText = selectedOption;
      } else if (currentQ.format === 'predict-output' || currentQ.format === 'complete-code') {
        if (!textInput.trim()) {
          setValidationWarning('Please type an answer before submitting.');
          return;
        }
        submittedText = textInput.trim();
      } else if (currentQ.format === 'write-code') {
        const nonCommentCode = codeInput.split('\n').filter(l => !l.trim().startsWith('#') && l.trim()).join('\n');
        if (!codeInput.trim() || !nonCommentCode.trim()) {
          setValidationWarning('Please implement executable code before submitting.');
          return;
        }
        submittedText = codeInput;
      } else {
        if (!explanationInput.trim()) {
          setValidationWarning('Please write an explanation before submitting.');
          return;
        }
        submittedText = explanationInput.trim();
      }
    } else {
      // Timed out submission
      submittedText = selectedOption || textInput || codeInput || explanationInput || '';
    }

    setValidationWarning(null);
    setIsEvaluating(true);

    let evaluated: StructuredFeedback;

    if (currentQ.format === 'mcq' || currentQ.format === 'find-error' || currentQ.format === 'compare-approaches') {
      evaluated = evaluateObjectiveAnswer(currentQ, selectedOption);
    } else if (currentQ.format === 'predict-output' || currentQ.format === 'complete-code') {
      evaluated = evaluateObjectiveAnswer(currentQ, textInput);
    } else if (currentQ.format === 'write-code') {
      evaluated = await evaluateCodingAnswer(currentQ, codeInput, explanationInput);
    } else {
      evaluated = evaluateOpenEndedAnswer(
        currentQ.prompt,
        submittedText,
        currentQ.rubricKeywords || [],
        currentQ.rubricCriteria,
        currentQ.domain,
        currentQ.rubricType
      );
    }

    if (revealedHints > 0) {
      const penalty = revealedHints * 8;
      evaluated.score = Math.max(0, evaluated.score - penalty);
    }

    setFeedback(evaluated);
    setIsEvaluating(false);

    // Record XP and attempt only for genuine attempts or timeout
    const earnedXp = Math.round((evaluated.score / 100) * 40);
    const { profile: updatedProfile } = addXpAndRecordAttempt(
      earnedXp,
      evaluated.isCorrect,
      Boolean(evaluated.isPartial),
      currentQ.domain,
      evaluated.score
    );

    onUpdateProfile(updatedProfile);

    if (!evaluated.isCorrect) {
      let mistakeCat: MistakeCategory = 'Conceptual misunderstanding';
      if (currentQ.format === 'find-error') mistakeCat = 'Logical error';
      else if (currentQ.format === 'write-code') mistakeCat = 'Syntax error';
      else if (currentQ.format === 'compare-approaches') mistakeCat = 'Incorrect method selection';
      else if (currentQ.format === 'explain-concept') mistakeCat = 'Incomplete explanation';

      logMistake({
        arena: 'revision',
        topic: currentQ.topic,
        subtopic: currentQ.subtopic,
        questionText: currentQ.prompt,
        userAnswer: submittedText || '(Timed Out with Blank Answer)',
        correctSolution: Array.isArray(currentQ.correctAnswer) ? currentQ.correctAnswer[0] : String(currentQ.correctAnswer),
        explanation: evaluated.explanation,
        mistakeCategory: mistakeCat
      });
      onMistakeLogged();
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex < sessionQuestions.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      resetQuestionState(sessionQuestions[nextIndex]);
    } else {
      setSessionActive(false);
    }
  };

  // Helper for dynamic explanation placeholder & rubric preview
  const getExplanationMeta = (q: Question) => {
    if (q.domain === 'Visualization' || q.rubricType === 'visualization') {
      return {
        label: 'Visual Interpretation & Perception Analysis (Rubric Graded):',
        placeholder: 'Explain why truncating the Y-axis distorts visual perception, how stakeholders are misled, business implications, and your chart recommendation...',
        rubrics: ['Axis Truncation (25%)', 'Proportional Distortion (25%)', 'Visual Impact (20%)', 'Business Implications (15%)', 'Recommendation (15%)']
      };
    }
    if (q.domain === 'Statistics' || q.rubricType === 'statistics') {
      return {
        label: 'Statistical Concept & Methodology (Rubric Graded):',
        placeholder: 'State the statistical concept/distribution, identify the appropriate test, interpret significance/p-values, and list assumptions/caveats...',
        rubrics: ['Statistical Concept (30%)', 'Appropriate Method (25%)', 'Interpretation (20%)', 'Assumptions & Limitations (25%)']
      };
    }
    if (q.domain === 'Machine Learning' || q.rubricType === 'machine-learning') {
      return {
        label: 'Machine Learning Architecture & Validation (Rubric Graded):',
        placeholder: 'Justify model selection, explain feature preprocessing, define evaluation metrics, design validation scheme, and detail trade-offs...',
        rubrics: ['Model Selection (25%)', 'Preprocessing (20%)', 'Evaluation Metrics (20%)', 'Validation (20%)', 'Bias & Limitations (15%)']
      };
    }
    if (q.domain === 'NumPy' || q.rubricType === 'numpy') {
      const isBroadcasting = q.prompt.toLowerCase().includes('broadcast');
      if (isBroadcasting) {
        return {
          label: 'NumPy Broadcasting Mechanics (Rubric Graded):',
          placeholder: 'Explain trailing-dimension alignment from right to left, compatibility conditions (equal or 1), and memory stride behavior...',
          rubrics: ['Trailing Alignment (30%)', 'Compatibility Rule (25%)', 'Zero-Copy Memory (25%)', 'Operation Application (20%)']
        };
      }
      return {
        label: 'Vectorization & Memory Rationale (Rubric Graded):',
        placeholder: 'Explain contiguous memory buffers, compiled native routines / SIMD, and elimination of dynamic type checking overhead...',
        rubrics: ['Contiguous Memory (25%)', 'C & SIMD Compilation (25%)', 'Dynamic Type-Check Elimination (25%)', 'Throughput & Scaling (25%)']
      };
    }
    if (q.domain === 'Python' || q.rubricType === 'python') {
      return {
        label: 'Python Architecture & Logic (Rubric Graded):',
        placeholder: 'Articulate the algorithmic mechanism, data structure mutability, and Big-O computational bounds...',
        rubrics: ['Algorithmic Logic (30%)', 'Data Structure Selection (25%)', 'Complexity Bounds (25%)', 'Idiom & Robustness (20%)']
      };
    }
    if (q.domain === 'Pandas' || q.rubricType === 'pandas') {
      return {
        label: 'Pandas Aggregation Logic & Performance (Rubric Graded):',
        placeholder: 'Explain your choice of grouping keys, aggregation function, descending sort logic, and memory/vectorization considerations...',
        rubrics: ['Correct Grouping (30%)', 'Correct Aggregation (25%)', 'Correct Sorting (20%)', 'Output Structure (15%)', 'Idiomatic Quality (10%)']
      };
    }
    return {
      label: 'Technical Explanation (Rubric Scored):',
      placeholder: 'Articulate the core mechanism, runtime/memory implications, and practical significance...',
      rubrics: ['Problem Understanding (20%)', 'Analytical Reasoning (25%)', 'Technical Approach (20%)', 'Business Impact (20%)', 'Communication (15%)']
    };
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {!sessionActive ? (
        /* Minimal Config Landing */
        <div className="rounded-xl border border-[#e4e4e1] bg-white p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#f9f2e5] flex items-center justify-center text-[#946719]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono text-[#946719] uppercase tracking-widest font-semibold block">
                ARENA 01
              </span>
              <h2 className="text-lg font-semibold text-[#242434]">Quick Revision Drills</h2>
              <p className="text-xs text-[#6c6c7a] mt-0.5">
                Targeted technical recall across Python, NumPy, Pandas, and Data Visualization.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-4 border-t border-[#e4e4e1]">
            {/* Session Length */}
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider mb-2">
                Drill Count
              </label>
              <div className="grid grid-cols-3 gap-1.5 font-mono">
                {[10, 15, 20].map(n => (
                  <button
                    key={n}
                    onClick={() => setSessionLength(n)}
                    className={`py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                      sessionLength === n
                        ? 'bg-[#eeecfb] border-[#5546d9] text-[#5546d9] font-semibold'
                        : 'bg-white border-[#e4e4e1] text-[#6c6c7a] hover:text-[#242434] hover:bg-[#f8f8f6]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider mb-2">
                Difficulty
              </label>
              <div className="grid grid-cols-4 gap-1 font-mono">
                {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map(d => (
                  <button
                    key={d}
                    onClick={() => setSelectedDifficulty(d)}
                    className={`py-1.5 px-1 text-[11px] rounded border transition-colors truncate cursor-pointer ${
                      selectedDifficulty === d
                        ? 'bg-[#eeecfb] border-[#5546d9] text-[#5546d9] font-semibold'
                        : 'bg-white border-[#e4e4e1] text-[#6c6c7a] hover:text-[#242434] hover:bg-[#f8f8f6]'
                    }`}
                  >
                    {d === 'Intermediate' ? 'Inter' : d === 'Advanced' ? 'Adv' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Domain Filter */}
            <div>
              <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider mb-2">
                Domain
              </label>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value as any)}
                className="w-full bg-white border border-[#e4e4e1] rounded p-2 text-xs text-[#242434] font-mono focus:outline-none focus:border-[#5546d9] cursor-pointer"
              >
                <option value="All">All Domains</option>
                <option value="Python">Python</option>
                <option value="NumPy">NumPy</option>
                <option value="Pandas">Pandas</option>
                <option value="Visualization">Visualization</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 border-t border-[#e4e4e1]">
            {/* BUG 4: Option to enable/disable timer per session */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setTimerEnabled(!timerEnabled)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                  timerEnabled
                    ? 'bg-[#eeecfb] border-[#5546d9] text-[#5546d9]'
                    : 'bg-[#f8f8f6] border-[#e4e4e1] text-[#6c6c7a]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Timer Countdown: {timerEnabled ? 'ENABLED (60s-180s)' : 'DISABLED (Untimed)'}</span>
              </button>
            </div>

            <button
              onClick={handleStartSession}
              className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer flex items-center space-x-2 shadow-sm"
            >
              <span>Begin Session ({Math.min(sessionLength, filteredPool.length)} Drills)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* ACTIVE QUESTION WORKSPACE */
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[#e4e4e1] bg-white text-xs font-mono shadow-sm">
            <div className="flex items-center space-x-2.5">
              <span className="px-2 py-0.5 rounded bg-[#eeecfb] text-[#5546d9] border border-[#d8d3f8] font-semibold">
                {currentIndex + 1} / {sessionQuestions.length}
              </span>
              <span className="text-[#242434] font-medium">
                {currentQ.domain}
              </span>
              <span className="text-[#e4e4e1] hidden sm:inline">•</span>
              <span className="text-[#6c6c7a] hidden sm:inline">
                {currentQ.subtopic}
              </span>
              <span className="text-[10px] text-[#6c6c7a] uppercase px-1.5 py-0.2 rounded border border-[#e4e4e1] bg-[#f8f8f6]">
                {currentQ.difficulty}
              </span>
            </div>

            <div className="flex items-center space-x-3">
              {/* BUG 4: Timer displays paused status if Pyodide is loading */}
              {isRuntimeLoading ? (
                <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded font-mono text-[11px] border border-amber-200 text-amber-700 bg-amber-50 animate-pulse">
                  <Clock className="w-3 h-3" />
                  <span>Loading Runtime (Timer Paused)</span>
                </div>
              ) : timerEnabled && feedback === null ? (
                <div className={`flex items-center space-x-1.5 px-2.5 py-0.5 rounded font-mono text-xs border ${
                  timeLeft <= 15
                    ? 'border-rose-200 text-rose-600 bg-rose-50'
                    : 'border-[#e4e4e1] text-[#6c6c7a] bg-[#f8f8f6]'
                }`}>
                  <Clock className="w-3 h-3" />
                  <span>{timeLeft}s</span>
                </div>
              ) : null}

              <button
                onClick={() => setSessionActive(false)}
                className="text-[#6c6c7a] hover:text-[#242434] transition-colors cursor-pointer text-xs"
              >
                Exit
              </button>
            </div>
          </div>

          {/* Question Card */}
          <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-2">
              <span>Format: {currentQ.format.replace('-', ' ')}</span>
              {timerEnabled && (
                <span>Time Limit: {getQuestionTimeLimit(currentQ.format)}s</span>
              )}
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-[#242434] leading-snug">
              {currentQ.prompt}
            </h3>

            {/* BUG 2: Dataset information card for data-driven questions */}
            {currentQ.datasetInfo && (
              <div className="mt-3.5 rounded-lg border border-[#e4e4e1] bg-[#f8f8f6] p-3.5 font-mono text-xs">
                <div className="flex items-center space-x-2 text-[#5546d9] font-semibold text-[11px] mb-2">
                  <Database className="w-3.5 h-3.5" />
                  <span>Dataset: {currentQ.datasetInfo.name}</span>
                </div>
                <div className="text-[11px] text-[#6c6c7a] mb-2">
                  Columns: {currentQ.datasetInfo.columns.join(' | ')}
                </div>
                {currentQ.datasetInfo.sampleRows && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-[11px] border border-[#e4e4e1] bg-white">
                      <thead className="bg-[#f2f2ef] text-[#242434]">
                        <tr>
                          {Object.keys(currentQ.datasetInfo.sampleRows[0] || {}).map(col => (
                            <th key={col} className="px-2 py-1 border-b border-[#e4e4e1] font-semibold">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {currentQ.datasetInfo.sampleRows.map((row, idx) => (
                          <tr key={idx} className="border-b border-[#e4e4e1]/50">
                            {Object.values(row).map((val: any, cIdx) => (
                              <td key={cIdx} className="px-2 py-1 text-[#6c6c7a]">
                                {String(val)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {currentQ.datasetInfo.expectedSummary && (
                  <div className="mt-2 text-[11px] text-[#327567] font-semibold">
                    Expected Target: {currentQ.datasetInfo.expectedSummary}
                  </div>
                )}
              </div>
            )}

            {/* Code Snippet Display for non-coding drills */}
            {currentQ.codeSnippet && currentQ.format !== 'write-code' && (
              <div className="mt-3.5 rounded-lg border border-[#2b2b36] bg-[#18181f] p-3.5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed shadow-sm">
                {currentQ.codeSnippet}
              </div>
            )}

            {/* Input Sections */}
            <div className="mt-5">
              {/* MCQ / Find Error / Compare */}
              {currentQ.options && (
                <div className="space-y-2">
                  {currentQ.options.map(opt => {
                    const isSelected = selectedOption === opt.id;
                    return (
                      <div
                        key={opt.id}
                        onClick={() => {
                          if (feedback === null) {
                            setSelectedOption(opt.id);
                            if (validationWarning) setValidationWarning(null);
                          }
                        }}
                        className={`p-3 rounded-lg border transition-colors cursor-pointer flex items-start space-x-3 ${
                          isSelected
                            ? 'bg-[#eeecfb] border-[#5546d9] text-[#242434]'
                            : 'bg-white border-[#e4e4e1] text-[#242434] hover:border-[#5546d9] hover:bg-[#fafaf8]'
                        } ${feedback !== null ? 'pointer-events-none opacity-80' : ''}`}
                      >
                        <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-mono flex-shrink-0 ${
                          isSelected ? 'bg-[#5546d9] text-white font-bold' : 'bg-[#f8f8f6] border border-[#e4e4e1] text-[#6c6c7a]'
                        }`}>
                          {opt.label}
                        </span>
                        <span className="text-xs leading-relaxed mt-0.5">
                          {opt.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Predict Output / Complete Code */}
              {(currentQ.format === 'predict-output' || currentQ.format === 'complete-code') && (
                <div>
                  <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider mb-1.5">
                    Expected Output / Code Keyword
                  </label>
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      if (validationWarning) setValidationWarning(null);
                    }}
                    disabled={feedback !== null}
                    placeholder="Type exact answer..."
                    className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 font-mono text-xs text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] disabled:opacity-60"
                  />
                </div>
              )}

              {/* BUG 2: Write Short Code Snippet with question-specific key, title & starterCode */}
              {currentQ.format === 'write-code' && (
                <div className="space-y-3">
                  <PythonWorkspace
                    key={currentQ.id}
                    challengeTitle={currentQ.prompt}
                    initialCode={currentQ.codeSnippet || '# Write code here\n'}
                    starterCode={currentQ.codeSnippet}
                    testCases={currentQ.testCases}
                    onCodeChange={(c) => {
                      setCodeInput(c);
                      if (validationWarning) setValidationWarning(null);
                    }}
                    height="380px"
                    compact={true}
                  />

                  {/* Dynamic Code Reasoning prompt */}
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider mb-1">
                      {currentQ.domain === 'Pandas' 
                        ? 'Grouping & Aggregation Rationale:' 
                        : 'Code Logic & Complexity Rationale:'}
                    </label>
                    <textarea
                      rows={2}
                      value={explanationInput}
                      onChange={(e) => setExplanationInput(e.target.value)}
                      disabled={feedback !== null}
                      placeholder={currentQ.domain === 'Pandas'
                        ? 'Explain your choice of grouping keys, aggregation function, descending sort, and vectorization...'
                        : 'Briefly state your logic, data structures, and computational complexity...'}
                      className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] disabled:opacity-60 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* BUG 3 & BUG 7: Dynamic Explanation Prompt & Rubric Badges */}
              {currentQ.format === 'explain-concept' && (() => {
                const meta = getExplanationMeta(currentQ);
                return (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] tracking-wider">
                        {meta.label}
                      </label>
                      <div className="flex flex-wrap gap-1">
                        {meta.rubrics.map((r, i) => (
                          <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#f2f2ef] text-[#242434] border border-[#e4e4e1]">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      value={explanationInput}
                      onChange={(e) => {
                        setExplanationInput(e.target.value);
                        if (validationWarning) setValidationWarning(null);
                      }}
                      disabled={feedback !== null}
                      placeholder={meta.placeholder}
                      className="w-full bg-white border border-[#e4e4e1] rounded-lg p-3 text-xs leading-relaxed text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] disabled:opacity-60"
                    />
                  </div>
                );
              })()}
            </div>

            {/* Progressive Hints */}
            {currentQ.hints && feedback === null && (
              <div className="mt-5 pt-3.5 border-t border-[#e4e4e1]">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#6c6c7a]">
                    Hints ({revealedHints}/3)
                  </span>
                  {revealedHints < 3 && (
                    <button
                      onClick={handleRevealNextHint}
                      className="text-[#5546d9] hover:underline transition-colors cursor-pointer font-medium"
                    >
                      {revealedHints === 0 ? 'Hint 1 (Direction)' : revealedHints === 1 ? 'Hint 2 (Approach)' : 'Hint 3 (Code)'}
                    </button>
                  )}
                </div>

                {revealedHints > 0 && (
                  <div className="space-y-1.5 mt-2">
                    {currentQ.hints.slice(0, revealedHints).map((hint, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1] text-xs text-[#242434] font-mono"
                      >
                        <span className="text-[#6c6c7a] mr-2">Hint {idx + 1}:</span>
                        <span>{hint}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BUG 6: Validation warning message if submission is blank */}
            {validationWarning && (
              <div className="mt-4 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{validationWarning}</span>
              </div>
            )}

            {/* Submit Button */}
            {feedback === null && (
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => handleSubmitAnswer(false)}
                  disabled={isEvaluating}
                  className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {isEvaluating ? 'Evaluating...' : 'Submit Drill'}
                </button>
              </div>
            )}

            {/* Immediate Feedback with Submission Comparison */}
            {feedback && (
              <FeedbackDisplay
                feedback={feedback}
                onNext={handleNextQuestion}
                nextButtonLabel={
                  currentIndex < sessionQuestions.length - 1
                    ? 'Next Drill'
                    : 'Complete Session'
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
