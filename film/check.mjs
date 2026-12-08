// node film/check.mjs 1.6 4.8 ...  -> one still per time into film/check/
import { chromium } from '../../iso-glass/node_modules/playwright/index.mjs'
import fs from 'node:fs'
const dir = new URL('.', import.meta.url).pathname + 'check/'
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
p.on('pageerror', (e) => console.log('pageerror', e.message))
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()))
await p.goto('http://localhost:5640/film.html?render')
await p.waitForFunction(() => window.ready === true || window.filmError, null, { timeout: 30000 })
console.log('error:', await p.evaluate(() => window.filmError))
for (const t of process.argv.slice(2).map(Number)) {
  await p.evaluate((t) => window.seek(t), t)
  await p.screenshot({ path: `${dir}${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 85 })
}
await b.close()
