// node film/render.mjs  -> 240fps frames (film/frames), blended 4:1 to 60fps for motion blur -> film/silent.mp4 + cues.json
// Needs the dev server on :5640. FROM=… UNTIL=… re-render only that range (seconds).
import { chromium } from '../../iso-glass/node_modules/playwright/index.mjs'
import fs from 'node:fs'
import { execSync } from 'node:child_process'
const dir = new URL('.', import.meta.url).pathname
const FPS = 240, out = dir + 'frames/'
const FROM = Number(process.env.FROM || 0), UNTIL = Number(process.env.UNTIL || 1e9)
if (!process.env.FROM) { fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out) }
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
const errs = []
p.on('pageerror', (e) => errs.push(e.message))
await p.goto('http://localhost:5640/film.html?render')
await p.waitForFunction(() => window.ready === true, null, { timeout: 30000 })
const DUR = await p.evaluate(() => window.DUR)
const N = Math.round(DUR * FPS)
for (let i = 0; i < N; i++) {
  const t = i / FPS
  if (t < FROM || t > UNTIL) continue
  await p.evaluate((t) => window.seek(t), t)
  await p.screenshot({ path: `${out}${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 })
  if (i % 960 === 0) console.log('frame', i, '/', N)
}
fs.writeFileSync(dir + 'cues.json', JSON.stringify({ ...(await p.evaluate(() => window.CUES)), duration: DUR, msPerFrame: 1000 / 60 }, null, 1))
await b.close()
console.log('errors', errs)
execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i "${out}%05d.jpg" -vf "tmix=frames=4:weights='1 1 1 1',fps=60" -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow -movflags +faststart "${dir}silent.mp4"`)
console.log('wrote film/silent.mp4')
