import { TestCase } from '../types'

export interface CodeExecutionResult {
  success: boolean
  output: string
  unavailable?: boolean
  error?: string
  executionTimeMs: number
  testCaseResults?: {
    input: string
    expected: string
    actual: string
    passed: boolean
    description: string
  }[]
}

export function executePythonCode(
  code: string,
  tests: TestCase[] = [],
): Promise<CodeExecutionResult> {
  const start = performance.now()
  return new Promise((resolve) => {
    let worker: Worker | undefined
    let timeout: number
    function finish(result: Omit<CodeExecutionResult, 'executionTimeMs'>) {
      clearTimeout(timeout)
      worker?.terminate()
      resolve({
        ...result,
        executionTimeMs: Math.round(performance.now() - start),
      })
    }
    const fail = (error: string) =>
      finish({ success: false, unavailable: true, output: '', error })
    try {
      worker = new Worker('/check.js', { type: 'module' })
      timeout = window.setTimeout(
        () => fail('Python could not start. Check your connection and retry.'),
        45000,
      )
      worker.onerror = () =>
        fail('Python worker unavailable. Reload and retry.')
      worker.onmessage = ({ data }) => {
        if (data.ready) {
          clearTimeout(timeout)
          timeout = window.setTimeout(
            () => fail('Stopped after 8 seconds. Check for an infinite loop.'),
            8000,
          )
        } else if (typeof data.success === 'boolean') finish(data)
      }
      const packages = ['numpy', 'pandas', 'scipy', 'matplotlib', 'sklearn']
        .filter((name) =>
          new RegExp('(?:from|import) +' + name + '\\b').test(code),
        )
        .map((name) => (name === 'sklearn' ? 'scikit-learn' : name))
      worker.postMessage({
        code,
        tests: tests.map((t) => ({ ...t, expected: t.expectedOutput })),
        packages,
      })
    } catch {
      fail('Python could not start in this browser.')
    }
  })
}
