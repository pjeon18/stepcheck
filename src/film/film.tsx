// StepCheck · film. Real components, cloned from the mounted screens once they have settled, placed
// freely on colour fields with a sentence told a few words at a time. Pure function of t:
// window.seek(t) draws one frame. Motion: words rise fast, hang, then fall; components land on a
// spring with a small overshoot; nothing moves while it is being read.
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'

declare global {
  interface Window { seek: (t: number) => void; DUR: number; ready: boolean; CUES: Record<string, number> }
}

// ---------- easing
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const prog = (t: number, a: number, d: number) => cl((t - a) / d)
const outCubic = (k: number) => 1 - Math.pow(1 - k, 3)
const inQuad = (k: number) => k * k
function spring(t: number, zeta = 0.7, f = 1.9) {
  if (t <= 0) return 0
  const w = 2 * Math.PI * f
  const wd = w * Math.sqrt(1 - zeta * zeta)
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t))
}

// ---------- timeline (seconds)
const T = {
  a: 0, aOut: 2.5,
  b: 2.9, write: 3.75, b2: 5.6, flag: 5.95, bOut: 7.25,
  c: 7.6, c2: 8.85, press: 10.15, nudge: 10.5, cOut: 12.0,
  d: 12.3, d2: 14.55, dOut: 16.7,
  e: 17.0, eOut: 20.65,
  f: 21.0, fOut: 24.25,
  g: 24.6, fade: 27.7, DUR: 28.6,
}
const HERO = 'linear-gradient(135deg, #1fae52 0%, #0a8035 60%, #077032 100%)'
const FIELDS: [number, string, [number, number]][] = [
  [0, '#ffffff', [960, 540]],
  [T.b, '#f3f4ef', [960, 540]],
  [T.c, '#b6e6c4', [1310, 600]],
  [T.d, '#ffd564', [1690, 150]],
  [T.e, '#111b15', [960, 540]],
  [T.f, '#ffffff', [960, 540]],
  [T.g, HERO, [960, 540]],
]

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const film = document.getElementById('film') as HTMLDivElement

interface Piece { el: HTMLDivElement; c: HTMLElement; w: number; h: number }
function grab(src: Element | null | undefined, name: string): Piece {
  if (!src) throw new Error('film: missing piece ' + name)
  const r = src.getBoundingClientRect()
  const el = document.createElement('div')
  el.className = 'pc'
  el.dataset.n = name
  const c = src.cloneNode(true) as HTMLElement
  Object.assign(c.style, { width: r.width + 'px', height: r.height + 'px', margin: '0', flex: 'none', transform: 'none', opacity: '1', translate: 'none', position: c.style.position === 'absolute' ? 'relative' : c.style.position })
  Object.assign(el.style, { width: r.width + 'px', height: r.height + 'px', visibility: 'hidden' })
  el.appendChild(c)
  film.appendChild(el)
  return { el, c, w: r.width, h: r.height }
}

/** A component: lands on a spring at t0, holds, falls away at t1. */
function show(p: Piece, t: number, o: { cx: number; cy: number; s: number; t0: number; t1: number; press?: number }) {
  if (t < o.t0 || t > o.t1 + 0.34) return void (p.el.style.visibility = 'hidden')
  const k = spring(t - o.t0)
  const ke = inQuad(prog(t, o.t1, 0.3))
  let sc = o.s * lerp(0.94, 1, k)
  let dy = (1 - k) * 46 + ke * 130
  if (o.press !== undefined) {
    const pk = t < o.press + 0.07 ? prog(t, o.press, 0.07) : 1 - spring(t - o.press - 0.07, 0.6, 3.2)
    sc *= 1 - 0.02 * pk
    dy += 4 * o.s * pk
  }
  p.el.style.visibility = 'visible'
  p.el.style.opacity = String(prog(t, o.t0, 0.14) * (1 - ke))
  p.el.style.transform = `translate(${o.cx - (p.w * sc) / 2}px, ${o.cy - (p.h * sc) / 2 + dy}px) scale(${sc})`
}

interface Say { el: HTMLDivElement; words: HTMLSpanElement[] }
function say(lines: string[], o: { x?: number; y: number; size: number; color: string; center?: boolean; weight?: number }): Say {
  const el = document.createElement('div')
  el.className = 'f-say'
  Object.assign(el.style, { top: o.y + 'px', fontSize: o.size + 'px', color: o.color, fontWeight: String(o.weight ?? 900), visibility: 'hidden' })
  if (o.center) Object.assign(el.style, { left: '0', width: '1920px', textAlign: 'center' })
  else el.style.left = o.x + 'px'
  const words: HTMLSpanElement[] = []
  for (const line of lines) {
    const fl = document.createElement('span')
    fl.className = 'fl'
    line.split(' ').forEach((w, i, all) => {
      const s = document.createElement('span')
      s.className = 'fw'
      s.textContent = w + (i < all.length - 1 ? ' ' : '')
      fl.appendChild(s)
      words.push(s)
    })
    el.appendChild(fl)
  }
  film.appendChild(el)
  return { el, words }
}
/** Words rise one after another, hang, then the line falls together. */
function speak(s: Say, t: number, t0: number, t1: number, gap = 0.075) {
  if (t < t0 || t > t1 + 0.32) return void (s.el.style.visibility = 'hidden')
  s.el.style.visibility = 'visible'
  const ke = inQuad(prog(t, t1, 0.28))
  s.words.forEach((w, i) => {
    const a = t0 + i * gap
    const k = outCubic(prog(t, a, 0.45))
    w.style.opacity = String(prog(t, a, 0.16) * (1 - ke))
    w.style.transform = `translateY(${(1 - k) * 54 + ke * 90}px)`
  })
}

async function main() {
  // A clean session, so the film never depends on what was last clicked in the app.
  const KEYS = ['stepcheck', 'stepcheck-staff']
  const saved = KEYS.map((k) => localStorage.getItem(k))
  KEYS.forEach((k) => localStorage.removeItem(k))
  const { useStore } = await import('../lib/store')
  const { studentScreens } = await import('../screens/student')
  const { Brand } = await import('../screens/entry/shared')
  useStore.getState().setA11y({ input: 'pen', appearance: 'light', textSize: 1, lineSpacing: 0, dyslexia: false })

  const SCREENS: [string, string, Record<string, any>][] = [
    ['work', 'work', { subject: 'algebra' }],
    ['ladder', 'ladder', { subject: 'algebra' }],
    ['hint', 'hint', { subject: 'algebra', kind: 'nudge' }],
    ['coins', 'coins', {}],
    ['twin', 'twin', { idx: 0 }],
    ['home', 'home', {}],
  ]
  const root = createRoot(document.getElementById('stage-root')!)
  const Stage = ({ n }: { n: number }) => (
    <div id="device" data-theme="light" style={{ position: 'absolute', left: -4000, top: 0, width: 683, fontFamily: 'var(--font)', color: 'var(--ink)', ['--ts' as any]: 1, ['--lh' as any]: 1.4 }}>
      {SCREENS.slice(0, n).map(([key, name, params]) => {
        const Comp = studentScreens[name]
        return (
          <div key={key} data-s={key} style={{ position: 'relative', width: 683, height: 949, overflow: 'hidden' }}>
            <Comp params={params} />
          </div>
        )
      })}
      <div data-s="brand" style={{ display: 'inline-block', color: 'var(--green-ink)' }}>
        <Brand size={120} />
      </div>
    </div>
  )
  const $ = (key: string) => document.querySelector(`[data-s="${key}"]`) as HTMLElement
  const byText = (scope: Element, sel: string, text: string) => [...scope.querySelectorAll(sel)].find((e) => (e.textContent || '').trim().startsWith(text))

  // 1. The algebra page with its sample handwriting, then check it so step 3 is flagged.
  root.render(<Stage n={1} />)
  await document.fonts.ready
  await Promise.all(['900 40px Nunito', '800 40px Nunito', '700 40px Nunito', '500 52px Caveat', '700 34px Caveat'].map((f) => document.fonts.load(f)))
  await wait(1300)
  ;(byText($('work'), 'button.btn', 'Check my work') as HTMLButtonElement).click()
  await wait(1900)
  // 2. Every other screen, in the state that check leaves behind.
  root.render(<Stage n={SCREENS.length} />)
  await wait(2300)

  // ---------- backgrounds
  const bgs = FIELDS.map(([, c]) => {
    const d = document.createElement('div')
    d.className = 'f-bg'
    d.style.background = c
    film.appendChild(d)
    return d
  })
  const rings = [0.05, 0.09, 0.14, 0.24].map((a, i) => {
    const d = document.createElement('div')
    d.className = 'f-ring'
    d.style.background = `rgba(255,255,255,${a})`
    d.dataset.r = String([760, 560, 390, 240][i])
    film.appendChild(d)
    return d
  })
  const fade = document.createElement('div')
  fade.className = 'f-fade'
  film.appendChild(fade)

  // ---------- pieces
  const work = $('work')
  const brand = grab($('brand').firstElementChild, 'brand')
  const problem = grab(work.querySelector('.rings'), 'problem')
  const paperSrc = work.querySelector('svg[role]')?.parentElement ?? work.querySelector('.scroll svg')?.parentElement
  const paper = grab(paperSrc, 'paper')
  const retry = grab(work.querySelector('.scroll')!.lastElementChild, 'retry')
  const rungs = [...$('ladder').querySelectorAll('button.card.press')].map((b, i) => grab(b, 'rung' + i))
  const paid = [...$('ladder').querySelectorAll('button.card.press')].slice(2, 5).map((b, i) => grab(b, 'paid' + i))
  const nudge = grab($('hint').querySelector('.card.flat.rings'), 'nudge')
  const pill = grab($('home').querySelector('button[aria-label*="coins"]'), 'pill')
  const earn = grab(byText($('coins'), '.card', 'Earn'), 'earn')
  const twin = [...$('twin').querySelector('.scroll')!.children].slice(0, 3).map((e, i) => grab(e, 'twin' + i))
  twin[0].c.style.boxShadow = '0 0 0 2px rgba(255,255,255,0.16)'
  const tiles = [...$('home').querySelectorAll('button.card.press.rings')].slice(1, 4).map((b, i) => grab(b, 'tile' + i))

  // The handwriting, line by line, and the marks the check adds.
  const groups = [...paper.c.querySelectorAll('svg > g')] as SVGGElement[]
  const ink = groups.map((g) => {
    const flag = g.querySelector(':scope > g') as SVGGElement | null
    const parts = { line: g.querySelector(':scope > text') as SVGElement, ok: g.querySelector(':scope > path') as SVGElement | null, rect: flag?.querySelector(':scope > rect') as SVGElement | null, badge: flag?.querySelector(':scope > g') as SVGElement | null, note: flag?.querySelector(':scope > text') as SVGElement | null }
    for (const e of [parts.rect, parts.badge, parts.ok]) if (e) Object.assign(e.style, { transformBox: 'fill-box', transformOrigin: 'center' })
    return parts
  })

  // The closing lockup, white on green.
  const end = document.createElement('div')
  end.className = 'pc'
  end.innerHTML = `<div style="display:flex;align-items:center;gap:34px;color:#fff"><span style="width:150px;height:150px;border-radius:38px;background:#fff;box-shadow:0 9px 0 rgba(0,0,0,0.22);display:grid;place-items:center;color:#0a8035"></span><span style="font-size:150px;font-weight:900;letter-spacing:-0.02em;line-height:1">StepCheck</span></div>`
  const mark = brand.c.querySelector('svg')!.cloneNode(true) as SVGElement
  mark.setAttribute('width', '96'); mark.setAttribute('height', '96')
  end.firstElementChild!.firstElementChild!.appendChild(mark)
  film.appendChild(end)
  const endP: Piece = { el: end, c: end, w: end.getBoundingClientRect().width, h: end.getBoundingClientRect().height }
  end.style.width = endP.w + 'px'

  // ---------- words
  const INK = '#111b15'
  const L = 130
  const sA = say(['A homework helper that checks your steps.'], { y: 640, size: 50, color: '#2f3d34', center: true, weight: 800 })
  const sB1 = say(['You show', 'your work.'], { x: L, y: 400, size: 104, color: INK })
  const sB2 = say(['It checks', 'each step.'], { x: L, y: 400, size: 104, color: INK })
  const sC1 = say(['Stuck?'], { x: L, y: 455, size: 104, color: '#065a24' })
  const sC2 = say(['Hints start', 'small.'], { x: L, y: 400, size: 104, color: '#065a24' })
  const sD1 = say(['Bigger hints', 'cost coins.'], { x: L, y: 400, size: 104, color: '#5e3c00' })
  const sD2 = say(['You earn them', 'by doing', 'the thinking.'], { x: L, y: 345, size: 104, color: '#5e3c00' })
  const sE = say(['Then you try', 'one alone.'], { x: L, y: 400, size: 104, color: '#ffffff' })
  const sF = say(['Algebra, chemistry and writing.'], { y: 120, size: 84, color: INK, center: true })
  const sG = say(["Think it through. We'll help."], { y: 660, size: 56, color: '#ffffff', center: true, weight: 800 })

  const RX = 1330 // centre of the right-hand column
  const column = (ps: Piece[], s: number, gap: number, cy = 540) => {
    const total = ps.reduce((a, p) => a + p.h * s, 0) + gap * (ps.length - 1)
    let y = cy - total / 2
    return ps.map((p) => { const c = y + (p.h * s) / 2; y += p.h * s + gap; return c })
  }
  const yB = column([problem, paper, retry], 1.42, 22)
  const yC = column(rungs, 1.55, 16)
  const yD = column(paid, 1.7, 20, 610)
  const yE = column(twin, 1.4, 22)

  window.CUES = { ...T }
  window.DUR = T.DUR
  window.seek = (t: number) => {
    // colour fields open from the thing that leads into them
    bgs.forEach((d, i) => {
      const [t0, , [x, y]] = FIELDS[i]
      d.style.clipPath = i === 0 ? 'none' : `circle(${outCubic(prog(t, t0, 0.62)) * 2300}px at ${x}px ${y}px)`
    })

    // A: the name
    show(brand, t, { cx: 960, cy: 470, s: 1, t0: 0.25, t1: T.aOut })
    speak(sA, t, 0.85, T.aOut, 0.06)

    // B: show your work, it checks each step
    speak(sB1, t, T.b + 0.15, T.b2 - 0.35)
    speak(sB2, t, T.b2, T.bOut)
    show(problem, t, { cx: RX, cy: yB[0], s: 1.42, t0: T.b + 0.15, t1: T.bOut })
    show(paper, t, { cx: RX, cy: yB[1], s: 1.42, t0: T.b + 0.3, t1: T.bOut + 0.05 })
    show(retry, t, { cx: RX, cy: yB[2], s: 1.42, t0: T.flag + 0.75, t1: T.bOut + 0.1 })
    ink.forEach((p, i) => {
      const a = T.write + i * 0.3
      p.line.style.opacity = String(prog(t, a, 0.22))
      p.line.style.transform = `translateX(${(1 - outCubic(prog(t, a, 0.4))) * -14}px)`
      if (p.ok) { const k = spring(t - T.flag - i * 0.1, 0.6, 2.6); p.ok.style.opacity = String(prog(t, T.flag + i * 0.1, 0.1)); p.ok.style.transform = `scale(${lerp(0.4, 1, k)})` }
      if (p.rect) { const k = spring(t - T.flag - 0.2, 0.55, 2.4); p.rect.style.opacity = String(prog(t, T.flag + 0.2, 0.12)); p.rect.style.transform = `scale(${lerp(1.14, 1, k)})` }
      if (p.badge) { const k = spring(t - T.flag - 0.45, 0.55, 2.8); p.badge.style.opacity = String(prog(t, T.flag + 0.45, 0.08)); p.badge.style.transform = `scale(${k})` }
      if (p.note) p.note.style.opacity = String(prog(t, T.flag + 0.6, 0.25))
    })

    // C: hints start small
    speak(sC1, t, T.c + 0.2, T.c2 - 0.32)
    speak(sC2, t, T.c2, T.cOut)
    rungs.forEach((p, i) => show(p, t, { cx: RX, cy: yC[i], s: 1.55, t0: T.c + 0.35 + i * 0.09, t1: T.nudge - 0.2 + i * 0.03, press: i === 0 ? T.press : undefined }))
    show(nudge, t, { cx: RX, cy: 540, s: 1.72, t0: T.nudge + 0.12, t1: T.cOut })

    // D: bigger hints cost coins, and you earn them
    speak(sD1, t, T.d + 0.15, T.d2 - 0.35)
    speak(sD2, t, T.d2, T.dOut)
    show(pill, t, { cx: 1690, cy: 150, s: 2.3, t0: T.d + 0.1, t1: T.dOut })
    paid.forEach((p, i) => show(p, t, { cx: RX, cy: yD[i], s: 1.7, t0: T.d + 0.3 + i * 0.1, t1: T.d2 - 0.3 + i * 0.03 }))
    show(earn, t, { cx: RX, cy: 630, s: 1.75, t0: T.d2 + 0.1, t1: T.dOut })

    // E: a similar problem with AI off
    speak(sE, t, T.e + 0.25, T.eOut)
    twin.forEach((p, i) => show(p, t, { cx: RX, cy: yE[i], s: 1.4, t0: T.e + 0.35 + i * 0.13, t1: T.eOut + i * 0.03 }))

    // F: the three subjects
    speak(sF, t, T.f + 0.2, T.fOut, 0.07)
    tiles.forEach((p, i) => show(p, t, { cx: 960 + (i - 1) * 400, cy: 640, s: 2, t0: T.f + 0.35 + i * 0.12, t1: T.fOut + i * 0.04 }))

    // G: close on green
    const gk = outCubic(prog(t, T.g + 0.1, 1.1))
    rings.forEach((d, i) => {
      const r = Number(d.dataset.r) * lerp(0.6, 1, gk)
      Object.assign(d.style, { width: r * 2 + 'px', height: r * 2 + 'px', left: 1560 - r + 'px', top: 250 - r + 'px', opacity: String(prog(t, T.g + 0.15 + (3 - i) * 0.08, 0.3)), visibility: t >= T.g ? 'visible' : 'hidden' })
    })
    show(endP, t, { cx: 960, cy: 480, s: 1, t0: T.g + 0.3, t1: 99 })
    speak(sG, t, T.g + 1.0, 99, 0.09)
    fade.style.opacity = String(prog(t, T.fade, T.DUR - T.fade - 0.05))
  }

  KEYS.forEach((k, i) => (saved[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, saved[i]!)))
  window.seek(0)
  window.ready = true

  // Preview: fit to the window and play in real time. ?t=12.3 holds one frame. ?render leaves it to the renderer.
  const q = new URLSearchParams(location.search)
  if (!q.has('render')) {
    const fit = () => (film.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`)
    fit(); addEventListener('resize', fit)
    if (q.has('t')) window.seek(Number(q.get('t')))
    else { const s0 = performance.now(); const loop = () => { window.seek(((performance.now() - s0) / 1000) % T.DUR); requestAnimationFrame(loop) }; loop() }
  }
}
main().catch((e) => { document.title = 'film error'; console.error(e); (window as any).filmError = String(e) })
