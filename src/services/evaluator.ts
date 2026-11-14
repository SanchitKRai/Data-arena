import { StructuredFeedback, Question, TestCase, SkillDomain } from '../types';
import { executePythonCode } from './codeRunner';

// Evaluate MCQ / Predict Output / Objective Answers
export function evaluateObjectiveAnswer(
  question: Question,
  userAnswer: string
): StructuredFeedback {
  const trimmed = (userAnswer || '').trim();

  // BUG 6: Empty submission guard
  if (!trimmed) {
    return {
      isCorrect: false,
      score: 0,
      whatWentWell: [],
      whatWasMissing: ['No answer was selected or submitted.'],
      explanation: question.feedback.explanation,
      alternativeApproaches: question.feedback.alternativeApproaches,
      realWorldApplication: question.feedback.realWorldApplication,
      commonMistakes: question.feedback.commonMistakes,
      expectedOutput: Array.isArray(question.correctAnswer) ? question.correctAnswer[0] : question.correctAnswer,
      actualOutput: '(No answer provided)',
      userAnswer: '(Blank submission)'
    };
  }

  const normalizedUser = trimmed.toLowerCase();
  let isCorrect = false;

  if (Array.isArray(question.correctAnswer)) {
    isCorrect = question.correctAnswer.some(ans => ans.trim().toLowerCase() === normalizedUser);
  } else {
    isCorrect = question.correctAnswer.trim().toLowerCase() === normalizedUser;
  }

  const score = isCorrect ? 100 : 0;

  return {
    isCorrect,
    score,
    whatWentWell: isCorrect
      ? ['Accurately identified the core principle without hesitation.', 'Selected the optimal technical resolution.']
      : [],
    whatWasMissing: isCorrect
      ? []
      : ['Selected an incorrect option or misunderstood edge case evaluation.'],
    explanation: question.feedback.explanation,
    alternativeApproaches: question.feedback.alternativeApproaches,
    realWorldApplication: question.feedback.realWorldApplication,
    commonMistakes: question.feedback.commonMistakes,
    expectedOutput: Array.isArray(question.correctAnswer) ? question.correctAnswer[0] : question.correctAnswer,
    actualOutput: trimmed,
    userAnswer: trimmed
  };
}

// Evaluate Code Submissions with domain-specific rubrics
// BUG 3: Specialized rubric for Pandas coding vs General Python
export async function evaluateCodingAnswer(
  question: Question,
  userCode: string,
  userExplanation?: string
): Promise<StructuredFeedback> {
  const trimmedCode = (userCode || '').trim();

  // BUG 6: Empty submission guard
  if (!trimmedCode) {
    const isPandas = question.domain === 'Pandas';
    return {
      isCorrect: false,
      score: 0,
      whatWentWell: [],
      whatWasMissing: ['No code was submitted. Please write an implementation before submitting.'],
      explanation: question.feedback.explanation,
      alternativeApproaches: question.feedback.alternativeApproaches,
      realWorldApplication: question.feedback.realWorldApplication,
      commonMistakes: question.feedback.commonMistakes,
      expectedOutput: question.correctAnswer ? String(question.correctAnswer) : 'Working Python implementation',
      actualOutput: '(No code submitted)',
      userAnswer: '(Empty submission)',
      correctedCode: question.feedback.correctedCode,
      rubricBreakdown: isPandas ? {
        'Correct Grouping (30%)': { score: 0, maxScore: 30, reason: 'No grouping code provided.' },
        'Correct Aggregation (25%)': { score: 0, maxScore: 25, reason: 'No aggregation function provided.' },
        'Correct Sorting (20%)': { score: 0, maxScore: 20, reason: 'No sorting operation provided.' },
        'Correct Output (15%)': { score: 0, maxScore: 15, reason: 'No output generated.' },
        'Code Readability (10%)': { score: 0, maxScore: 10, reason: 'Empty submission.' }
      } : {
        'Correctness (40%)': { score: 0, maxScore: 40, reason: 'No code submitted.' },
        'Logic and Reasoning (25%)': { score: 0, maxScore: 25, reason: 'No logic implemented.' },
        'Code Quality (15%)': { score: 0, maxScore: 15, reason: 'Empty submission.' },
        'Efficiency (10%)': { score: 0, maxScore: 10, reason: 'N/A' },
        'Explanation (10%)': { score: 0, maxScore: 10, reason: 'N/A' }
      }
    };
  }

  const testCases: TestCase[] = question.testCases || [];
  const execResult = await executePythonCode(trimmedCode, testCases);

  let passedTests = 0;
  const totalTests = testCases.length;
  const failedCases: { input: string; expected: string; actual: string }[] = [];

  if (execResult.testCaseResults && execResult.testCaseResults.length > 0) {
    for (const res of execResult.testCaseResults) {
      if (res.passed) {
        passedTests++;
      } else {
        failedCases.push({
          input: res.input,
          expected: res.expected,
          actual: res.actual
        });
      }
    }
  } else if (execResult.success && totalTests === 0) {
    const expected = String(question.correctAnswer).trim();
    const actual = execResult.output.trim();
    if (actual.includes(expected)) {
      passedTests = 1;
    }
  }

  const testRatio = totalTests > 0 ? passedTests / totalTests : (execResult.success ? 1 : 0);

  // BUG 3: Domain-specific rubric for Pandas coding
  if (question.domain === 'Pandas') {
    return evaluatePandasCodingSubmission(question, trimmedCode, testRatio, passedTests, totalTests, failedCases, execResult, userExplanation);
  }

  // General Python Coding Rubric:
  // 1. Correctness: 40 points
  let correctnessScore = Math.round(testRatio * 40);

  // 2. Logic & Reasoning: 25 points
  let logicScore = 0;
  const hasSortingLogic = /sorted\s*\(/.test(trimmedCode) ||
    /\.sort\s*\(/.test(trimmedCode) ||
    /(for\s+.*in\s+.*:[\s\S]*for\s+.*in\s+.*:)/i.test(trimmedCode) ||
    /(while\s+.*:)/i.test(trimmedCode);
  const isHardcodedSortingReturn = /return\s*\[\s*\(.*(Bob|Alice|Charlie|Y|X)/i.test(trimmedCode) && !hasSortingLogic;

  if (isHardcodedSortingReturn) {
    // Hardcoded literal return detected without dynamic sorting logic
    correctnessScore = 0;
    logicScore = 0;
  } else if (testRatio === 1) {
    // Verified by full test case passage: valid logic was proven regardless of syntax variant
    logicScore = 25;
  } else {
    const requiredKeywords = question.rubricKeywords || [];
    if (requiredKeywords.length > 0) {
      const matches = requiredKeywords.filter(kw => trimmedCode.includes(kw));
      logicScore = Math.round((matches.length / requiredKeywords.length) * 25);
    } else {
      logicScore = Math.round(testRatio * 25);
    }
  }

  // 3. Code Quality: 15 points
  let codeQualityScore = 0;
  const hasGoodIndentation = !trimmedCode.includes('\t') && (trimmedCode.includes('    ') || trimmedCode.includes('  '));
  const hasMeaningfulVars = !trimmedCode.match(/\b(a|b|c|x|y|z)\s*=\s*/g) || trimmedCode.length > 50;
  const notTooShort = trimmedCode.trim().length > 15;
  if (notTooShort) codeQualityScore += 5;
  if (hasGoodIndentation) codeQualityScore += 5;
  if (hasMeaningfulVars) codeQualityScore += 5;

  // 4. Efficiency: 10 points
  let efficiencyScore = 10;
  const nestedLoopMatch = trimmedCode.match(/for\s+.*:\s*[\r\n]+\s+for\s+.*:/);
  if (nestedLoopMatch) {
    efficiencyScore = 4;
  }

  // 5. Explanation: 10 points (Strict: only awarded if user explicitly submitted written explanation)
  let explanationScore = 0;
  if (userExplanation && userExplanation.trim().length > 0) {
    const words = userExplanation.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 20) {
      explanationScore = 10;
    } else if (words.length >= 10) {
      explanationScore = 7;
    } else if (words.length >= 4) {
      explanationScore = 4;
    } else {
      explanationScore = 0;
    }
  } else {
    // Strictly 0 marks if no explanation text was submitted by user.
    // Do NOT award marks for code comments (#) or starter code comments!
    explanationScore = 0;
  }

  const totalScore = correctnessScore + logicScore + codeQualityScore + efficiencyScore + explanationScore;
  const isCorrect = totalScore >= 80;
  const isPartial = totalScore >= 45 && totalScore < 80;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (correctnessScore >= 32) whatWentWell.push('Passed all primary test cases and verified input contracts.');
  else whatWasMissing.push(`Failed ${totalTests - passedTests} out of ${totalTests} test cases.`);

  if (logicScore >= 18) whatWentWell.push('Appropriate logical structure and algorithmic flow implemented.');
  else whatWasMissing.push('Missing key logical operations or optimal data structure selection.');

  if (codeQualityScore >= 12) whatWentWell.push('Clean formatting, readable identifiers, and adherence to style conventions.');
  else whatWasMissing.push('Code structure could be cleaner with standard indentation and descriptive variable names.');

  if (efficiencyScore === 10) whatWentWell.push('Vectorized / efficient time-complexity execution.');
  else whatWasMissing.push('Suboptimal complexity: avoid explicit row iteration or nested loops.');

  const rubricBreakdown: Record<string, { score: number; maxScore: number; reason: string }> = {
    'Correctness (40%)': {
      score: correctnessScore,
      maxScore: 40,
      reason: `${passedTests}/${totalTests} test cases passed.`
    },
    'Logic and Reasoning (25%)': {
      score: logicScore,
      maxScore: 25,
      reason: logicScore >= 18 ? 'Strong algorithmic reasoning.' : 'Gaps in logical transformation.'
    },
    'Code Quality (15%)': {
      score: codeQualityScore,
      maxScore: 15,
      reason: codeQualityScore >= 12 ? 'Idiomatic code.' : 'Formatting and naming can be improved.'
    },
    'Efficiency (10%)': {
      score: efficiencyScore,
      maxScore: 10,
      reason: efficiencyScore === 10 ? 'Optimal computational complexity.' : 'Inefficient traversal detected.'
    },
    'Explanation & Documentation (10%)': {
      score: explanationScore,
      maxScore: 10,
      reason: explanationScore >= 7 ? 'Clear rationale.' : 'Brief or missing code reasoning.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: question.feedback.explanation,
    alternativeApproaches: question.feedback.alternativeApproaches,
    realWorldApplication: question.feedback.realWorldApplication,
    commonMistakes: question.feedback.commonMistakes,
    expectedOutput: question.correctAnswer ? String(question.correctAnswer) : 'Expected test passes',
    actualOutput: execResult.error ? `Error: ${execResult.error}` : execResult.output,
    userAnswer: trimmedCode,
    failedTestCases: failedCases,
    correctedCode: question.feedback.correctedCode,
    bugExplanation: question.feedback.bugExplanation,
    rubricBreakdown
  };
}

// BUG 3: Specialized Pandas Coding Evaluator
function evaluatePandasCodingSubmission(
  question: Question,
  userCode: string,
  testRatio: number,
  passedTests: number,
  totalTests: number,
  failedCases: { input: string; expected: string; actual: string }[],
  execResult: any,
  userExplanation?: string
): StructuredFeedback {
  // Pandas coding rubric:
  // - Correct grouping (30%)
  // - Correct aggregation (25%)
  // - Correct sorting (20%)
  // - Correct output (15%)
  // - Code readability (10%)

  const hasGroupby = /\.groupby\s*\(/i.test(userCode);
  const groupsOnCategory = /groupby\s*\(\s*(by\s*=\s*)?(\[)?\s*['"]category['"]\s*(\])?\s*\)/i.test(userCode);
  let groupingScore = 0;
  if (groupsOnCategory) groupingScore = 30;
  else if (hasGroupby) groupingScore = 15;

  const hasMean = /\.mean\s*\(/i.test(userCode) || /\.agg\s*\(\s*.*['"]mean['"]/i.test(userCode);
  const targetsPurchase = /['"]purchase_amount['"]/i.test(userCode) || /['"]amount['"]/i.test(userCode);
  let aggregationScore = 0;
  if (hasMean && targetsPurchase) aggregationScore = 25;
  else if (hasMean) aggregationScore = 14;
  else if (targetsPurchase) aggregationScore = 10;

  const hasSortValues = /\.sort_values\s*\(/i.test(userCode);
  const hasDescending = /ascending\s*=\s*False/i.test(userCode) || /ascending\s*=\s*0/i.test(userCode);
  let sortingScore = 0;
  if (hasSortValues && hasDescending) sortingScore = 20;
  else if (hasSortValues) sortingScore = 10;

  let outputScore = Math.round(testRatio * 15);
  if (testRatio === 0 && execResult.success && userCode.includes('print(result)')) {
    outputScore = 5;
  }

  // Detect hardcoded literal solutions that bypass actual data processing on df
  const hasHardcodedLiterals = /(225(\.0)?|200(\.0)?|150(\.0)?)/.test(userCode);
  const hasDynamicDfOperation = (
    /\.groupby\s*\(/.test(userCode) ||
    /\.pivot_table\s*\(/.test(userCode) ||
    /\.pivot\s*\(/.test(userCode) ||
    /\.agg\s*\(/.test(userCode) ||
    /\.apply\s*\(/.test(userCode) ||
    /\.transform\s*\(/.test(userCode) ||
    /df\s*\[\s*['"]category['"]\s*\]/.test(userCode) ||
    /df\.category/.test(userCode)
  );
  const isHardcodedLiteral = hasHardcodedLiterals && !hasDynamicDfOperation;

  if (isHardcodedLiteral) {
    groupingScore = 0;
    aggregationScore = 0;
    sortingScore = 0;
  } else if (testRatio === 1) {
    // If all test assertions passed and dynamic operations were performed, award full marks for valid alternative logic
    groupingScore = groupsOnCategory ? 30 : (hasGroupby || hasDynamicDfOperation ? 30 : 20);
    aggregationScore = 25;
    sortingScore = 20;
    outputScore = 15;
  }

  let readabilityScore = 10;
  if (userCode.includes('.iterrows()') || userCode.includes('.itertuples()')) {
    readabilityScore -= 5;
  }
  if (userCode.match(/for\s+.*:\s*[\r\n]+\s+for\s+.*:/)) {
    readabilityScore -= 5;
  }

  const totalScore = groupingScore + aggregationScore + sortingScore + outputScore + readabilityScore;
  const isCorrect = totalScore >= 80;
  const isPartial = totalScore >= 45 && totalScore < 80;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (isHardcodedLiteral) {
    whatWasMissing.unshift('Hardcoded answer rejected: Calculations must be performed dynamically on DataFrame df using groupby/aggregation instead of hardcoding literal values.');
  }

  if (groupingScore === 30) whatWentWell.push('Correctly grouped by category using .groupby("category").');
  else if (!isHardcodedLiteral) whatWasMissing.push('Missing or invalid grouping clause; use .groupby("category").');

  if (aggregationScore === 25) whatWentWell.push('Isolated purchase_amount and correctly applied .mean() aggregation.');
  else if (!isHardcodedLiteral) whatWasMissing.push('Ensure you slice the purchase_amount column and aggregate with .mean().');

  if (sortingScore === 20) whatWentWell.push('Correctly chained .sort_values(ascending=False) for descending order.');
  else if (!isHardcodedLiteral) whatWasMissing.push('Sort descending with .sort_values(ascending=False).');

  if (outputScore === 15) whatWentWell.push(`All ${totalTests} numerical test assertions passed.`);
  else whatWasMissing.push(`Numerical verification failed (${passedTests}/${totalTests} tests passed).`);

  if (readabilityScore === 10) whatWentWell.push('Idiomatic vectorized Pandas operations without slow row iteration.');
  else whatWasMissing.push('Avoid explicit row iteration in Pandas.');

  if (userExplanation && userExplanation.trim().length > 20) {
    whatWentWell.push('Clear accompanying explanation of the Pandas data transformation pipeline.');
  }

  const rubricBreakdown: Record<string, { score: number; maxScore: number; reason: string }> = {
    'Correct Grouping (30%)': {
      score: groupingScore,
      maxScore: 30,
      reason: isHardcodedLiteral
        ? 'Hardcoded values detected: No grouping operation performed on DataFrame df.'
        : groupingScore === 30
        ? 'Grouped by category column accurately.'
        : 'Check groupby key column.'
    },
    'Correct Aggregation (25%)': {
      score: aggregationScore,
      maxScore: 25,
      reason: isHardcodedLiteral
        ? 'Hardcoded values detected: No dynamic aggregation (.mean()) performed.'
        : aggregationScore === 25
        ? 'Mean calculated on purchase_amount.'
        : 'Apply .mean() to target numeric series.'
    },
    'Correct Sorting (20%)': {
      score: sortingScore,
      maxScore: 20,
      reason: isHardcodedLiteral
        ? 'Hardcoded values detected: No dynamic sorting (.sort_values()) performed.'
        : sortingScore === 20
        ? 'Values sorted in descending order.'
        : 'Include ascending=False.'
    },
    'Correct Output (15%)': {
      score: outputScore,
      maxScore: 15,
      reason: `${passedTests}/${totalTests} tests verified numerical accuracy.`
    },
    'Code Readability (10%)': {
      score: readabilityScore,
      maxScore: 10,
      reason: readabilityScore === 10 ? 'Clean, idiomatic Pandas chain.' : 'Avoid unvectorized loops.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: question.feedback.explanation,
    alternativeApproaches: question.feedback.alternativeApproaches,
    realWorldApplication: question.feedback.realWorldApplication,
    commonMistakes: question.feedback.commonMistakes,
    expectedOutput: question.correctAnswer ? String(question.correctAnswer) : 'Category mean values sorted descending',
    actualOutput: execResult.error ? `Error: ${execResult.error}` : execResult.output,
    userAnswer: userCode,
    failedTestCases: failedCases,
    correctedCode: question.feedback.correctedCode,
    bugExplanation: question.feedback.bugExplanation,
    rubricBreakdown
  };
}

// BUG 3: Question-Specific Evaluation Rubric Router for Open-Ended Answers
export function evaluateOpenEndedAnswer(
  prompt: string,
  userAnswer: string,
  expectedKeywords: string[] = [],
  rubricCriteria?: { name: string; weight: number; description: string }[],
  domain?: SkillDomain,
  rubricType?: string
): StructuredFeedback {
  const text = (userAnswer || '').trim();

  // BUG 6: Empty submission guard
  if (!text) {
    return {
      isCorrect: false,
      score: 0,
      whatWentWell: [],
      whatWasMissing: ['No response was submitted. Please write an explanation before submitting.'],
      explanation: 'Empty or blank submissions receive 0 points.',
      expectedOutput: expectedKeywords.length > 0
        ? `A detailed technical response addressing: ${expectedKeywords.slice(0, 4).join(', ')}`
        : 'Detailed technical explanation',
      actualOutput: '(Empty submission)',
      userAnswer: '(Blank submission)',
      rubricBreakdown: {
        'Understanding / Core Concept': { score: 0, maxScore: 25, reason: 'No answer submitted.' },
        'Technical Rigor & Methodology': { score: 0, maxScore: 25, reason: 'No answer submitted.' },
        'Analytical Reasoning & Trade-offs': { score: 0, maxScore: 25, reason: 'No answer submitted.' },
        'Implications & Recommendations': { score: 0, maxScore: 25, reason: 'No answer submitted.' }
      }
    };
  }

  const promptLower = prompt.toLowerCase();
  const targetType = rubricType || (
    domain === 'Visualization' || promptLower.includes('bar chart') || promptLower.includes('y-axis') || promptLower.includes('truncat')
      ? 'visualization'
      : domain === 'Statistics' || promptLower.includes('p-value') || promptLower.includes('hypothesis')
      ? 'statistics'
      : domain === 'Machine Learning' || promptLower.includes('model') || promptLower.includes('cross-validation')
      ? 'machine-learning'
      : domain === 'NumPy' || promptLower.includes('vectoriz') || promptLower.includes('broadcasting')
      ? 'numpy'
      : domain === 'Pandas'
      ? 'pandas'
      : 'analyst-case'
  );

  switch (targetType) {
    case 'visualization':
      return evaluateVisualizationExplanation(prompt, text, expectedKeywords);
    case 'statistics':
      return evaluateStatisticsExplanation(prompt, text, expectedKeywords);
    case 'machine-learning':
      return evaluateMLExplanation(prompt, text, expectedKeywords);
    case 'numpy':
      return evaluateNumPyExplanation(prompt, text, expectedKeywords);
    case 'pandas':
      return evaluatePandasExplanation(prompt, text, expectedKeywords);
    case 'python':
      return evaluatePythonExplanation(prompt, text, expectedKeywords);
    case 'analyst-case':
    default:
      return evaluateAnalystCaseStudy(prompt, text, expectedKeywords);
  }
}

// BUG 3 A: Visualization Explanation Rubric:
// - Understanding of axis truncation (25%)
// - Understanding of proportional distortion (25%)
// - Explanation of visual impact (20%)
// - Business implications (15%)
// - Suitable recommendation (15%)
function evaluateVisualizationExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // 1. Understanding of axis truncation (25%)
  const truncKeywords = ['truncate', 'truncat', 'baseline', 'zero', 'origin', '85%', '0%', 'axis', 'start at zero', 'non-zero'];
  const truncHits = truncKeywords.filter(k => lower.includes(k)).length;
  let truncScore = Math.min(25, truncHits * 9 + (wordCount >= 15 ? 7 : 0));

  // 2. Understanding of proportional distortion (25%)
  const distKeywords = ['proport', 'distort', 'exaggerat', 'magnif', 'height', 'area', 'length', 'ratio', 'differen', 'appear', 'scale'];
  const distHits = distKeywords.filter(k => lower.includes(k)).length;
  let distScore = Math.min(25, distHits * 8 + (wordCount >= 20 ? 9 : 0));

  // 3. Explanation of visual impact (20%)
  const impactKeywords = ['eye', 'perceiv', 'perception', 'visual', 'stakeholder', 'impress', 'mislead', 'confus', 'bias', 'decept'];
  const impactHits = impactKeywords.filter(k => lower.includes(k)).length;
  let impactScore = Math.min(20, impactHits * 7 + (wordCount >= 25 ? 6 : 0));

  // 4. Business implications (15%)
  const bizKeywords = ['decision', 'executive', 'stakeholder', 'panic', 'false', 'alarm', 'triumph', 'risk', 'kpi', 'action', 'unnecessary'];
  const bizHits = bizKeywords.filter(k => lower.includes(k)).length;
  let bizScore = Math.min(15, bizHits * 8 + (wordCount >= 30 ? 5 : 0));

  // 5. Suitable recommendation (15%)
  const recKeywords = ['line chart', 'line plot', 'zero baseline', 'include 0', 're-scale', 'label', 'recommend', 'alternative', 'start from zero', 'start at 0'];
  const recHits = recKeywords.filter(k => lower.includes(k)).length;
  let recScore = Math.min(15, recHits * 8 + (wordCount >= 35 ? 4 : 0));

  const totalScore = truncScore + distScore + impactScore + bizScore + recScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (truncScore >= 18) whatWentWell.push('Identified the non-zero Y-axis origin/truncation as the root structural distortion.');
  else whatWasMissing.push('Explicitly mention axis truncation and the necessity of starting bar charts from a zero baseline.');

  if (distScore >= 18) whatWentWell.push('Articulated how human visual processing judges bar length proportionally, magnifying small differences.');
  else whatWasMissing.push('Explain that bar charts rely on proportional height/area from zero.');

  if (impactScore >= 14) whatWentWell.push('Addressed cognitive and perceptual impact on executive decision makers.');
  else whatWasMissing.push('Describe the misleading visual perception created for stakeholders.');

  if (bizScore >= 11) whatWentWell.push('Highlighted business risks: false alarm, artificial panic, or premature triumph.');
  else whatWasMissing.push('Connect visual distortion to real-world executive consequences or flawed business decisions.');

  if (recScore >= 11) whatWentWell.push('Provided an actionable recommendation (e.g. restore zero baseline or adopt a Line Chart).');
  else whatWasMissing.push('Recommend a concrete alternative: use a Line Chart for small variations or restore zero baseline.');

  const rubricBreakdown = {
    'Axis Truncation Understanding (25%)': {
      score: truncScore,
      maxScore: 25,
      reason: truncScore >= 18 ? 'Clearly grasped non-zero origin problem.' : 'State the role of the zero baseline.'
    },
    'Proportional Distortion (25%)': {
      score: distScore,
      maxScore: 25,
      reason: distScore >= 18 ? 'Explained length/area distortion.' : 'Explain proportional bar height perception.'
    },
    'Visual Impact Explanation (20%)': {
      score: impactScore,
      maxScore: 20,
      reason: impactScore >= 14 ? 'Strong perceptual analysis.' : 'Cover audience visual perception.'
    },
    'Business Implications (15%)': {
      score: bizScore,
      maxScore: 15,
      reason: bizScore >= 11 ? 'Linked to executive decision risks.' : 'Explain business risks (panic/false confidence).'
    },
    'Suitable Recommendation (15%)': {
      score: recScore,
      maxScore: 15,
      reason: recScore >= 11 ? 'Clear alternative proposed.' : 'Suggest Line Chart or zero-baseline correction.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'Bar charts encode data in bar length/height. Truncating the Y-axis violates the proportional area principle, making trivial differences look monumental to executive stakeholders. For narrow-range trends, use a Line Chart with explicit labels.',
    alternativeApproaches: 'When zooming in on high-precision variance is required, switch from a Bar Chart to a Line Chart or Dot Plot with explicit axis callouts.',
    realWorldApplication: 'Earnings reports, KPI scorecards, and medical diagnostics require honest proportional scaling to prevent erratic decision-making.',
    commonMistakes: [
      'Using truncated bar charts to artificially exaggerate growth or decline',
      'Confusing bar charts (length-encoded, must start at 0) with line charts (position-encoded, can start near data range with proper labels)'
    ],
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 B: Statistics Explanation Rubric:
// - Correct statistical concept (30%)
// - Appropriate method (25%)
// - Correct interpretation (20%)
// - Assumptions and limitations (25%)
function evaluateStatisticsExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // 1. Correct statistical concept (30%)
  const conceptKws = ['hypothesis', 'null', 'p-value', 'significan', 'distribution', 'normal', 'variance', 'standard dev', 'skew', 'median', 'mean', 'iqr', 'sample', 'population'];
  const conceptHits = conceptKws.filter(k => lower.includes(k)).length;
  let conceptScore = Math.min(30, conceptHits * 9 + (wordCount >= 15 ? 10 : 0));

  // 2. Appropriate method (25%)
  const methodKws = ['t-test', 'anova', 'chi-square', 'mann-whitney', 'bootstrap', 'confidence interval', 'regression', 'z-score', 'non-parametric', 'parametric', 'power', 'test'];
  const methodHits = methodKws.filter(k => lower.includes(k)).length;
  let methodScore = Math.min(25, methodHits * 8 + (wordCount >= 20 ? 9 : 0));

  // 3. Correct interpretation (20%)
  const interpKws = ['reject', 'fail to reject', 'conclude', 'evidence', 'correlation', 'causation', 'effect size', 'statistically significant', 'alpha', 'type i', 'type ii'];
  const interpHits = interpKws.filter(k => lower.includes(k)).length;
  let interpScore = Math.min(20, interpHits * 7 + (wordCount >= 25 ? 6 : 0));

  // 4. Assumptions and limitations (25%)
  const assumKws = ['assumption', 'i.i.d', 'independent', 'sample size', 'power', 'outlier', 'limitation', 'confounding', 'normality', 'homoscedasticity', 'skew'];
  const assumHits = assumKws.filter(k => lower.includes(k)).length;
  let assumScore = Math.min(25, assumHits * 8 + (wordCount >= 30 ? 9 : 0));

  const totalScore = conceptScore + methodScore + interpScore + assumScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (conceptScore >= 22) whatWentWell.push('Accurately identified underlying statistical concepts and properties.');
  else whatWasMissing.push('Define the fundamental statistical concept (null hypothesis, distribution properties).');

  if (methodScore >= 18) whatWentWell.push('Selected the methodologically sound statistical test or estimation technique.');
  else whatWasMissing.push('Specify the appropriate statistical test (e.g. t-test, ANOVA, non-parametric test).');

  if (interpScore >= 14) whatWentWell.push('Correctly articulated significance, p-value thresholds, and causal vs correlational boundaries.');
  else whatWasMissing.push('Articulate precise interpretation (reject/fail to reject null, avoid equating correlation with causation).');

  if (assumScore >= 18) whatWentWell.push('Explicitly stated test assumptions (independence, normality, sample size) and caveats.');
  else whatWasMissing.push('Detail required assumptions (sample independence, distributional shape, sample size limitations).');

  const rubricBreakdown = {
    'Correct Statistical Concept (30%)': {
      score: conceptScore,
      maxScore: 30,
      reason: conceptScore >= 22 ? 'Solid conceptual understanding.' : 'Clarify underlying statistical principles.'
    },
    'Appropriate Method Selection (25%)': {
      score: methodScore,
      maxScore: 25,
      reason: methodScore >= 18 ? 'Methodologically sound approach.' : 'Identify the correct statistical test.'
    },
    'Interpretation Accuracy (20%)': {
      score: interpScore,
      maxScore: 20,
      reason: interpScore >= 14 ? 'Nuanced probabilistic interpretation.' : 'Ensure p-value and confidence interpretation is precise.'
    },
    'Assumptions & Limitations (25%)': {
      score: assumScore,
      maxScore: 25,
      reason: assumScore >= 18 ? 'Thorough treatment of caveats.' : 'Mention test assumptions and sample limits.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'A rigorous statistical response defines the test hypothesis, validates distributional assumptions, evaluates effect size, and avoids claiming causation without experimental controls.',
    alternativeApproaches: 'When parametric normality assumptions are violated, consider permutation tests, bootstrapping, or non-parametric alternatives (Mann-Whitney, Kruskal-Wallis).',
    realWorldApplication: 'A/B testing, clinical trials, and quantitative risk modeling depend on accurate hypothesis testing and controlling for Type I/II errors.',
    commonMistakes: [
      'Interpreting p-value as the probability that the null hypothesis is true',
      'Ignoring sample size effects (statistically significant but practically meaningless effect sizes)',
      'Failing to verify normality or equal variance assumptions before running parametric tests'
    ],
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 C: Machine Learning Rubric:
// - Model selection (25%)
// - Data preprocessing (20%)
// - Evaluation metrics (20%)
// - Validation methodology (20%)
// - Bias and limitations (15%)
function evaluateMLExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const modelKws = ['model', 'random forest', 'xgboost', 'lightgbm', 'logistic regression', 'linear regression', 'decision tree', 'neural', 'ensemble', 'baseline'];
  const modelScore = Math.min(25, modelKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 15 ? 9 : 0));

  const prepKws = ['encoding', 'one-hot', 'scaling', 'standard scaler', 'imputation', 'missing', 'feature engineer', 'leakage', 'normalization'];
  const prepScore = Math.min(20, prepKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 20 ? 6 : 0));

  const metricKws = ['roc-auc', 'auc', 'f1', 'precision', 'recall', 'confusion matrix', 'rmse', 'mae', 'log loss', 'accuracy', 'metric'];
  const metricScore = Math.min(20, metricKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 25 ? 6 : 0));

  const valKws = ['cross-validation', 'k-fold', 'stratified', 'train', 'test', 'split', 'validation', 'holdout', 'overfitting', 'generalization'];
  const valScore = Math.min(20, valKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 30 ? 6 : 0));

  const biasKws = ['bias', 'variance', 'class imbalance', 'data drift', 'limitation', 'underfitting', 'fairness', 'trade-off'];
  const biasScore = Math.min(15, biasKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 35 ? 4 : 0));

  const totalScore = modelScore + prepScore + metricScore + valScore + biasScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (modelScore >= 18) whatWentWell.push('Selected appropriate model family and justified baseline comparison.');
  else whatWasMissing.push('Specify model selection rationale and compare against a simple baseline.');

  if (prepScore >= 14) whatWentWell.push('Detailed feature encoding, scaling, and data leakage prevention.');
  else whatWasMissing.push('Detail preprocessing steps: scaling, imputation, and categorical encoding.');

  if (metricScore >= 14) whatWentWell.push('Aligned evaluation metric with problem structure (e.g. F1/PR-AUC for imbalanced data).');
  else whatWasMissing.push('Select suitable evaluation metrics (avoid accuracy on imbalanced targets).');

  if (valScore >= 14) whatWentWell.push('Robust validation strategy (Stratified K-Fold / TimeSeries split).');
  else whatWasMissing.push('Define validation design (K-Fold cross-validation, temporal splits).');

  if (biasScore >= 11) whatWentWell.push('Acknowledged bias-variance trade-offs and operational limitations.');
  else whatWasMissing.push('Analyze bias, variance, and model limitations in production.');

  const rubricBreakdown = {
    'Model Selection (25%)': {
      score: modelScore,
      maxScore: 25,
      reason: modelScore >= 18 ? 'Sound architecture choice.' : 'Justify algorithm choice.'
    },
    'Data Preprocessing (20%)': {
      score: prepScore,
      maxScore: 20,
      reason: prepScore >= 14 ? 'Solid pipeline hygiene.' : 'Cover encoding, scaling, missing data.'
    },
    'Evaluation Metrics (20%)': {
      score: metricScore,
      maxScore: 20,
      reason: metricScore >= 14 ? 'Metric matches objective.' : 'Choose business-appropriate metric.'
    },
    'Validation Methodology (20%)': {
      score: valScore,
      maxScore: 20,
      reason: valScore >= 14 ? 'Prevents test leakage.' : 'Detail cross-validation scheme.'
    },
    'Bias and Limitations (15%)': {
      score: biasScore,
      maxScore: 15,
      reason: biasScore >= 11 ? 'Realistic risk awareness.' : 'Mention class balance or drift risks.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'Production machine learning requires leak-free feature pipelines, domain-aligned validation metrics (e.g. F1/ROC-AUC over accuracy for imbalanced data), and stratified cross-validation.',
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 D: NumPy Question-Specific Rubric (Broadcasting vs Vectorization)
function evaluateNumPyExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const promptLower = prompt.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Branch A: Broadcasting question
  if (promptLower.includes('broadcast') || keywords.some(k => k.toLowerCase().includes('broadcast'))) {
    const alignKws = ['trailing', 'right to left', 'align', 'dimension', 'axis', 'last dimension', 'shape', 'rank'];
    const alignScore = Math.min(30, alignKws.filter(k => lower.includes(k)).length * 9 + (wordCount >= 15 ? 10 : 0));

    const compKws = ['equal', '1', 'one', 'compatible', 'match', 'broadcastable', 'stretch', 'same size'];
    const compScore = Math.min(25, compKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 20 ? 9 : 0));

    const memKws = ['copy', 'memory', 'stride', 'view', 'virtual', 'replicate', 'duplicate', 'without copying', 'efficiency'];
    const memScore = Math.min(25, memKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 25 ? 9 : 0));

    const opKws = ['expand', 'stretch', 'arithmetic', 'shape', 'newaxis', 'reshape', 'element-wise', 'pre-pend', 'vector'];
    const opScore = Math.min(20, opKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 30 ? 6 : 0));

    const totalScore = alignScore + compScore + memScore + opScore;
    const isCorrect = totalScore >= 75;
    const isPartial = totalScore >= 45 && totalScore < 75;

    const whatWentWell: string[] = [];
    const whatWasMissing: string[] = [];

    if (alignScore >= 20) whatWentWell.push('Identified trailing dimension comparison from right to left.');
    else whatWasMissing.push('Explain that broadcasting compares dimensions from trailing to leading (right-to-left).');

    if (compScore >= 18) whatWentWell.push('Stated dimension compatibility: dimensions must be equal or one of them must be 1.');
    else whatWasMissing.push('Detail compatibility rule: dimensions must be equal or one must be 1.');

    if (memScore >= 18) whatWentWell.push('Articulated zero-copy memory optimization via stride manipulation.');
    else whatWasMissing.push('Highlight that broadcasting creates virtual views without duplicating array memory.');

    if (opScore >= 14) whatWentWell.push('Connected broadcasting mechanics to element-wise array operations.');
    else whatWasMissing.push('Explain practical arithmetic expansion and dimension prepending.');

    const rubricBreakdown = {
      'Trailing Dimension Alignment (30%)': {
        score: alignScore,
        maxScore: 30,
        reason: alignScore >= 20 ? 'Understands right-to-left alignment.' : 'Mention trailing dimension comparison.'
      },
      'Compatibility Rule: Equal or 1 (25%)': {
        score: compScore,
        maxScore: 25,
        reason: compScore >= 18 ? 'Correct compatibility conditions.' : 'State dimension match or size 1 rule.'
      },
      'Zero-Copy Stride Efficiency (25%)': {
        score: memScore,
        maxScore: 25,
        reason: memScore >= 18 ? 'Understands virtual stride views.' : 'Mention memory efficiency without copying.'
      },
      'Operation Application & Shape (20%)': {
        score: opScore,
        maxScore: 20,
        reason: opScore >= 14 ? 'Clear arithmetic application.' : 'Detail resulting array shape.'
      }
    };

    return {
      isCorrect,
      isPartial,
      score: totalScore,
      whatWentWell,
      whatWasMissing,
      explanation: 'NumPy broadcasting compares trailing dimensions right-to-left. Two dimensions are compatible when they are equal, or one of them is 1. Dimensions of size 1 are stretched virtually using zero-copy stride tricks.',
      actualOutput: text,
      userAnswer: text,
      rubricBreakdown
    };
  }

  // Branch B: Vectorization vs Loops
  const memKws = ['contiguous', 'memory', 'buffer', 'homogeneous', 'layout', 'pointer', 'cache', 'array'];
  const memScore = Math.min(25, memKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 15 ? 9 : 0));

  const cKws = ['c', 'fortran', 'simd', 'compiled', 'native', 'cpu', 'vector', 'low-level', 'vectorized'];
  const cScore = Math.min(25, cKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 20 ? 9 : 0));

  const typeKws = ['type check', 'dynamic', 'overhead', 'dispatch', 'interpret', 'boxing', 'unboxing', 'object'];
  const typeScore = Math.min(25, typeKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 25 ? 9 : 0));

  const perfKws = ['faster', 'loop', 'iteration', 'throughput', 'speed', 'scale', 'benchmark', 'numba', 'cython'];
  const perfScore = Math.min(25, perfKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 30 ? 9 : 0));

  const totalScore = memScore + cScore + typeScore + perfScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (memScore >= 18) whatWentWell.push('Identified contiguous, homogeneous memory blocks vs Python pointer indirection.');
  else whatWasMissing.push('Mention contiguous homogeneous memory layout of C data types in NumPy.');

  if (cScore >= 18) whatWentWell.push('Explained pre-compiled C/Fortran execution and CPU SIMD instructions.');
  else whatWasMissing.push('Detail native C execution and hardware SIMD parallelism.');

  if (typeScore >= 18) whatWentWell.push('Explained the elimination of Python dynamic type checking on every iteration.');
  else whatWasMissing.push('Explain that Python loops repeatedly type-check and unbox objects per element.');

  if (perfScore >= 18) whatWentWell.push('Connected vectorization to algorithmic execution speed and production scaling.');
  else whatWasMissing.push('Highlight the computational speedup in data pipelines.');

  const rubricBreakdown = {
    'Contiguous Memory Layout (25%)': {
      score: memScore,
      maxScore: 25,
      reason: memScore >= 18 ? 'Understands homogeneous memory.' : 'Mention contiguous C arrays vs pointer lists.'
    },
    'C Compilation & SIMD (25%)': {
      score: cScore,
      maxScore: 25,
      reason: cScore >= 18 ? 'Articulated low-level compilation.' : 'Explain pre-compiled native routines & SIMD.'
    },
    'Elimination of Dynamic Type Checking (25%)': {
      score: typeScore,
      maxScore: 25,
      reason: typeScore >= 18 ? 'Understands interpreter overhead.' : 'Detail the elimination of per-element type dispatch.'
    },
    'Algorithmic Throughput & Scaling (25%)': {
      score: perfScore,
      maxScore: 25,
      reason: perfScore >= 18 ? 'Clear performance justification.' : 'Contrast iteration speed.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'NumPy arrays store elements in contiguous, homogeneous memory blocks of a single C data type. Vectorized operations run pre-compiled C/Fortran code and SIMD CPU instructions, eliminating dynamic method dispatch and pointer dereferencing.',
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 E: General Python Explanation Rubric
function evaluatePythonExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const logicKws = ['function', 'algorithm', 'logic', 'condition', 'loop', 'iteration', 'recursion', 'return', 'state'];
  const logicScore = Math.min(30, logicKws.filter(k => lower.includes(k)).length * 9 + (wordCount >= 15 ? 10 : 0));

  const structKws = ['list', 'dict', 'dictionary', 'set', 'tuple', 'hash', 'mutable', 'immutable', 'memory', 'reference'];
  const structScore = Math.min(25, structKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 20 ? 9 : 0));

  const compKws = ['o(1)', 'o(n)', 'o(n log n)', 'time complexity', 'space complexity', 'overhead', 'linear', 'constant', 'efficiency'];
  const compScore = Math.min(25, compKws.filter(k => lower.includes(k)).length * 8 + (wordCount >= 25 ? 9 : 0));

  const idiomKws = ['comprehension', 'lambda', 'generator', 'yield', 'exception', 'try', 'except', 'finally', 'with', 'dunder'];
  const idiomScore = Math.min(20, idiomKws.filter(k => lower.includes(k)).length * 7 + (wordCount >= 30 ? 6 : 0));

  const totalScore = logicScore + structScore + compScore + idiomScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (logicScore >= 20) whatWentWell.push('Clear algorithmic reasoning and control flow explanation.');
  else whatWasMissing.push('Articulate the step-by-step algorithmic logic and flow.');

  if (structScore >= 18) whatWentWell.push('Accurately characterized data structure mutability and memory semantics.');
  else whatWasMissing.push('Detail choice of data structure (mutability, hashing, access patterns).');

  if (compScore >= 18) whatWentWell.push('Evaluated computational time/space complexity.');
  else whatWasMissing.push('Include Big-O time and space complexity considerations.');

  if (idiomScore >= 14) whatWentWell.push('Demonstrated Pythonic idiomatic patterns and error handling.');
  else whatWasMissing.push('Reference idiomatic Python constructs or exception handling.');

  const rubricBreakdown = {
    'Algorithmic Logic & Flow (30%)': {
      score: logicScore,
      maxScore: 30,
      reason: logicScore >= 20 ? 'Strong procedural reasoning.' : 'Detail the algorithmic mechanism.'
    },
    'Data Structure Selection (25%)': {
      score: structScore,
      maxScore: 25,
      reason: structScore >= 18 ? 'Accurate memory and mutability model.' : 'Explain data structure suitability.'
    },
    'Time & Space Complexity (25%)': {
      score: compScore,
      maxScore: 25,
      reason: compScore >= 18 ? 'Evaluated computational bounds.' : 'State Big-O time and memory scaling.'
    },
    'Pythonic Idiom & Robustness (20%)': {
      score: idiomScore,
      maxScore: 20,
      reason: idiomScore >= 14 ? 'Idiomatic language features noted.' : 'Mention idiomatic conventions or error handling.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'Idiomatic Python balances readability, appropriate data structures (e.g. dicts for O(1) lookups), and predictable memory behavior.',
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 E: Pandas Explanation Rubric
function evaluatePandasExplanation(prompt: string, text: string, keywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const groupScore = Math.min(30, ['groupby', 'split', 'category', 'key', 'index'].filter(k => lower.includes(k)).length * 10 + (wordCount >= 15 ? 10 : 0));
  const aggScore = Math.min(25, ['mean', 'aggregate', 'agg', 'sum', 'reduce', 'purchase_amount'].filter(k => lower.includes(k)).length * 9 + (wordCount >= 20 ? 7 : 0));
  const sortScore = Math.min(20, ['sort_values', 'ascending=false', 'descending', 'order', 'rank'].filter(k => lower.includes(k)).length * 8 + (wordCount >= 25 ? 4 : 0));
  const outScore = Math.min(15, ['series', 'dataframe', 'reset_index', 'output', 'column'].filter(k => lower.includes(k)).length * 7 + (wordCount >= 30 ? 4 : 0));
  const qualScore = Math.min(10, ['vectoriz', 'performance', 'chaining', 'idiomatic', 'memory'].filter(k => lower.includes(k)).length * 5 + (wordCount >= 35 ? 5 : 0));

  const totalScore = groupScore + aggScore + sortScore + outScore + qualScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (groupScore >= 20) whatWentWell.push('Clear articulation of grouping criteria and split-apply-combine logic.');
  else whatWasMissing.push('Detail grouping key column and split mechanics.');

  if (aggScore >= 18) whatWentWell.push('Accurately justified aggregation function on numeric columns.');
  else whatWasMissing.push('Specify target numeric column and aggregation function (.mean()).');

  if (sortScore >= 14) whatWentWell.push('Specified descending sorting order via sort_values(ascending=False).');
  else whatWasMissing.push('Explain descending sort order.');

  const rubricBreakdown = {
    'Correct Grouping (30%)': { score: groupScore, maxScore: 30, reason: groupScore >= 20 ? 'Strong grouping logic.' : 'Review .groupby() mechanics.' },
    'Correct Aggregation (25%)': { score: aggScore, maxScore: 25, reason: aggScore >= 18 ? 'Targeted column aggregation.' : 'Specify aggregation method.' },
    'Correct Sorting (20%)': { score: sortScore, maxScore: 20, reason: sortScore >= 14 ? 'Correct ordering.' : 'Ensure sort is descending.' },
    'Output Structure (15%)': { score: outScore, maxScore: 15, reason: outScore >= 10 ? 'Expected format addressed.' : 'Specify Series vs DataFrame structure.' },
    'Idiomatic Quality (10%)': { score: qualScore, maxScore: 10, reason: qualScore >= 7 ? 'Clean Pandas design.' : 'Prefer method chaining over loops.' }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'Pandas split-apply-combine idiom efficiently processes categorical aggregations using C-level group tables.',
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}

// BUG 3 F: Data Analyst / BI Case Study Rubric:
// - Problem understanding: 20%
// - Analytical reasoning: 25%
// - Technical approach: 20%
// - Business interpretation: 20%
// - Communication: 15%
function evaluateAnalystCaseStudy(prompt: string, text: string, expectedKeywords: string[]): StructuredFeedback {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  let problemScore = 0;
  if (wordCount >= 20) {
    const matchesQuestionContext = prompt.toLowerCase().split(' ').slice(0, 5).some(w => w.length > 4 && lower.includes(w));
    problemScore = matchesQuestionContext ? 18 : 14;
    if (wordCount < 30) problemScore -= 4;
  } else if (wordCount >= 8) {
    problemScore = 8;
  }

  const reasoningMarkers = ['because', 'since', 'due to', 'trade-off', 'impact', 'therefore', 'instead of', 'implies', 'causes', 'leads to'];
  const reasoningCount = reasoningMarkers.filter(m => lower.includes(m)).length;
  let analyticalScore = Math.min(25, reasoningCount * 7 + (wordCount > 40 ? 8 : 4));

  const matchedKeywords = expectedKeywords.filter(kw => lower.includes(kw.toLowerCase()));
  const keywordRatio = expectedKeywords.length > 0 ? matchedKeywords.length / expectedKeywords.length : 0.7;
  let technicalScore = Math.round(keywordRatio * 20);

  const businessKeywords = ['revenue', 'cost', 'customer', 'risk', 'metric', 'stakeholder', 'decision', 'action', 'retention', 'conversion', 'user', 'kpi', 'roi', 'loss', 'churn', 'opportunity'];
  const bizMatches = businessKeywords.filter(kw => lower.includes(kw)).length;
  let businessScore = Math.min(20, bizMatches * 5 + 3);

  let commScore = 0;
  const hasStructure = text.includes('\n') || text.includes('- ') || text.includes('1.') || text.includes('•');
  if (wordCount >= 50 && hasStructure) commScore = 15;
  else if (wordCount >= 35) commScore = 11;
  else if (wordCount >= 15) commScore = 7;
  else commScore = 3;

  if (expectedKeywords.length > 0 && matchedKeywords.length >= 3 && wordCount < 15) {
    technicalScore = Math.min(technicalScore, 8);
    analyticalScore = 4;
  }

  const totalScore = problemScore + analyticalScore + technicalScore + businessScore + commScore;
  const isCorrect = totalScore >= 75;
  const isPartial = totalScore >= 45 && totalScore < 75;

  const whatWentWell: string[] = [];
  const whatWasMissing: string[] = [];

  if (technicalScore >= 14) whatWentWell.push(`Accurately integrated core concepts: ${matchedKeywords.slice(0, 3).join(', ')}.`);
  else whatWasMissing.push(`Overlooked foundational concepts (e.g. ${expectedKeywords.filter(k => !matchedKeywords.includes(k)).slice(0, 3).join(', ')}).`);

  if (analyticalScore >= 16) whatWentWell.push('Articulated cause-and-effect reasoning and supported assertions with logical deductions.');
  else whatWasMissing.push('Needs deeper root-cause reasoning; explain *why* the method works rather than simply stating it.');

  if (businessScore >= 12) whatWentWell.push('Connected technical metrics directly to operational business outcomes and trade-offs.');
  else whatWasMissing.push('Tie the analysis back to practical business decisions, trade-offs, and risk exposure.');

  if (commScore >= 12) whatWentWell.push('Structured, concise communication suitable for an executive or technical interview.');
  else whatWasMissing.push('Structure your answer with clear bullet points, problem framing, and numbered action items.');

  const rubricBreakdown: Record<string, { score: number; maxScore: number; reason: string }> = {
    'Problem Understanding (20%)': {
      score: problemScore,
      maxScore: 20,
      reason: problemScore >= 15 ? 'Clear grasping of prompt constraints.' : 'Address the specific context more directly.'
    },
    'Analytical Reasoning (25%)': {
      score: analyticalScore,
      maxScore: 25,
      reason: analyticalScore >= 16 ? 'Solid causal reasoning.' : 'Include explicit trade-offs and rationale.'
    },
    'Technical Approach (20%)': {
      score: technicalScore,
      maxScore: 20,
      reason: `${matchedKeywords.length}/${expectedKeywords.length} required technical concepts covered.`
    },
    'Business Interpretation (20%)': {
      score: businessScore,
      maxScore: 20,
      reason: businessScore >= 12 ? 'Connected to business impact.' : 'Needs stronger alignment to business KPIs.'
    },
    'Communication (15%)': {
      score: commScore,
      maxScore: 15,
      reason: commScore >= 11 ? 'Coherent, professional structure.' : 'Format with clear structure and paragraphs.'
    }
  };

  return {
    isCorrect,
    isPartial,
    score: totalScore,
    whatWentWell,
    whatWasMissing,
    explanation: 'A strong response addresses technical rigor, trade-offs, and strategic business impact.',
    realWorldApplication: 'In commercial data teams, candidates who connect technical choices to business ROI stand out.',
    commonMistakes: [
      'Keyword stuffing without answering the root dilemma',
      'Failing to specify trade-offs between precision, recall, and business cost',
      'Neglecting to state validation techniques or confidence boundaries'
    ],
    actualOutput: text,
    userAnswer: text,
    rubricBreakdown
  };
}
