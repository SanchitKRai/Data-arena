import React from 'react';
import { StructuredFeedback } from '../types';
import { Check, X, Code, BookOpen, ArrowRight } from 'lucide-react';

interface FeedbackDisplayProps {
  feedback: StructuredFeedback;
  onNext?: () => void;
  nextButtonLabel?: string;
  isSubmitting?: boolean;
}

export const FeedbackDisplay: React.FC<FeedbackDisplayProps> = ({
  feedback,
  onNext,
  nextButtonLabel = 'Next Challenge',
  isSubmitting = false
}) => {
  const isPass = feedback.isCorrect;
  const isPartial = feedback.isPartial && !feedback.isCorrect;

  return (
    <div className="mt-5 rounded-[12px] border border-[#e4e4e1] bg-white p-5 shadow-sm animate-fadeIn">
      {/* Header status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e4e1] pb-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <span className={`w-2.5 h-2.5 rounded-full ${
              isPass ? 'bg-[#327567]' : isPartial ? 'bg-[#946719]' : 'bg-[#b91c1c]'
            }`} />
            <span className="text-[14px] font-semibold text-[#242434]">
              {isPass ? 'Verified' : isPartial ? 'Partially Correct' : 'Needs Review'}
            </span>
          </div>

          <span className="text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f6f6f4] text-[#242434] border border-[#e4e4e1] font-mono font-medium">
            {feedback.score} / 100
          </span>
        </div>

        {onNext && (
          <button
            onClick={onNext}
            disabled={isSubmitting}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-[8px] bg-[#5546d9] hover:bg-[#4738c4] text-white font-semibold text-[13px] transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>{nextButtonLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Rubric Breakdown Grid */}
      {feedback.rubricBreakdown && (
        <div className="mt-4 pt-1 pb-3 border-b border-[#e4e4e1]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-2 font-medium">
            Evaluation Rubric Criteria
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {Object.entries(feedback.rubricBreakdown).map(([criteria, item]) => (
              <div key={criteria} className="p-2.5 rounded-[8px] bg-[#f8f8f6] border border-[#e4e4e1]">
                <div className="text-[11px] text-[#6c6c7a] font-medium truncate" title={criteria}>
                  {criteria}
                </div>
                <div className="flex items-baseline gap-1 mt-1 font-mono">
                  <span className="text-[14px] font-semibold text-[#242434]">
                    {item.score}
                  </span>
                  <span className="text-[10px] text-[#6c6c7a]">/{item.maxScore}</span>
                </div>
                <div className="text-[10px] text-[#6c6c7a] mt-1 line-clamp-2" title={item.reason}>
                  {item.reason}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2-Column: Strengths vs Missing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-4">
        {/* Strengths */}
        <div className="rounded-[8px] bg-[#f5f8f6] border border-[#e4e4e1] p-3.5">
          <div className="text-[11px] font-medium text-[#327567] mb-2 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>Demonstrated Strengths</span>
          </div>
          {feedback.whatWentWell && feedback.whatWentWell.length > 0 ? (
            <ul className="space-y-1.5 text-[12px] text-[#242434]">
              {feedback.whatWentWell.map((item, idx) => (
                <li key={idx} className="flex items-start space-x-2">
                  <span className="text-[#327567]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-[#6c6c7a] italic">No positive signals recorded.</p>
          )}
        </div>

        {/* Missing / Incorrect */}
        <div className="rounded-[8px] bg-[#fff5f5] border border-[#fee2e2] p-3.5">
          <div className="text-[11px] font-medium text-[#b91c1c] mb-2 flex items-center gap-1.5">
            <X className="w-3.5 h-3.5" />
            <span>Missing or Incomplete</span>
          </div>
          {feedback.whatWasMissing && feedback.whatWasMissing.length > 0 ? (
            <ul className="space-y-1.5 text-[12px] text-[#242434]">
              {feedback.whatWasMissing.map((item, idx) => (
                <li key={idx} className="flex items-start space-x-2">
                  <span className="text-[#b91c1c]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-[#327567] italic">All conditions met.</p>
          )}
        </div>
      </div>

      {/* Code Test Case Output / Submissions Comparison */}
      {(feedback.expectedOutput || feedback.actualOutput || feedback.userAnswer || feedback.failedTestCases) && (
        <div className="mt-3.5 rounded-[8px] bg-[#f8f8f6] border border-[#e4e4e1] p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-2 flex items-center justify-between font-medium">
            <div className="flex items-center gap-1.5">
              <Code className="w-3 h-3 text-[#6c6c7a]" />
              <span>Submission vs Reference Output</span>
            </div>
            {feedback.userAnswer && (
              <span className="text-[10px] text-[#6c6c7a] font-normal">Verbatim Verification</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px] font-mono">
            <div className="p-2.5 rounded-[6px] bg-white border border-[#e4e4e1]">
              <span className="text-[#6c6c7a] block text-[10px] uppercase font-semibold">
                Your Submitted Answer / Output
              </span>
              <pre className={`${isPass ? 'text-[#327567]' : 'text-[#b91c1c]'} mt-1 whitespace-pre-wrap overflow-x-auto text-[11px] leading-relaxed max-h-48 overflow-y-auto`}>
                {feedback.actualOutput || feedback.userAnswer || '(No output recorded)'}
              </pre>
            </div>
            <div className="p-2.5 rounded-[6px] bg-white border border-[#e4e4e1]">
              <span className="text-[#6c6c7a] block text-[10px] uppercase font-semibold">
                Expected Output / Reference Solution
              </span>
              <pre className="text-[#242434] mt-1 whitespace-pre-wrap overflow-x-auto text-[11px] leading-relaxed max-h-48 overflow-y-auto">
                {feedback.expectedOutput || 'Matches rubric guidelines'}
              </pre>
            </div>
          </div>

          {/* Failed Test Cases Breakdown */}
          {feedback.failedTestCases && feedback.failedTestCases.length > 0 && (
            <div className="mt-2.5 pt-2.5 border-t border-[#e4e4e1]">
              <span className="text-[10px] font-mono uppercase text-[#b91c1c] block mb-1.5 font-medium">
                Failed Assertions ({feedback.failedTestCases.length})
              </span>
              <div className="space-y-1.5">
                {feedback.failedTestCases.map((tc, idx) => (
                  <div key={idx} className="p-2 rounded bg-rose-50 border border-rose-200 text-[11px] font-mono">
                    <div className="text-rose-900 font-semibold">Test: {tc.input}</div>
                    <div className="text-zinc-600 mt-0.5">Expected: <span className="text-emerald-700">{tc.expected}</span></div>
                    <div className="text-rose-700">Actual: <span>{tc.actual}</span></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Corrected Reference Code */}
      {(feedback.correctedCode || feedback.bugExplanation) && (
        <div className="mt-3.5 rounded-[8px] bg-[#f8f8f6] border border-[#e4e4e1] p-3.5">
          <div className="text-[11px] font-semibold text-[#242434] mb-1.5">
            Reference Implementation
          </div>
          {feedback.bugExplanation && (
            <p className="text-[12px] text-[#6c6c7a] mb-2">{feedback.bugExplanation}</p>
          )}
          {feedback.correctedCode && (
            <pre className="p-3 rounded-[6px] bg-[#1e1e24] text-[#e4e4e7] font-mono text-[12px] overflow-x-auto whitespace-pre">
              {feedback.correctedCode}
            </pre>
          )}
        </div>
      )}

      {/* Technical Explanation */}
      <div className="mt-3.5 p-3.5 rounded-[8px] bg-[#f8f8f6] border border-[#e4e4e1]">
        <div className="text-[11px] font-semibold text-[#242434] mb-1 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#5546d9]" />
          <span>Technical Explanation</span>
        </div>
        <p className="text-[13px] leading-relaxed text-[#6c6c7a]">
          {feedback.explanation}
        </p>
      </div>

      {/* Alternative Approaches & Real World Application */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        {feedback.alternativeApproaches && (
          <div className="p-3 rounded-[8px] bg-white border border-[#e4e4e1]">
            <div className="text-[11px] font-semibold text-[#242434] mb-1">
              Alternative Approaches
            </div>
            <p className="text-[12px] text-[#6c6c7a] leading-relaxed">
              {feedback.alternativeApproaches}
            </p>
          </div>
        )}

        {feedback.realWorldApplication && (
          <div className="p-3 rounded-[8px] bg-white border border-[#e4e4e1]">
            <div className="text-[11px] font-semibold text-[#242434] mb-1">
              Production Context
            </div>
            <p className="text-[12px] text-[#6c6c7a] leading-relaxed">
              {feedback.realWorldApplication}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
