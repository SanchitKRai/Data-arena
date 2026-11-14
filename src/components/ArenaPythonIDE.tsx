import React, { useState } from 'react';
import { PythonWorkspace } from './PythonWorkspace';
import { UserProfile } from '../types';
import { addXpAndRecordAttempt } from '../services/storage';
import { 
  Terminal, 
  Sparkles, 
  Cpu, 
  Database, 
  CheckCircle2, 
  LineChart,
  Layers
} from 'lucide-react';

interface ArenaPythonIDEProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
}

export const ArenaPythonIDE: React.FC<ArenaPythonIDEProps> = ({
  profile,
  onUpdateProfile
}) => {
  const [activePreset, setActivePreset] = useState<string>('default');

  const presetChallenges = [
    {
      id: 'numpy_matrix',
      title: 'NumPy Vectorization & Outlier Filter',
      category: 'NumPy',
      description: 'Generate 1,000 normal samples, calculate mean & std, and filter values beyond 2 standard deviations.',
      starterCode: `import numpy as np

# 1. Generate 1,000 random samples from N(50, 10^2)
np.random.seed(42)
data = np.random.normal(loc=50, scale=10, size=1000)

# 2. Calculate descriptive stats
mean_val = np.mean(data)
std_val = np.std(data)

# 3. Vectorized outlier detection (Z > 2)
outliers = data[np.abs(data - mean_val) > 2 * std_val]

print(f"Sample Count: {len(data)}")
print(f"Mean: {mean_val:.2f} | Std Dev: {std_val:.2f}")
print(f"Outliers detected: {len(outliers)} ({len(outliers)/len(data):.1%})")
print(f"First 5 outliers: {np.round(outliers[:5], 2)}")
`
    },
    {
      id: 'pandas_eda',
      title: 'Pandas CSV Patient Risk Segmentation',
      category: 'Pandas',
      description: 'Inspect the preloaded patients.csv, identify diabetic thresholds (glucose > 140), and aggregate by age group.',
      starterCode: `import pandas as pd

# Load virtual filesystem patients dataset
df = pd.read_csv("patients.csv")

print("=== PATIENTS DATASET AUDIT ===")
print("Total records:", len(df))
print("Missing values per column:\\n", df.isnull().sum()[df.isnull().sum() > 0])

# Define glucose risk category
df["glucose_risk"] = df["glucose_level"].apply(
    lambda g: "High" if g >= 140 else ("Pre-diabetic" if g >= 100 else "Normal")
)

print("\\nRisk Category Distribution:")
print(df["glucose_risk"].value_counts())

print("\\nAverage Glucose by Blood Group:")
pivot = df.pivot_table(index="blood_group", columns="glucose_risk", values="patient_id", aggfunc="count", fill_value=0)
print(pivot)
`
    },
    {
      id: 'matplotlib_viz',
      title: 'Matplotlib Clinical Distribution Dashboard',
      category: 'Visualization',
      description: 'Plot a histogram of patient glucose levels with annotated mean and diabetic danger zone.',
      starterCode: `import matplotlib.pyplot as plt
import pandas as pd
import numpy as np

df = pd.read_csv("patients.csv")
glucose = df["glucose_level"].dropna()

plt.figure(figsize=(8, 4.5))
n, bins, patches = plt.hist(glucose, bins=20, color='#5546d9', alpha=0.7, edgecolor='white')

# Highlight diabetic threshold
plt.axvline(140, color='#e11d48', linestyle='--', linewidth=2, label='Diabetic Threshold (140 mg/dL)')
plt.axvline(glucose.mean(), color='#327567', linestyle='-', linewidth=2, label=f'Mean ({glucose.mean():.1f})')

plt.title('Patient Blood Glucose Distribution · Matplotlib in Pyodide', fontsize=12, fontweight='bold', pad=12)
plt.xlabel('Glucose Level (mg/dL)')
plt.ylabel('Patient Count')
plt.legend(frameon=True, facecolor='white', framealpha=0.9)
plt.grid(True, alpha=0.2, linestyle=':')
plt.tight_layout()
plt.show()
print(f"Chart rendered successfully for {len(glucose)} patient observations.")
`
    },
    {
      id: 'scikit_learn_ml',
      title: 'Scikit-learn Logistic Regression Model',
      category: 'Machine Learning',
      description: 'Train a binary classifier, evaluate confusion matrix, precision, recall and F1 score.',
      starterCode: `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix

df = pd.read_csv("patients.csv")

# Feature engineering: predict readmission risk based on age and glucose
df["is_readmitted"] = (df["admission_count"] > 2).astype(int)
X = df[["age", "glucose_level"]].fillna(df[["age", "glucose_level"]].mean())
y = df["is_readmitted"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)

model = LogisticRegression()
model.fit(X_train, y_train)

preds = model.predict(X_test)

print("=== MODEL EVALUATION METRICS ===")
print("Accuracy:", f"{model.score(X_test, y_test):.2%}")
print("\\nConfusion Matrix [TN, FP / FN, TP]:")
print(confusion_matrix(y_test, preds))
print("\\nClassification Report:")
print(classification_report(y_test, preds))
`
    }
  ];

  const handleSelectPreset = (preset: typeof presetChallenges[0]) => {
    setActivePreset(preset.id);
  };

  const currentStarter = presetChallenges.find(p => p.id === activePreset)?.starterCode || 
    `# Write Python code here\nprint("Hello Data Skills Arena")\n`;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="p-6 rounded-xl border border-[#e4e4e1] bg-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#eeecfb] flex items-center justify-center text-[#5546d9] flex-shrink-0 shadow-2xs">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono text-[#5546d9] uppercase tracking-widest font-semibold">
                  PYTHON RUNTIME · WEBASSEMBLY
                </span>
                <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Pyodide v0.26.4
                </span>
              </div>
              <h2 className="text-xl font-semibold text-[#242434] tracking-tight mt-0.5">
                In-Browser Python IDE & Data Lab
              </h2>
              <p className="text-xs text-[#6c6c7a] mt-1 max-w-2xl leading-relaxed">
                A real Python execution environment powered by Pyodide WebAssembly. Write scripts, manipulate DataFrames, render Matplotlib visualizations, and run Scikit-learn pipelines with zero backend servers.
              </p>
            </div>
          </div>

          {/* Quick Stats & Architecture Badges */}
          <div className="flex flex-wrap md:flex-col gap-2 text-right">
            <div className="flex items-center justify-end space-x-1.5 text-xs text-[#6c6c7a] font-mono">
              <Cpu className="w-3.5 h-3.5 text-[#5546d9]" />
              <span>Dedicated ES Web Worker</span>
            </div>
            <div className="flex items-center justify-end space-x-1.5 text-xs text-[#6c6c7a] font-mono">
              <Database className="w-3.5 h-3.5 text-[#327567]" />
              <span>Virtual CSV Filesystem</span>
            </div>
            <div className="flex items-center justify-end space-x-1.5 text-xs text-[#6c6c7a] font-mono">
              <LineChart className="w-3.5 h-3.5 text-[#946719]" />
              <span>Inline Matplotlib Plots</span>
            </div>
          </div>
        </div>

        {/* Quick Starter Templates */}
        <div className="mt-5 pt-4 border-t border-[#e4e4e1]">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#6c6c7a] block mb-2 font-semibold">
            Load Pre-Configured Data Science Scenarios:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {presetChallenges.map((preset) => (
              <div
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  activePreset === preset.id
                    ? 'bg-[#eeecfb] border-[#5546d9] shadow-2xs'
                    : 'bg-white border-[#e4e4e1] hover:border-[#5546d9] hover:bg-[#fafaf8]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="font-semibold text-[#5546d9]">{preset.category}</span>
                  <span className="text-[#6c6c7a]">Load →</span>
                </div>
                <h4 className="text-xs font-semibold text-[#242434] truncate mb-0.5">
                  {preset.title}
                </h4>
                <p className="text-[11px] text-[#6c6c7a] line-clamp-2 leading-snug">
                  {preset.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Embedded Python Workspace */}
      <PythonWorkspace
        key={activePreset}
        initialCode={currentStarter}
        height="620px"
        onSubmitSolution={(code, res, passed) => {
          if (passed) {
            const { profile: updated } = addXpAndRecordAttempt(50, true, false, 'Python', 100);
            onUpdateProfile(updated);
            alert('Challenge completed! 50 XP awarded to your profile.');
          }
        }}
      />
    </div>
  );
};
