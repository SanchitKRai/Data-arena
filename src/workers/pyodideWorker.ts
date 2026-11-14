// Dedicated ES Module Web Worker for Pyodide (v0.26.4)
import type { 
  PyodideWorkerInMessage, 
  PyodideWorkerOutMessage, 
  PyodideRunResult,
  PackageState 
} from '../types/pyodide';

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

let pyodide: any = null;
const loadedPackages = new Set<string>();
const knownVirtualFiles = new Map<string, number>();

// Helper to post typed messages back to the main thread
function postTypedMessage(msg: PyodideWorkerOutMessage) {
  self.postMessage(msg);
}

// Map of common import names to Pyodide package wheel names
const IMPORT_TO_PACKAGE: Record<string, string> = {
  numpy: 'numpy',
  np: 'numpy',
  pandas: 'pandas',
  pd: 'pandas',
  matplotlib: 'matplotlib',
  plt: 'matplotlib',
  scipy: 'scipy',
  sklearn: 'scikit-learn',
  'scikit-learn': 'scikit-learn'
};

// Inspect code for import statements to eagerly load required packages
function detectPackagesFromCode(code: string): string[] {
  const needed = new Set<string>();
  const lines = code.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) continue;

    const importMatch = trimmed.match(/^(?:from|import)\s+([a-zA-Z0-9_]+)/);
    if (importMatch && importMatch[1]) {
      const mod = importMatch[1].toLowerCase();
      if (IMPORT_TO_PACKAGE[mod]) {
        needed.add(IMPORT_TO_PACKAGE[mod]);
      }
    }
  }

  return Array.from(needed);
}

async function ensurePackages(packages: string[]): Promise<void> {
  if (!pyodide) return;

  const toLoad = packages.filter(p => !loadedPackages.has(p));
  if (toLoad.length === 0) return;

  postTypedMessage({
    type: 'STATUS',
    status: 'installing_packages',
    message: `Installing packages: ${toLoad.join(', ')}...`
  });

  for (const pkg of toLoad) {
    postTypedMessage({
      type: 'PACKAGE_STATUS',
      package: pkg,
      state: 'LOADING'
    });

    try {
      await pyodide.loadPackage(pkg);
      loadedPackages.add(pkg);

      postTypedMessage({
        type: 'PACKAGE_STATUS',
        package: pkg,
        state: 'INSTALLED'
      });

      // If matplotlib was loaded, configure the non-interactive Agg backend
      if (pkg === 'matplotlib') {
        pyodide.runPython(`
import sys
try:
    import matplotlib
    matplotlib.use('Agg')
except Exception:
    pass
`);
      }
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      postTypedMessage({
        type: 'PACKAGE_STATUS',
        package: pkg,
        state: 'FAILED',
        error: errMsg
      });
      postTypedMessage({
        type: 'ERROR',
        error: `Failed loading package ${pkg}: ${errMsg}`
      });
      throw err;
    }
  }

  postTypedMessage({
    type: 'PACKAGES_LOADED',
    packages: Array.from(loadedPackages)
  });
}

// Global buffer for current run
let currentRunStdoutBuffer = '';
let currentRunStderrBuffer = '';

async function initPyodide() {
  if (pyodide) {
    postTypedMessage({
      type: 'READY',
      pyodideVersion: pyodide.version || '0.26.4',
      pythonVersion: 'Python 3.12 (Pyodide Wasm)'
    });
    return;
  }

  try {
    postTypedMessage({
      type: 'STATUS',
      status: 'loading',
      message: 'Loading Pyodide v0.26.4 WebAssembly runtime...'
    });

    const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`);

    pyodide = await loadPyodide({
      indexURL: PYODIDE_INDEX_URL
    });

    const MAX_RUN_BUFFER_SIZE = 500000; // 500 KB character ceiling per execution

    // Provide JavaScript streaming callbacks to Python globals
    pyodide.globals.set('__arena_js_write_stdout', (text: string) => {
      if (currentRunStdoutBuffer.length < MAX_RUN_BUFFER_SIZE) {
        currentRunStdoutBuffer += text;
        if (currentRunStdoutBuffer.length >= MAX_RUN_BUFFER_SIZE) {
          const truncMsg = '\n[... Terminal output truncated after 500,000 characters to preserve browser memory ...]';
          currentRunStdoutBuffer += truncMsg;
          postTypedMessage({ type: 'STDOUT', text: truncMsg });
          return;
        }
        postTypedMessage({ type: 'STDOUT', text });
      }
    });

    pyodide.globals.set('__arena_js_write_stderr', (text: string) => {
      if (currentRunStderrBuffer.length < MAX_RUN_BUFFER_SIZE) {
        currentRunStderrBuffer += text;
        postTypedMessage({ type: 'STDERR', text });
      }
    });

    // Setup helper python routines for capturing stdout, stderr, and matplotlib plots
    pyodide.runPython(`
import sys, io

class __ArenaStreamingStdout(io.TextIOBase):
    def __init__(self, callback):
        self.callback = callback
    def write(self, s):
        if s:
            try:
                self.callback(str(s))
            except Exception:
                pass
        return len(s) if s else 0
    def flush(self):
        pass

class __ArenaStreamingStderr(io.TextIOBase):
    def __init__(self, callback):
        self.callback = callback
    def write(self, s):
        if s:
            try:
                self.callback(str(s))
            except Exception:
                pass
        return len(s) if s else 0
    def flush(self):
        pass

# Install global streaming wrappers
sys.stdout = __ArenaStreamingStdout(__arena_js_write_stdout)
sys.stderr = __ArenaStreamingStderr(__arena_js_write_stderr)

def __arena_extract_figures():
    if 'matplotlib' not in sys.modules:
        return []
    try:
        import io, base64
        import matplotlib.pyplot as plt
        figs = []
        for num in plt.get_fignums():
            fig = plt.figure(num)
            buf = io.BytesIO()
            fig.savefig(buf, format='png', bbox_inches='tight', dpi=120)
            buf.seek(0)
            b64 = base64.b64encode(buf.read()).decode('utf-8')
            figs.append('data:image/png;base64,' + b64)
            plt.close(fig)
        return figs
    except Exception:
        return []
`);

    const pyVer = pyodide.runPython('import sys; f"Python {sys.version.split()[0]} (Pyodide Wasm)"');

    postTypedMessage({
      type: 'READY',
      pyodideVersion: pyodide.version || '0.26.4',
      pythonVersion: pyVer
    });

    postTypedMessage({
      type: 'STATUS',
      status: 'ready',
      message: 'Pyodide runtime initialized and ready.'
    });
  } catch (err: any) {
    postTypedMessage({
      type: 'ERROR',
      error: `Pyodide initialization failed: ${err?.message || String(err)}`
    });
    postTypedMessage({
      type: 'STATUS',
      status: 'error',
      message: `Failed: ${err?.message || String(err)}`
    });
  }
}

async function runCode(id: string, code: string, packagesToEnsure: string[] = []) {
  if (!pyodide) {
    await initPyodide();
  }

  // Clear buffers for this run
  currentRunStdoutBuffer = '';
  currentRunStderrBuffer = '';

  postTypedMessage({
    type: 'STATUS',
    status: 'running',
    message: 'Executing Python code...'
  });

  // Automatically detect packages from user imports + explicit packages
  const detected = detectPackagesFromCode(code);
  const combined = Array.from(new Set([...packagesToEnsure, ...detected]));

  if (combined.length > 0) {
    await ensurePackages(combined);
  }

  const startTime = performance.now();
  let figures: string[] = [];
  let isSuccess = false;
  let errorMsg: string | undefined = undefined;

  try {
    // Put code in globals
    pyodide.globals.set('__user_code_input', code);

    // Execute in Python's globals dictionary so variables persist across runs
    const execScript = `
import sys, traceback

__arena_err = None
try:
    exec(__user_code_input, globals())
except Exception as e:
    __arena_err = traceback.format_exc()
    sys.stderr.write(__arena_err)
`;

    pyodide.runPython(execScript);

    const pyErr = pyodide.globals.get('__arena_err');

    if (pyErr) {
      isSuccess = false;
      errorMsg = pyErr;
    } else {
      isSuccess = true;
    }

    // Extract any Matplotlib figures generated
    try {
      const figsProxy = pyodide.runPython('__arena_extract_figures()');
      if (figsProxy && typeof figsProxy.toJs === 'function') {
        figures = figsProxy.toJs() || [];
      }
    } catch {
      figures = [];
    }

  } catch (err: any) {
    isSuccess = false;
    const finalErr = err?.message || String(err);
    errorMsg = finalErr;
    if (!currentRunStderrBuffer.includes(finalErr)) {
      currentRunStderrBuffer += (currentRunStderrBuffer ? '\n' : '') + finalErr;
      postTypedMessage({ type: 'STDERR', text: finalErr });
    }
  }

  const executionTimeMs = Math.round(performance.now() - startTime);

  const result: PyodideRunResult = {
    id,
    success: isSuccess,
    stdout: currentRunStdoutBuffer,
    stderr: currentRunStderrBuffer,
    figures,
    executionTimeMs,
    error: errorMsg
  };

  postTypedMessage({
    type: 'RUN_RESULT',
    result
  });

  postTypedMessage({
    type: 'STATUS',
    status: 'ready',
    message: isSuccess ? `Completed in ${executionTimeMs}ms` : 'Execution failed'
  });
}

function writeFile(filename: string, content: string) {
  if (!pyodide) {
    postTypedMessage({ type: 'ERROR', error: 'Runtime not initialized' });
    return;
  }

  try {
    pyodide.FS.writeFile(filename, content);
    const size = new TextEncoder().encode(content).length;
    knownVirtualFiles.set(filename, size);

    postTypedMessage({
      type: 'FILE_WRITTEN',
      filename,
      success: true,
      size
    });

    listFiles();
  } catch (err: any) {
    postTypedMessage({
      type: 'ERROR',
      error: `Failed to write file ${filename}: ${err?.message || String(err)}`
    });
  }
}

function deleteFile(filename: string) {
  if (!pyodide) return;

  try {
    pyodide.FS.unlink(filename);
    knownVirtualFiles.delete(filename);
    postTypedMessage({ type: 'FILE_DELETED', filename });
    listFiles();
  } catch (err: any) {
    postTypedMessage({
      type: 'ERROR',
      error: `Failed to delete file ${filename}: ${err?.message || String(err)}`
    });
  }
}

function listFiles() {
  if (!pyodide) return;

  try {
    const files: { name: string; size: number }[] = [];
    for (const [name, size] of knownVirtualFiles.entries()) {
      files.push({ name, size });
    }

    postTypedMessage({
      type: 'FILES_LIST',
      files
    });
  } catch (err: any) {
    postTypedMessage({
      type: 'ERROR',
      error: `Failed to list files: ${err?.message || String(err)}`
    });
  }
}

function resetKernel() {
  if (!pyodide) return;

  try {
    postTypedMessage({
      type: 'STATUS',
      status: 'resetting',
      message: 'Resetting Python namespace...'
    });

    pyodide.runPython(`
import sys
main_mod = sys.modules['__main__']
preserved = {
    '__name__', '__doc__', '__package__', '__loader__', 
    '__spec__', '__annotations__', '__builtins__',
    '__arena_extract_figures', '__arena_js_write_stdout', '__arena_js_write_stderr'
}
for key in list(main_mod.__dict__.keys()):
    if key not in preserved:
        del main_mod.__dict__[key]
`);

    postTypedMessage({
      type: 'KERNEL_RESET',
      success: true
    });

    postTypedMessage({
      type: 'STATUS',
      status: 'ready',
      message: 'Kernel reset. Variables cleared.'
    });
  } catch (err: any) {
    postTypedMessage({
      type: 'ERROR',
      error: `Failed to reset kernel: ${err?.message || String(err)}`
    });
  }
}

// Global message dispatcher for worker
self.onmessage = async (e: MessageEvent<PyodideWorkerInMessage>) => {
  const msg = e.data;

  switch (msg.type) {
    case 'INIT':
      await initPyodide();
      break;

    case 'RUN_CODE':
      await runCode(msg.id, msg.code, msg.packagesToEnsure);
      break;

    case 'LOAD_PACKAGES':
      await ensurePackages(msg.packages);
      break;

    case 'WRITE_FILE':
      writeFile(msg.filename, msg.content);
      break;

    case 'DELETE_FILE':
      deleteFile(msg.filename);
      break;

    case 'LIST_FILES':
      listFiles();
      break;

    case 'RESET_KERNEL':
      resetKernel();
      break;

    default:
      console.warn('Unknown message type received in Pyodide worker', msg);
  }
};
