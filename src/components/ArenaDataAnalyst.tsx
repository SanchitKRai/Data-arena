import React, { useState } from 'react';
import { AnalystChallenge, StructuredFeedback, UserProfile } from '../types';
import { ANALYST_CHALLENGES } from '../data/challengesAnalyst';
import { DatasetViewer } from './DatasetViewer';
import { PythonWorkspace } from './PythonWorkspace';
import { FeedbackDisplay } from './FeedbackDisplay';
import { addXpAndRecordAttempt, logMistake } from '../services/storage';
import { executeSqlOnDataset } from '../services/codeRunner';
import { BUILT_IN_DATASETS } from '../data/sampleDatasets';
import { 
  BarChart2, 
  Database,
  Terminal
} from 'lucide-react';

interface ArenaDataAnalystProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onMistakeLogged: () => void;
}

export const ArenaDataAnalyst: React.FC<ArenaDataAnalystProps> = ({
  profile,
  onUpdateProfile,
  onMistakeLogged
}) => {
  const [selectedChallengeIndex, setSelectedChallengeIndex] = useState<number>(0);
  const activeChallenge = ANALYST_CHALLENGES[selectedChallengeIndex];

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, StructuredFeedback>>({});
  const [activeTaskIndex, setActiveTaskIndex] = useState<number>(0);
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [analystToolMode, setAnalystToolMode] = useState<'sql' | 'python'>('sql');

  const activeTask = activeChallenge.tasks[activeTaskIndex];
  const dataset = BUILT_IN_DATASETS.find(d => d.id === activeChallenge.datasetId) || BUILT_IN_DATASETS[0];

  const handleTaskAnswerChange = (taskId: string, val: string) => {
    setAnswers(prev => ({ ...prev, [taskId]: val }));
  };

  const handleEvaluateTask = (taskId: string) => {
    const task = activeChallenge.tasks.find(t => t.id === taskId);
    if (!task) return;

    const userVal = (answers[taskId] || '').trim();
    let isCorrect = false;
    let score = 0;
    const whatWentWell: string[] = [];
    const whatWasMissing: string[] = [];

    if (task.type === 'value') {
      const expected = task.expectedAnswer;
      if (Array.isArray(expected)) {
        isCorrect = expected.some(e => String(e).toLowerCase() === userVal.toLowerCase());
      } else {
        isCorrect = String(expected).toLowerCase() === userVal.toLowerCase();
      }
      score = isCorrect ? 100 : 0;
      if (isCorrect) {
        whatWentWell.push('Accurately audited data records and identified exact numeric count/segment.');
      } else {
        whatWasMissing.push(`Incorrect value. Expected: ${Array.isArray(expected) ? expected.join(' or ') : expected}`);
      }
    } else if (task.type === 'sql') {
      const sqlRes = executeSqlOnDataset(userVal, dataset.data, 'dataset');
      const hasRequiredSnippets = task.expectedQuerySnippet
        ? task.expectedQuerySnippet.every(s => userVal.toUpperCase().includes(s.toUpperCase()))
        : true;

      if (sqlRes.success && hasRequiredSnippets && sqlRes.data.length > 0) {
        isCorrect = true;
        score = 100;
        whatWentWell.push(`Valid SQL execution returning ${sqlRes.rowCount} grouped rows.`);
        whatWentWell.push('Included mandatory aggregations and clauses.');
      } else if (sqlRes.success) {
        isCorrect = false;
        score = 60;
        whatWentWell.push('Query ran without syntax errors.');
        whatWasMissing.push('Query output missed required grouping fields or filters.');
      } else {
        isCorrect = false;
        score = 20;
        whatWasMissing.push(`SQL Error: ${sqlRes.error || 'Failed query execution'}`);
      }
    } else {
      const words = userVal.split(/\s+/).filter(Boolean);
      const wordCount = words.length;
      if (wordCount >= 30) {
        score = 90;
        isCorrect = true;
        whatWentWell.push('Comprehensive observations addressing root causes.');
        whatWentWell.push('Actionable recommendations suitable for stakeholders.');
      } else if (wordCount >= 15) {
        score = 65;
        isCorrect = false;
        whatWentWell.push('Identified primary pattern.');
        whatWasMissing.push('Provide at least 3 concrete observations with operational remedies.');
      } else {
        score = 30;
        isCorrect = false;
        whatWasMissing.push('Response is too brief. Elaborate on clinical/business impacts.');
      }
    }

    const taskFeedback: StructuredFeedback = {
      isCorrect,
      isPartial: !isCorrect && score >= 50,
      score,
      whatWentWell,
      whatWasMissing,
      explanation: task.explanation,
      realWorldApplication: 'Real-world data analyst deliverables require precise numbers, bug-free SQL, and stakeholder-ready executive recommendations.'
    };

    setFeedbacks(prev => ({ ...prev, [taskId]: taskFeedback }));

    const earnedXp = Math.round((score / 100) * 35);
    const { profile: updatedProfile } = addXpAndRecordAttempt(
      earnedXp,
      isCorrect,
      taskFeedback.isPartial || false,
      'SQL',
      score
    );
    onUpdateProfile(updatedProfile);

    if (!isCorrect) {
      logMistake({
        arena: 'analyst',
        topic: activeChallenge.title,
        subtopic: activeChallenge.module,
        questionText: task.instruction,
        userAnswer: userVal || '(Blank)',
        correctSolution: task.explanation,
        explanation: task.explanation,
        mistakeCategory: task.type === 'sql' ? 'Logical error' : 'Poor data interpretation'
      });
      onMistakeLogged();
    }
  };

  const handleNextTask = () => {
    if (activeTaskIndex < activeChallenge.tasks.length - 1) {
      setActiveTaskIndex(prev => prev + 1);
    } else {
      const scores = Object.values(feedbacks).map(f => f.score);
      const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 80;
      setOverallScore(avg);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-xl border border-[#e4e4e1] bg-white shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-[#eaf3ef] flex items-center justify-center text-[#327567]">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono text-[#327567] uppercase tracking-widest font-semibold block">
              ARENA 02
            </span>
            <h2 className="text-lg font-semibold text-[#242434]">Data Analyst Challenges</h2>
            <p className="text-xs text-[#6c6c7a] mt-0.5">
              Practical dataset audits, SQL queries, KPI derivations, and executive observations.
            </p>
          </div>
        </div>

        {/* Challenge Dropdown */}
        <select
          value={selectedChallengeIndex}
          onChange={(e) => {
            setSelectedChallengeIndex(parseInt(e.target.value));
            setActiveTaskIndex(0);
            setFeedbacks({});
            setOverallScore(null);
          }}
          className="bg-white border border-[#e4e4e1] text-[#242434] font-mono text-xs rounded-md px-3 py-1.5 focus:outline-none focus:border-[#5546d9] cursor-pointer"
        >
          {ANALYST_CHALLENGES.map((ch, idx) => (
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

      {/* Live Dataset Analysis Workbench (SQL vs Python) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] flex items-center gap-1.5 font-medium">
            {analystToolMode === 'sql' ? (
              <>
                <Database className="w-3.5 h-3.5 text-[#327567]" />
                Interactive Data Grid & SQL Sandbox
              </>
            ) : (
              <>
                <Terminal className="w-3.5 h-3.5 text-[#5546d9]" />
                Interactive Python & Pandas Workspace (Wasm)
              </>
            )}
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center space-x-1 bg-white border border-[#e4e4e1] p-1 rounded-lg text-xs font-mono">
            <button
              onClick={() => setAnalystToolMode('sql')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                analystToolMode === 'sql'
                  ? 'bg-[#eaf3ef] text-[#327567] font-semibold'
                  : 'text-[#6c6c7a] hover:text-[#242434]'
              }`}
            >
              SQL Grid
            </button>
            <button
              onClick={() => setAnalystToolMode('python')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center space-x-1 ${
                analystToolMode === 'python'
                  ? 'bg-[#eeecfb] text-[#5546d9] font-semibold'
                  : 'text-[#6c6c7a] hover:text-[#242434]'
              }`}
            >
              <span>Python / Pandas</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-100 text-emerald-800">Pyodide</span>
            </button>
          </div>
        </div>

        {analystToolMode === 'sql' ? (
          <DatasetViewer currentDatasetId={activeChallenge.datasetId} />
        ) : (
          <PythonWorkspace
            key={activeChallenge.id}
            initialCode={`import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\n\n# Loaded ${activeChallenge.datasetId === 'healthcare-patients' ? 'patients.csv' : 'dataset.csv'}\ndf = pd.read_csv("${activeChallenge.datasetId === 'healthcare-patients' ? 'patients.csv' : 'dataset.csv'}")\nprint("Dataset rows & columns:", df.shape)\nprint(df.head())\n`}
            datasetFilename={activeChallenge.datasetId === 'healthcare-patients' ? 'patients.csv' : 'dataset.csv'}
            height="460px"
          />
        )}
      </div>

      {/* Interactive Step-by-Step Tasks */}
      <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#e4e4e1] pb-3 mb-4 font-mono text-xs">
          <span className="text-[#6c6c7a] font-medium">
            Task {activeTaskIndex + 1} of {activeChallenge.tasks.length}
          </span>
          <div className="flex space-x-1.5">
            {activeChallenge.tasks.map((t, idx) => {
              const done = feedbacks[t.id]?.isCorrect;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTaskIndex(idx)}
                  className={`w-7 h-7 rounded text-[11px] font-mono transition-colors cursor-pointer border ${
                    activeTaskIndex === idx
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

        <h4 className="text-xs sm:text-sm font-semibold text-[#242434] mb-3">
          {activeTask.instruction}
        </h4>

        {/* Task Input Fields */}
        <div className="mt-3.5">
          {activeTask.type === 'value' && (
            <div className="max-w-md">
              <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] mb-1 font-medium">Answer Value / Category:</label>
              <input
                type="text"
                value={answers[activeTask.id] || ''}
                onChange={(e) => handleTaskAnswerChange(activeTask.id, e.target.value)}
                placeholder="e.g. 2 or 40 to 65"
                className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs font-mono text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9]"
              />
            </div>
          )}

          {activeTask.type === 'sql' && (
            <div className="space-y-1.5 font-mono text-xs">
              <label className="block text-[11px] text-[#6c6c7a] font-medium">
                SQL Query (Table: <code className="text-[#242434] font-semibold">dataset</code>):
              </label>
              <textarea
                rows={4}
                value={answers[activeTask.id] !== undefined ? answers[activeTask.id] : (activeTask.starterCode || '')}
                onChange={(e) => handleTaskAnswerChange(activeTask.id, e.target.value)}
                className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs font-mono text-[#242434] placeholder-[#92929e] focus:outline-none focus:border-[#5546d9]"
              />
            </div>
          )}

          {activeTask.type === 'analysis' && (
            <div className="space-y-1.5 text-xs">
              <label className="block text-[11px] font-mono uppercase text-[#6c6c7a] font-medium">
                Observations & Actionable Recommendations:
              </label>
              <textarea
                rows={4}
                value={answers[activeTask.id] || ''}
                onChange={(e) => handleTaskAnswerChange(activeTask.id, e.target.value)}
                placeholder="1. Metric observation and root cause...&#10;2. Data quality observation...&#10;3. Operational remediation..."
                className="w-full bg-white border border-[#e4e4e1] rounded-lg p-2.5 text-xs text-[#242434] leading-relaxed placeholder-[#92929e] focus:outline-none focus:border-[#5546d9]"
              />
            </div>
          )}

          {/* Evaluate Button */}
          {!feedbacks[activeTask.id] && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => handleEvaluateTask(activeTask.id)}
                className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs transition-colors cursor-pointer shadow-sm"
              >
                Verify Task Solution
              </button>
            </div>
          )}
        </div>

        {/* Feedback Display */}
        {feedbacks[activeTask.id] && (
          <FeedbackDisplay
            feedback={feedbacks[activeTask.id]}
            onNext={handleNextTask}
            nextButtonLabel={
              activeTaskIndex < activeChallenge.tasks.length - 1
                ? 'Next Task'
                : 'Complete Challenge'
            }
          />
        )}
      </div>

      {/* Completion Banner */}
      {overallScore !== null && (
        <div className="p-5 rounded-xl bg-white border border-[#e4e4e1] shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5 mb-1.5 font-mono">
            <span className="text-[#242434] font-semibold text-sm">Challenge Completed</span>
            <span className="text-[#e4e4e1]">•</span>
            <span className="text-[#5546d9] font-medium text-xs">Score: {overallScore}%</span>
          </div>
          <p className="text-xs text-[#6c6c7a] leading-relaxed">
            {activeChallenge.businessOutcome}
          </p>
        </div>
      )}
    </div>
  );
};
