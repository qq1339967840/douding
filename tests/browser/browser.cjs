const { existsSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')
mkdirSync('dist/qa', { recursive: true })
const paths = [
  process.env.CHROME_PATH,
  ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((root) => [
      join(root, 'Google/Chrome/Application/chrome.exe'),
      join(root, 'Microsoft/Edge/Application/msedge.exe'),
    ]),
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]
const browserPath = paths.find((p) => p && existsSync(p))
if (!browserPath) throw Error('请设置 CHROME_PATH 为本机 Chrome 或 Edge 可执行文件的路径')
module.exports = browserPath
