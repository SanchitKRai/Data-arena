// Pyodide WebAssembly Runtime Types & Message Protocol

// BUG 5 Requirement: Explicit states for Runtime, Package, and Execution
export type RuntimeState = 'INITIALIZING' | 'READY' | 'FAILED';
export type PackageState = 'NOT_INSTALLED' | 'LOADING' | 'INSTALLED' | 'FAILED';
export type ExecutionState = 'IDLE' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

// Backwards-compatible runtime status alias
export type PyodideRuntimeStatus = 
  | 'uninitialized'
  | 'loading'
  | 'ready'
  | 'installing_packages'
  | 'running'
  | 'resetting'
  | 'error';

export interface PyodideRunResult {
  id: string;
  success: boolean;
  stdout: string;
  stderr: string;
  figures: string[]; // Base64 PNG data URLs
  executionTimeMs: number;
  error?: string;
  returnedValue?: string;
}

export interface PyodideVirtualFile {
  name: string;
  size: number;
  lastModified?: number;
  previewRows?: Record<string, any>[];
  columns?: string[];
  totalRows?: number;
}

export type SupportedPackage = 
  | 'numpy'
  | 'pandas'
  | 'matplotlib'
  | 'scipy'
  | 'scikit-learn';

export const SUPPORTED_PACKAGES: { id: SupportedPackage; name: string; description: string; preset: string }[] = [
  { id: 'numpy', name: 'NumPy', description: 'N-dimensional arrays & mathematical operations', preset: 'Numerical Computing' },
  { id: 'pandas', name: 'Pandas', description: 'Data structures, DataFrames & data analysis', preset: 'Data Analysis' },
  { id: 'matplotlib', name: 'Matplotlib', description: '2D plotting and data visualization', preset: 'Visualization' },
  { id: 'scipy', name: 'SciPy', description: 'Scientific algorithms, statistics & optimization', preset: 'Machine Learning' },
  { id: 'scikit-learn', name: 'Scikit-learn', description: 'Machine learning tools & predictive data analysis', preset: 'Machine Learning' },
];

// Messages from Main Thread to Web Worker
export type PyodideWorkerInMessage = 
  | { type: 'INIT'; indexURL?: string }
  | { type: 'RUN_CODE'; id: string; code: string; packagesToEnsure?: string[] }
  | { type: 'LOAD_PACKAGES'; packages: string[] }
  | { type: 'WRITE_FILE'; filename: string; content: string }
  | { type: 'DELETE_FILE'; filename: string }
  | { type: 'LIST_FILES' }
  | { type: 'RESET_KERNEL' };

// Messages from Web Worker to Main Thread
export type PyodideWorkerOutMessage = 
  | { type: 'READY'; pyodideVersion: string; pythonVersion: string }
  | { type: 'STATUS'; status: PyodideRuntimeStatus; message?: string }
  | { type: 'PACKAGE_STATUS'; package: string; state: PackageState; error?: string }
  | { type: 'STDOUT'; text: string; id?: string }
  | { type: 'STDERR'; text: string; id?: string }
  | { type: 'RUN_RESULT'; result: PyodideRunResult }
  | { type: 'PACKAGES_LOADED'; packages: string[] }
  | { type: 'FILE_WRITTEN'; filename: string; success: boolean; size: number }
  | { type: 'FILE_DELETED'; filename: string }
  | { type: 'FILES_LIST'; files: { name: string; size: number }[] }
  | { type: 'KERNEL_RESET'; success: boolean }
  | { type: 'ERROR'; error: string; id?: string };
