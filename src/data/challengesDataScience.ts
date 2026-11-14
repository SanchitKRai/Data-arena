import { DataScienceChallenge } from '../types';

export const DATA_SCIENCE_CHALLENGES: DataScienceChallenge[] = [
  // ----------------------------------------------------
  // CHALLENGE 1: Healthcare Imbalanced Classifier Dilemma (From Prompt)
  // ----------------------------------------------------
  {
    id: 'ds-healthcare-imbalance',
    module: 'Model Evaluation',
    title: 'The 96% Accuracy Trap: Evaluating Imbalanced Disease Detection',
    difficulty: 'Intermediate',
    scenario: `A clinical diagnostics team has trained a binary machine learning classifier to detect a rare pancreatic disease from blood biomarkers. 

The dataset has extreme class imbalance: 96% of screened patients are healthy (negative), and only 4% have the early-stage disease (positive).

The model test evaluation report shows:
- Overall Accuracy: 96.0%
- Specificity (Negative Recall): 98.5%
- Positive Class Recall (Sensitivity): 42.0%
- Positive Class Precision: 53.8%

The chief hospital administrator wants to deploy this immediately to production, praising the "96% accuracy." As the Lead Data Scientist, you must evaluate this system.`,
    interactiveTool: 'confusion-matrix',
    initialState: {
      threshold: 0.50,
      totalPatients: 10000,
      prevalence: 0.04, // 400 positive, 9600 negative
      tp: 168,
      fn: 232,
      fp: 144,
      tn: 9456
    },
    tasks: [
      {
        id: 'ds-t1',
        prompt: '1. Is this model clinically reliable for medical screening in its current state? Why or why not?',
        type: 'analysis',
        rubric: {
          concepts: ['unreliable', 'false negative', 'missed', 'recall', 'dangerous', 'screening', '58%'],
          minWords: 30,
          explanation: 'The model is dangerous and unreliable for clinical triage because it fails to diagnose 58% of actual disease cases (Recall = 42%, missing 232 out of 400 sick patients). In healthcare screening, a False Negative carries life-threatening consequences.'
        }
      },
      {
        id: 'ds-t2',
        prompt: '2. What mathematical property explains why the model achieves 96% accuracy despite performing poorly on sick patients?',
        type: 'analysis',
        rubric: {
          concepts: ['imbalance', 'majority class', 'accuracy paradox', 'baseline', 'trivial', 'prevalence', 'zero positive'],
          minWords: 30,
          explanation: 'This is the classic "Accuracy Paradox" caused by severe class imbalance (96% negative prevalence). A trivial dummy classifier that predicts "Healthy" for 100% of patients automatically scores 96% accuracy while identifying zero sick patients.'
        }
      },
      {
        id: 'ds-t3',
        prompt: '3. Which evaluation metrics should the team prioritize instead of raw accuracy? (List at least 3 metrics and justify why)',
        type: 'analysis',
        rubric: {
          concepts: ['recall', 'sensitivity', 'precision', 'f1', 'pr-auc', 'roc-auc', 'cost-matrix'],
          minWords: 40,
          explanation: 'The team should track: 1) Recall (Sensitivity) to measure the proportion of true positives detected, 2) Precision to monitor false alarms, 3) F1-Score or F2-Score (weighting recall over precision), and 4) PR-AUC (Precision-Recall Area Under Curve), which is robust to imbalanced negatives.'
        }
      },
      {
        id: 'ds-t4',
        prompt: '4. What concrete modeling changes would you implement to improve detection of the minority positive class?',
        type: 'analysis',
        rubric: {
          concepts: ['threshold', 'smote', 'resampling', 'class_weight', 'focal loss', 'cost-sensitive', 'xgboost'],
          minWords: 45,
          explanation: 'Actionable remedies include: 1) Adjusting the classification decision threshold downward (e.g. from 0.5 to 0.15), 2) Utilizing cost-sensitive learning (`class_weight="balanced"` in scikit-learn or `scale_pos_weight` in XGBoost), 3) Data-level resampling (SMOTE / synthetic oversampling of minority class), and 4) Focal Loss to penalize hard misclassifications.'
        }
      },
      {
        id: 'ds-t5',
        prompt: '5. How would you communicate these limitations to non-technical hospital executives to prevent premature deployment?',
        type: 'analysis',
        rubric: {
          concepts: ['analogy', 'executive', 'risk', 'liability', 'patient outcome', 'missed diagnosis', 'reframe'],
          minWords: 40,
          explanation: 'Translate metrics into human impact: "Out of every 100 patients with the disease who take this test, the model sends 58 home told they are healthy. Deploying now exposes the hospital to catastrophic clinical liability and patient harm. We must tune the model for high recall before clinical rollout."'
        }
      }
    ]
  },

  // ----------------------------------------------------
  // CHALLENGE 2: Feature Engineering & Data Leakage Detection
  // ----------------------------------------------------
  {
    id: 'ds-leakage-debugger',
    module: 'Data Science Foundations',
    title: 'The Silent Killer: Debugging Data Leakage in Model Pipelines',
    difficulty: 'Advanced',
    scenario: `A junior data scientist submitted a script for customer credit default prediction claiming a 99.4% ROC-AUC on a benchmark financial dataset. 

However, during out-of-time shadow deployment, the model performance collapsed to 61% ROC-AUC. 

Inspect the preprocessing pipeline script below to identify the architectural errors causing data leakage.`,
    tasks: [
      {
        id: 'leak-1',
        prompt: 'Inspect the code snippet below. Identify at least two critical data leakage bugs.',
        type: 'debug',
        starterCode: `import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

df = pd.read_csv('credit_data.csv')

# Step 1: Impute missing values with column mean
df.fillna(df.mean(), inplace=True)

# Step 2: Scale all features
scaler = StandardScaler()
df_scaled = scaler.fit_transform(df.drop('defaulted', axis=1))

# Step 3: Train-test split
X_train, X_test, y_train, y_test = train_test_split(
    df_scaled, df['defaulted'], test_size=0.2, random_state=42
)

# Step 4: Fit model
model = RandomForestClassifier()
model.fit(X_train, y_train)`,
        rubric: {
          concepts: ['fit_transform before split', 'fillna before split', 'test set leakage', 'pipeline', 'mean of full dataset', 'snooping'],
          minWords: 40,
          explanation: 'Critical Leakage Bugs: 1) Global Imputation: `df.fillna(df.mean())` computes the mean across the ENTIRE dataset including test data, leaking test distribution stats into training. 2) Global Scaling: `scaler.fit_transform()` is executed BEFORE `train_test_split()`, so test set mean and standard deviation contaminate feature scaling. Solution: Split train and test FIRST, fit scaler/imputer ONLY on `X_train`, and call `.transform()` on `X_test` (ideally wrapped in a scikit-learn `Pipeline`).'
        }
      },
      {
        id: 'leak-2',
        prompt: 'Provide the corrected scikit-learn Pipeline code pattern that guarantees zero data leakage.',
        type: 'code',
        starterCode: `from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

# Split FIRST
X = df.drop('defaulted', axis=1)
y = df['defaulted']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Build pipeline
pipeline = Pipeline([
    ('imputer', SimpleImputer(strategy='mean')),
    ('scaler', StandardScaler()),
    ('model', RandomForestClassifier(random_state=42))
])

# Fit on train ONLY
pipeline.fit(X_train, y_train)
score = pipeline.score(X_test, y_test)`,
        solutionCode: `from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier

pipeline = Pipeline([
    ('imputer', SimpleImputer(strategy='mean')),
    ('scaler', StandardScaler()),
    ('classifier', RandomForestClassifier(random_state=42))
])
pipeline.fit(X_train, y_train)
score = pipeline.score(X_test, y_test)`,
        rubric: {
          concepts: ['pipeline', 'split first', 'imputer', 'scaler', 'fit on train only'],
          minWords: 20,
          explanation: 'Using `Pipeline([(\'imputer\', SimpleImputer()), (\'scaler\', StandardScaler()), (\'classifier\', model)])` guarantees that all transformations are fitted strictly on `X_train` during training and applied via `.transform()` during cross-validation and testing.'
        }
      }
    ]
  },

  // ----------------------------------------------------
  // CHALLENGE 3: Statistical Hypothesis Testing & A/B Experimentation
  // ----------------------------------------------------
  {
    id: 'ds-ab-testing',
    module: 'Mathematics and Statistics',
    title: 'A/B Testing Rigor: Conversion Rate Significance & Sample Sizing',
    difficulty: 'Intermediate',
    scenario: `An e-commerce team ran an A/B test on a new one-click checkout flow for 4 days.
- Control (A): 10,000 visitors, 320 conversions (3.20%)
- Variant (B): 10,000 visitors, 380 conversions (3.80%)

The product manager calculated a two-proportion z-test p-value of 0.021. Because p < 0.05, they declared Variant B a winner and halted the experiment on Thursday night.`,
    tasks: [
      {
        id: 'ab-1',
        prompt: '1. What critical statistical risks exist with declaring a winner after only 4 days, even with p < 0.05?',
        type: 'analysis',
        rubric: {
          concepts: ['day of week', 'seasonality', 'peeking', 'early stopping', 'sample size', 'novelty effect', 'business cycle'],
          minWords: 40,
          explanation: 'Risks include: 1) Day-of-week seasonality (shopping patterns differ drastically on weekdays vs weekends; full 7-day business cycles are required). 2) Novelty effect (existing users clicking variant out of curiosity). 3) Continuous peeking / multiple testing problem (stopping as soon as p < 0.05 inflates Type I false-positive rate).'
        }
      },
      {
        id: 'ab-2',
        prompt: '2. Explain the precise statistical definition of a p-value = 0.021 in this context without committing the prosecutor\'s fallacy.',
        type: 'analysis',
        rubric: {
          concepts: ['null hypothesis', 'probability', 'observed', 'extreme', 'assuming no difference', 'chance'],
          minWords: 35,
          explanation: 'Assuming the null hypothesis is true (that Variant B is completely identical to Control with zero true difference in conversion rate), there is a 2.1% probability of observing a conversion difference of 0.60% or greater purely by random sampling noise.'
        }
      }
    ]
  }
];
