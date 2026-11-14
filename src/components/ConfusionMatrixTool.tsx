import React, { useState, useMemo } from 'react';

interface ConfusionMatrixProps {
  totalPatients?: number;
  prevalence?: number; // e.g. 0.04 (4% positive)
  onThresholdChange?: (threshold: number) => void;
}

export const ConfusionMatrixTool: React.FC<ConfusionMatrixProps> = ({
  totalPatients = 10000,
  prevalence = 0.04
}) => {
  const [threshold, setThreshold] = useState<number>(0.50);

  const totalPositives = Math.round(totalPatients * prevalence);
  const totalNegatives = totalPatients - totalPositives;

  const calculations = useMemo(() => {
    const recall = Math.min(0.98, Math.max(0.05, 1 / (1 + Math.exp(6 * (threshold - 0.45)))));
    const specificity = Math.min(0.999, Math.max(0.40, 1 / (1 + Math.exp(-9 * (threshold - 0.25)))));

    const tp = Math.round(totalPositives * recall);
    const fn = totalPositives - tp;
    const tn = Math.round(totalNegatives * specificity);
    const fp = totalNegatives - tn;

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const accuracy = (tp + tn) / totalPatients;

    const costFn = fn * 5000;
    const costFp = fp * 200;
    const totalClinicalCost = costFn + costFp;

    return {
      tp,
      fn,
      fp,
      tn,
      recall,
      specificity,
      precision,
      f1,
      accuracy,
      totalClinicalCost,
      costFn,
      costFp
    };
  }, [threshold, totalPatients, totalPositives, totalNegatives]);

  return (
    <div className="rounded-xl border border-[#e4e4e1] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e4e1] pb-3.5">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#426f92]" />
            <h3 className="text-sm font-semibold text-[#242434] font-mono">
              Diagnostic Threshold Tuner & Confusion Matrix
            </h3>
          </div>
          <p className="text-xs text-[#6c6c7a] font-mono mt-0.5">
            Cohort: {totalPatients.toLocaleString()} | Prevalence: {(prevalence * 100).toFixed(1)}% ({totalPositives} Pos, {totalNegatives} Neg)
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#f8f8f6] border border-[#e4e4e1] px-2.5 py-1 rounded-md text-xs font-mono">
          <span className="text-[#6c6c7a] text-[11px]">Threshold:</span>
          <span className="font-semibold text-[#242434]">
            {threshold.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Threshold Slider */}
      <div className="mt-4 p-3.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1]">
        <div className="flex justify-between text-[11px] font-mono text-[#6c6c7a] mb-2">
          <span>0.05 (High Sensitivity)</span>
          <span className="text-[#242434] font-semibold">Decision Boundary: {threshold.toFixed(2)}</span>
          <span>0.95 (High Specificity)</span>
        </div>
        <input
          type="range"
          min="0.05"
          max="0.95"
          step="0.01"
          value={threshold}
          onChange={(e) => setThreshold(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-[#e4e4e1] rounded-lg appearance-none cursor-pointer accent-[#5546d9]"
        />
        <div className="flex justify-between text-[10px] font-mono text-[#6c6c7a] mt-1">
          <span>Screening triage</span>
          <span>Standard (0.50)</span>
          <span>Confirmed procedure</span>
        </div>
      </div>

      {/* 2x2 Matrix & Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-2 font-semibold">
            Confusion Matrix (Actual vs Predicted)
          </div>
          <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
            {/* TP */}
            <div className="p-3.5 rounded-lg bg-white border border-[#e4e4e1] shadow-2xs">
              <span className="text-[10px] uppercase text-[#6c6c7a] block font-semibold">True Positive (TP)</span>
              <span className="text-xl font-semibold text-[#242434] mt-1 block">
                {calculations.tp}
              </span>
              <span className="text-[10px] text-[#6c6c7a]">Sick identified</span>
            </div>

            {/* FN */}
            <div className="p-3.5 rounded-lg bg-white border border-[#e4e4e1] shadow-2xs">
              <span className="text-[10px] uppercase text-rose-700 block font-semibold">False Negative (FN)</span>
              <span className="text-xl font-semibold text-rose-600 mt-1 block">
                {calculations.fn}
              </span>
              <span className="text-[10px] text-rose-600">Missed cases</span>
            </div>

            {/* FP */}
            <div className="p-3.5 rounded-lg bg-white border border-[#e4e4e1] shadow-2xs">
              <span className="text-[10px] uppercase text-amber-700 block font-semibold">False Positive (FP)</span>
              <span className="text-xl font-semibold text-amber-700 mt-1 block">
                {calculations.fp}
              </span>
              <span className="text-[10px] text-[#6c6c7a]">False alarms</span>
            </div>

            {/* TN */}
            <div className="p-3.5 rounded-lg bg-white border border-[#e4e4e1] shadow-2xs">
              <span className="text-[10px] uppercase text-emerald-800 block font-semibold">True Negative (TN)</span>
              <span className="text-xl font-semibold text-emerald-700 mt-1 block">
                {calculations.tn}
              </span>
              <span className="text-[10px] text-[#6c6c7a]">Healthy cleared</span>
            </div>
          </div>
        </div>

        {/* Derived Performance Metrics */}
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#6c6c7a] mb-2 font-semibold">
            Derived Evaluation Metrics
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">Recall (Sens.)</span>
              <span className="text-sm font-semibold text-[#242434]">
                {(calculations.recall * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">Precision (PPV)</span>
              <span className="text-sm font-semibold text-[#242434]">
                {(calculations.precision * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">F1-Score</span>
              <span className="text-sm font-semibold text-[#242434]">
                {(calculations.f1 * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">Specificity</span>
              <span className="text-sm font-semibold text-[#242434]">
                {(calculations.specificity * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">Raw Accuracy</span>
              <span className="text-sm font-semibold text-[#242434]">
                {(calculations.accuracy * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e1]">
              <span className="text-[10px] text-[#6c6c7a] block">Miss Rate</span>
              <span className="text-sm font-semibold text-rose-600">
                {((1 - calculations.recall) * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Clinical Cost Impact */}
          <div className="mt-2.5 p-2.5 rounded-lg bg-[#f8f8f6] border border-[#e4e4e1] text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="text-[#6c6c7a] text-[11px]">Estimated Clinical Cost Burden:</span>
              <span className="text-[#242434] font-semibold text-xs">
                ${calculations.totalClinicalCost.toLocaleString()}
              </span>
            </div>
            <div className="text-[10px] text-[#6c6c7a] mt-1 flex justify-between">
              <span>FN ($5,000/case): ${calculations.costFn.toLocaleString()}</span>
              <span>FP ($200/scan): ${calculations.costFp.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
