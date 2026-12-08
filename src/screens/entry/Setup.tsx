import { motion } from 'framer-motion'
import { Coin, Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { FILL, Screen, Segmented, SettingRow, Toggle, pop, spring } from '../../components/ui'
import { COSTS, HELP_LEVELS, type SubjectId } from '../../lib/content'
import { useStore, type Band, type InputMode } from '../../lib/store'
import { Choice, StepTop, fs, useEntry, type SetupSubject } from './shared'

const TOTAL = 4

const BANDS: { value: Band; title: string; sub: string }[] = [
  { value: '6-8', title: 'Grades 6–8', sub: 'Middle school' },
  { value: '9-12', title: 'Grades 9–12', sub: 'High school' },
]

const SUBJECTS: { id: SetupSubject; title: string; sub: string; glyph: string; maps: SubjectId; soon?: boolean }[] = [
  { id: 'algebra', title: 'Algebra', sub: 'Equations, expressions, and steps', glyph: 'x²', maps: 'algebra' },
  { id: 'fractions', title: 'Fractions', sub: 'Add, subtract, and compare', glyph: '½', maps: 'algebra', soon: true },
  { id: 'chemistry', title: 'Chemistry', sub: 'Balance equations and check each step', glyph: 'H₂O', maps: 'chemistry' },
  { id: 'biology', title: 'Biology', sub: 'Explain how living systems work', glyph: 'Bio', maps: 'chemistry', soon: true },
  { id: 'social', title: 'Social Studies', sub: 'Build arguments from sources and evidence', glyph: 'Aa', maps: 'social' },
]

const USES: { id: 'understand' | 'check' | 'fast'; title: string; sub: string; icon: string }[] = [
  { id: 'understand', title: 'To understand a concept', sub: 'When I don’t get it yet', icon: 'bulb' },
  { id: 'check', title: 'To check my answer', sub: 'After I’ve tried', icon: 'check' },
  { id: 'fast', title: 'To get the answer fast', sub: 'When I’m short on time', icon: 'clock' },
]

const INPUTS: { id: InputMode; title: string; sub: string; icon: string }[] = [
  { id: 'pen', title: 'Pen', sub: 'Handwrite on the canvas', icon: 'pen' },
  { id: 'type', title: 'Type', sub: 'Use the keyboard', icon: 'keyboard' },
  { id: 'speak', title: 'Speak', sub: 'Say your steps', icon: 'mic' },
]

/** The starting help level each answer asks for, before the district ceiling is applied. */
const WANT = { understand: 2, check: 1, fast: 0 } as const
const START = [
  { title: 'Start with free hints', body: 'Hints 1 and 2 are free any time. They point you to where to look, and you do the solving.' },
  { title: 'Hints and step checks', body: 'Hints 1 and 2 are free any time, and StepCheck checks each step you write.' },
  { title: 'Hints and worked examples', body: `Hints 1 and 2 are free any time. Concept reminders cost ${COSTS.concept} coin and worked examples cost ${COSTS.example}.` },
]

export function Setup({ params }: { params: Record<string, any> }) {
  const s = useStore()
  const subject = useEntry((e) => e.subject)
  const setEntry = useEntry((e) => e.set)
  const step = Math.min(TOTAL, Math.max(1, Number(params.step) || 1))
  const to = (n: number) => s.replace('setup', { step: n })
  const back = () => (step > 1 ? to(step - 1) : s.back())
  const picked = SUBJECTS.find((x) => x.id === subject)

  const start = () => {
    s.set({ onboarded: true })
    s.home('home')
    s.go('work', { subject: picked?.maps ?? 'algebra' })
  }

  let body: React.ReactNode = null
  let footer: React.ReactNode = null

  if (step === 1) {
    body = (
      <>
        <h1 className="t-h1">What are you working on?</h1>
        <p className="t-body t-muted">Pick your grades and subject.</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {BANDS.map((b) => (
            <Choice key={b.value} on={s.band === b.value} onClick={() => s.set({ band: b.value })} title={b.title} sub={b.sub} />
          ))}
        </div>
        <h2 className="t-h2" style={{ marginTop: 10 }}>
          Subject
        </h2>
        <div className="col" style={{ gap: 12 }}>
          {SUBJECTS.map((x) => (
            <SubjectRow key={x.id} x={x} on={subject === x.id} onClick={() => setEntry({ subject: x.id })} />
          ))}
        </div>
        {picked?.soon && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="t-sm t-muted">
            {picked.title} is not built in this prototype yet, so you will start in {picked.maps === 'algebra' ? 'Algebra' : 'Chemistry'} for now.
          </motion.p>
        )}
      </>
    )
    footer = (
      <button className="btn block" disabled={!subject} onClick={() => to(2)}>
        Next
      </button>
    )
  }

  if (step === 2) {
    body = (
      <>
        <h1 className="t-h1">How do you use AI for homework?</h1>
        <p className="t-body t-muted">Be honest. There are no wrong answers.</p>
        <div className="col" style={{ gap: 14, marginTop: 6 }}>
          {USES.map((u) => (
            <Choice key={u.id} on={s.aiUse === u.id} onClick={() => s.set({ aiUse: u.id })} icon={u.icon} title={u.title} sub={u.sub} />
          ))}
        </div>
        <div className="note plain" style={{ marginTop: 6 }}>
          <Icon name="bulb" />
          <span>This only sets your starting hints. You can change it later.</span>
        </div>
      </>
    )
    footer = (
      <button className="btn block" disabled={!s.aiUse} onClick={() => to(3)}>
        Next
      </button>
    )
  }

  if (step === 3) {
    body = (
      <>
        <h1 className="t-h1">How do you like to work?</h1>
        <p className="t-body t-muted">Pick what feels easiest. You can change this any time.</p>

        <h2 className="t-h3" style={{ marginTop: 8 }}>
          How will you write your steps?
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {INPUTS.map((i) => {
            const on = s.a11y.input === i.id
            return (
              <motion.button key={i.id} aria-pressed={on} className={`card press ${on ? 'selected' : ''}`} animate={{ scale: on ? 1.02 : 1 }} transition={pop} onClick={() => s.setA11y({ input: i.id })} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 18 }}>
                <span style={{ width: 50, height: 50, borderRadius: 14, display: 'grid', placeItems: 'center', background: on ? 'var(--green)' : 'var(--surface-2)', color: on ? '#fff' : 'var(--ink-2)', transition: 'background 140ms' }}>
                  <Icon name={i.icon} size={25} />
                </span>
                <span className="t-h3">{i.title}</span>
                <span className="t-sm t-muted">{i.sub}</span>
              </motion.button>
            )
          })}
        </div>

        <h2 className="t-h3" style={{ marginTop: 8 }}>
          Text size
        </h2>
        <div style={{ overflowX: 'auto' }} className="scroll">
          <Segmented
            id="setup-text"
            size="sm"
            value={s.a11y.textSize}
            onChange={(v) => s.setA11y({ textSize: v })}
            options={[
              { value: 0 as const, label: 'Small' },
              { value: 1 as const, label: 'Default' },
              { value: 2 as const, label: 'Large' },
              { value: 3 as const, label: 'Extra large' },
            ]}
          />
        </div>
        <div className="card flat col" style={{ gap: 6, background: 'var(--paper)' }}>
          <span className="t-sm t-muted">Preview</span>
          <motion.span layout transition={spring} style={{ fontSize: fs(28), fontWeight: 800, display: 'block' }}>
            Solve: 2x + 6 = 14
          </motion.span>
        </div>

        <div className="card flat" style={{ padding: '4px 20px' }}>
          <SettingRow title="Read hints aloud" sub="Plays a spoken version with captions">
            <Toggle on={s.a11y.readAloud} onChange={(v) => s.setA11y({ readAloud: v })} label="Read hints aloud" />
          </SettingRow>
        </div>
      </>
    )
    footer = (
      <>
        <button className="btn block" onClick={() => to(4)}>
          Next
        </button>
        <button className="btn ghost block" onClick={() => to(4)}>
          Skip for now
        </button>
      </>
    )
  }

  if (step === 4) {
    const ceiling = s.district.ceiling[s.band]
    const want = WANT[s.aiUse ?? 'check']
    const level = Math.min(want, ceiling)
    const lowered = level < want
    const grades = s.band === '6-8' ? 'grades 6–8' : 'grades 9–12'
    body = (
      <>
        <div className="row" style={{ gap: 20 }}>
          <Mascot mood="cheer" size={124} />
          <h1 className="t-h1 grow">Here’s where you start</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.08 }} className="card col" style={{ gap: 10, padding: 24 }}>
          <span className="t-sm t-muted">Your help level</span>
          <h2 className="t-h1" style={{ color: 'var(--green-ink)' }}>
            {START[level].title}
          </h2>
          <p className="t-body">{START[level].body}</p>
          {s.aiUse === 'fast' && !lowered && <p className="t-body t-muted">Being short on time happens to everyone. Free hints get you moving quickly, and the answer is still there once you have earned the coins for it.</p>}
          {lowered && (
            <div className="note plain">
              <Icon name="school" />
              <span>
                Your district keeps help for {grades} at “{HELP_LEVELS[ceiling]}”, so you start there.
              </span>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.16 }} className="card row" style={{ gap: 18, padding: 24 }}>
          <motion.span initial={{ scale: 0.4, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...pop, delay: 0.3 }} style={{ display: 'grid' }}>
            <Coin size={60} />
          </motion.span>
          <div className="col grow" style={{ gap: 2 }}>
            <h2 className="t-h2">You start with {s.coins} coins</h2>
            <p className="t-body t-muted">Earn more by showing your steps.</p>
          </div>
        </motion.div>

        <p className="t-sm t-muted">
          Your school district sets the highest level of help available. For {grades} that is “{HELP_LEVELS[ceiling]}”.
        </p>
      </>
    )
    footer = (
      <button className="btn block" onClick={start}>
        Start my first problem
      </button>
    )
  }

  return (
    <Screen top={<StepTop step={step} total={TOTAL} onBack={back} />} footer={footer}>
      {body}
    </Screen>
  )
}

function SubjectRow({ x, on, onClick }: { x: (typeof SUBJECTS)[number]; on: boolean; onClick: () => void }) {
  return (
    <motion.button aria-pressed={on} className={`card press ${on ? 'selected' : ''}`} onClick={onClick} animate={{ scale: on ? 1.012 : 1 }} transition={pop} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px' }}>
      <span style={{ width: 54, height: 50, flex: 'none', borderRadius: 14, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 18, background: x.soon ? 'var(--surface-2)' : FILL[x.maps][0], color: x.soon ? 'var(--ink-2)' : '#fff' }}>{x.glyph}</span>
      <span className="grow col" style={{ gap: 2 }}>
        <span className="t-h3">{x.title}</span>
        <span className="t-sm t-muted">{x.sub}</span>
      </span>
      {x.soon && <span className="chip">Coming soon in this prototype</span>}
    </motion.button>
  )
}
