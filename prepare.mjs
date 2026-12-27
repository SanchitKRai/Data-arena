import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/python', { recursive: true })
for (const name of [
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]) {
  copyFileSync('node_modules/pyodide/' + name, 'public/python/' + name)
}
