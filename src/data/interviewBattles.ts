import { InterviewBattle } from '../types';

export const INTERVIEW_BATTLES: InterviewBattle[] = [
  // ====================================================
  // TRACK 1: DATA ANALYST TRACK
  // ====================================================
  {
    id: 'interview-data-analyst',
    role: 'Data Analyst',
    title: 'Senior Data Analyst Virtual Onsite',
    description: 'A comprehensive 4-round technical assessment simulating a tier-1 technology company data analyst loop.',
    durationMinutes: 45,
    rounds: [
      {
        roundNumber: 1,
        title: 'Round 1: Technical Core Screen',
        subtitle: 'Rapid-fire assessment of SQL, Pandas, business metrics, and data structures.',
        questions: [
          {
            id: 'da-r1-q1',
            prompt: 'In SQL, what is the fundamental difference between `WHERE` and `HAVING`, and when would using `WHERE` produce a syntax error?',
            context: 'SQL Query Architecture & Filter Processing Order',
            type: 'technical',
            rubricCriteria: [
              { name: 'Order of Execution', weight: 40, description: 'Notes that WHERE filters raw rows before aggregation, while HAVING filters aggregated groups.' },
              { name: 'Aggregate Functions', weight: 40, description: 'Explains that aggregate functions like COUNT() or SUM() cannot be placed in WHERE clauses and require HAVING.' },
              { name: 'Performance Impact', weight: 20, description: 'Mentions filtering early with WHERE reduces rows prior to expensive GROUP BY operations.' }
            ]
          },
          {
            id: 'da-r1-q2',
            prompt: 'Explain the difference between `RANK()`, `DENSE_RANK()`, and `ROW_NUMBER()` in SQL when two rows share the same value.',
            context: 'SQL Window Functions',
            type: 'technical',
            rubricCriteria: [
              { name: 'Tied Values Behavior', weight: 50, description: 'Accurately defines ties: ROW_NUMBER assigns distinct numbers (1,2,3), RANK leaves gaps (1,1,3), DENSE_RANK assigns consecutive numbers without gaps (1,1,2).' },
              { name: 'Use Cases', weight: 50, description: 'Provides practical examples such as top-N leaderboard ranking or deduplication.' }
            ]
          }
        ]
      },
      {
        roundNumber: 2,
        title: 'Round 2: Live Coding Challenge',
        subtitle: 'Write clean, test-passing Python code to solve a practical data extraction task.',
        questions: [
          {
            id: 'da-r2-code',
            prompt: `Write a Python function \`find_top_spenders(transactions, threshold)\` that takes a list of dictionary transactions (each having 'user' and 'amount') and returns a list of usernames who spent strictly more than \`threshold\` in total, sorted alphabetically.`,
            starterCode: `def find_top_spenders(transactions, threshold):
    # Calculate user spending totals and return sorted list of users > threshold
    user_totals = {}
    for tx in transactions:
        user = tx['user']
        user_totals[user] = user_totals.get(user, 0) + tx['amount']
    
    result = [u for u, amt in user_totals.items() if amt > threshold]
    return sorted(result)`,
            type: 'live-coding',
            testCases: [
              {
                input: `find_top_spenders([{'user':'alice','amount':50},{'user':'bob','amount':120},{'user':'alice','amount':80},{'user':'charlie','amount':30}], 100)`,
                expectedOutput: `["alice", "bob"]`,
                description: 'Alice has 130, Bob has 120, Charlie has 30; threshold 100'
              },
              {
                input: `find_top_spenders([{'user':'x','amount':10},{'user':'y','amount':20}], 25)`,
                expectedOutput: `[]`,
                description: 'No users exceed threshold'
              }
            ],
            rubricCriteria: [
              { name: 'Correctness', weight: 40, description: 'Passes test cases and correctly sums duplicates.' },
              { name: 'Efficiency', weight: 25, description: 'Uses O(N) hash map / dictionary accumulation.' },
              { name: 'Code Quality', weight: 20, description: 'Readable, idiomatic Python code.' },
              { name: 'Edge Case Handling', weight: 15, description: 'Handles empty lists and thresholds.' }
            ]
          }
        ]
      },
      {
        roundNumber: 3,
        title: 'Round 3: Business Case Study',
        subtitle: 'Diagnose and remediate a high-stakes commercial dilemma.',
        questions: [
          {
            id: 'da-r3-case',
            prompt: `Case: "Our E-Commerce Platform's Revenue Dropped by 20% Week-over-Week."

Structure your response addressing all 6 critical dimensions:
1. Clarifying questions & scope definition
2. Data sources & metrics to inspect
3. Analytical hypothesis & segmentation breakdown
4. Step-by-step diagnostic reasoning
5. Proposed solution & tactical actions
6. Potential risks and tracking mechanisms`,
            type: 'case-study',
            rubricCriteria: [
              { name: 'Problem Clarification (20%)', weight: 20, description: 'Clarifies whether drop was sudden vs gradual, global vs regional, specific platforms (iOS/Android/Web), and checks tracking instrumentation.' },
              { name: 'Data & Metrics (20%)', weight: 20, description: 'Breaks down Revenue = Traffic * Conversion Rate * AOV, isolates checkout logs, gateway errors, latency.' },
              { name: 'Hypotheses & Segmentation (20%)', weight: 20, description: 'Segments by device, browser, geo, payment method, category, and checks release deployments.' },
              { name: 'Solution & Business Impact (20%)', weight: 20, description: 'Proposes actionable triage (hotfix rollbacks, payment partner escalation, abandoned cart recovery).' },
              { name: 'Risks & Limitations (20%)', weight: 20, description: 'Addresses false causality, seasonality (post-holiday dip), and sets up automated anomaly alerting.' }
            ]
          }
        ]
      },
      {
        roundNumber: 4,
        title: 'Round 4: Dynamic Follow-Up Interview',
        subtitle: 'The Lead Interviewer dynamically stress-tests your reasoning and methodological depth.',
        questions: [
          {
            id: 'da-r4-followup',
            prompt: `Interviewer: "Suppose in your analysis you found 35% missing values in the customer household income column. Walk me through exactly how you would handle this missing data before presenting to the executive committee."`,
            type: 'follow-up',
            rubricCriteria: [
              { name: 'Mechanism Understanding', weight: 35, description: 'Distinguishes between MCAR, MAR, and MNAR (Missing Not At Random).' },
              { name: 'Imputation vs Indicator', weight: 35, description: 'Explains why naive mean/median imputation distorts distributions when 35% is missing, proposing missingness indicators or categorical binning.' },
              { name: 'Executive Presentation', weight: 30, description: 'Communicates confidence caveats and transparency to business stakeholders.' }
            ],
            dynamicFollowUps: [
              {
                triggerKeywords: ['median', 'mean', 'impute', 'average'],
                interviewerQuestion: 'You mentioned imputation. If 35% of an income column is missing, how does replacing over a third of values with the median affect the feature\'s variance and subsequent statistical correlation with purchasing power?',
                counterPoint: 'Median imputation artificially compresses variance toward zero and attenuates correlations. A dedicated "Unknown" categorical bin or multiple imputation (MICE) with a missingness flag is vastly superior.'
              },
              {
                triggerKeywords: ['drop', 'remove', 'delete'],
                interviewerQuestion: 'If you drop rows with missing income, you eliminate 35% of your sample. If higher-income or privacy-conscious users are disproportionately refusing to report income, what statistical bias are you introducing?',
                counterPoint: 'Dropping rows under MNAR (Missing Not At Random) creates catastrophic survivorship and selection bias, skewing findings away from high-value customer segments.'
              }
            ]
          }
        ]
      }
    ]
  },

  // ====================================================
  // TRACK 2: DATA SCIENTIST TRACK
  // ====================================================
  {
    id: 'interview-data-scientist',
    role: 'Data Scientist',
    title: 'Staff Machine Learning & Data Scientist Evaluation',
    durationMinutes: 50,
    description: 'An advanced technical interview testing mathematical statistics, algorithmic tradeoffs, feature leakage, and end-to-end ML systems.',
    rounds: [
      {
        roundNumber: 1,
        title: 'Round 1: Machine Learning & Statistical Theory',
        subtitle: 'Rigorous conceptual questions on learning theory, regularization, and model trade-offs.',
        questions: [
          {
            id: 'ds-r1-q1',
            prompt: 'Explain the mathematical and geometric difference between L1 (Lasso) and L2 (Ridge) regularization. Why does L1 produce sparse feature weights while L2 only shrinks them?',
            context: 'Regularization & Optimization Geometry',
            type: 'technical',
            rubricCriteria: [
              { name: 'Geometric Constraint Shape', weight: 45, description: 'Explains that L1 diamond/polytope constraint contour has sharp corners that intersect loss contours on the coordinate axes (setting weights to exactly 0), whereas L2 spherical/circular contour has smooth gradients without axis intersections.' },
              { name: 'Optimization & Gradients', weight: 35, description: 'Notes that L1 penalty derivative is constant (+- lambda) regardless of weight magnitude, while L2 derivative is proportional to the weight (2*lambda*w).' },
              { name: 'Feature Selection Context', weight: 20, description: 'Connects L1 to automatic feature selection in high-dimensional sparse regimes.' }
            ]
          }
        ]
      },
      {
        roundNumber: 2,
        title: 'Round 2: Algorithmic ML Implementation',
        subtitle: 'Implement an essential machine learning utility function from scratch.',
        questions: [
          {
            id: 'ds-r2-code',
            prompt: `Write a Python function \`calculate_binary_metrics(y_true, y_pred)\` that computes and returns a dictionary with {'precision': float, 'recall': float, 'f1': float} rounded to 3 decimal places without importing scikit-learn. If denominator is zero, return 0.0.`,
            starterCode: `def calculate_binary_metrics(y_true, y_pred):
    tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 1)
    fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 0 and yp == 1)
    fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 0)

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0

    return {
        'precision': round(precision, 3),
        'recall': round(recall, 3),
        'f1': round(f1, 3)
    }`,
            type: 'live-coding',
            testCases: [
              {
                input: `calculate_binary_metrics([1, 1, 0, 0, 1], [1, 0, 0, 1, 1])`,
                expectedOutput: `{"precision": 0.667, "recall": 0.667, "f1": 0.667}`,
                description: 'TP=2, FP=1, FN=1, TN=1'
              },
              {
                input: `calculate_binary_metrics([1, 1], [0, 0])`,
                expectedOutput: `{"precision": 0.0, "recall": 0.0, "f1": 0.0}`,
                description: 'Zero positive predictions handling'
              }
            ],
            rubricCriteria: [
              { name: 'Calculation Accuracy', weight: 40, description: 'Accurate TP, FP, FN counts and metric formulas.' },
              { name: 'Division by Zero Safeguards', weight: 30, description: 'Gracefully handles empty predictions without ZeroDivisionError.' },
              { name: 'Rounding & Structure', weight: 30, description: 'Returns requested dictionary formatted to 3 decimal places.' }
            ]
          }
        ]
      },
      {
        roundNumber: 3,
        title: 'Round 3: Systems Architecture Case Study',
        subtitle: 'Design an end-to-end machine learning system under strict latency and accuracy constraints.',
        questions: [
          {
            id: 'ds-r3-case',
            prompt: `Case: "Design a Real-Time Credit Card Fraud Detection System."

You must design a system that evaluates incoming transactions in under 50 milliseconds while maintaining < 0.1% false positive rate on legitimate cardholders.

Address:
1. Problem formulation and loss function alignment
2. Feature engineering & real-time vs batch features
3. Model selection (LightGBM vs Deep Learning vs Graph Neural Networks)
4. Offline vs Online evaluation & decision thresholding
5. Drift monitoring, shadow deployment, and feedback loops`,
            type: 'case-study',
            rubricCriteria: [
              { name: 'Problem Framing & Latency (20%)', weight: 20, description: 'Explicitly addresses the 50ms P99 SLA and designs a feature store (e.g. Redis/Feast) with low-latency lookup.' },
              { name: 'Class Imbalance & Metrics (20%)', weight: 20, description: 'Accounts for severe imbalance (<0.01% fraud) using PR-AUC and cost-utility curves rather than raw accuracy.' },
              { name: 'Feature Engineering (20%)', weight: 20, description: 'Includes velocity features (transactions in past 10m/1hr), geographical distance, cardholder deviation.' },
              { name: 'Architecture & Inference (20%)', weight: 20, description: 'Dual-stage architecture: fast rule filter / GBDT -> real-time scorer -> secondary asynchronous review queue.' },
              { name: 'Operational Drift & Feedback (20%)', weight: 20, description: 'Monitors concept drift (PSI / KS tests), handles delayed fraud chargeback ground-truth labels (30-90 days delay).' }
            ]
          }
        ]
      },
      {
        roundNumber: 4,
        title: 'Round 4: Dynamic Follow-Up Interview',
        subtitle: 'The Principal Scientist challenges your system design on real-world edge cases.',
        questions: [
          {
            id: 'ds-r4-followup',
            prompt: `Interviewer: "In fraud detection, true labels (chargeback reports) arrive with a 30 to 90-day delay. If your model experiences concept drift during week 2, how will you detect model degradation in real time when you have zero ground-truth labels for current transactions?"`,
            type: 'follow-up',
            rubricCriteria: [
              { name: 'Unsupervised Drift Detection', weight: 40, description: 'Proposes monitoring feature drift (Population Stability Index / Wasserstein distance) and prediction score distribution drift.' },
              { name: 'Proxy Metrics', weight: 35, description: 'Tracks user dispute initiation, customer support ticket volume spikes, and manual review escalation ratios.' },
              { name: 'Contingency Protocols', weight: 25, description: 'Outlines fallbacks like dynamic threshold raising, heuristic rule fallbacks, or traffic throttling.' }
            ],
            dynamicFollowUps: [
              {
                triggerKeywords: ['retrain', 'update model', 'daily'],
                interviewerQuestion: 'You suggested retraining immediately. But how can you retrain a supervised model on yesterday\'s data if the fraudulent chargeback labels take 60 days to be confirmed by banks?',
                counterPoint: 'Retraining on fresh unconfirmed data assumes all non-flagged transactions are negative, contaminating the training set with hidden false negatives and compounding error.'
              },
              {
                triggerKeywords: ['accuracy', 'check predictions', 'test set'],
                interviewerQuestion: 'Traditional accuracy or F1 requires ground truth. What specific statistical distance metric would you run on the feature distributions to detect covariate shift?',
                counterPoint: 'PSI (Population Stability Index), Kolmogorov-Smirnov test, and Jensen-Shannon divergence enable statistical shift detection directly on input features without needing ground truth labels.'
              }
            ]
          }
        ]
      }
    ]
  }
];
