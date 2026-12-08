import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { Screen, Segmented, pop, spring } from '../../components/ui'
import { useStore } from '../../lib/store'
import { CheckRow, StepTop, fs } from './shared'

const TOTAL = 4

export function Safety({ params }: { params: Record<string, any> }) {
  const s = useStore()
  const step = Math.min(TOTAL, Math.max(1, Number(params.step) || 1))
  const [habits, setHabits] = useState([false, false, false])
  const ready = habits.every(Boolean)

  const toSetup = () => s.replace('setup', { step: 1 })
  const finish = () => {
    s.set({ safetyDone: true })
    toSetup()
  }
  const back = () => (step > 1 ? s.replace('safety', { step: step - 1 }) : s.back())

  return (
    <Screen
      top={
        <StepTop
          step={step}
          total={TOTAL}
          onBack={back}
          right={
            step < TOTAL && (
              <button className="btn ghost sm" onClick={toSetup}>
                Skip
              </button>
            )
          }
        />
      }
      footer={
        step < TOTAL ? (
          <button className="btn block" onClick={() => s.replace('safety', { step: step + 1 })}>
            Next
          </button>
        ) : (
          <>
            {!ready && <p className="t-sm t-muted" style={{ textAlign: 'center' }}>Tick all three habits to continue.</p>}
            <button className="btn block" disabled={!ready} onClick={finish}>
              Continue to setup
            </button>
          </>
        )
      }
    >
      {step === 1 && <WhatIsAI />}
      {step === 2 && <ChangedTheWorld />}
      {step === 3 && <InClass />}
      {step === 4 && <WhyStepCheck habits={habits} setHabits={setHabits} />}
    </Screen>
  )
}

// ---------- 1: next-word demo ----------
const EXAMPLES = [
  {
    stem: 'The cat sat on the',
    guesses: [
      { word: 'mat', pct: 62 },
      { word: 'sofa', pct: 21 },
      { word: 'roof', pct: 9 },
    ],
    truth: null as string | null,
    after: 'AI picks the most likely word. It has seen “the cat sat on the mat” many times, so that is its top guess.',
  },
  {
    stem: 'The capital of Australia is',
    guesses: [
      { word: 'Sydney', pct: 58 },
      { word: 'Canberra', pct: 31 },
      { word: 'Melbourne', pct: 8 },
    ],
    truth: 'Canberra',
    after: 'The most likely word is wrong this time. Sydney shows up near “Australia” more often, but the capital is Canberra. AI can sound sure and still be wrong.',
  },
]

function WhatIsAI() {
  const [ex, setEx] = useState(0)
  const [shown, setShown] = useState(0) // how many guesses are revealed
  const e = EXAMPLES[ex]
  const done = shown >= e.guesses.length

  useEffect(() => {
    if (shown === 0 || done) return
    const t = setTimeout(() => setShown((n) => n + 1), 520)
    return () => clearTimeout(t)
  }, [shown, done])

  const top = e.guesses[0]
  const topWrong = !!e.truth && top.word !== e.truth

  return (
    <>
      <h1 className="t-h1">What is AI?</h1>
      <p className="t-body t-muted">AI is software that finds patterns in lots of data to make predictions, like guessing the next word in a sentence.</p>

      <div className="card col" style={{ gap: 20, padding: 26 }}>
        <p style={{ margin: 0, fontSize: fs(30), fontWeight: 800, lineHeight: 1.3 }}>
          {e.stem}{' '}
          <span style={{ display: 'inline-block', minWidth: 120, padding: '0 12px', borderBottom: `4px solid ${shown ? (topWrong && done ? 'var(--red)' : 'var(--ink)') : 'var(--line-strong)'}`, textAlign: 'center', color: topWrong && done ? 'var(--red-edge)' : 'var(--ink)' }}>
            <AnimatePresence mode="wait">
              {shown > 0 ? (
                <motion.span key={top.word} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={pop} style={{ display: 'inline-block' }}>
                  {top.word}
                </motion.span>
              ) : (
                <span key="blank" style={{ color: 'var(--ink-3)' }}>
                  …
                </span>
              )}
            </AnimatePresence>
          </span>
        </p>

        {shown === 0 ? (
          <button className="btn" onClick={() => setShown(1)} style={{ alignSelf: 'flex-start' }}>
            <Icon name="bulb" size={21} /> See what AI guesses
          </button>
        ) : (
          <div className="col" style={{ gap: 14 }}>
            {e.guesses.map((g, i) => {
              const visible = i < shown
              const right = e.truth === g.word
              const wrong = !!e.truth && i === 0 && !right
              const color = !done || !e.truth ? 'var(--ink-2)' : right ? 'var(--green)' : wrong ? 'var(--red)' : 'var(--line-strong)'
              return (
                <motion.div key={g.word} initial={false} animate={{ opacity: visible ? 1 : 0.15 }} className="row" style={{ gap: 14 }}>
                  <span className="t-body" style={{ width: 118, fontWeight: 800 }}>
                    {g.word}
                  </span>
                  <div className="grow" style={{ height: 22, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                    <motion.div initial={false} animate={{ width: visible ? `${g.pct}%` : '0%' }} transition={{ type: 'spring', stiffness: 140, damping: 22 }} style={{ height: '100%', borderRadius: 999, background: color, transition: 'background 240ms' }} />
                  </div>
                  <span className="t-body" style={{ width: 52, textAlign: 'right', fontWeight: 800 }}>
                    {visible ? `${g.pct}%` : ''}
                  </span>
                  <span style={{ width: 96 }}>{done && e.truth && (right ? <span className="chip green">Correct</span> : wrong ? <span className="chip red">Top guess</span> : null)}</span>
                </motion.div>
              )
            })}
          </div>
        )}

        <AnimatePresence>
          {done && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="col" style={{ gap: 14 }}>
              <div className={`note ${topWrong ? 'red' : 'plain'}`}>
                <Icon name={topWrong ? 'warn' : 'bulb'} />
                <span>{e.after}</span>
              </div>
              <button
                className="btn secondary sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => {
                  setEx((ex + 1) % EXAMPLES.length)
                  setShown(0)
                }}
              >
                <Icon name="swap" size={18} /> {ex === 0 ? 'Try another sentence' : 'Back to the first sentence'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="t-sm t-faint">Sample numbers.</p>
      </div>

      <p className="t-body">It can sound sure even when it is wrong, so check what it tells you.</p>
    </>
  )
}

// ---------- 2: four areas ----------
const AREAS = [
  { id: 'Medicine', icon: 'eye', short: 'Helps read scans', more: 'AI can point to spots on a scan that a doctor should look at more closely. The doctor still makes the decision.' },
  { id: 'Language', icon: 'globe', short: 'Translates text', more: 'AI can translate a page between languages in seconds, though it still misses jokes and local sayings.' },
  { id: 'Media', icon: 'play', short: 'Suggests what to watch', more: 'AI looks at what you watched before and suggests what comes next, which can keep you watching longer than you planned.' },
  { id: 'Writing', icon: 'pen', short: 'Drafts text and code', more: 'AI can draft an email, an essay, or code. The draft can include mistakes that sound confident.' },
]

function ChangedTheWorld() {
  const [open, setOpen] = useState<string | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  return (
    <>
      <h1 className="t-h1">How AI has changed the world</h1>
      <p className="t-body t-muted">Tap each one to see what AI does there.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }}>
        {AREAS.map((a) => {
          const on = open === a.id
          return (
            <motion.button
              layout
              key={a.id}
              aria-expanded={on}
              className={`card press ${on ? 'selected' : ''}`}
              transition={spring}
              onClick={() => {
                setOpen(on ? null : a.id)
                if (!seen.includes(a.id)) setSeen([...seen, a.id])
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 20, minHeight: 170 }}
            >
              <motion.span layout="position" className="row between">
                <span style={{ width: 52, height: 52, borderRadius: 16, display: 'grid', placeItems: 'center', background: on ? 'var(--green)' : 'var(--surface-2)', color: on ? '#fff' : 'var(--ink-2)', transition: 'background 140ms' }}>
                  <Icon name={a.icon} size={26} />
                </span>
                {seen.includes(a.id) && !on && <Icon name="check" style={{ color: 'var(--green)' }} stroke={3} />}
              </motion.span>
              <motion.span layout="position" className="col" style={{ gap: 2 }}>
                <span className="t-h2">{a.id}</span>
                <span className="t-sm t-muted">{a.short}</span>
              </motion.span>
              {on && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="t-body">
                  {a.more}
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </div>
      <p className="t-body">AI now helps with reading medical scans, translating languages, picking what to watch, and writing text and code.</p>
      <p className="t-body t-muted">It saves time, but it also raises questions about accuracy, privacy, and fairness.</p>
    </>
  )
}

// ---------- 3: who uses it in class ----------
type Who = 'students' | 'teachers' | 'schools'
const WHO: Record<Who, { lead: string; items: { icon: string; text: string; flag?: string }[] }> = {
  students: {
    lead: 'Students use AI to understand ideas, check work, and sometimes to get answers fast.',
    items: [
      { icon: 'bulb', text: 'Explain an idea in a different way' },
      { icon: 'check', text: 'Check work after trying it first' },
      { icon: 'clock', text: 'Get an answer fast', flag: 'This one can skip the learning.' },
    ],
  },
  teachers: {
    lead: 'Teachers use it to plan lessons and projects.',
    items: [
      { icon: 'calendar', text: 'Plan a lesson or a week of class' },
      { icon: 'file', text: 'Draft practice problems and projects' },
      { icon: 'eye', text: 'Check the result before it reaches students' },
    ],
  },
  schools: {
    lead: 'Many schools are still deciding the rules.',
    items: [
      { icon: 'shield', text: 'Decide what is allowed, and in which classes' },
      { icon: 'lock', text: 'Protect student privacy' },
      { icon: 'users', text: 'Keep it fair for every student' },
    ],
  },
}

function InClass() {
  const [who, setWho] = useState<Who>('students')
  const w = WHO[who]
  return (
    <>
      <h1 className="t-h1">How AI shows up in class</h1>
      <p className="t-body t-muted">Pick a group to see how they use it.</p>
      <div>
        <Segmented
          id="safety-who"
          value={who}
          onChange={setWho}
          options={[
            { value: 'students', label: 'Students', icon: 'user' },
            { value: 'teachers', label: 'Teachers', icon: 'book' },
            { value: 'schools', label: 'Schools', icon: 'school' },
          ]}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={who} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring} className="card col" style={{ gap: 6, padding: 24 }}>
          <p className="t-h3" style={{ marginBottom: 8 }}>
            {w.lead}
          </p>
          {w.items.map((it, i) => (
            <div key={it.text} className="row" style={{ gap: 14, padding: '14px 0', borderTop: i ? '2px solid var(--line)' : undefined, alignItems: 'flex-start' }}>
              <span style={{ width: 44, height: 44, flex: 'none', borderRadius: 14, background: 'var(--surface-2)', color: 'var(--ink-2)', display: 'grid', placeItems: 'center' }}>
                <Icon name={it.icon} />
              </span>
              <span className="grow col" style={{ gap: 6, paddingTop: 8 }}>
                <span className="t-body" style={{ fontWeight: 800 }}>
                  {it.text}
                </span>
                {it.flag && (
                  <span className="chip amber" style={{ alignSelf: 'flex-start' }}>
                    {it.flag}
                  </span>
                )}
              </span>
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
      <p className="t-body t-muted">Students use AI to understand ideas, check work, and sometimes to get answers fast. Teachers use it to plan lessons. Many schools are still deciding the rules.</p>
    </>
  )
}

// ---------- 4: why StepCheck + habits ----------
const HABITS = ['Check facts with a second source.', 'Don’t share your name, school, or address.', 'Ask a teacher when you’re unsure.']

function WhyStepCheck({ habits, setHabits }: { habits: boolean[]; setHabits: (h: boolean[]) => void }) {
  const all = habits.every(Boolean)
  return (
    <>
      <div className="row" style={{ gap: 20, alignItems: 'center' }}>
        <Mascot mood={all ? 'cheer' : 'point'} size={116} />
        <h1 className="t-h1 grow">Why we built StepCheck</h1>
      </div>
      <p className="t-body">Fast answers can skip the learning. StepCheck gives hints so you do the thinking, and you earn coins for it.</p>
      <p className="t-body t-muted">You can still buy the answer once you have earned enough coins.</p>

      <h2 className="t-h2" style={{ marginTop: 10 }}>
        Stay safe with AI
      </h2>
      <p className="t-sm t-muted">Tick each habit you will keep.</p>
      <div className="col" style={{ gap: 12 }}>
        {HABITS.map((h, i) => (
          <CheckRow key={h} on={habits[i]} onChange={(v) => setHabits(habits.map((x, j) => (j === i ? v : x)))}>
            {h}
          </CheckRow>
        ))}
      </div>
    </>
  )
}
