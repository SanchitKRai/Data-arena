import React, { useState } from 'react';
import { Play, RotateCcw, Copy, Check, Terminal } from 'lucide-react';
import { executePythonCode, CodeExecutionResult } from '../services/codeRunner';
import { TestCase } from '../types';

interface CodeEditorProps {
  initialCode: string;
  starterCode?: string;
  testCases?: TestCase[];
  onCodeChange?: (code: string) => void;
  onExecuteResult?: (result: CodeExecutionResult) => void;
  readOnly?: boolean;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  initialCode,
  starterCode,
  testCases,
  onCodeChange,
  onExecuteResult,
  readOnly = false
}) => {
  const [code, setCode] = useState<string>(initialCode);
  const [copied, setCopied] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [execResult, setExecResult] = useState<CodeExecutionResult | null>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setExecResult(null);
    setCode(val);
    if (onCodeChange) onCodeChange(val);
  };

  const handleReset = () => {
    if (starterCode) {
      setCode(starterCode);
      if (onCodeChange) onCodeChange(starterCode);
      setExecResult(null);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRun = async () => {
    setIsRunning(true);
    try {
      const res = await executePythonCode(code, testCases);
      setExecResult(res);
      if (onExecuteResult) onExecuteResult(res);
    } catch (err: any) {
      const errRes: CodeExecutionResult = {
        success: false,
        output: '',
        error: err?.message || 'Execution error',
        executionTimeMs: 0
      };
      setExecResult(errRes);
      if (onExecuteResult) onExecuteResult(errRes);
    } finally {
      setIsRunning(false);
    }
  };

  const lineCount = code.split('\n').length;
  const lineNumbers = Array.from({ length: Math.max(lineCount, 6) }, (_, i) => i + 1);

  return (
    <div className="rounded-xl border border-[#e4e4e1] bg-white overflow-hidden font-mono text-xs shadow-sm">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#f8f8f6] border-b border-[#e4e4e1]">
        <div className="flex items-center space-x-2">
          <Terminal className="w-3.5 h-3.5 text-[#6c6c7a]" />
          <span className="text-[#242434] font-medium text-[11px]">Python Sandbox</span>
        </div>

        <div className="flex items-center space-x-1.5">
          {starterCode && (
            <button
              disabled={readOnly || isRunning} onClick={handleReset}
              title="Reset code"
              className="p-1 text-[#6c6c7a] hover:text-[#242434] hover:bg-[#e4e4e1]/60 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}

          <button
            onClick={handleCopy}
            title="Copy code"
            className="p-1 text-[#6c6c7a] hover:text-[#242434] hover:bg-[#e4e4e1]/60 rounded transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[#5546d9]" /> : <Copy className="w-3 h-3" />}
          </button>

          {!readOnly && (
            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex items-center space-x-1.5 px-3 py-1 rounded-md bg-[#5546d9] hover:bg-[#483bc2] text-white font-sans font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isRunning ? 'Running...' : 'Run Code'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editor Body with line numbers */}
      <div className="flex relative min-h-[150px] bg-[#18181f]">
        <div className="select-none py-2.5 px-2 text-right bg-[#14141a] border-r border-[#262633] text-[#555566] w-9 text-[11px] font-mono leading-5">
          {lineNumbers.map(n => (
            <div key={n}>{n}</div>
          ))}
        </div>

        <textarea aria-label="Python code" disabled={isRunning}
          value={code}
          onChange={handleTextChange}
          readOnly={readOnly}
          spellCheck={false}
          className="w-full flex-1 p-2.5 bg-transparent text-[#e2e2ec] focus:outline-none resize-none font-mono text-xs leading-5 selection:bg-[#343448]"
          style={{ minHeight: `${Math.max(lineCount * 20 + 20, 150)}px` }}
        />
      </div>

      {/* Execution Console Output Panel */}
      {execResult && (
        <div className="border-t border-[#e4e4e1] bg-[#f8f8f6] p-3 font-mono text-xs">
          <div className="flex items-center justify-between text-[#6c6c7a] pb-1.5 border-b border-[#e4e4e1] text-[10px]">
            <span>
              Console Output ({execResult.executionTimeMs}ms)
            </span>
            <span className={execResult.success ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
              {execResult.success ? '✓ Execution Success' : '✗ Execution Error'}
            </span>
          </div>

          {execResult.error ? (
            <pre className="text-rose-600 pt-2 whitespace-pre-wrap bg-white p-2.5 rounded border border-rose-200 mt-2 font-mono text-xs">
              {execResult.error}
            </pre>
          ) : (
            <pre className="text-[#242434] pt-2 whitespace-pre-wrap bg-white p-2.5 rounded border border-[#e4e4e1] mt-2 font-mono text-xs">
              {execResult.output}
            </pre>
          )}

          {/* Test Case Badges */}
          {execResult.testCaseResults && execResult.testCaseResults.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-[#e4e4e1] space-y-1">
              <span className="text-[10px] uppercase text-[#6c6c7a] block font-semibold">Test Assertions:</span>
              {execResult.testCaseResults.map((tc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#e4e4e1] text-[11px]"
                >
                  <span className={tc.passed ? 'text-emerald-700 font-medium' : 'text-rose-600 font-medium'}>
                    {tc.passed ? '✓' : '✗'} {tc.description}
                  </span>
                  <span className="text-[10px] text-[#6c6c7a] font-mono">
                    Expected: {tc.expected} | Got: {tc.actual}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
