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
  a: 0,
  b: 2.9, write: 3.6, b2: 5.5, flag: 5.85, punch: 6.75, 
  c: 8.0, c2: 9.2, press: 10.45, nudge: 10.8,
  d: 12.6, d2: 14.7, coins: 15.5,
  e: 17.6,
  f: 21.4,
  g: 24.8, fade: 27.9, DUR: 28.8,
}
const HERO = 'linear-gradient(135deg, #1fae52 0%, #0a8035 60%, #077032 100%)'
// Each scene: when it starts, its colour field, where a zoom opens from, and how it arrives.
type Kind = 'none' | 'zoom' | 'left' | 'up'
const SC: { t0: number; bg: string; at: [number, number]; kind: Kind; deco: string }[] = [
  { t0: 0, bg: '#ffffff', at: [960, 540], kind: 'none', deco: 'rgba(10,128,53,0.05)' },
  { t0: T.b, bg: '#f3f4ef', at: [960, 470], kind: 'zoom', deco: 'rgba(17,27,21,0.035)' },
  { t0: T.c, bg: '#b6e6c4', at: [960, 540], kind: 'left', deco: 'rgba(255,255,255,0.3)' },
  { t0: T.d, bg: '#ffd564', at: [960, 540], kind: 'up', deco: 'rgba(255,255,255,0.3)' },
  { t0: T.e, bg: '#111b15', at: [960, 540], kind: 'left', deco: 'rgba(255,255,255,0.04)' },
  { t0: T.f, bg: '#ffffff', at: [960, 640], kind: 'zoom', deco: 'rgba(10,128,53,0.05)' },
  { t0: T.g, bg: HERO, at: [960, 540], kind: 'up', deco: '' },
]
const inCubic = (k: number) => k * k * k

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

/** A component: lands on a spring at t0 and holds. Optional: where it comes from, a press, a spin, a bump, and its own exit. */
function show(p: Piece, t: number, o: { cx: number; cy: number; s: number; t0: number; t1?: number; press?: number; from?: { cx: number; cy: number; s: number }; rot0?: number; rot1?: number; bump?: number; f?: number }) {
  const t1 = o.t1 ?? 1e9
  if (t < o.t0 || t > t1 + 0.34) return void (p.el.style.visibility = 'hidden')
  const k = spring(t - o.t0, 0.62, o.f ?? 2.1)
  const ke = inQuad(prog(t, t1, 0.3))
  let sc = o.from ? lerp(o.from.s, o.s, k) : o.s * lerp(0.86, 1, k)
  const cx = o.from ? lerp(o.from.cx, o.cx, k) : o.cx
  const cy = o.from ? lerp(o.from.cy, o.cy, k) : o.cy
  let dy = (o.from ? 0 : (1 - k) * 90) + ke * 160
  if (o.press !== undefined) {
    const pk = t < o.press + 0.07 ? prog(t, o.press, 0.07) : 1 - spring(t - o.press - 0.07, 0.6, 3.2)
    sc *= 1 - 0.035 * pk
    dy += 5 * o.s * pk
  }
  sc *= o.bump ?? 1
  const rot = lerp(o.rot0 ?? 0, o.rot1 ?? 0, k) + ke * 6
  p.el.style.visibility = 'visible'
  p.el.style.opacity = String(prog(t, o.t0, 0.12) * (1 - ke))
  p.el.style.transform = `translate(${cx - p.w / 2}px, ${cy - p.h / 2 + dy}px) rotate(${rot}deg) scale(${sc})`
}

interface Say { el: HTMLDivElement; words: HTMLSpanElement[] }
function say(lines: string[], o: { x?: number; y: number; size: number; color: string; center?: boolean; weight?: number; accent?: string }): Say {
  const el = document.createElement('div')
  el.className = 'f-say'
  Object.assign(el.style, { top: o.y + 'px', fontSize: o.size + 'px', color: o.color, fontWeight: String(o.weight ?? 900), visibility: 'hidden' })
  if (o.center) Object.assign(el.style, { left: '0', width: '1920px', textAlign: 'center' })
  else el.style.left = o.x + 'px'
  const words: HTMLSpanElement[] = []
  for (const line of lines) {
    const fl = document.createElement('span')
    fl.className = 'fl'
    line.split(' ').forEach((w0, i, all) => {
      let w = w0
      const s = document.createElement('span')
      s.className = 'fw'
      if (w.startsWith('^')) { w = w.slice(1); s.style.color = o.accent ?? o.color }
      s.style.transformOrigin = '0 100%'
      s.textContent = w + (i < all.length - 1 ? ' ' : '')
      fl.appendChild(s)
      words.push(s)
    })
    el.appendChild(fl)
  }
  film.appendChild(el)
  return { el, words }
}
/** Words rise one after another and hang. A line that is replaced mid-scene falls at t1. */
function speak(s: Say, t: number, t0: number, t1 = 1e9, gap = 0.075) {
  if (t < t0 || t > t1 + 0.32) return void (s.el.style.visibility = 'hidden')
  s.el.style.visibility = 'visible'
  const ke = inQuad(prog(t, t1, 0.28))
  s.words.forEach((w, i) => {
    const a = t0 + i * gap
    const k = outCubic(prog(t, a, 0.4))
    w.style.opacity = String(prog(t, a, 0.14) * (1 - ke))
    w.style.transform = `translateY(${(1 - k) * 70 + ke * 110}px) scale(${lerp(0.9, 1, k)})`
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

  // ---------- backgrounds, each with two slow drifting discs, and one group per scene for the camera
  const bgs = SC.map((sc, i) => {
    const d = document.createElement('div')
    d.className = 'f-bg'
    d.style.background = sc.bg
    if (sc.deco) for (const [x, y, r] of [[1650, 180, 430], [240, 980, 340]]) {
      const c = document.createElement('div')
      Object.assign(c.style, { position: 'absolute', left: x - r + 'px', top: y - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px', borderRadius: '50%', background: sc.deco })
      c.dataset.ph = String(i * 1.7 + x)
      d.appendChild(c)
    }
    film.appendChild(d)
    return d
  })
  const rings = [0.05, 0.09, 0.14, 0.24].map((a, i) => {
    const d = document.createElement('div')
    d.className = 'f-ring'
    d.style.background = `rgba(255,255,255,${a})`
    d.dataset.r = String([760, 560, 390, 240][i])
    bgs[6].appendChild(d)
    return d
  })
  const scenes = SC.map(() => {
    const g = document.createElement('div')
    Object.assign(g.style, { position: 'absolute', inset: '0', zIndex: '5', transformOrigin: '960px 540px', display: 'none' })
    film.appendChild(g)
    return g
  })
  const fade = document.createElement('div')
  fade.className = 'f-fade'
  film.appendChild(fade)
  const put = (i: number, ...items: ({ el: HTMLElement } | HTMLElement)[]) => items.forEach((it) => scenes[i].appendChild('el' in it ? it.el : it))
  const disc = (css: Partial<CSSStyleDeclaration>) => { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', left: '0', top: '0', borderRadius: '50%', opacity: '0', zIndex: '8' }, css); return d }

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
  const sB1 = say(['You show', 'your work.'], { x: L, y: 400, size: 112, color: INK })
  const sB2 = say(['It checks', '^each ^step.'], { x: L, y: 400, size: 112, color: INK, accent: '#d92d20' })
  const sC1 = say(['Stuck?'], { x: L, y: 455, size: 128, color: '#065a24' })
  const sC2 = say(['Hints start', 'small.'], { x: L, y: 400, size: 112, color: '#065a24' })
  const sD1 = say(['Bigger hints', 'cost coins.'], { x: L, y: 400, size: 112, color: '#5e3c00' })
  const sD2 = say(['You earn them', 'by doing', 'the thinking.'], { x: L, y: 340, size: 112, color: '#5e3c00' })
  const sE = say(['Then you try', 'one ^alone.'], { x: L, y: 400, size: 112, color: '#ffffff', accent: '#5fd68a' })
  const sF = say(['Algebra, chemistry and writing.'], { y: 110, size: 88, color: INK, center: true })
  const sG = say(["Think it through. We'll help."], { y: 660, size: 56, color: '#ffffff', center: true, weight: 800 })

  const RX = 1330 // centre of the right-hand column
  const column = (ps: Piece[], s: number, gap: number, cy = 540) => {
    const total = ps.reduce((a, p) => a + p.h * s, 0) + gap * (ps.length - 1)
    let y = cy - total / 2
    return ps.map((p) => { const c = y + (p.h * s) / 2; y += p.h * s + gap; return c })
  }
  const SB = 1.42
  const yB = column([problem, paper, retry], SB, 22)
  const yC = column(rungs, 1.55, 16)
  const yD = column(paid, 1.7, 20, 610)
  const yE = column(twin, 1.4, 22)

  // Where the flagged step sits on screen, for the close-up.
  const pr = paper.el.getBoundingClientRect()
  const flagged = ink.find((p) => p.rect)!.rect!.getBoundingClientRect()
  const FX = RX - (paper.w * SB) / 2 + (flagged.left + flagged.width / 2 - pr.left) * SB + 120
  const FY = yB[1] - (paper.h * SB) / 2 + (flagged.top + flagged.height / 2 - pr.top) * SB

  // The coin counter and the coins that fly into it.
  const walker = document.createTreeWalker(pill.c, NodeFilter.SHOW_TEXT)
  let countNode: Text | null = null
  while (walker.nextNode()) if (/^\d+$/.test((walker.currentNode.textContent || '').trim())) countNode = walker.currentNode as Text
  const start = Number(countNode?.textContent ?? 13)
  const PILL: [number, number] = [1690, 150]
  const ES = 1.75
  const EARN: [number, number] = [RX, 630]
  const GAINS = [1, 2, 3]
  const coins = GAINS.flatMap((n, b) => Array.from({ length: n + 1 }, (_, j) => ({ b, j, el: disc({ width: '40px', height: '40px', background: 'radial-gradient(circle at 35% 30%, #ffe894, #f5a800)', boxShadow: 'inset 0 0 0 4px #c77f00, 0 4px 0 rgba(94,60,0,0.25)' }) })))
  const impactA = disc({ boxShadow: 'inset 0 0 0 14px #1fae52', zIndex: '3' })
  const impactG = disc({ boxShadow: 'inset 0 0 0 14px rgba(255,255,255,0.8)', zIndex: '3' })
  const ring = (d: HTMLElement, t: number, t0: number, cx: number, cy: number, R: number) => {
    const k = outCubic(prog(t, t0, 0.75)), r = 120 + k * R
    Object.assign(d.style, { width: r * 2 + 'px', height: r * 2 + 'px', transform: `translate(${cx - r}px, ${cy - r}px)`, opacity: String(t < t0 ? 0 : (1 - k) * 0.55) })
  }

  put(0, brand, sA, impactA)
  put(1, problem, paper, retry, sB1, sB2)
  put(2, ...rungs, nudge, sC1, sC2)
  put(3, pill, ...paid, earn, sD1, sD2, ...coins)
  put(4, ...twin, sE)
  put(5, ...tiles, sF)
  put(6, endP, sG, impactG)

  /** The camera. A scene pushes in slowly while it plays, and whips out the way the next one arrives. */
  const cam = (i: number, t: number) => {
    const g = scenes[i], t0 = SC[i].t0, t1 = i < 6 ? SC[i + 1].t0 : 1e9
    if (t < t0 - 0.01 || t > t1 + 0.06) return void (g.style.display = 'none')
    g.style.display = 'block'
    const kin = outCubic(prog(t, t0, 0.6)), kout = i < 6 ? inCubic(prog(t, t1 - 0.3, 0.35)) : 0
    const tin = SC[i].kind, tout: Kind = i < 6 ? SC[i + 1].kind : 'none'
    let x = 0, y = 0, s = 1 + 0.045 * prog(t, t0, Math.min(t1, T.DUR) - t0), ox = 960, oy = 540
    if (tin === 'left') x += (1 - kin) * 1100
    if (tin === 'up') y += (1 - kin) * 660
    if (tin === 'zoom') s *= lerp(0.7, 1, kin)
    if (tout === 'left') x -= kout * 1200
    if (tout === 'up') y -= kout * 700
    if (tout === 'zoom') s *= lerp(1, 2.4, kout)
    if (i === 1) {
      // punch in on the step that was flagged
      const pk = spring(t - T.punch, 0.8, 2.0)
      ox = lerp(960, FX, cl(pk)); oy = lerp(540, FY, cl(pk))
      s *= lerp(1, 1.9, pk)
      x += (1060 - FX) * pk; y += (540 - FY) * pk
    }
    g.style.transformOrigin = `${ox}px ${oy}px`
    g.style.transform = `translate(${x}px, ${y}px) scale(${s})`
    g.style.opacity = String((i === 0 ? 1 : prog(t, t0, 0.12)) * (1 - prog(t, t1 - 0.12, 0.16)))
  }

  window.CUES = { ...T }
  window.DUR = T.DUR
  window.seek = (t: number) => {
    // colour fields: a zoom opens as a circle, a whip wipes in on a slanted edge from the side it arrives from
    bgs.forEach((d, i) => {
      const sc = SC[i]
      const k = outCubic(prog(t, sc.t0 - 0.1, 0.5))
      const e = (1 - k) * 130 - 15
      d.style.clipPath = i === 0 ? 'none' : sc.kind === 'zoom' ? `circle(${k * 2300}px at ${sc.at[0]}px ${sc.at[1]}px)` : sc.kind === 'left' ? `polygon(${e + 12}% 0, 100% 0, 100% 100%, ${e - 12}% 100%)` : `polygon(0 ${e + 14}%, 100% ${e - 14}%, 100% 100%, 0 100%)`
      for (const c of d.children as any as HTMLElement[]) if (c.dataset.ph) c.style.transform = `translate(${Math.sin(t * 0.5 + Number(c.dataset.ph)) * 46}px, ${Math.cos(t * 0.42 + Number(c.dataset.ph)) * 34}px)`
    })
    for (let i = 0; i < 7; i++) cam(i, t)

    // A: the name lands hard
    show(brand, t, { cx: 960, cy: 470, s: 1, from: { cx: 960, cy: 470, s: 2.6 }, t0: 0.22, f: 2.6 })
    ring(impactA, t, 0.34, 960, 470, 620)
    speak(sA, t, 0.95, 1e9, 0.06)

    // B: show your work, it checks each step, then a close-up on the step it flagged
    speak(sB1, t, T.b + 0.2, T.b2 - 0.32)
    speak(sB2, t, T.b2)
    show(problem, t, { cx: RX, cy: yB[0], s: SB, t0: T.b + 0.15 })
    show(paper, t, { cx: RX, cy: yB[1], s: SB, t0: T.b + 0.27 })
    show(retry, t, { cx: RX, cy: yB[2], s: SB, t0: T.flag + 0.6 })
    ink.forEach((p, i) => {
      const a = T.write + i * 0.28
      p.line.style.opacity = String(prog(t, a, 0.2))
      p.line.style.transform = `translateX(${(1 - outCubic(prog(t, a, 0.4))) * -18}px)`
      if (p.ok) { const k = spring(t - T.flag - i * 0.1, 0.5, 2.8); p.ok.style.opacity = String(prog(t, T.flag + i * 0.1, 0.1)); p.ok.style.transform = `scale(${lerp(0.2, 1, k)})` }
      if (p.rect) { const k = spring(t - T.flag - 0.2, 0.45, 2.6); p.rect.style.opacity = String(prog(t, T.flag + 0.2, 0.1)); p.rect.style.transform = `scale(${lerp(1.3, 1, k)})` }
      if (p.badge) { const k = spring(t - T.flag - 0.4, 0.5, 3); p.badge.style.opacity = String(prog(t, T.flag + 0.4, 0.08)); p.badge.style.transform = `scale(${k})` }
      if (p.note) p.note.style.opacity = String(prog(t, T.flag + 0.55, 0.22))
    })

    // C: the ladder drops in rung by rung, the first one is pressed and opens into the nudge
    speak(sC1, t, T.c + 0.2, T.c2 - 0.3)
    speak(sC2, t, T.c2)
    rungs.forEach((p, i) => show(p, t, { cx: RX, cy: yC[i], s: 1.55, t0: T.c + 0.3 + i * 0.08, t1: T.nudge - 0.12 + (4 - i) * 0.03, press: i === 0 ? T.press : undefined, rot0: i % 2 ? 3 : -3 }))
    show(nudge, t, { cx: RX, cy: 540, s: 1.72, from: { cx: RX, cy: yC[0], s: 0.9 }, t0: T.nudge + 0.05 })

    // D: bigger hints cost coins, and the coins you earn fly into the counter
    speak(sD1, t, T.d + 0.2, T.d2 - 0.32)
    speak(sD2, t, T.d2)
    let count = start, bump = 1
    GAINS.forEach((n, b) => { const arr = T.coins + b * 0.5 + 0.48; if (t >= arr) { count += n; bump = 1 + 0.2 * Math.exp(-(t - arr) * 8) } })
    if (countNode) countNode.textContent = String(count)
    show(pill, t, { cx: PILL[0], cy: PILL[1], s: 2.3, t0: T.d + 0.12, bump })
    paid.forEach((p, i) => show(p, t, { cx: RX, cy: yD[i], s: 1.7, t0: T.d + 0.3 + i * 0.09, t1: T.d2 - 0.28 + i * 0.03, rot0: i % 2 ? -3 : 3 }))
    show(earn, t, { cx: EARN[0], cy: EARN[1], s: ES, t0: T.d2 + 0.1, rot0: 4 })
    coins.forEach(({ b, j, el }) => {
      const a = T.coins + b * 0.5 + j * 0.055
      const k = prog(t, a, 0.46), e = k * k * (3 - 2 * k)
      const sx = EARN[0] + earn.w * ES * 0.34, sy = EARN[1] + earn.h * ES * (-0.2 + b * 0.27)
      const mx = (sx + PILL[0]) / 2 - 190 + j * 40, my = Math.min(sy, PILL[1]) - 60 - j * 30
      const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * PILL[0]
      const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my + e * e * PILL[1]
      el.style.opacity = String(k <= 0 || k >= 1 ? 0 : 1)
      el.style.transform = `translate(${x - 20}px, ${y - 20}px) scale(${lerp(1.5, 0.9, e)})`
    })

    // E: a similar problem with AI off
    speak(sE, t, T.e + 0.25)
    twin.forEach((p, i) => show(p, t, { cx: RX, cy: yE[i], s: 1.4, t0: T.e + 0.32 + i * 0.12, rot0: [5, -4, 3][i] }))

    // F: the three subjects fan out like a hand of cards
    speak(sF, t, T.f + 0.2, 1e9, 0.07)
    tiles.forEach((p, i) => show(p, t, { cx: 960 + (i - 1) * 430, cy: 650 + Math.abs(i - 1) * 22, s: 2.1, from: { cx: 960, cy: 760, s: 1.2 }, t0: T.f + 0.3 + i * 0.07, rot0: (i - 1) * 26, rot1: (i - 1) * 6, f: 1.9 }))

    // G: close on green
    const gk = outCubic(prog(t, T.g + 0.1, 1.1))
    rings.forEach((d, i) => {
      const r = Number(d.dataset.r) * lerp(0.6, 1, gk)
      Object.assign(d.style, { width: r * 2 + 'px', height: r * 2 + 'px', left: 1560 - r + 'px', top: 250 - r + 'px', opacity: String(prog(t, T.g + 0.15 + (3 - i) * 0.08, 0.3)) })
    })
    show(endP, t, { cx: 960, cy: 480, s: 1, from: { cx: 960, cy: 480, s: 2.2 }, t0: T.g + 0.35, f: 2.4 })
    ring(impactG, t, T.g + 0.47, 960, 480, 700)
    speak(sG, t, T.g + 1.1, 1e9, 0.09)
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
