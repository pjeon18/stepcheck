import { AnimatePresence, motion, useSpring, useTransform } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { GLOSSARY } from '../lib/content'
import { useStore } from '../lib/store'
import { Coin, Icon } from './icons'

// ---------- small shared UI state (not persisted) ----------
type Line = { t: number; text: string }
export const useUi = create<{
  term: string | null
  define: (t: string | null) => void
  speaking: boolean
  caption: string
  elapsed: number
  total: number
  rate: number
  transcript: Line[]
  set: (p: any) => void
}>((set) => ({ term: null, define: (term) => set({ term }), speaking: false, caption: '', elapsed: 0, total: 0, rate: 1, transcript: [], set: (p) => set(p) }))

export const spring = { type: 'spring', stiffness: 420, damping: 30 } as const
export const pop = { type: 'spring', stiffness: 520, damping: 22 } as const

// ---------- layout ----------
/** One gradient and a darker pressed edge per subject, used wherever a subject is shown. */
export const FILL: Record<string, [string, string]> = {
  algebra: ['var(--grad-coral)', '#b0264f'],
  chemistry: ['var(--grad-blue)', '#2456b3'],
  social: ['var(--grad-violet)', '#9a2c91'],
}

export function Screen({ top, footer, children, pad = 60, gap = 18, center = false }: { top?: ReactNode; footer?: ReactNode; children: ReactNode; pad?: number; gap?: number; center?: boolean }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)' }}>
      {top && <div style={{ padding: `14px ${pad}px 0` }}>{top}</div>}
      <div className="scroll" style={{ flex: 1, minHeight: 0, padding: `18px ${pad}px 24px`, display: 'flex', flexDirection: 'column', gap, justifyContent: center ? 'center' : undefined }}>
        {children}
      </div>
      {footer && <div style={{ padding: `12px ${pad}px 34px`, display: 'flex', flexDirection: 'column', gap: 14, background: 'var(--bg)' }}>{footer}</div>}
    </div>
  )
}

export function TopBar({ title, onBack, right, coins = true }: { title?: string; onBack?: (() => void) | false; right?: ReactNode; coins?: boolean }) {
  const back = useStore((s) => s.back)
  return (
    <div className="row between" style={{ height: 52 }}>
      <div className="row" style={{ gap: 14 }}>
        {onBack !== false && (
          <button aria-label="Back" onClick={onBack || back} style={{ width: 46, height: 46, borderRadius: 999, background: 'var(--surface)', boxShadow: '0 3px 0 var(--line)', display: 'grid', placeItems: 'center' }}>
            <Icon name="back" />
          </button>
        )}
        {title && <span className="t-h3" style={{ color: 'var(--ink-2)' }}>{title}</span>}
      </div>
      <div className="row">
        {right}
        {coins && <CoinPill />}
      </div>
    </div>
  )
}

export function CoinPill({ static: isStatic = false }: { static?: boolean }) {
  const coins = useStore((s) => s.coins)
  const go = useStore((s) => s.go)
  const current = useStore((s) => s.stack[s.stack.length - 1].name)
  const sp = useSpring(coins, { stiffness: 120, damping: 20 })
  const shown = useTransform(sp, (v) => Math.round(v).toString())
  const [bump, setBump] = useState(0)
  const first = useRef(true)
  useEffect(() => {
    sp.set(coins)
    if (first.current) first.current = false
    else setBump((b) => b + 1)
  }, [coins])
  return (
    <motion.button
      key={bump}
      initial={bump ? { scale: 1.18 } : false}
      animate={{ scale: 1 }}
      transition={pop}
      onClick={() => !isStatic && current !== 'coins' && go('coins')}
      aria-label={`${coins} coins. Open coins.`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 46, padding: '0 16px 0 10px', borderRadius: 999, background: 'var(--grad-gold)', color: '#fff', fontWeight: 900, fontSize: 'calc(20px * var(--ts))', textShadow: '0 1px 0 rgba(120,60,0,0.45)', boxShadow: '0 3px 0 var(--gold-edge)' }}
    >
      <Coin size={24} />
      <motion.span>{shown}</motion.span>
    </motion.button>
  )
}

// ---------- controls ----------
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} style={{ width: 64, height: 38, borderRadius: 999, background: on ? 'var(--green)' : 'var(--ink-3)', boxShadow: `inset 0 -3px 0 ${on ? 'var(--green-edge)' : 'rgba(0,0,0,0.12)'}`, position: 'relative', flex: 'none', transition: 'background 160ms' }}>
      <motion.span layout transition={spring} style={{ position: 'absolute', top: 4, left: on ? 30 : 4, width: 30, height: 28, borderRadius: 999, background: '#fff', boxShadow: '0 2px 0 rgba(0,0,0,0.18)' }} />
      <span className="sr-only">{on ? 'On' : 'Off'}</span>
    </button>
  )
}

export function Segmented<T extends string | number>({ value, options, onChange, size = 'md', id }: { value: T; options: { value: T; label: string; icon?: string }[]; onChange: (v: T) => void; size?: 'sm' | 'md'; id: string }) {
  const h = size === 'sm' ? 40 : 50
  return (
    <div role="tablist" style={{ display: 'inline-flex', padding: 4, borderRadius: 999, background: 'var(--surface-2)', gap: 2 }}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button key={String(o.value)} role="tab" aria-selected={active} onClick={() => onChange(o.value)} style={{ position: 'relative', height: h, padding: size === 'sm' ? '0 14px' : '0 22px', borderRadius: 12, fontWeight: 800, fontSize: `calc(${size === 'sm' ? 15 : 17}px * var(--ts))`, color: active ? 'var(--bg)' : 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
            {active && <motion.span layoutId={`seg-${id}`} transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)', boxShadow: '0 3px 0 #000' }} />}
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {o.icon && <Icon name={o.icon} size={19} />}
              {o.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Bar({ value, max, color = 'var(--green)', height = 12 }: { value: number; max: number; color?: string; height?: number }) {
  return (
    <div style={{ height, borderRadius: 999, background: 'var(--surface-2)', border: '1px solid var(--line)', overflow: 'hidden' }} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <motion.div initial={false} animate={{ width: `${Math.min(100, (value / max) * 100)}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} style={{ height: '100%', borderRadius: 999, background: color }} />
    </div>
  )
}

export function Dots({ step, total }: { step: number; total: number }) {
  return (
    <div className="row" style={{ gap: 8 }} aria-label={`Step ${step} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <motion.span key={i} animate={{ background: i < step ? 'var(--green)' : 'var(--line)', width: i === step - 1 ? 56 : 36 }} transition={spring} style={{ height: 10, borderRadius: 999 }} />
      ))}
    </div>
  )
}

// ---------- overlays (rendered inside the device) ----------
export function Sheet({ open, onClose, children, center = false }: { open: boolean; onClose: () => void; children: ReactNode; center?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 50, background: 'rgba(20,30,24,0.46)', display: 'flex', alignItems: center ? 'center' : 'flex-end', justifyContent: 'center', padding: center ? 60 : 0 }}>
          <motion.div
            role="dialog"
            aria-modal
            onClick={(e) => e.stopPropagation()}
            initial={center ? { scale: 0.92, opacity: 0 } : { y: '100%' }}
            animate={center ? { scale: 1, opacity: 1 } : { y: 0 }}
            exit={center ? { scale: 0.96, opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            style={{ width: '100%', maxWidth: center ? 560 : undefined, background: 'var(--surface)', borderRadius: center ? 28 : '32px 32px 0 0', padding: center ? 32 : '14px 60px 40px', boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {!center && <span style={{ width: 54, height: 6, borderRadius: 999, background: 'var(--line-strong)', alignSelf: 'center', marginBottom: 6 }} />}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div style={{ position: 'absolute', top: 40, left: 0, right: 0, zIndex: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, pointerEvents: 'none' }} aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ y: -24, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -16, opacity: 0 }} transition={pop} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px 12px 14px', borderRadius: 999, fontWeight: 800, fontSize: 'calc(17px * var(--ts))', background: t.kind === 'earn' ? 'var(--gold)' : 'var(--ink)', color: t.kind === 'earn' ? '#3d2900' : 'var(--bg)', boxShadow: t.kind === 'earn' ? '0 4px 0 var(--gold-edge)' : '0 4px 0 rgba(0,0,0,0.3)' }}>
            {t.delta !== undefined && <Coin size={26} />}
            {t.delta !== undefined && <span>{t.delta > 0 ? `+${t.delta}` : `−${Math.abs(t.delta)}`}</span>}
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// ---------- tap-to-define ----------
const TERMS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length)
const TERM_RE = new RegExp(`\\b(${TERMS.join('|')})\\b`, 'i')

/** Renders text with glossary words underlined. Tapping one opens its definition. */
export function Rich({ children }: { children: string }) {
  const define = useUi((s) => s.define)
  const parts = children.split(new RegExp(TERM_RE.source, 'gi'))
  const seen = new Set<string>()
  return (
    <>
      {parts.map((p, i) => {
        const key = p.toLowerCase()
        if (GLOSSARY[key] && !seen.has(key)) {
          seen.add(key)
          return (
            <button key={i} className="term" onClick={() => define(key)} aria-label={`Define ${p}`}>
              {p}
            </button>
          )
        }
        return <span key={i}>{p}</span>
      })}
    </>
  )
}

export function DefineSheet() {
  const term = useUi((s) => s.term)
  const define = useUi((s) => s.define)
  const g = term ? GLOSSARY[term] : null
  return (
    <Sheet open={!!g} onClose={() => define(null)}>
      {g && (
        <>
          <div className="row" style={{ alignItems: 'baseline', gap: 12 }}>
            <h2 className="t-h1">{term}</h2>
            <span className="t-sm t-faint">{g.kind}</span>
          </div>
          <p className="t-body" style={{ fontSize: 'calc(21px * var(--ts))' }}>{g.def}</p>
          <div className="row" style={{ marginTop: 6 }}>
            <button className="btn secondary sm" onClick={() => speak(`${term}. ${g.def}`)}>
              <Icon name="speaker" size={19} /> Read aloud
            </button>
            <button className="btn sm" onClick={() => define(null)}>
              Close
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}

// ---------- read aloud (real speech synthesis, with a timed fallback) ----------
let timer: any = null
export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel()
  } catch {}
  clearInterval(timer)
  useUi.getState().set({ speaking: false })
}

export function speak(text: string) {
  stopSpeaking()
  const ui = useUi.getState()
  const sentences = text.match(/[^.?!]+[.?!]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text]
  const wps = 2.6 * ui.rate
  const durs = sentences.map((s) => Math.max(1.2, s.split(/\s+/).length / wps))
  const total = durs.reduce((a, b) => a + b, 0)
  let acc = 0
  const lines: Line[] = sentences.map((s, i) => {
    const l = { t: Math.round(acc), text: s }
    acc += durs[i]
    return l
  })
  ui.set({ speaking: true, caption: sentences[0], elapsed: 0, total, transcript: lines })
  const started = performance.now()
  timer = setInterval(() => {
    const e = (performance.now() - started) / 1000
    let i = lines.length - 1
    while (i > 0 && lines[i].t > e) i--
    useUi.getState().set({ elapsed: Math.min(e, total), caption: lines[i].text })
    if (e >= total + 0.3) stopSpeaking()
  }, 200)
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.rate = ui.rate
    window.speechSynthesis?.speak(u)
  } catch {}
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The Read aloud / Explain simpler pair that sits above any hint, plus the caption player. */
export function Support({ text, simpler, onSimpler }: { text: string; simpler?: boolean; onSimpler?: (v: boolean) => void }) {
  const ui = useUi()
  const go = useStore((s) => s.go)
  const auto = useStore((s) => s.a11y.readAloud)
  useEffect(() => {
    if (auto) speak(text)
    return stopSpeaking
  }, [text, auto])
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="row" style={{ gap: 10 }}>
        <button className={`btn sm ${ui.speaking ? '' : 'secondary'}`} onClick={() => (ui.speaking ? stopSpeaking() : speak(text))} aria-pressed={ui.speaking}>
          <Icon name={ui.speaking ? 'pause' : 'speaker'} size={19} /> {ui.speaking ? 'Reading aloud' : 'Read aloud'}
        </button>
        {onSimpler && (
          <button className={`btn sm ${simpler ? '' : 'secondary'}`} onClick={() => onSimpler(!simpler)} aria-pressed={simpler}>
            <Icon name="simpler" size={19} /> {simpler ? 'Showing simpler' : 'Explain simpler'}
          </button>
        )}
      </div>
      <AnimatePresence>
        {ui.speaking && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div className="card flat col" style={{ gap: 10, background: 'var(--ink)', color: 'var(--bg)', borderColor: 'var(--ink)' }}>
              <div className="row between">
                <div className="row" style={{ gap: 10 }}>
                  <Wave />
                  <span className="t-sm" style={{ opacity: 0.8 }}>
                    {mmss(ui.elapsed)} / {mmss(ui.total)}
                  </span>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <button className="chip" onClick={() => ui.set({ rate: ui.rate >= 1.5 ? 0.75 : ui.rate + 0.25 })} aria-label="Change reading speed">
                    {ui.rate}×
                  </button>
                  <button className="chip" onClick={() => go('transcript')}>
                    Show transcript
                  </button>
                </div>
              </div>
              <Bar value={ui.elapsed} max={ui.total || 1} height={8} />
              <p className="t-body" style={{ fontSize: 'calc(20px * var(--ts))' }}>{ui.caption}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Wave() {
  return (
    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center', height: 20 }}>
      {[0, 1, 2, 3].map((i) => (
        <motion.span key={i} animate={{ height: [6, 18, 8, 14, 6] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12 }} style={{ width: 4, borderRadius: 2, background: 'var(--green)' }} />
      ))}
    </span>
  )
}

/** A line of confetti-free celebration: a stamp that thumps in. */
export function Stamp({ children, color = 'var(--green)' }: { children: ReactNode; color?: string }) {
  return (
    <motion.span initial={{ scale: 2.2, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 10, border: `3px solid ${color}`, color, fontWeight: 900, fontSize: 'calc(15px * var(--ts))', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
      {children}
    </motion.span>
  )
}

export function SettingRow({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="row between" style={{ padding: '10px 0', gap: 20 }}>
      <div className="grow">
        <p className="t-body" style={{ fontWeight: 800 }}>{title}</p>
        {sub && <p className="t-sm t-muted">{sub}</p>}
      </div>
      {children}
    </div>
  )
}
