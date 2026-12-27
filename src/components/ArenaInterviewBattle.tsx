import React, { useState } from 'react';
import { StructuredFeedback, UserProfile } from '../types';
import { INTERVIEW_BATTLES } from '../data/interviewBattles';
import { CodeEditor } from './CodeEditor';
import { FeedbackDisplay } from './FeedbackDisplay';
import { evaluateCodingAnswer, evaluateOpenEndedAnswer } from '../services/evaluator';
import { addXpAndRecordAttempt, logMistake } from '../services/storage';
import { 
  Terminal, 
  RotateCcw,
  ArrowRight
} from 'lucide-react';

interface ArenaInterviewBattleProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onMistakeLogged: () => void;
}

export const ArenaInterviewBattle: React.FC<ArenaInterviewBattleProps> = ({
  profile,
  onUpdateProfile,
  onMistakeLogged
}) => {
  const [selectedTrack, setSelectedTrack] = useState<'Data Analyst' | 'Data Scientist'>('Data Analyst');
  const [interviewStarted, setInterviewStarted] = useState<boolean>(false);
  const [currentRoundIdx, setCurrentRoundIdx] = useState<number>(0);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState<number>(0);

  const [chatMessages, setChatMessages] = useState<{ sender: 'interviewer' | 'candidate'; text: string }[]>([]);
  const [candidateReply, setCandidateReply] = useState<string>('');
  const [followUpCount, setFollowUpCount] = useState<number>(0);

  const [textInput, setTextInput] = useState<string>('');
  const [codeInput, setCodeInput] = useState<string>('');

  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [currentFeedback, setCurrentFeedback] = useState<StructuredFeedback | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [interviewCompleted, setInterviewCompleted] = useState<boolean>(false);

  const activeBattle = INTERVIEW_BATTLES.find(b => b.role === selectedTrack) || INTERVIEW_BATTLES[0];
  const activeRound = activeBattle.rounds[currentRoundIdx];
  const activeQuestion = activeRound?.questions[currentQuestionIdx];

  const handleStartInterview = () => {
    setInterviewStarted(true);
    setCurrentRoundIdx(0);
    setCurrentQuestionIdx(0);
    setRoundScores([]);
    setCurrentFeedback(null);
    setInterviewCompleted(false);
    resetRoundInputs(activeBattle.rounds[0].questions[0]);
  };

  const resetRoundInputs = (q: any) => {
    setTextInput('');
    setCodeInput(q?.starterCode || '');
    setCurrentFeedback(null);
    if (q?.type === 'follow-up') {
      setChatMessages([
        { sender: 'interviewer', text: q.prompt }
      ]);
      setFollowUpCount(0);
    }
  };

  const handleSubmitRound = async () => {
    if (isEvaluating || !activeQuestion || currentFeedback !== null) return;
    setIsEvaluating(true);

    let feedbackRes: StructuredFeedback;

    if (activeQuestion.type === 'live-coding') {
      const mockQ = {
        ...activeQuestion,
        domain: 'Python',
        topic: 'Interview Coding Round',
        subtopic: activeQuestion.id,
        difficulty: 'Advanced' as const,
        format: 'write-code' as const,
        correctAnswer: 'Optimal implementation',
        testCases: activeQuestion.testCases,
        hints: ['', '', ''] as [string, string, string],
        feedback: {
          explanation: 'Code must pass all test cases and adhere to optimal algorithmic complexity.',
          whatWentWellSummary: '',
          missingSummary: '',
          alternativeApproaches: '',
          realWorldApplication: 'Interview coding rounds test algorithmic speed and edge case rigor.',
          commonMistakes: []
        }
      };

      try { feedbackRes = await evaluateCodingAnswer(mockQ as any, codeInput); } catch (error) { setIsEvaluating(false); alert(String(error)); return; }
    } else {
      const keywords = activeQuestion.rubricCriteria.map(c => c.name.toLowerCase());
      feedbackRes = evaluateOpenEndedAnswer(
        activeQuestion.prompt,
        textInput,
        keywords,
        activeQuestion.rubricCriteria
      );
    }

    recordRound(feedbackRes,activeQuestion.type === 'live-coding' ? codeInput : textInput)
  }

  function recordRound(feedbackRes:StructuredFeedback,answer:string){
    setCurrentFeedback(feedbackRes);
    setRoundScores(prev => [...prev, feedbackRes.score]);
    setIsEvaluating(false);

    const earnedXp = Math.round((feedbackRes.score / 100) * 50);
    const { profile: updatedProfile } = addXpAndRecordAttempt(
      earnedXp,
      feedbackRes.isCorrect,
      Boolean(feedbackRes.isPartial),
      activeQuestion.type==='live-coding'?'Python':selectedTrack === 'Data Analyst' ? 'SQL' : 'Machine Learning',
      feedbackRes.score
    );
    onUpdateProfile(updatedProfile);

    if (!feedbackRes.isCorrect) {
      logMistake({
        arena: 'interview',
        topic: `${selectedTrack} Interview`,
        subtopic: activeRound.title,
        questionText: activeQuestion.prompt,
        userAnswer:answer,
        correctSolution: 'Structured response meeting all technical and business rubrics.',
        explanation: feedbackRes.explanation,
        mistakeCategory: activeQuestion.type === 'live-coding' ? 'Syntax error' : 'Incomplete explanation'
      });
      onMistakeLogged();
    }
  };

  const handleSendCandidateReply = () => {
    if (!candidateReply.trim()) return;

    const reply = candidateReply.trim();
    const newChat = [...chatMessages, { sender: 'candidate' as const, text: reply }];
    setCandidateReply('');

    const dynamicConfigs = activeQuestion?.dynamicFollowUps || [];
    let matchedFollowUp = dynamicConfigs.find(df => 
      df.triggerKeywords.some(kw => reply.toLowerCase().includes(kw.toLowerCase()))
    );

    if (!matchedFollowUp) {
      matchedFollowUp = {
        triggerKeywords: [],
        interviewerQuestion: 'That addresses the primary case, but what if the feature distribution experiences non-stationary drift in production? How would you stress-test your assumptions before deployment?',
        counterPoint: 'Production systems require continuous monitoring and fallback heuristics.'
      };
    }

    if (followUpCount === 0) {
      setChatMessages([
        ...newChat,
        { sender: 'interviewer', text: matchedFollowUp.interviewerQuestion }
      ]);
      setFollowUpCount(1);
    } else {
      const allCandidateText = newChat.filter(c => c.sender === 'candidate').map(c => c.text).join(' ');
      const evaluated = evaluateOpenEndedAnswer(
        activeQuestion.prompt,
        allCandidateText,
        activeQuestion.rubricCriteria.map(c=>c.name.toLowerCase()),activeQuestion.rubricCriteria
      );

      recordRound(evaluated,allCandidateText)
      setChatMessages([
        ...newChat,
        { sender: 'interviewer', text: 'Thank you. That completes our follow-up cross-examination.' }
      ]);
    }
  };

  const handleNextStep = () => {
    if (currentQuestionIdx < activeRound.questions.length - 1) {
      const nextQ = currentQuestionIdx + 1;
      setCurrentQuestionIdx(nextQ);
      resetRoundInputs(activeRound.questions[nextQ]);
    } else if (currentRoundIdx < activeBattle.rounds.length - 1) {
      const nextR = currentRoundIdx + 1;
      setCurrentRoundIdx(nextR);
      setCurrentQuestionIdx(0);
      resetRoundInputs(activeBattle.rounds[nextR].questions[0]);
    } else {
      setInterviewCompleted(true);
    }
  };

  const finalAvgScore = roundScores.length > 0
    ? Math.round(roundScores.reduce((a, b) => a + b, 0) / roundScores.length)
    : 0;

  const getVerdict = (score: number) => {
    if (score >= 88) return { text: 'Strong coverage', color: 'text-emerald-800 border-emerald-300 bg-emerald-50' };
    if (score >= 75) return { text: 'Good coverage', color: 'text-[#5546d9] border-[#d8d3f8] bg-[#eeecfb]' };
    if (score >= 60) return { text: 'Review missed concepts', color: 'text-amber-800 border-amber-300 bg-amber-50' };
    return { text: 'Practice the fundamentals', color: 'text-rose-800 border-rose-300 bg-rose-50' };
  };

  const verdict = getVerdict(finalAvgScore);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {!interviewStarted ? (
        <div className="rounded-xl border border-[#e4e4e1] bg-white p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#f2edf8] flex items-center justify-center text-[#7752a3]">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono text-[#7752a3] uppercase tracking-widest font-semibold block">
                ARENA 04
              </span>
              <h2 className="text-lg font-semibold text-[#242434]">Virtual Interview Assessment</h2>
              <p className="text-xs text-[#6c6c7a] mt-0.5">
                4 consecutive interview rounds: Core screen, live coding, case study, and follow-up defense.
              </p>
            </div>
          </div>

          {/* Track Selection Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#e4e4e1]">
            <div
              onClick={() => setSelectedTrack('Data Analyst')}
              className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                selectedTrack === 'Data Analyst'
                  ? 'bg-[#eeecfb] border-[#5546d9] shadow-2xs'
                  : 'bg-white border-[#e4e4e1] hover:border-[#5546d9] hover:bg-[#fafaf8]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5 font-mono">
                <h3 className="text-sm font-semibold text-[#242434]">Data Analyst Virtual Onsite</h3>
                <span className="text-[10px] text-[#6c6c7a]">4 Rounds • 45m</span>
              </div>
              <p className="text-xs text-[#6c6c7a] leading-relaxed font-sans">
                SQL window functions, live Pandas data extraction, e-commerce revenue drop diagnosis, and missing data trade-off defense.
              </p>
            </div>

            <div
              onClick={() => setSelectedTrack('Data Scientist')}
              className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                selectedTrack === 'Data Scientist'
                  ? 'bg-[#eeecfb] border-[#5546d9] shadow-2xs'
                  : 'bg-white border-[#e4e4e1] hover:border-[#5546d9] hover:bg-[#fafaf8]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5 font-mono">
                <h3 className="text-sm font-semibold text-[#242434]">Data Scientist Virtual Onsite</h3>
                <span className="text-[10px] text-[#6c6c7a]">4 Rounds • 50m</span>
              </div>
              <p className="text-xs text-[#6c6c7a] leading-relaxed font-sans">
                Regularization geometry, binary metric implementation from scratch, real-time fraud system design, and concept drift defense.
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleStartInterview}
              className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer flex items-center space-x-2 shadow-sm"
            >
              <span>Begin Virtual Onsite</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : interviewCompleted ? (
        /* SCORECARD */
        <div className="rounded-xl border border-[#e4e4e1] bg-white p-6 shadow-sm animate-fadeIn">
          <div className="text-center max-w-md mx-auto mb-6">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-1 font-semibold">
              Assessment Summary
            </div>
            <h2 className="text-xl font-semibold text-[#242434]">{selectedTrack} Virtual Onsite</h2>

            <div className="mt-4 flex items-center justify-center space-x-3 font-mono">
              <span className={`text-sm font-semibold px-4 py-1.5 rounded-lg border ${verdict.color}`}>
                Practice estimate: {verdict.text}
              </span>
              <span className="text-sm text-[#242434] px-3 py-1.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
                Score: {finalAvgScore} / 100
              </span>
            </div>
          </div>

          {/* 4-Round Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            {activeBattle.rounds.map((r, idx) => (
              <div key={r.roundNumber} className="p-3.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1] font-mono">
                <span className="text-[10px] uppercase text-[#6c6c7a] block font-semibold">
                  Round {r.roundNumber}
                </span>
                <span className="text-xs text-[#242434] font-medium block truncate mt-0.5">
                  {r.title}
                </span>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <span className="text-[10px] text-[#6c6c7a]">Score</span>
                  <span className="text-sm font-semibold text-[#5546d9]">
                    {roundScores[idx] !== undefined ? `${roundScores[idx]}%` : 'Passed'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-[#e4e4e1] flex justify-center space-x-3 text-xs">
            <button
              onClick={() => setInterviewStarted(false)}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#f6f6f4] text-[#242434] font-mono transition-colors cursor-pointer border border-[#e4e4e1]"
            >
              Exit to Selection
            </button>
            <button
              onClick={handleStartInterview}
              className="px-4 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium transition-colors cursor-pointer flex items-center space-x-1.5 shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Re-attempt Interview</span>
            </button>
          </div>
        </div>
      ) : (
        /* ACTIVE ROUND SCREEN */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[#e4e4e1] bg-white text-xs font-mono shadow-sm">
            <div>
              <span className="text-[#242434] font-semibold block">
                {activeRound.title}
              </span>
              <span className="text-[#6c6c7a] text-[11px]">
                {activeRound.subtitle}
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              {activeBattle.rounds.map((r, idx) => (
                <div
                  key={r.roundNumber}
                  className={`w-7 h-7 rounded text-[11px] font-mono flex items-center justify-center border ${
                    currentRoundIdx === idx
                      ? 'bg-[#5546d9] text-white border-[#5546d9] font-bold shadow-2xs'
                      : idx < currentRoundIdx
                      ? 'bg-[#eeecfb] text-[#5546d9] border-[#d8d3f8]'
                      : 'bg-white text-[#6c6c7a] border-[#e4e4e1]'
                  }`}
                >
                  {r.roundNumber}
                </div>
              ))}
            </div>
          </div>

          {/* Active Round Question Card */}
          <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
            {activeQuestion.context && (
              <span className="text-[10px] font-mono text-[#6c6c7a] uppercase tracking-wider block mb-1 font-semibold">
                Context: {activeQuestion.context}
              </span>
            )}

            <h4 className="text-sm font-semibold text-[#242434] whitespace-pre-line leading-relaxed mb-4">
              {activeQuestion.prompt}
            </h4>

            {/* LIVE CODING */}
            {activeQuestion.type === 'live-coding' && (
              <div className="space-y-3">
                <CodeEditor
                  key={activeQuestion.id}
                  readOnly={isEvaluating || !!currentFeedback}
                  initialCode={codeInput || activeQuestion.starterCode || '# Write interview solution here\n'}
                  starterCode={activeQuestion.starterCode}
                  testCases={activeQuestion.testCases}
                  onCodeChange={setCodeInput}

                />
              </div>
            )}

            {/* DYNAMIC FOLLOW-UP CHAT */}
            {activeQuestion.type === 'follow-up' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#f8f8f6] border border-[#e4e4e1] space-y-2.5 max-h-72 overflow-y-auto">
                  {chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col ${msg.sender === 'interviewer' ? 'items-start' : 'items-end'}`}
                    >
                      <span className="text-[9px] font-mono text-[#6c6c7a] uppercase mb-0.5 font-medium">
                        {msg.sender === 'interviewer' ? 'Interviewer' : 'Candidate'}
                      </span>
                      <div
                        className={`p-2.5 rounded-lg max-w-xl text-xs leading-relaxed ${
                          msg.sender === 'interviewer'
                            ? 'bg-white border border-[#e4e4e1] text-[#242434] shadow-2xs'
                            : 'bg-[#eeecfb] border border-[#d8d3f8] text-[#242434]'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                {currentFeedback === null && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={candidateReply}
                      onChange={(e) => setCandidateReply(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendCandidateReply()}
                      placeholder="Type your response to the interviewer..."
                      className="flex-1 bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9]"
                    />
                    <button
                      onClick={handleSendCandidateReply}
                      className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer shadow-sm"
                    >
                      Send
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TECHNICAL OR CASE STUDY */}
            {(activeQuestion.type === 'technical' || activeQuestion.type === 'case-study') && (
              <div className="space-y-1.5">
                <textarea
                  rows={activeQuestion.type === 'case-study' ? 7 : 5}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  disabled={currentFeedback !== null}
                  placeholder={
                    activeQuestion.type === 'case-study'
                      ? '1. Clarifying questions & scope...&#10;2. Data sources & metrics to inspect...&#10;3. Hypotheses & segmentation...&#10;4. Diagnostic reasoning...&#10;5. Proposed solution & action...&#10;6. Risks and limitations...'
                      : 'Provide your technical explanation...'
                  }
                  className="w-full bg-white border border-[#e4e4e1] rounded-lg p-3 text-xs text-[#242434] leading-relaxed placeholder-[#92929e] focus:outline-none focus:border-[#5546d9] disabled:opacity-60"
                />

                <div className="flex justify-between text-[11px] font-mono text-[#6c6c7a]">
                  <span>Rubric: Understanding, reasoning, technical depth & communication</span>
                  <span>Words: {textInput.trim().split(/\s+/).filter(Boolean).length}</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            {currentFeedback === null && activeQuestion.type !== 'follow-up' && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleSubmitRound}
                  disabled={isEvaluating || (activeQuestion.type==='live-coding' ? !codeInput.trim() || codeInput.trim()===activeQuestion.starterCode?.trim() : !textInput.trim())}
                  className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {isEvaluating ? 'Evaluating...' : 'Submit Round'}
                </button>
              </div>
            )}

            {/* Feedback Display */}
            {currentFeedback && (
              <FeedbackDisplay
                feedback={currentFeedback}
                onNext={handleNextStep}
                nextButtonLabel={
                  currentRoundIdx < activeBattle.rounds.length - 1
                    ? 'Next Round'
                    : 'View Final Scorecard'
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
