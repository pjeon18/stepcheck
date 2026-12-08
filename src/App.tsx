import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { DefineSheet, Toasts } from './components/ui'
import { useStore } from './lib/store'
import { entryScreens } from './screens/entry'
import { staffScreens } from './screens/staff'
import { studentScreens } from './screens/student'

const SCREENS: Record<string, React.FC<{ params: Record<string, any> }>> = { ...entryScreens, ...staffScreens, ...studentScreens }
const LANDSCAPE = new Set(['landing', 'districts', 'signin', 'staff'])
const TEXT = [0.9, 1, 1.14, 1.3]
// Aluminium edge (3px) plus the black glass border (22px) on each side.
const FRAME = 50
const LINE = [1.4, 1.6, 1.85]

function useFit(w: number, h: number) {
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 40) / (w + FRAME), (window.innerHeight - 250) / (h + FRAME)))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [w, h])
  return scale
}

export default function App() {
  const stack = useStore((s) => s.stack)
  const a11y = useStore((s) => s.a11y)
  const route = stack[stack.length - 1]
  const landscape = LANDSCAPE.has(route.name)
  const [w, h] = landscape ? [1180, 820] : [820, 1180]
  const scale = useFit(w, h)
  const Comp = SCREENS[route.name] ?? SCREENS.home
  const depth = useRef(stack.length)
  const dir = stack.length >= depth.current ? 1 : -1
  useEffect(() => {
    depth.current = stack.length
  }, [stack.length])
  const staff = route.name === 'staff'
  const themed = !landscape

  return (
    <MotionConfig reducedMotion={a11y.reduceMotion ? 'always' : 'user'}>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <div style={{ width: (w + FRAME) * scale, height: (h + FRAME) * scale }}>
          <div
            style={{
              position: 'relative',
              width: w + FRAME,
              height: h + FRAME,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              padding: 3,
              borderRadius: 58,
              background: 'linear-gradient(145deg, #e4e6e1 0%, #9a9e98 22%, #d3d6d0 48%, #8b908a 74%, #c4c7c1 100%)',
              boxShadow: '0 40px 80px rgba(30,45,35,0.30), 0 12px 24px rgba(30,45,35,0.16)',
            }}
          >
            {/* hardware buttons */}
            <span style={{ position: 'absolute', top: -4, right: 96, width: 78, height: 5, borderRadius: '4px 4px 0 0', background: 'linear-gradient(#c9ccc6, #8f948e)' }} />
            <span style={{ position: 'absolute', right: -4, top: 110, width: 5, height: 62, borderRadius: '0 4px 4px 0', background: 'linear-gradient(90deg, #8f948e, #c9ccc6)' }} />
            <span style={{ position: 'absolute', right: -4, top: 184, width: 5, height: 62, borderRadius: '0 4px 4px 0', background: 'linear-gradient(90deg, #8f948e, #c9ccc6)' }} />
            <div style={{ position: 'relative', width: '100%', height: '100%', padding: 22, borderRadius: 55, background: '#0a0b0a', boxShadow: 'inset 0 0 0 1.5px #2a2d2a, inset 0 0 6px rgba(255,255,255,0.08)' }}>
            {/* front camera */}
            <span style={{ position: 'absolute', top: 7, left: '50%', marginLeft: -4.5, width: 9, height: 9, borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #3b4a66 0%, #141a26 45%, #050607 100%)', boxShadow: '0 0 0 1.5px #161816' }} />
            <div
              id="device"
              data-theme={themed ? a11y.appearance : 'light'}
              data-font={themed && a11y.dyslexia ? 'dyslexia' : undefined}
              data-motion={a11y.reduceMotion ? 'reduce' : undefined}
              style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 32, overflow: 'hidden', background: 'var(--bg)', color: 'var(--ink)', fontFamily: 'var(--font)', ['--ts' as any]: themed ? TEXT[a11y.textSize] : 1, ['--lh' as any]: themed ? LINE[a11y.lineSpacing] : 1.4 }}
            >
              <StatusBar pad={landscape ? 48 : 60} />
              <div style={{ position: 'absolute', inset: '34px 0 0 0' }}>
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                  <motion.div
                    key={stack.length + route.name + (route.params?.step ?? '') + (staff ? '' : (route.params?.kind ?? ''))}
                    custom={dir}
                    initial={{ opacity: 0, x: 44 * dir }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -22 * dir, transition: { x: { duration: 0.22, ease: [0.4, 0, 1, 1] }, opacity: { duration: 0.14 } } }}
                    transition={{ x: { type: 'spring', stiffness: 440, damping: 42 }, opacity: { duration: 0.2, ease: 'easeOut' } }}
                    style={{ position: 'absolute', inset: 0, zoom: landscape ? 1.1 : 1.2 }}
                  >
                    <Comp params={route.params ?? {}} />
                  </motion.div>
                </AnimatePresence>
              </div>
              <Toasts />
              <DefineSheet />
              {/* glass sheen */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50, background: 'linear-gradient(125deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 28%)', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.5)', borderRadius: 32 }} />
            </div>
            </div>
          </div>
        </div>
        <DemoBar />
      </div>
    </MotionConfig>
  )
}

function StatusBar({ pad }: { pad: number }) {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 34, padding: `10px ${pad}px 0`, display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: 'var(--ink)', zIndex: 5 }}>
      <span>9:41 &nbsp;Sun Nov 15</span>
      <span>100%</span>
    </div>
  )
}

/** Jump links. They sit outside the iPad so they never look like part of the product. */
type Page = [string, string, Record<string, any>?]
const GROUPS: [string, Page[]][] = [
  [
    'Student app',
    [
      ['Home', 'home'],
      ['Algebra', 'work', { subject: 'algebra' }],
      ['Chemistry', 'work', { subject: 'chemistry' }],
      ['Social studies', 'work', { subject: 'social' }],
      ['Hints', 'ladder', { subject: 'algebra' }],
      ['Similar problem', 'twin', { idx: 0 }],
      ['Coins', 'coins'],
      ['Accessibility', 'a11y'],
    ],
  ],
  [
    '1. Curriculum-aligned AI assistance and classroom integration',
    [
      ['Teacher materials', 'staff', { tab: 'materials' }],
      ['Assigned work', 'assigned'],
      ['Class progress', 'staff', { tab: 'progress' }],
    ],
  ],
  [
    '2. Administrator and teacher guardrails and oversight',
    [
      ['District settings', 'staff', { tab: 'settings' }],
      ['District insights', 'staff', { tab: 'insights' }],
      ['School sign-in', 'landing'],
    ],
  ],
  [
    '3. AI literacy and safety education',
    [
      ['AI safety lesson', 'safety', { step: 1 }],
      ['Prompt coach', 'coach', { step: 1 }],
      ['Student setup', 'setup', { step: 1 }],
    ],
  ],
]

function DemoBar() {
  const s = useStore()
  const route = s.stack[s.stack.length - 1]
  const b: React.CSSProperties = { height: 30, padding: '0 12px', borderRadius: 9, fontSize: 13, fontWeight: 800, color: '#1b211d', background: '#e7e9e0' }
  const on: React.CSSProperties = { ...b, background: '#1b211d', color: '#fff' }
  const quiet: React.CSSProperties = { ...b, background: 'transparent', color: '#4f5c53', padding: '0 8px' }
  const open = (name: string, params?: Record<string, any>) => {
    if (name === 'home' || name === 'landing' || name === 'staff') return s.home(name, params)
    s.home('home')
    useStore.getState().go(name, params)
  }
  const active = (name: string, params?: Record<string, any>) => route.name === name && (['subject', 'tab'] as const).every((k) => (params?.[k] ?? route.params?.[k] ?? '') === (route.params?.[k] ?? (name === 'staff' && k === 'tab' ? 'settings' : '')))
  const [film, setFilm] = useState(false)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(440px, 100%), 1fr))', gap: '10px 28px', width: 'min(1040px, calc(100vw - 32px))' }}>
      {GROUPS.map(([title, pages]) => (
        <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', alignContent: 'flex-start' }}>
          <span style={{ width: '100%', fontSize: 13, fontWeight: 800, color: '#1b211d' }}>{title}</span>
          {pages.map(([label, name, params]) => (
            <button key={label} style={active(name, params) ? on : b} onClick={() => open(name, params)}>
              {label}
            </button>
          ))}
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', gridColumn: '1 / -1' }}>
      <button style={{ ...b, background: '#0a8035', color: '#fff' }} onClick={() => setFilm(true)}>
        Watch the film
      </button>
      {film && <Film close={() => setFilm(false)} />}
      <button style={quiet} onClick={() => s.setCoins(s.coins + 10)}>
        +10 coins
      </button>
      <button style={quiet} onClick={() => s.setCoins(0)}>
        0 coins
      </button>
      <button style={quiet} onClick={s.resetAll}>
        Restart
      </button>
      </div>
    </div>
  )
}

/** The product film, over the whole page. It closes on Escape or a click outside the video. */
function Film({ close }: { close: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close])
  const base = import.meta.env.BASE_URL
  const link: React.CSSProperties = { color: 'inherit' }
  return (
    <motion.div
      role="dialog"
      aria-label="StepCheck film"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onClick={close}
      style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,14,11,0.88)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}
    >
      <motion.video
        initial={{ scale: 0.96, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        src={base + 'stepcheck.mp4'}
        poster={base + 'stepcheck-poster.jpg'}
        controls
        autoPlay
        playsInline
        style={{ width: 'min(1120px, 100%)', maxHeight: 'calc(100vh - 150px)', aspectRatio: '16 / 9', borderRadius: 16, background: '#000', boxShadow: '0 30px 80px rgba(0,0,0,0.5)' }}
      />
      <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'center', fontSize: 12.5, fontWeight: 700, color: 'rgba(255,255,255,0.62)' }}>
        <span>
          Motivate Me by Mixaund |{' '}
          <a style={link} href="https://mixaund.bandcamp.com" target="_blank" rel="noreferrer">
            https://mixaund.bandcamp.com
          </a>
        </span>
        <span>
          Royalty Free Music by{' '}
          <a style={link} href="https://www.free-stock-music.com" target="_blank" rel="noreferrer">
            https://www.free-stock-music.com
          </a>
        </span>
        <button onClick={close} style={{ height: 32, padding: '0 14px', borderRadius: 10, fontSize: 13.5, fontWeight: 800, color: '#fff', background: 'rgba(255,255,255,0.16)' }}>
          Close
        </button>
      </div>
    </motion.div>
  )
}
