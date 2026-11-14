// Main-Thread Pyodide Service managing dedicated Web Worker lifecycle
import type { 
  PyodideWorkerInMessage, 
  PyodideWorkerOutMessage, 
  PyodideRuntimeStatus, 
  PyodideRunResult,
  PyodideVirtualFile,
  RuntimeState,
  PackageState,
  ExecutionState,
  SupportedPackage
} from '../types/pyodide';
import { BUILT_IN_DATASETS } from '../data/sampleDatasets';
import Papa from 'papaparse';

type StatusListener = (status: PyodideRuntimeStatus, message?: string) => void;
type RuntimeStateListener = (state: RuntimeState, message?: string) => void;
type ExecutionStateListener = (state: ExecutionState) => void;
type PackageStateListener = (states: Record<SupportedPackage, { state: PackageState; error?: string }>) => void;
type OutputListener = (type: 'stdout' | 'stderr', text: string) => void;
type ReadyListener = (pyodideVersion: string, pythonVersion: string) => void;

class PyodideService {
  private worker: Worker | null = null;
  
  // Explicit BUG 5 states
  private runtimeState: RuntimeState = 'INITIALIZING';
  private executionState: ExecutionState = 'IDLE';
  private packageStates: Record<SupportedPackage, { state: PackageState; error?: string }> = {
    'numpy': { state: 'NOT_INSTALLED' },
    'pandas': { state: 'NOT_INSTALLED' },
    'matplotlib': { state: 'NOT_INSTALLED' },
    'scipy': { state: 'NOT_INSTALLED' },
    'scikit-learn': { state: 'NOT_INSTALLED' }
  };

  private currentStatus: PyodideRuntimeStatus = 'uninitialized';
  private statusMessage: string = '';
  private pyodideVersion: string = '0.26.4';
  private pythonVersion: string = 'Python 3.12 (Pyodide)';

  private statusListeners = new Set<StatusListener>();
  private runtimeStateListeners = new Set<RuntimeStateListener>();
  private executionStateListeners = new Set<ExecutionStateListener>();
  private packageStateListeners = new Set<PackageStateListener>();
  private outputListeners = new Set<OutputListener>();
  private readyListeners = new Set<ReadyListener>();

  private activeRunResolve: ((result: PyodideRunResult) => void) | null = null;
  private activeRunReject: ((err: any) => void) | null = null;
  private activeRunId: string | null = null;

  // Cache virtual files in main thread memory to re-seed if worker is killed/restarted
  private virtualFilesCache = new Map<string, string>();
  private loadedPackagesCache = new Set<string>();

  constructor() {
    // Lazily initialized on first use
  }

  public getStatus(): PyodideRuntimeStatus {
    return this.currentStatus;
  }

  public getRuntimeState(): RuntimeState {
    return this.runtimeState;
  }

  public getExecutionState(): ExecutionState {
    return this.executionState;
  }

  public getPackageStates(): Record<SupportedPackage, { state: PackageState; error?: string }> {
    return { ...this.packageStates };
  }

  public getStatusMessage(): string {
    return this.statusMessage;
  }

  public getVersions() {
    return { pyodide: this.pyodideVersion, python: this.pythonVersion };
  }

  public getLoadedPackages(): string[] {
    return Array.from(this.loadedPackagesCache);
  }

  public getVirtualFilesList(): PyodideVirtualFile[] {
    const list: PyodideVirtualFile[] = [];
    for (const [name, content] of this.virtualFilesCache.entries()) {
      list.push({
        name,
        size: new TextEncoder().encode(content).length
      });
    }
    return list;
  }

  public subscribeStatus(cb: StatusListener): () => void {
    this.statusListeners.add(cb);
    cb(this.currentStatus, this.statusMessage);
    return () => this.statusListeners.delete(cb);
  }

  public subscribeRuntimeState(cb: RuntimeStateListener): () => void {
    this.runtimeStateListeners.add(cb);
    cb(this.runtimeState, this.statusMessage);
    return () => this.runtimeStateListeners.delete(cb);
  }

  public subscribeExecutionState(cb: ExecutionStateListener): () => void {
    this.executionStateListeners.add(cb);
    cb(this.executionState);
    return () => this.executionStateListeners.delete(cb);
  }

  public subscribePackageStates(cb: PackageStateListener): () => void {
    this.packageStateListeners.add(cb);
    cb({ ...this.packageStates });
    return () => this.packageStateListeners.delete(cb);
  }

  public subscribeOutput(cb: OutputListener): () => void {
    this.outputListeners.add(cb);
    return () => this.outputListeners.delete(cb);
  }

  public subscribeReady(cb: ReadyListener): () => void {
    this.readyListeners.add(cb);
    if (this.runtimeState === 'READY') {
      cb(this.pyodideVersion, this.pythonVersion);
    }
    return () => this.readyListeners.delete(cb);
  }

  private setStatus(status: PyodideRuntimeStatus, message?: string) {
    this.currentStatus = status;
    this.statusMessage = message || '';

    // Synchronize runtime state
    if (status === 'ready') {
      this.runtimeState = 'READY';
    } else if (status === 'error') {
      this.runtimeState = 'FAILED';
    } else if (status === 'loading') {
      this.runtimeState = 'INITIALIZING';
    }

    for (const listener of this.statusListeners) {
      try {
        listener(status, message);
      } catch (err) {
        console.error('Error in status listener', err);
      }
    }

    for (const listener of this.runtimeStateListeners) {
      try {
        listener(this.runtimeState, message);
      } catch (err) {
        console.error('Error in runtimeState listener', err);
      }
    }
  }

  private setExecutionState(state: ExecutionState) {
    this.executionState = state;
    for (const listener of this.executionStateListeners) {
      try {
        listener(state);
      } catch (err) {
        console.error('Error in executionState listener', err);
      }
    }
  }

  private setPackageState(pkg: string, state: PackageState, error?: string) {
    if (pkg in this.packageStates) {
      const p = pkg as SupportedPackage;
      this.packageStates[p] = { state, error };
      if (state === 'INSTALLED') {
        this.loadedPackagesCache.add(pkg);
      }
      for (const listener of this.packageStateListeners) {
        try {
          listener({ ...this.packageStates });
        } catch (err) {
          console.error('Error in packageState listener', err);
        }
      }
    }
  }

  public init(): Promise<void> {
    if (this.worker && this.runtimeState === 'READY') {
      return Promise.resolve();
    }

    if (this.worker && this.runtimeState === 'INITIALIZING') {
      return new Promise((resolve) => {
        const unsubscribe = this.subscribeRuntimeState((st) => {
          if (st === 'READY') {
            unsubscribe();
            resolve();
          }
        });
      });
    }

    return this.spawnWorker();
  }

  private spawnWorker(): Promise<void> {
    this.setStatus('loading', 'Spawning Web Worker and loading Pyodide WebAssembly...');

    return new Promise((resolve, reject) => {
      try {
        // Instantiate dedicated ES module Web Worker
        this.worker = new Worker(
          new URL('../workers/pyodideWorker.ts', import.meta.url),
          { type: 'module' }
        );

        this.worker.onmessage = (e: MessageEvent<PyodideWorkerOutMessage>) => {
          this.handleWorkerMessage(e.data);
        };

        this.worker.onerror = (err) => {
          console.error('Pyodide Worker Error:', err);
          this.setStatus('error', `Worker Error: ${err.message || 'Script error'}`);
          this.setExecutionState('FAILED');
          if (this.activeRunReject) {
            this.activeRunReject(new Error(err.message || 'Worker execution error'));
            this.activeRunReject = null;
            this.activeRunResolve = null;
            this.activeRunId = null;
          }
          reject(err);
        };

        // Post INIT command
        const initMsg: PyodideWorkerInMessage = { type: 'INIT' };
        this.worker.postMessage(initMsg);

        // One-time ready listener for initial spawn
        const unsubscribe = this.subscribeRuntimeState((st, msg) => {
          if (st === 'READY') {
            unsubscribe();
            this.seedInitialDatasets();
            resolve();
          } else if (st === 'FAILED') {
            unsubscribe();
            reject(new Error(msg || 'Pyodide initialization failed'));
          }
        });
      } catch (err: any) {
        console.error('Failed to spawn worker:', err);
        this.setStatus('error', err?.message || String(err));
        reject(err);
      }
    });
  }

  private seedInitialDatasets() {
    // Automatically seed built-in datasets from sampleDatasets.ts into virtual filesystem
    try {
      for (const ds of BUILT_IN_DATASETS) {
        const csvContent = Papa.unparse(ds.data);
        let safeName = 'dataset.csv';
        if (ds.id === 'healthcare-patients') safeName = 'patients.csv';
        else if (ds.id === 'ecommerce-transactions') safeName = 'ecommerce.csv';
        else if (ds.id === 'telco-churn') safeName = 'telco_churn.csv';

        this.writeFile(safeName, csvContent);
      }
    } catch (e) {
      console.warn('Could not seed initial datasets', e);
    }
  }

  private handleWorkerMessage(msg: PyodideWorkerOutMessage) {
    switch (msg.type) {
      case 'READY':
        this.pyodideVersion = msg.pyodideVersion;
        this.pythonVersion = msg.pythonVersion;
        this.setStatus('ready', 'Pyodide runtime initialized');
        for (const cb of this.readyListeners) {
          cb(this.pyodideVersion, this.pythonVersion);
        }
        break;

      case 'STATUS':
        this.setStatus(msg.status, msg.message);
        break;

      case 'PACKAGE_STATUS':
        this.setPackageState(msg.package, msg.state, msg.error);
        break;

      case 'STDOUT':
        for (const cb of this.outputListeners) {
          cb('stdout', msg.text);
        }
        break;

      case 'STDERR':
        for (const cb of this.outputListeners) {
          cb('stderr', msg.text);
        }
        break;

      case 'PACKAGES_LOADED':
        for (const p of msg.packages) {
          this.setPackageState(p, 'INSTALLED');
        }
        break;

      case 'RUN_RESULT':
        this.setExecutionState(msg.result.success ? 'COMPLETED' : 'FAILED');
        if (this.activeRunResolve && this.activeRunId === msg.result.id) {
          this.activeRunResolve(msg.result);
          this.activeRunResolve = null;
          this.activeRunReject = null;
          this.activeRunId = null;
        }
        break;

      case 'ERROR':
        this.setExecutionState('FAILED');
        if (this.activeRunReject && msg.id && this.activeRunId === msg.id) {
          this.activeRunReject(new Error(msg.error));
          this.activeRunResolve = null;
          this.activeRunReject = null;
          this.activeRunId = null;
        }
        break;
    }
  }

  public async runCode(code: string, packagesToEnsure: string[] = []): Promise<PyodideRunResult> {
    // BUG 5 Guard: Prevent multiple conflicting execution requests
    if (this.executionState === 'RUNNING') {
      throw new Error('A Python execution is already in progress. Please wait for it to complete or click Stop.');
    }

    if (!this.worker || this.runtimeState !== 'READY') {
      await this.init();
    }

    if (!this.worker) {
      throw new Error('Pyodide Worker not initialized.');
    }

    this.setExecutionState('RUNNING');

    const id = 'run_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    this.activeRunId = id;

    return new Promise<PyodideRunResult>((resolve, reject) => {
      this.activeRunResolve = resolve;
      this.activeRunReject = reject;

      const runMsg: PyodideWorkerInMessage = {
        type: 'RUN_CODE',
        id,
        code,
        packagesToEnsure
      };

      this.worker!.postMessage(runMsg);
    });
  }

  public stopExecution(): Promise<void> {
    this.setExecutionState('CANCELLED');
    this.setStatus('loading', 'Terminating execution and restarting Pyodide WebAssembly runtime...');

    // Terminate existing worker immediately to stop any runaway loops or deadlocks
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch (e) {
        console.warn('Error terminating worker', e);
      }
      this.worker = null;
    }

    if (this.activeRunResolve) {
      this.activeRunResolve({
        id: this.activeRunId || 'stopped',
        success: false,
        stdout: '',
        stderr: 'Execution stopped by user (Kernel terminated).',
        figures: [],
        executionTimeMs: 0,
        error: 'Execution cancelled'
      });
      this.activeRunResolve = null;
      this.activeRunReject = null;
      this.activeRunId = null;
    }

    // Spawn a fresh replacement worker and re-populate state
    return this.spawnWorker().then(() => {
      this.setExecutionState('IDLE');
      // Re-write all cached virtual files
      for (const [filename, content] of this.virtualFilesCache.entries()) {
        if (this.worker) {
          this.worker.postMessage({ type: 'WRITE_FILE', filename, content });
        }
      }
      // Re-load previously active packages
      if (this.loadedPackagesCache.size > 0 && this.worker) {
        this.worker.postMessage({ 
          type: 'LOAD_PACKAGES', 
          packages: Array.from(this.loadedPackagesCache) 
        });
      }
    });
  }

  public resetKernel(): void {
    if (this.worker && this.runtimeState === 'READY') {
      this.setExecutionState('IDLE');
      this.worker.postMessage({ type: 'RESET_KERNEL' });
    }
  }

  public loadPackages(packages: string[]): Promise<void> {
    for (const p of packages) {
      this.setPackageState(p, 'LOADING');
    }

    if (!this.worker || this.runtimeState !== 'READY') {
      return this.init().then(() => {
        this.worker?.postMessage({ type: 'LOAD_PACKAGES', packages });
      });
    }

    this.worker.postMessage({ type: 'LOAD_PACKAGES', packages });
    return Promise.resolve();
  }

  public writeFile(filename: string, content: string): void {
    this.virtualFilesCache.set(filename, content);

    if (this.worker && this.runtimeState === 'READY') {
      this.worker.postMessage({
        type: 'WRITE_FILE',
        filename,
        content
      });
    }
  }

  public deleteFile(filename: string): void {
    this.virtualFilesCache.delete(filename);
    if (this.worker && this.runtimeState === 'READY') {
      this.worker.postMessage({
        type: 'DELETE_FILE',
        filename
      });
    }
  }
}

// Export singleton instance
export const pyodideService = new PyodideService();
