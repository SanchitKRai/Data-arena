import alasql from 'alasql';
import { TestCase } from '../types';
import { pyodideService } from './pyodideService';

export interface CodeExecutionResult {
  success: boolean;
  output: string;
  error?: string;
  executionTimeMs: number;
  testCaseResults?: {
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
    description: string;
  }[];
}

export interface SqlExecutionResult {
  success: boolean;
  data: Record<string, any>[];
  columns: string[];
  rowCount: number;
  error?: string;
  executionTimeMs: number;
}

// In-browser SQL Runner using alasql
export function executeSqlOnDataset(sqlQuery: string, dataset: Record<string, any>[], tableName = 'dataset'): SqlExecutionResult {
  const startTime = performance.now();
  try {
    const regex = new RegExp(`\\b${tableName}\\b`, 'gi');
    const parameterizedQuery = sqlQuery.replace(regex, '?');

    const result = alasql(parameterizedQuery, [dataset]);
    const executionTimeMs = Math.round(performance.now() - startTime);

    if (!Array.isArray(result)) {
      return {
        success: true,
        data: [{ result: result }],
        columns: ['result'],
        rowCount: 1,
        executionTimeMs
      };
    }

    const columns = result.length > 0 ? Object.keys(result[0]) : [];

    return {
      success: true,
      data: result,
      columns,
      rowCount: result.length,
      executionTimeMs
    };
  } catch (err: any) {
    const executionTimeMs = Math.round(performance.now() - startTime);
    return {
      success: false,
      data: [],
      columns: [],
      rowCount: 0,
      error: err?.message || 'SQL Execution error',
      executionTimeMs
    };
  }
}

// Real Pyodide WebAssembly in-worker code execution with sandbox fallback
export async function executePythonCode(code: string, testCases?: TestCase[]): Promise<CodeExecutionResult> {
  const startTime = performance.now();

  // 1. Primary path: Use dedicated Pyodide WebAssembly Worker
  try {
    const packagesToEnsure: string[] = [];
    if (/(\bimport\s+pandas\b|\bpd\.)/i.test(code)) packagesToEnsure.push('pandas', 'numpy');
    if (/(\bimport\s+numpy\b|\bnp\.)/i.test(code)) packagesToEnsure.push('numpy');
    if (/(\bmatplotlib\b|\bplt\.)/i.test(code)) packagesToEnsure.push('matplotlib');
    if (/(\bfrom\s+sklearn\b|\bimport\s+sklearn\b)/i.test(code)) packagesToEnsure.push('scikit-learn', 'scipy', 'numpy', 'pandas');
    if (/(\bfrom\s+scipy\b|\bimport\s+scipy\b)/i.test(code)) packagesToEnsure.push('scipy', 'numpy');

    const runResult = await pyodideService.runCode(code, packagesToEnsure);

    const testCaseResults: {
      input: string;
      expected: string;
      actual: string;
      passed: boolean;
      description: string;
    }[] = [];

    if (testCases && testCases.length > 0) {
      for (const tc of testCases) {
        try {
          const tcScript = `
import json
try:
    __arena_tc_val = ${tc.input}
    if hasattr(__arena_tc_val, 'to_dict'):
        print("__ARENA_TC_VAL__:" + json.dumps(__arena_tc_val.to_dict()))
    elif hasattr(__arena_tc_val, 'tolist'):
        print("__ARENA_TC_VAL__:" + json.dumps(__arena_tc_val.tolist()))
    else:
        print("__ARENA_TC_VAL__:" + str(__arena_tc_val))
except Exception as __e:
    print("__ARENA_TC_ERR__:" + str(__e))
`;
          const tcRun = await pyodideService.runCode(tcScript);
          let actual = '';
          let passed = false;

          if (tcRun.stdout.includes('__ARENA_TC_VAL__:')) {
            actual = tcRun.stdout.split('__ARENA_TC_VAL__:')[1].split('\n')[0].trim();
            const expNorm = tc.expectedOutput.replace(/\s+/g, '').replace(/'/g, '"');
            const actNorm = actual.replace(/\s+/g, '').replace(/'/g, '"');
            passed = actNorm === expNorm || actual === tc.expectedOutput.trim();
          } else if (tcRun.stdout.includes('__ARENA_TC_ERR__:')) {
            actual = 'Error: ' + tcRun.stdout.split('__ARENA_TC_ERR__:')[1].split('\n')[0].trim();
            passed = false;
          } else {
            actual = tcRun.error || tcRun.stderr || tcRun.stdout || 'No output';
            passed = false;
          }

          testCaseResults.push({
            input: tc.input,
            expected: tc.expectedOutput,
            actual,
            passed,
            description: tc.description
          });
        } catch (tcErr: any) {
          testCaseResults.push({
            input: tc.input,
            expected: tc.expectedOutput,
            actual: 'Error: ' + tcErr.message,
            passed: false,
            description: tc.description
          });
        }
      }
    }

    return {
      success: runResult.success,
      output: runResult.stdout || (runResult.success ? 'Code executed successfully.' : ''),
      error: runResult.error,
      executionTimeMs: Math.round(performance.now() - startTime),
      testCaseResults
    };
  } catch (workerErr: any) {
    console.warn('Pyodide Worker execution fallback:', workerErr);
  }

  // 2. Sandboxed JS Fallback for offline/lightweight execution
  try {
    const logs: string[] = [];
    let transpiled = code
      .replace(/print\s*\((.*?)\)/g, '___log($1)')
      .replace(/def\s+([a-zA-Z0-9_]+)\s*\((.*?)\):/g, 'function $1($2) {')
      .replace(/elif\s+/g, 'else if ')
      .replace(/True/g, 'true')
      .replace(/False/g, 'false')
      .replace(/None/g, 'null')
      .replace(/len\((.*?)\)/g, '($1).length')
      .replace(/sum\((.*?)\)/g, '($1).reduce((a,b)=>a+b,0)')
      .replace(/range\((\d+)\)/g, 'Array.from({length: $1}, (_, i) => i)')
      .replace(/range\((\d+),\s*(\d+)\)/g, 'Array.from({length: $2-$1}, (_, i) => i + $1)');

    if (transpiled.includes('function ') && !transpiled.includes('}')) {
      transpiled += '\n}';
    }

    const testCaseResults = [];

    const sandboxScope = `
      const logs = [];
      function ___log(...args) {
        logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
      }
      try {
        ${transpiled}
      } catch(e) {
        throw e;
      }
      return logs.join('\\n');
    `;

    let stdout = '';
    try {
      const runner = new Function(sandboxScope);
      stdout = runner();
    } catch (evalErr: any) {
      return {
        success: false,
        output: '',
        error: evalErr.message || 'Syntax or evaluation error in sandbox',
        executionTimeMs: Math.round(performance.now() - startTime)
      };
    }

    if (testCases && testCases.length > 0) {
      for (const tc of testCases) {
        try {
          const testRunner = new Function(`
            ${transpiled}
            try {
              const res = ${tc.input};
              return typeof res === 'object' ? JSON.stringify(res) : String(res);
            } catch(e) {
              return "Error: " + e.message;
            }
          `);
          const actual = testRunner();
          const passed = String(actual).trim() === String(tc.expectedOutput).trim();
          testCaseResults.push({
            input: tc.input,
            expected: tc.expectedOutput,
            actual: String(actual),
            passed,
            description: tc.description
          });
        } catch (tcErr: any) {
          testCaseResults.push({
            input: tc.input,
            expected: tc.expectedOutput,
            actual: 'Error: ' + tcErr.message,
            passed: false,
            description: tc.description
          });
        }
      }
    }

    return {
      success: true,
      output: stdout || 'Code executed successfully.',
      executionTimeMs: Math.round(performance.now() - startTime),
      testCaseResults
    };
  } catch (err: any) {
    return {
      success: false,
      output: '',
      error: err?.message || 'Execution error in evaluator sandbox',
      executionTimeMs: Math.round(performance.now() - startTime)
    };
  }
}
