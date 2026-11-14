import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Play, 
  Square, 
  RotateCcw, 
  Trash2, 
  Download, 
  Save, 
  Upload, 
  FileText, 
  Image as ImageIcon, 
  Terminal, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Sparkles,
  Database,
  ChevronDown
} from 'lucide-react';
import { pyodideService } from '../services/pyodideService';
import type { 
  PyodideRunResult, 
  PyodideVirtualFile, 
  SupportedPackage,
  RuntimeState,
  PackageState,
  ExecutionState 
} from '../types/pyodide';
import { SUPPORTED_PACKAGES } from '../types/pyodide';
import { TestCase } from '../types';
import Papa from 'papaparse';

interface PythonWorkspaceProps {
  initialCode?: string;
  starterCode?: string;
  challengeTitle?: string;
  challengeInstruction?: string;
  testCases?: TestCase[];
  datasetFilename?: string;
  onCodeChange?: (code: string) => void;
  onSubmitSolution?: (code: string, result: PyodideRunResult, allTestsPassed: boolean) => void;
  height?: string;
  compact?: boolean;
}

export const PythonWorkspace: React.FC<PythonWorkspaceProps> = ({
  initialCode = '# Write Python code here\nprint("Hello Data Skills Arena")\n',
  starterCode,
  challengeTitle,
  challengeInstruction,
  testCases,
  datasetFilename,
  onCodeChange,
  onSubmitSolution,
  height = '580px',
  compact = false
}) => {
  const [code, setCode] = useState<string>(() => {
    // In challenge mode or when starterCode is provided, always use challenge code
    if (starterCode || challengeTitle) {
      return starterCode || initialCode;
    }
    const saved = localStorage.getItem('data_arena_python_code');
    if (saved) return saved;
    return initialCode;
  });

  // Explicit BUG 5 states
  const [runtimeState, setRuntimeState] = useState<RuntimeState>(pyodideService.getRuntimeState());
  const [executionState, setExecutionState] = useState<ExecutionState>(pyodideService.getExecutionState());
  const [packageStates, setPackageStates] = useState<Record<SupportedPackage, { state: PackageState; error?: string }>>(pyodideService.getPackageStates());
  const [statusMessage, setStatusMessage] = useState<string>(pyodideService.getStatusMessage());

  const [terminalOutput, setTerminalOutput] = useState<{ type: 'stdout' | 'stderr' | 'system'; text: string }[]>([]);
  const [lastResult, setLastResult] = useState<PyodideRunResult | null>(null);
  const [activeTab, setActiveTab] = useState<'terminal' | 'plots' | 'datasets' | 'tests'>('terminal');
  const [virtualFiles, setVirtualFiles] = useState<PyodideVirtualFile[]>([]);
  const [selectedFilePreview, setSelectedFilePreview] = useState<PyodideVirtualFile | null>(null);
  const [testResults, setTestResults] = useState<{ description: string; expected: string; actual: string; passed: boolean }[]>([]);
  const [allPassed, setAllPassed] = useState<boolean | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'light'>('vs-dark');

  const editorRef = useRef<any>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamedOutputCountRef = useRef<number>(0);

  // Sync code whenever initialCode or starterCode changes (e.g. switching questions)
  useEffect(() => {
    const target = starterCode || initialCode;
    if (starterCode || challengeTitle) {
      setCode(target);
      if (editorRef.current) {
        editorRef.current.setValue(target);
      }
    }
  }, [initialCode, starterCode, challengeTitle]);

  // Subscribe to Pyodide service events
  useEffect(() => {
    const unsubRuntime = pyodideService.subscribeRuntimeState((state, message) => {
      setRuntimeState(state);
      setStatusMessage(message || '');
    });

    const unsubExecution = pyodideService.subscribeExecutionState((state) => {
      setExecutionState(state);
    });

    const unsubPackages = pyodideService.subscribePackageStates((states) => {
      setPackageStates(states);
    });

    const unsubOutput = pyodideService.subscribeOutput((type, text) => {
      streamedOutputCountRef.current++;
      setTerminalOutput(prev => {
        if (prev.length === 0) return [{ type, text }];
        const last = prev[prev.length - 1];
        if (last.type === type) {
          // Coalesce rapid consecutive chunks of the same type
          const updated = [...prev];
          updated[updated.length - 1] = { type, text: last.text + text };
          if (updated.length > 500) {
            return updated.slice(updated.length - 500);
          }
          return updated;
        }
        const next = [...prev, { type, text }];
        if (next.length > 500) {
          return next.slice(next.length - 500);
        }
        return next;
      });
    });

    // Auto-initialize Pyodide runtime in worker
    pyodideService.init().catch(err => {
      console.error('Failed to initialize Pyodide in workspace', err);
    });

    refreshVirtualFiles();

    return () => {
      unsubRuntime();
      unsubExecution();
      unsubPackages();
      unsubOutput();
    };
  }, []);

  // Auto-scroll terminal on new output (immediate behavior for high responsiveness)
  useEffect(() => {
    if (activeTab === 'terminal') {
      terminalEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [terminalOutput, activeTab]);

  const refreshVirtualFiles = () => {
    const files = pyodideService.getVirtualFilesList();
    setVirtualFiles(files);
    if (files.length > 0 && !selectedFilePreview) {
      loadCsvPreview(files[0].name);
    }
  };

  const loadCsvPreview = (filename: string) => {
    const files = pyodideService.getVirtualFilesList();
    const target = files.find(f => f.name === filename);
    if (!target) return;

    // Read cached content and parse headers/sample rows
    const content = (pyodideService as any).virtualFilesCache?.get(filename);
    if (content) {
      Papa.parse(content, {
        header: true,
        dynamicTyping: true,
        preview: 5,
        complete: (results) => {
          setSelectedFilePreview({
            name: target.name,
            size: target.size,
            columns: results.meta.fields || [],
            previewRows: results.data as Record<string, any>[],
            totalRows: content.split('\n').filter((l: string) => l.trim()).length - 1
          });
        }
      });
    }
  };

  const handleEditorChange = (value?: string) => {
    const updated = value || '';
    setCode(updated);
    if (onCodeChange) onCodeChange(updated);
    if (!challengeTitle) {
      localStorage.setItem('data_arena_python_code', updated);
    }
  };

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;

    // Register Ctrl+Enter / Cmd+Enter to execute code
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      handleRunCode();
    });
  };

  const handleRunCode = async () => {
    if (executionState === 'RUNNING') return;

    setActiveTab('terminal');
    streamedOutputCountRef.current = 0;
    
    // Add execution start system entry
    setTerminalOutput(prev => [
      ...prev,
      { type: 'system', text: `>>> Running Python script (${new Date().toLocaleTimeString()})...` }
    ]);

    try {
      const result = await pyodideService.runCode(code);
      setLastResult(result);

      // BUG 1 FIX: Ensure all stdout and stderr are displayed in console
      // If streaming didn't output it (or if there are buffered leftovers), append now
      if (streamedOutputCountRef.current === 0) {
        if (result.stdout && result.stdout.length > 0) {
          setTerminalOutput(prev => [
            ...prev,
            { type: 'stdout', text: result.stdout }
          ]);
        }
        if (result.stderr && result.stderr.length > 0) {
          setTerminalOutput(prev => [
            ...prev,
            { type: 'stderr', text: result.stderr }
          ]);
        }
      }

      // If plots were generated, switch to the plots tab automatically
      if (result.figures && result.figures.length > 0) {
        setActiveTab('plots');
      }

      // If test cases are provided, evaluate them
      if (testCases && testCases.length > 0) {
        await evaluateTestCases(testCases);
      }
    } catch (err: any) {
      setTerminalOutput(prev => [
        ...prev,
        { type: 'stderr', text: `Execution failed: ${err?.message || String(err)}` }
      ]);
    }
  };

  const evaluateTestCases = async (cases: TestCase[]) => {
    const evaluations: { description: string; expected: string; actual: string; passed: boolean }[] = [];
    let passedCount = 0;

    for (const tc of cases) {
      const testSnippet = `
try:
    __tc_res = repr(${tc.input})
except Exception as e:
    __tc_res = f"Exception: {e}"
print(f"__TC_EVAL__:{__tc_res}")
`;
      const testRes = await pyodideService.runCode(testSnippet);
      const match = testRes.stdout.match(/__TC_EVAL__:(.*)/);
      const actualVal = match ? match[1].trim() : testRes.error || 'No output';

      const cleanExpected = (tc.expectedOutput || (tc as any).expected || '').trim();
      const passed = actualVal.toLowerCase() === cleanExpected.toLowerCase() ||
                     actualVal.replace(/['"]/g, '') === cleanExpected.replace(/['"]/g, '');

      if (passed) passedCount++;
      evaluations.push({
        description: tc.description,
        expected: cleanExpected,
        actual: actualVal,
        passed
      });
    }

    setTestResults(evaluations);
    const allOk = passedCount === cases.length;
    setAllPassed(allOk);
    setActiveTab('tests');
  };

  const handleStopExecution = async () => {
    setTerminalOutput(prev => [
      ...prev,
      { type: 'system', text: '>>> Stop signal received. Terminating Web Worker and restarting Python kernel...' }
    ]);
    await pyodideService.stopExecution();
    setTerminalOutput(prev => [
      ...prev,
      { type: 'system', text: '>>> Python kernel restarted and ready.' }
    ]);
  };

  const handleResetKernel = () => {
    pyodideService.resetKernel();
    setTerminalOutput([
      { type: 'system', text: '>>> Python session globals reset. Namespace cleared.' }
    ]);
    setLastResult(null);
  };

  const handleClearTerminal = () => {
    setTerminalOutput([]);
    setLastResult(null);
  };

  const handleSaveCode = () => {
    localStorage.setItem('data_arena_python_code', code);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleDownloadCode = () => {
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = challengeTitle ? `${challengeTitle.toLowerCase().replace(/\s+/g, '_')}.py` : 'arena_script.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 15MB for in-browser WebAssembly safety
    if (file.size > 15 * 1024 * 1024) {
      alert('File exceeds 15MB limit for in-browser Pyodide execution.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        pyodideService.writeFile(file.name, content);
        refreshVirtualFiles();
        loadCsvPreview(file.name);
        setActiveTab('datasets');
        setTerminalOutput(prev => [
          ...prev,
          { type: 'system', text: `>>> Uploaded ${file.name} (${(file.size / 1024).toFixed(1)} KB) to virtual filesystem.` }
        ]);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadPackagePreset = async (pkg: SupportedPackage) => {
    await pyodideService.loadPackages([pkg]);
  };

  const handleInsertDatasetCode = (filename: string) => {
    const snippet = `\nimport pandas as pd\n\n# Read ${filename} from virtual filesystem\ndf = pd.read_csv("${filename}")\nprint(df.head())\n`;
    const newCode = code + snippet;
    setCode(newCode);
    if (onCodeChange) onCodeChange(newCode);
    setActiveTab('terminal');
  };

  const starterExamples = [
    {
      title: 'Hello & Loops',
      code: `# Basic Python: Print and loop\nprint("Hello Data Skills Arena")\n\nnumbers = [10, 20, 30, 40]\nfor x in numbers:\n    print(x * 2)\n`
    },
    {
      title: 'NumPy Vectorization',
      code: `import numpy as np\n\n# Numerical computing with NumPy\narr = np.array([10, 20, 30, 40, 50])\nprint(f"Array: {arr}")\nprint(f"Mean: {np.mean(arr):.1f}")\nprint(f"Std Dev: {np.std(arr):.2f}")\nprint(f"Vectorized squared: {arr ** 2}")\n`
    },
    {
      title: 'Pandas & CSV Analysis',
      code: `import pandas as pd\n\n# Load pre-seeded patients.csv from virtual filesystem\ndf = pd.read_csv("patients.csv")\nprint("Shape:", df.shape)\nprint("\\nFirst 5 Patients:")\nprint(df[["patient_id", "name", "age", "blood_group", "glucose_level"]].head())\nprint("\\nAverage Glucose by Blood Group:")\nprint(df.groupby("blood_group")["glucose_level"].mean().round(1))\n`
    },
    {
      title: 'Matplotlib Chart',
      code: `import matplotlib.pyplot as plt\nimport numpy as np\n\n# Matplotlib visualization rendered in WebAssembly\nx = np.linspace(0, 10, 100)\ny1 = np.sin(x)\ny2 = np.cos(x)\n\nplt.figure(figsize=(7, 3.5))\nplt.plot(x, y1, label='sin(x)', color='#5546d9', lw=2)\nplt.plot(x, y2, label='cos(x)', color='#327567', lw=2, linestyle='--')\nplt.title('Trigonometric Waves')\nplt.xlabel('Angle (rad)')\nplt.ylabel('Amplitude')\nplt.grid(True, alpha=0.3)\nplt.legend()\nplt.show()\n`
    },
    {
      title: 'SciPy & Scikit-Learn',
      code: `import numpy as np\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.metrics import accuracy_score, classification_report\n\n# Scikit-learn Machine Learning in Browser\nnp.random.seed(42)\nX = np.random.randn(200, 3)\ny = (X[:, 0] + X[:, 1] * 0.5 > 0).astype(int)\n\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25)\nclf = LogisticRegression()\nclf.fit(X_train, y_train)\n\npreds = clf.predict(X_test)\nprint(f"Model Accuracy: {accuracy_score(y_test, preds):.2%}")\nprint("\\nClassification Report:")\nprint(classification_report(y_test, preds))\n`
    },
    {
      title: 'Error Diagnostic',
      code: `# Demonstrates Python ZeroDivisionError traceback handling\ndef divide_values(a, b):\n    return a / b\n\nprint("Attempting division by zero:")\ndivide_values(10, 0)\n`
    }
  ];

  return (
    <div className="rounded-xl border border-[#e4e4e1] bg-white overflow-hidden shadow-sm flex flex-col font-sans">
      {/* Top Workspace Header & Challenge Banner (if challenge mode) */}
      {challengeTitle && (
        <div className="p-4 bg-[#f8f8f6] border-b border-[#e4e4e1]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#5546d9] font-semibold">
              Live Python Coding Challenge
            </span>
            {datasetFilename && (
              <span className="text-[11px] font-mono text-[#327567] bg-[#eaf3ef] px-2 py-0.5 rounded border border-[#c7e3d8]">
                Dataset: {datasetFilename}
              </span>
            )}
          </div>
          <h3 className="text-sm font-semibold text-[#242434] mb-1">{challengeTitle}</h3>
          {challengeInstruction && (
            <p className="text-xs text-[#6c6c7a] leading-relaxed whitespace-pre-line">{challengeInstruction}</p>
          )}
        </div>
      )}

      {/* Main Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-white border-b border-[#e4e4e1]">
        {/* Left Actions: Run, Stop, Reset, Clear */}
        <div className="flex items-center space-x-2">
          {executionState === 'RUNNING' ? (
            <button
              onClick={handleStopExecution}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs shadow-sm transition-colors cursor-pointer"
              title="Stop execution and restart Web Worker"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              onClick={handleRunCode}
              disabled={runtimeState === 'INITIALIZING'}
              className="flex items-center space-x-1.5 px-4 py-1.5 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              title="Execute Python code (Ctrl + Enter)"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Code</span>
              <span className="text-[10px] opacity-75 font-mono hidden sm:inline">(Ctrl+↵)</span>
            </button>
          )}

          <button
            onClick={handleResetKernel}
            disabled={executionState === 'RUNNING'}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            title="Reset Python variable scope"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Kernel</span>
          </button>

          <button
            onClick={handleClearTerminal}
            className="p-1.5 rounded-lg border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] transition-colors cursor-pointer"
            title="Clear output console"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Load Examples Dropdown (only show when not in fixed challenge mode) */}
          {!challengeTitle && (
            <div className="relative group">
              <button
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] text-xs font-medium transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#5546d9]" />
                <span className="hidden md:inline">Examples</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>
              <div className="absolute left-0 mt-1 w-52 bg-white border border-[#e4e4e1] rounded-xl shadow-lg py-1 z-30 hidden group-hover:block animate-fadeIn">
                <span className="block px-3 py-1 text-[10px] font-mono uppercase text-[#6c6c7a] tracking-wider font-semibold">
                  Starter Scripts
                </span>
                {starterExamples.map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setCode(ex.code);
                      if (onCodeChange) onCodeChange(ex.code);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-[#242434] hover:bg-[#eeecfb] hover:text-[#5546d9] transition-colors cursor-pointer"
                  >
                    {ex.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Actions: Explicit BUG 5 State Badges & Save/Download */}
        <div className="flex items-center space-x-2">
          {/* Runtime State Pill */}
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-[#f8f8f6] border border-[#e4e4e1] text-[11px] font-mono">
            <span className={`w-2 h-2 rounded-full ${
              runtimeState === 'READY'
                ? 'bg-emerald-500'
                : runtimeState === 'INITIALIZING'
                ? 'bg-indigo-500 animate-pulse'
                : 'bg-rose-500'
            }`} />
            <span className="text-[#242434] font-medium">
              {runtimeState === 'READY' ? 'Runtime Ready' :
               runtimeState === 'INITIALIZING' ? 'Initializing...' : 'Runtime Error'}
            </span>
          </div>

          {/* Execution State Pill */}
          {executionState !== 'IDLE' && (
            <div className={`flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
              executionState === 'RUNNING' ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse' :
              executionState === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
              executionState === 'FAILED' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
              'bg-slate-100 text-slate-700 border border-slate-300'
            }`}>
              <span>{executionState}</span>
            </div>
          )}

          <button
            onClick={handleSaveCode}
            className="p-1.5 rounded-lg border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] transition-colors cursor-pointer"
            title="Save code locally"
          >
            {isSaved ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Save className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleDownloadCode}
            className="p-1.5 rounded-lg border border-[#e4e4e1] bg-white hover:bg-[#f8f8f6] text-[#6c6c7a] hover:text-[#242434] transition-colors cursor-pointer"
            title="Download .py file"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Theme toggle */}
          <button
            onClick={() => setEditorTheme(t => t === 'vs-dark' ? 'light' : 'vs-dark')}
            className="px-2 py-1 rounded border border-[#e4e4e1] text-[10px] font-mono text-[#6c6c7a] hover:text-[#242434] cursor-pointer"
            title="Toggle Editor Color Theme"
          >
            {editorTheme === 'vs-dark' ? 'Dark IDE' : 'Light IDE'}
          </button>
        </div>
      </div>

      {/* Package Presets Sub-toolbar with BUG 5 explicit Package States */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 bg-[#f8f8f6] border-b border-[#e4e4e1] text-[11px] font-mono">
        <div className="flex items-center space-x-1.5 overflow-x-auto">
          <span className="text-[#6c6c7a] mr-1">Packages:</span>
          {SUPPORTED_PACKAGES.map(pkg => {
            const pInfo = packageStates[pkg.id] || { state: 'NOT_INSTALLED' };
            const isInstalled = pInfo.state === 'INSTALLED';
            const isLoading = pInfo.state === 'LOADING';
            const isFailed = pInfo.state === 'FAILED';

            return (
              <button
                key={pkg.id}
                onClick={() => !isInstalled && handleLoadPackagePreset(pkg.id)}
                disabled={isLoading || isInstalled}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer border ${
                  isInstalled
                    ? 'bg-[#eaf3ef] text-[#327567] border-[#c7e3d8]'
                    : isLoading
                    ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                    : isFailed
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-white text-[#6c6c7a] border-[#e4e4e1] hover:border-[#5546d9] hover:text-[#5546d9]'
                }`}
                title={isFailed ? `Failed: ${pInfo.error}` : `${pkg.name} — ${pkg.description}`}
              >
                {isInstalled ? '✓ ' : isLoading ? '↻ ' : isFailed ? '✗ ' : '+ '}{pkg.name}
              </button>
            );
          })}
        </div>

        {/* CSV Upload Shortcut */}
        <label className="flex items-center space-x-1 text-[#5546d9] hover:underline cursor-pointer">
          <Upload className="w-3 h-3" />
          <span>Upload CSV to Python</span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Workspace Body: Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#e4e4e1]" style={{ minHeight: height }}>
        {/* Left Pane: Monaco Code Editor */}
        <div className="flex flex-col h-full bg-[#18181f]">
          <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#14141a] text-[#858598] font-mono text-[11px] border-b border-[#262633]">
            <span className="flex items-center space-x-1.5">
              <FileText className="w-3.5 h-3.5 text-[#5546d9]" />
              <span className="text-zinc-200">main.py</span>
            </span>
            <span className="text-[10px]">Python 3.12 (Monaco)</span>
          </div>

          <div className="flex-1 w-full relative">
            <Editor
              height="100%"
              defaultLanguage="python"
              language="python"
              value={code}
              theme={editorTheme}
              onChange={handleEditorChange}
              onMount={handleEditorDidMount}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, 'Courier New', monospace",
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                insertSpaces: true,
                wordWrap: 'on',
                lineDecorationsWidth: 8,
                lineNumbersMinChars: 3,
                padding: { top: 10, bottom: 10 }
              }}
            />
          </div>
        </div>

        {/* Right Pane: Multi-Tab Output & Diagnostics */}
        <div className="flex flex-col h-full bg-white">
          {/* Tab Navigation */}
          <div className="flex items-center justify-between border-b border-[#e4e4e1] bg-[#f8f8f6] px-2 pt-1 font-mono text-xs">
            <div className="flex space-x-1">
              <button
                onClick={() => setActiveTab('terminal')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 border-b-2 text-[12px] font-medium transition-colors cursor-pointer ${
                  activeTab === 'terminal'
                    ? 'border-[#5546d9] text-[#5546d9] bg-white'
                    : 'border-transparent text-[#6c6c7a] hover:text-[#242434]'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Console</span>
              </button>

              <button
                onClick={() => setActiveTab('plots')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 border-b-2 text-[12px] font-medium transition-colors cursor-pointer relative ${
                  activeTab === 'plots'
                    ? 'border-[#5546d9] text-[#5546d9] bg-white'
                    : 'border-transparent text-[#6c6c7a] hover:text-[#242434]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Plots</span>
                {lastResult?.figures && lastResult.figures.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#5546d9] text-white text-[9px] font-bold flex items-center justify-center">
                    {lastResult.figures.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('datasets')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 border-b-2 text-[12px] font-medium transition-colors cursor-pointer ${
                  activeTab === 'datasets'
                    ? 'border-[#5546d9] text-[#5546d9] bg-white'
                    : 'border-transparent text-[#6c6c7a] hover:text-[#242434]'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Files ({virtualFiles.length})</span>
              </button>

              {testCases && testCases.length > 0 && (
                <button
                  onClick={() => setActiveTab('tests')}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 border-b-2 text-[12px] font-medium transition-colors cursor-pointer ${
                    activeTab === 'tests'
                      ? 'border-[#5546d9] text-[#5546d9] bg-white'
                      : 'border-transparent text-[#6c6c7a] hover:text-[#242434]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tests ({testCases.length})</span>
                  {allPassed !== null && (
                    <span className={`w-2 h-2 rounded-full ${allPassed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  )}
                </button>
              )}
            </div>

            {/* Execution timing metadata */}
            {lastResult && (
              <div className="flex items-center space-x-2 text-[10px] text-[#6c6c7a] pr-2">
                <Clock className="w-3 h-3" />
                <span>{lastResult.executionTimeMs}ms</span>
                <span className={`px-1.5 py-0.2 rounded font-semibold ${
                  lastResult.success ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
                }`}>
                  {lastResult.success ? 'Success' : 'Error'}
                </span>
              </div>
            )}
          </div>

          {/* Tab Content Panels */}
          <div className="flex-1 p-3 overflow-y-auto font-mono text-xs max-h-[500px]">
            {/* TERMINAL TAB */}
            {activeTab === 'terminal' && (
              <div className="space-y-1 text-xs">
                {terminalOutput.length === 0 ? (
                  <div className="py-12 text-center text-[#92929e]">
                    <Terminal className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#5546d9]" />
                    <p className="font-medium text-[#242434]">Interactive Python Terminal</p>
                    <p className="text-[11px] text-[#6c6c7a] mt-0.5">Click "Run Code" or press Ctrl+Enter to execute.</p>
                  </div>
                ) : (
                  terminalOutput.map((item, idx) => (
                    <div key={idx} className="leading-relaxed whitespace-pre-wrap font-mono">
                      {item.type === 'system' ? (
                        <span className="text-[#5546d9] font-medium block">{item.text}</span>
                      ) : item.type === 'stderr' ? (
                        <span className="text-rose-600 block bg-rose-50 p-2 rounded border border-rose-200 mt-1 whitespace-pre-wrap">
                          {item.text}
                        </span>
                      ) : (
                        <span className="text-[#242434] block whitespace-pre-wrap">{item.text}</span>
                      )}
                    </div>
                  ))
                )}
                <div ref={terminalEndRef} />
              </div>
            )}

            {/* PLOTS TAB */}
            {activeTab === 'plots' && (
              <div>
                {lastResult?.figures && lastResult.figures.length > 0 ? (
                  <div className="space-y-4">
                    {lastResult.figures.map((figData, idx) => (
                      <div key={idx} className="p-3 bg-[#f8f8f6] rounded-xl border border-[#e4e4e1] shadow-2xs">
                        <div className="flex items-center justify-between text-[11px] text-[#6c6c7a] mb-2 font-mono">
                          <span>Figure {idx + 1} (Matplotlib PNG)</span>
                          <a
                            href={figData}
                            download={`figure_${idx + 1}.png`}
                            className="text-[#5546d9] hover:underline flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            Download
                          </a>
                        </div>
                        <img
                          src={figData}
                          alt={`Matplotlib plot ${idx + 1}`}
                          className="w-full h-auto rounded-lg border border-[#e4e4e1] bg-white"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-[#92929e]">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#5546d9]" />
                    <p className="font-medium text-[#242434]">No Plots Generated Yet</p>
                    <p className="text-[11px] text-[#6c6c7a] mt-0.5">
                      Use <code className="text-[#5546d9]">import matplotlib.pyplot as plt</code> to generate charts.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* DATASETS / VIRTUAL FILES TAB */}
            {activeTab === 'datasets' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] uppercase font-semibold text-[#6c6c7a]">
                      Virtual Filesystem ({virtualFiles.length} files)
                    </span>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs text-[#5546d9] hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload CSV</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {virtualFiles.map((f) => (
                      <div
                        key={f.name}
                        onClick={() => loadCsvPreview(f.name)}
                        className={`p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between ${
                          selectedFilePreview?.name === f.name
                            ? 'bg-[#eeecfb] border-[#5546d9]'
                            : 'bg-white border-[#e4e4e1] hover:bg-[#f8f8f6]'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-xs text-[#242434] block truncate">
                            {f.name}
                          </span>
                          <span className="text-[10px] text-[#6c6c7a]">
                            {(f.size / 1024).toFixed(1)} KB
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInsertDatasetCode(f.name);
                          }}
                          className="px-2 py-0.5 rounded text-[10px] bg-white border border-[#e4e4e1] text-[#5546d9] font-medium hover:bg-[#5546d9] hover:text-white transition-colors cursor-pointer"
                          title="Insert pd.read_csv code into editor"
                        >
                          Use in Python →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CSV Table Preview */}
                {selectedFilePreview && (
                  <div className="p-3 bg-[#f8f8f6] rounded-xl border border-[#e4e4e1]">
                    <div className="flex items-center justify-between mb-2 text-xs">
                      <div>
                        <span className="font-semibold text-[#242434]">{selectedFilePreview.name}</span>
                        <span className="text-[#6c6c7a] ml-2 text-[11px]">
                          ({selectedFilePreview.totalRows} rows, {selectedFilePreview.columns?.length} columns)
                        </span>
                      </div>
                      <button
                        onClick={() => handleInsertDatasetCode(selectedFilePreview.name)}
                        className="text-xs text-[#5546d9] font-medium hover:underline flex items-center space-x-1"
                      >
                        <span>Insert pd.read_csv("{selectedFilePreview.name}")</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto max-h-48 border border-[#e4e4e1] rounded-lg bg-white">
                      <table className="w-full text-left text-[11px] border-collapse font-mono">
                        <thead>
                          <tr className="bg-[#f8f8f6] border-b border-[#e4e4e1] text-[#6c6c7a]">
                            {selectedFilePreview.columns?.map(c => (
                              <th key={c} className="py-1 px-2.5 font-semibold text-[#242434]">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e1]">
                          {selectedFilePreview.previewRows?.map((row, idx) => (
                            <tr key={idx} className="hover:bg-[#fafaf8]">
                              {selectedFilePreview.columns?.map(c => (
                                <td key={c} className="py-1 px-2.5 text-[#242434] whitespace-nowrap">
                                  {String(row[c] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TEST CASES TAB */}
            {testCases && testCases.length > 0 && activeTab === 'tests' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-mono uppercase text-[#6c6c7a] font-semibold">
                    Test Assertions ({testCases.length} tests)
                  </span>
                  {allPassed !== null && (
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                      allPassed ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : 'text-rose-700 bg-rose-50 border border-rose-200'
                    }`}>
                      {allPassed ? '✓ All Tests Passed' : '✗ Tests Incomplete'}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {testCases.map((tc, idx) => {
                    const evalRes = testResults[idx];
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg border text-xs font-mono ${
                          evalRes ? (
                            evalRes.passed 
                              ? 'bg-emerald-50/50 border-emerald-300' 
                              : 'bg-rose-50/50 border-rose-300'
                          ) : 'bg-[#f8f8f6] border-[#e4e4e1]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-[#242434]">
                            {evalRes ? (evalRes.passed ? '✓ ' : '✗ ') : '• '} {tc.description}
                          </span>
                          <span className="text-[10px] text-[#6c6c7a]">
                            Input: <code className="text-[#5546d9]">{tc.input}</code>
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 text-[#6c6c7a]">
                          <div>Expected: <code className="text-[#242434]">{tc.expectedOutput || (tc as any).expected}</code></div>
                          <div>Actual: <code className={evalRes?.passed ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                            {evalRes ? evalRes.actual : 'Not evaluated yet'}
                          </code></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Challenge Submission Button */}
                {onSubmitSolution && (
                  <div className="mt-4 pt-3 border-t border-[#e4e4e1] flex justify-end">
                    <button
                      onClick={() => {
                        if (lastResult) {
                          onSubmitSolution(code, lastResult, Boolean(allPassed));
                        } else {
                          handleRunCode().then(() => {
                            if (lastResult) onSubmitSolution(code, lastResult, Boolean(allPassed));
                          });
                        }
                      }}
                      className="px-5 py-2 rounded-lg bg-[#5546d9] hover:bg-[#483bc2] text-white font-medium text-xs shadow-sm transition-colors cursor-pointer"
                    >
                      Submit Solution for Assessment
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
