import { existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

const executable = process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'
const localPython = fileURLToPath(new URL('../backend/.venv/' + executable, import.meta.url))

export const backendPython = existsSync(localPython) ? localPython : 'python'
