// Core TypeScript Types for DATA SKILLS ARENA

export type ArenaType = 'today' | 'library' | 'path' | 'progress' | 'dashboard' | 'revision' | 'analyst' | 'datascience' | 'interview' | 'weaknesses' | 'ide';

export type UserRank = 
  | 'Beginner' 
  | 'Explorer' 
  | 'Practitioner' 
  | 'Analyst' 
  | 'Data Scientist' 
  | 'Advanced Practitioner' 
  | 'Arena Master';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type MistakeCategory = 
  | 'Conceptual misunderstanding'
  | 'Syntax error'
  | 'Logical error'
  | 'Incorrect method selection'
  | 'Poor data interpretation'
  | 'Incomplete explanation';

export type SkillDomain = 
  | 'Python' 
  | 'NumPy' 
  | 'Pandas' 
  | 'Visualization' 
  | 'SQL' 
  | 'Excel/BI' 
  | 'Statistics' 
  | 'Machine Learning';

export interface UserProfile {
  xp: number;
  rank: UserRank;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalAttempted: number;
  totalCorrect: number;
  totalPartial: number;
  skillProficiency: Record<SkillDomain, { attempted: number; correct: number; scoreSum: number }>;
  unlockedAchievements: string[];
  interviewHistory: {
    id: string;
    role: 'Data Analyst' | 'Data Scientist';
    date: string;
    score: number;
    verdict: 'Strong Hire' | 'Hire' | 'Lean Hire' | 'No Hire';
  }[];
}

export interface MistakeLogItem {
  id: string;
  arena: ArenaType;
  topic: string;
  subtopic: string;
  questionText: string;
  userAnswer: string;
  correctSolution: string;
  explanation: string;
  mistakeCategory: MistakeCategory;
  date: string;
  status: 'Needs Practice' | 'Reviewing' | 'Mastered';
  reviewCount: number;
}

export type QuestionFormat = 
  | 'mcq'
  | 'predict-output'
  | 'find-error'
  | 'complete-code'
  | 'write-code'
  | 'explain-concept'
  | 'compare-approaches';

export interface TestCase {
  input: string;
  expectedOutput: string;
  description: string;
}

export interface StructuredFeedback {
  isCorrect: boolean;
  isPartial?: boolean;
  score: number; // 0 - 100
  whatWentWell: string[];
  whatWasMissing: string[];
  explanation: string;
  alternativeApproaches?: string;
  realWorldApplication?: string;
  commonMistakes?: string[];
  expectedOutput?: string;
  actualOutput?: string;
  userAnswer?: string;
  failedTestCases?: { input: string; expected: string; actual: string }[];
  correctedCode?: string;
  bugExplanation?: string;
  rubricBreakdown?: Record<string, { score: number; maxScore: number; reason: string }>;
}

export interface Question {
  id: string;
  domain: SkillDomain;
  topic: string;
  subtopic: string;
  difficulty: DifficultyLevel;
  format: QuestionFormat;
  prompt: string;
  codeSnippet?: string;
  errorLineIndex?: number;
  options?: { id: string; label: string; text: string }[];
  correctAnswer: string | string[]; // Can be option ID, exact output, or code tokens
  testCases?: TestCase[];
  hints: [string, string, string]; // Progressive 3 hints
  feedback: {
    explanation: string;
    whatWentWellSummary: string;
    missingSummary: string;
    alternativeApproaches: string;
    realWorldApplication: string;
    commonMistakes: string[];
    correctedCode?: string;
    bugExplanation?: string;
  };
  rubricKeywords?: string[]; // Essential concepts for explanation/open-ended
  rubricCriteria?: { name: string; weight: number; description: string }[];
  rubricType?: 'visualization' | 'pandas' | 'statistics' | 'machine-learning' | 'numpy' | 'python' | 'analyst-case';
  datasetInfo?: {
    name: string;
    columns: string[];
    sampleRows: Record<string, any>[];
    expectedSummary?: string;
  };
}

export interface DatasetColumn {
  name: string;
  type: 'number' | 'string' | 'boolean' | 'date';
  nullCount: number;
  sampleValues: (string | number | boolean)[];
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  recordCount: number;
  category: 'Healthcare' | 'E-Commerce' | 'SaaS' | 'Finance' | 'Custom';
  data: Record<string, any>[];
  columns: DatasetColumn[];
}

export interface AnalystChallenge {
  id: string;
  module: 'Data Cleaning' | 'Exploratory Data Analysis' | 'Data Manipulation' | 'Business Intelligence' | 'Data Visualization';
  title: string;
  difficulty: DifficultyLevel;
  scenario: string;
  datasetId: string;
  tasks: {
    id: string;
    instruction: string;
    type: 'sql' | 'python' | 'value' | 'analysis' | 'chart-pick';
    starterCode?: string;
    expectedQuerySnippet?: string[];
    expectedAnswer?: string | number | (string | number)[];
    tolerance?: number;
    explanation: string;
    rubricPoints: string[];
  }[];
  businessOutcome: string;
}

export interface DataScienceChallenge {
  id: string;
  module: 'Mathematics and Statistics' | 'Data Science Foundations' | 'Machine Learning' | 'Model Evaluation' | 'Applied Data Science';
  title: string;
  difficulty: DifficultyLevel;
  scenario: string;
  interactiveTool?: 'confusion-matrix' | 'bias-variance' | 'code-sandbox';
  initialState?: Record<string, any>;
  tasks: {
    id: string;
    prompt: string;
    type: 'code' | 'metric-calc' | 'analysis' | 'debug';
    starterCode?: string;
    expectedSnippet?: string[];
    expectedMetric?: Record<string, number>;
    solutionCode?: string;
    rubric: {
      concepts: string[];
      minWords?: number;
      explanation: string;
    };
  }[];
}

export interface InterviewBattle {
  id: string;
  role: 'Data Analyst' | 'Data Scientist';
  title: string;
  description: string;
  durationMinutes: number;
  rounds: {
    roundNumber: 1 | 2 | 3 | 4;
    title: string;
    subtitle: string;
    questions: {
      id: string;
      prompt: string;
      context?: string;
      type: 'technical' | 'live-coding' | 'case-study' | 'follow-up';
      starterCode?: string;
      testCases?: TestCase[];
      rubricCriteria: { name: string; weight: number; description: string }[];
      // For dynamic follow-up round:
      dynamicFollowUps?: {
        triggerKeywords: string[];
        interviewerQuestion: string;
        counterPoint: string;
      }[];
    }[];
  }[];
}

export interface AppSettings {
  aiProvider: 'local' | 'gemini' | 'openai';
  apiKey?: string;
  soundFx: boolean;
  codeTheme: 'dark' | 'synthwave' | 'monokai';
  timerEnabled: boolean;
}
