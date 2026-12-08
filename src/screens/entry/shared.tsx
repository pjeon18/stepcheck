import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { create } from 'zustand'
import { Dots, pop } from '../../components/ui'
import { Icon } from '../../components/icons'
import { useStore } from '../../lib/store'

export const fs = (n: number) => `calc(${n}px * var(--ts))`

export type Stuck = 'thesis' | 'documents' | 'sourcing' | 'context' | 'counter'
export type HelpKind = 'questions' | 'weak' | 'explain'
export type SetupSubject = 'algebra' | 'fractions' | 'chemistry' | 'biology' | 'social'
export type ResultKind = 'outline' | 'paragraph' | 'essay'

export const WEAK_PROMPT = 'write my DBQ about the industrial revolution'

type EntryState = {
  // setup
  subject: SetupSubject | null
  // prompt coach
  checks: boolean[]
  stuck: Stuck | null
  raw: string
  thesis: string
  docs: number[]
  help: HelpKind | null
  edited: string | null
  followUps: string[]
  // essay studio
  prompt: string
  fromCoach: boolean
  outline: Record<string, string>
  rewrites: Record<string, string[]>
  rewarded: Record<string, boolean>
  set: (p: Partial<EntryState>) => void
}

/** Entry-area state that the main store has no slot for. Not persisted. */
export const useEntry = create<EntryState>((set) => ({
  subject: null,
  checks: [false, false, false, false],
  stuck: null,
  raw: WEAK_PROMPT,
  thesis: '',
  docs: [],
  help: null,
  edited: null,
  followUps: [],
  prompt: '',
  fromCoach: false,
  outline: {},
  rewrites: {},
  rewarded: {},
  set: (p) => set(p),
}))

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

export function listDocs(docs: number[]) {
  const d = [...docs].sort((a, b) => a - b)
  if (d.length === 0) return ''
  if (d.length === 1) return `Document ${d[0]}`
  return `Documents ${d.slice(0, -1).join(', ')} and ${d[d.length - 1]}`
}

/** Leaves the entry flow for the social studies work screen. */
export function toDraft() {
  const s = useStore.getState()
  s.home('home')
  s.go('work', { subject: 'social' })
}

// ---------- small pieces ----------
export function Brand({ size = 26 }: { size?: number }) {
  return (
    <span className="row" style={{ gap: 10 }}>
      <span style={{ width: size + 10, height: size + 10, borderRadius: 12, background: 'var(--green)', boxShadow: '0 3px 0 var(--green-edge)', color: '#fff', display: 'grid', placeItems: 'center' }}>
        <Icon name="check" size={size - 4} stroke={3.2} />
      </span>
      <span style={{ fontSize: size, fontWeight: 900, letterSpacing: '-0.01em' }}>StepCheck</span>
    </span>
  )
}

export function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return (
    <button aria-label={label} onClick={onClick} style={{ width: 46, height: 46, borderRadius: '50%', background: 'var(--surface)', boxShadow: '0 3px 0 var(--line)', display: 'grid', placeItems: 'center', flex: 'none' }}>
      <Icon name="back" />
    </button>
  )
}

/** Top row for the stepped modules: back, progress, and an optional action on the right. */
export function StepTop({ step, total, onBack, right }: { step: number; total: number; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="row between" style={{ height: 52 }}>
      <BackButton onClick={onBack} />
      <Dots step={step} total={total} />
      <div style={{ minWidth: 46, display: 'flex', justifyContent: 'flex-end' }}>{right}</div>
    </div>
  )
}

export function Tick({ on, size = 30 }: { on: boolean; size?: number }) {
  return (
    <span style={{ width: size, height: size, flex: 'none', borderRadius: 10, border: `2.5px solid ${on ? 'var(--green)' : 'var(--line-strong)'}`, background: on ? 'var(--green)' : 'var(--surface)', color: '#fff', display: 'grid', placeItems: 'center', transition: 'background 120ms, border-color 120ms' }}>
      {on && (
        <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={pop} style={{ display: 'grid' }}>
          <Icon name="check" size={size - 10} stroke={3.4} />
        </motion.span>
      )}
    </span>
  )
}

export function CheckRow({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button role="checkbox" aria-checked={on} className={`card press ${on ? 'selected' : ''}`} onClick={() => onChange(!on)} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px' }}>
      <Tick on={on} />
      <span className="t-body" style={{ fontWeight: 700 }}>
        {children}
      </span>
    </button>
  )
}

/** A pill that can be picked. Used for single and multi choice rows. */
export function Pick({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      aria-pressed={on}
      onClick={onClick}
      animate={{ scale: on ? 1.03 : 1 }}
      transition={pop}
      style={{ minHeight: 46, padding: '0 18px', borderRadius: 999, fontWeight: 800, fontSize: fs(16.5), display: 'inline-flex', alignItems: 'center', gap: 8, background: on ? 'var(--green-tint)' : 'var(--surface)', color: on ? 'var(--green-ink)' : 'var(--ink-2)', border: `2px solid ${on ? 'var(--green)' : 'var(--line-strong)'}`, borderBottomWidth: 4 }}
    >
      {on && <Icon name="check" size={17} stroke={3.2} />}
      {children}
    </motion.button>
  )
}

/** A large tappable choice with an icon tile, a title and one sentence. */
export function Choice({ on, onClick, icon, title, sub, right, locked }: { on: boolean; onClick: () => void; icon?: string; title: string; sub?: string; right?: ReactNode; locked?: boolean }) {
  return (
    <motion.button aria-pressed={on} className={`card press ${on ? 'selected' : ''} ${locked ? 'locked' : ''}`} onClick={onClick} animate={{ scale: on ? 1.012 : 1 }} transition={pop} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px' }}>
      {icon && (
        <span style={{ width: 50, height: 50, flex: 'none', borderRadius: 14, display: 'grid', placeItems: 'center', background: on ? 'var(--green)' : 'var(--surface-2)', color: on ? '#fff' : 'var(--ink-2)', transition: 'background 140ms' }}>
          <Icon name={locked ? 'lock' : icon} size={25} />
        </span>
      )}
      <span className="grow col" style={{ gap: 2 }}>
        <span className="t-h3">{title}</span>
        {sub && <span className="t-sm t-muted">{sub}</span>}
      </span>
      {right}
    </motion.button>
  )
}
