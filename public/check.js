// One worker per submission. Keep grading independent from the playground kernel.
self.onmessage = async ({ data: { code, tests, packages } }) => {
  const local = new URL('./python/', self.location.href).href
  let ready = false
  try {
    const { loadPyodide } = await import(local + 'pyodide.mjs')
    const py = await loadPyodide({
      indexURL: packages.length
        ? 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
        : local,
    })
    if (packages.length) await py.loadPackage(packages)
    ready = true
    self.postMessage({ ready })
    let output = ''
    py.setStdout({
      batched: (line) => {
        if (output.length < 8000) output += line.slice(0, 8000) + '\n'
      },
    })
    py.runPython(code)
    const results = tests.map((test) => {
      try {
        py.runPython('__checked_value = ' + test.input)
        const actual = py.runPython('str(__checked_value)').slice(0, 2000)
        const passed = py.runPython(
          'bool((' + test.expectedOutput + ') == __checked_value)',
        )
        return { ...test, actual, passed }
      } catch (error) {
        return { ...test, actual: String(error).slice(-500), passed: false }
      }
    })
    self.postMessage({
      success: true,
      output: output.trimEnd(),
      testCaseResults: results,
    })
  } catch (error) {
    self.postMessage({
      success: false,
      output: '',
      unavailable: !ready,
      error: String(error).slice(-1000),
    })
  }
}
