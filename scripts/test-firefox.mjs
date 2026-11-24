// Keep the Firefox test installation isolated from the Windows default cache.
// No registry, OS runtime, browser binaries or global Playwright settings are edited.
import { spawn } from 'node:child_process'
import { resolve,dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)),'..')
const env = { ...process.env,PLAYWRIGHT_BROWSER: 'firefox',PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || resolve(root,'qa-results/browser-recovery') }
delete env.PLAYWRIGHT_CHANNEL
const cli = resolve(root,'node_modules/playwright/cli.js')
const run = (args) => new Promise((resolve,reject) => {
  const child = spawn(process.execPath,[cli,...args],{ cwd: root,env,stdio: 'inherit',windowsHide: true })
  child.once('error',reject); child.once('exit',code => resolve(code ?? 1))
})
const installed = await run(['install','firefox','--no-remove'])
process.exitCode = installed || await run(['test',...process.argv.slice(2)])
