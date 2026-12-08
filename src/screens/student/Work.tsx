import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { FILL, pop, Screen, Segmented, Sheet, spring, Stamp, TopBar } from '../../components/ui'
import { ALGEBRA, CHEMISTRY, checkSentence, EARN, reactionText, SOCIAL, SUBJECTS, tally, type SubjectId } from '../../lib/content'
import { checkStep, nudge, parseEq, pretty, speechToMath } from '../../lib/math'
import { algebraWork, chemWork, helpCeiling, useStore, type InputMode } from '../../lib/store'
import { PenCanvas, type InkLine, type PenVerdict } from './PenCanvas'

export function Work({ params }: { params: Record<string, any> }) {
  const subject = (params.subject ?? 'algebra') as SubjectId
  if (subject === 'chemistry') return <ChemWork />
  if (subject === 'social') return <SocialWork />
  return <AlgebraWork />
}

// ---------- shared frame ----------
function Frame({ subject, children, footer, mode, setMode, modes }: { subject: SubjectId; children: ReactNode; footer: ReactNode; mode?: InputMode; setMode?: (m: InputMode) => void; modes?: InputMode[] }) {
  const s = useStore()
  const idx = s.idx[subject]
  const meta = SUBJECTS[subject]
  const labels: Record<InputMode, { label: string; icon: string }> = { pen: { label: 'Pen', icon: 'pen' }, type: { label: 'Type', icon: 'keyboard' }, speak: { label: 'Speak', icon: 'mic' } }
  return (
    <Screen
      top={
        <TopBar
          title={meta.name}
          onBack={() => s.home('home')}
          right={
            <button aria-label="Accessibility settings" onClick={() => s.go('a11y')} style={{ width: 46, height: 46, borderRadius: 999, background: 'var(--surface)', boxShadow: '0 3px 0 var(--line)', display: 'grid', placeItems: 'center' }}>
              <Icon name="access" />
            </button>
          }
        />
      }
      footer={footer}
      gap={16}
    >
      <div className="row between" style={{ flexWrap: 'wrap', rowGap: 12 }}>
        {mode && setMode && modes ? <Segmented id={`mode-${subject}`} value={mode} onChange={setMode} options={modes.map((m) => ({ value: m, ...labels[m] }))} /> : <span />}
        <div className="row" style={{ gap: 8 }}>
          <button className="btn sm secondary" aria-label="Previous problem" disabled={idx === 0} onClick={() => s.setIdx(subject, idx - 1)} style={{ padding: '0 12px' }}>
            <Icon name="back" size={18} />
          </button>
          <span className="t-sm" style={{ fontWeight: 800, color: 'var(--ink-2)', minWidth: 64, textAlign: 'center' }} aria-label={`${meta.noun} ${idx + 1} of ${meta.total}`}>
            {idx + 1} of {meta.total}
          </span>
          <button className="btn sm secondary" aria-label="Next problem" disabled={idx >= meta.total - 1 || subject === 'social'} onClick={() => s.setIdx(subject, idx + 1)} style={{ padding: '0 12px' }}>
            <Icon name="next" size={18} />
          </button>
        </div>
      </div>
      {children}
    </Screen>
  )
}

function Problem({ verb, tone, children }: { verb: string; tone: string; children: ReactNode }) {
  return (
    <div className="card flat row rings" style={{ gap: 18, padding: '20px 24px', background: FILL[tone][0], color: '#fff', ['--ring' as any]: '54px', ['--ring-x' as any]: '30px' }}>
      <span className="t-body" style={{ fontWeight: 800 }}>{verb}</span>
      <span className="t-math">{children}</span>
    </div>
  )
}

/** The comment-style pin that marks a part to retry. Tapping it explains why, without the fix. */
function RetryCard({ why, level = 'red' }: { why: string; level?: 'red' | 'amber' }) {
  const [open, setOpen] = useState(false)
  const c = level === 'red' ? 'var(--red)' : 'var(--amber)'
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={spring} style={{ borderRadius: 18, padding: '12px 14px', background: level === 'red' ? 'var(--red-tint)' : 'var(--amber-tint)' }}>
      <div className="row between">
        <div className="row" style={{ gap: 12 }}>
          <span style={{ width: 38, height: 38, borderRadius: 12, background: c, color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}>
            <Icon name="book" size={20} />
          </span>
          <span className="t-body" style={{ fontWeight: 800 }}>Retry this part of your work</span>
        </div>
        <button className="chip" onClick={() => setOpen(!open)} aria-expanded={open} style={{ height: 36, padding: '0 16px' }}>
          {open ? 'Hide' : 'Why?'}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.p className="t-body t-muted" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden', paddingLeft: 50 }}>
            <span style={{ display: 'block', paddingTop: 8 }}>{why}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function SolvedSheet({ open, onClose, title, body, actions }: { open: boolean; onClose: () => void; title: string; body: string; actions: ReactNode }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="row" style={{ gap: 20, alignItems: 'center' }}>
        <Mascot mood="cheer" size={130} />
        <div className="col grow" style={{ gap: 6 }}>
          <h2 className="t-h1">{title}</h2>
          <p className="t-body t-muted">{body}</p>
        </div>
      </div>
      <div className="col" style={{ gap: 14, marginTop: 8 }}>{actions}</div>
    </Sheet>
  )
}

// ---------- Algebra ----------
function sampleInk(problem: string): InkLine[] {
  const eq = parseEq(problem)!
  const a = eq.l.a
  const b = eq.l.b
  const c = eq.r.b
  const v = c - b
  return [
    { id: 0, text: pretty(problem), x: 44 },
    { id: 1, text: `${a}x = ${c} ${b > 0 ? '−' : '+'} ${Math.abs(b)}`, x: 64, ok: true },
    { id: 2, text: `x = ${v} − ${a}`, x: 50, flag: 'red', note: 'Check this step.' },
    { id: 3, text: `x = ${v - a}`, x: 78, flag: 'amber', note: 'Does it fit?' },
  ]
}

function AlgebraWork() {
  const s = useStore()
  const idx = s.idx.algebra
  const problem = ALGEBRA[idx]
  const w = algebraWork(s, idx)
  const [mode, setMode] = useState<InputMode>(s.a11y.input)
  const [draft, setDraft] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [shake, setShake] = useState(0)
  const [celebrate, setCelebrate] = useState(false)
  const [pen, setPen] = useState<PenVerdict>('unchanged')
  const [penChecked, setPenChecked] = useState(false)
  const checksOn = helpCeiling(s) >= 1
  const wrongIdx = w.steps.findIndex((st) => st.status === 'wrong')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setDraft('')
    setMsg(null)
    setPen('unchanged')
    setPenChecked(false)
  }, [idx])
  useEffect(() => {
    if (wrongIdx >= 0 && mode !== 'pen') setDraft(pretty(w.steps[wrongIdx].text))
  }, [wrongIdx])

  const submit = (text: string) => {
    if (w.solved) return
    const res = checkStep(problem, text)
    if (res.status === 'invalid') {
      setMsg(res.why)
      setShake((n) => n + 1)
      return
    }
    setMsg(null)
    const clean = text.trim()
    if (!checksOn) {
      s.patchAlgebra(idx, (p) => ({ ...p, steps: [...p.steps, { text: clean, status: 'new' }], solved: /^\s*x\s*=\s*-?\d+(\.\d+)?\s*$/.test(clean) }))
      setDraft('')
      s.toast('Saved. Your teacher will see this step.')
      return
    }
    const fixing = wrongIdx >= 0
    if (res.status === 'wrong') {
      s.patchAlgebra(idx, (p) => {
        const steps = [...p.steps]
        if (fixing) steps[wrongIdx] = { text: clean, status: 'wrong' }
        else steps.push({ text: clean, status: 'wrong' })
        return { ...p, steps, tried: true, hadWrong: true }
      })
      if (fixing) {
        setMsg('That still does not match the equation. A free hint can point you to the part to re-check.')
        setShake((n) => n + 1)
      }
      return
    }
    const repeat = w.steps.some((st) => pretty(st.text) === pretty(clean)) || pretty(clean) === pretty(problem)
    s.patchAlgebra(idx, (p) => {
      const steps = [...p.steps]
      if (fixing) steps[wrongIdx] = { text: clean, status: 'ok' }
      else steps.push({ text: clean, status: 'ok' })
      return { ...p, steps, tried: true, solved: res.solved }
    })
    setDraft('')
    if (!w.answerBought) {
      if (fixing) s.earn(EARN.fix, 'You fixed it yourself')
      else if (!repeat) s.earn(EARN.step, 'for showing your work')
    }
    if (res.solved) setTimeout(() => setCelebrate(true), 650)
    else input.current?.focus()
  }

  const checkPen = () => {
    if (w.solved) return
    if (!penChecked) {
      setPenChecked(true)
      s.patchAlgebra(idx, (p) => ({ ...p, tried: true, hadWrong: true }))
      if (!w.tried && !w.answerBought) s.earn(EARN.step, 'for showing your work')
      return
    }
    if (pen === 'fixed') {
      s.patchAlgebra(idx, (p) => ({ ...p, solved: true }))
      if (!w.answerBought) s.earn(EARN.fix, 'You fixed it yourself')
      setTimeout(() => setCelebrate(true), 900)
    } else if (pen === 'erased-only') setMsg('Write your new step where you erased, then check again.')
    else if (pen === 'unreadable') setMsg('This prototype cannot read new handwriting yet. Switch to Type to have every step checked.')
    else setMsg('Step 3 still needs another look. Erase it and try that step again.')
  }

  const key = (k: string) => {
    setDraft((d) => (k === 'del' ? d.slice(0, -1) : d + k))
    input.current?.focus()
  }

  const stepsView = (
    <div style={{ borderRadius: 22, background: 'var(--paper)', boxShadow: '0 3px 0 var(--line)', padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 250 }}>
      {w.steps.length === 0 && (
        <p className="t-body t-faint" style={{ margin: 'auto', textAlign: 'center', maxWidth: 420 }}>
          Your steps will appear here. Write the first thing you would do to the equation.
        </p>
      )}
      <AnimatePresence initial={false}>
        {w.steps.map((st, i) => {
          const wrong = st.status === 'wrong'
          return (
            <motion.div key={i} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, x: wrong ? [0, -6, 6, -3, 0] : 0 }} transition={spring} className="row between" style={{ padding: '10px 14px', borderRadius: 16, border: '3px solid transparent', position: 'relative', background: wrong ? 'var(--red-tint)' : 'transparent' }}>
              <div className="row" style={{ gap: 16 }}>
                <span className={`num ${st.status === 'ok' ? '' : 'mute'}`}>{i + 1}</span>
                <span className="t-math">{pretty(st.text)}</span>
              </div>
              {st.status === 'ok' && (
                <Stamp>
                  <Icon name="check" size={16} stroke={3.4} /> On track
                </Stamp>
              )}
              {wrong && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop} className="row" style={{ gap: 6, position: 'absolute', top: -16, right: 14, height: 32, padding: '0 12px', borderRadius: 11, background: 'var(--red)', color: '#fff', fontWeight: 900 }}>
                  <Icon name="book" size={17} /> Look again
                </motion.span>
              )}
              {st.status === 'new' && <span className="chip">Saved</span>}
            </motion.div>
          )
        })}
      </AnimatePresence>
      {wrongIdx >= 0 && <RetryCard why={nudge(problem, w.steps)} />}
    </div>
  )

  const entry = !w.solved && (
    <motion.div key={shake} animate={shake ? { x: [0, -8, 8, -4, 0] } : {}} transition={{ duration: 0.3 }} className="col" style={{ gap: 10 }}>
      {mode === 'speak' ? (
        <Speak problem={problem} onHeard={(t) => setDraft(t)} draft={draft} />
      ) : (
        <input ref={input} className="field" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit(draft)} placeholder={wrongIdx >= 0 ? `Rewrite step ${wrongIdx + 1}…` : 'Write your next step…'} aria-label="Your next step" autoComplete="off" spellCheck={false} style={{ fontSize: 'calc(24px * var(--ts))', fontWeight: 800 }} />
      )}
      {mode === 'type' && (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {['x', '+', '−', '×', '÷', '=', '(', ')'].map((k) => (
            <button key={k} className="btn sm secondary" onClick={() => key(k)} style={{ minWidth: 52, fontSize: 'calc(20px * var(--ts))' }} aria-label={`Insert ${k}`}>
              {k}
            </button>
          ))}
          <button className="btn sm secondary" onClick={() => key('del')} aria-label="Delete">
            <Icon name="back" size={18} /> Delete
          </button>
        </div>
      )}
    </motion.div>
  )

  return (
    <>
      <Frame
        subject="algebra"
        mode={mode}
        setMode={(m) => {
          setMode(m)
          setMsg(null)
        }}
        modes={['pen', 'type', 'speak']}
        footer={
          w.solved ? (
            <>
              <button className="btn block" onClick={() => s.go('twin', { idx })}>
                Try one yourself (+{EARN.twin} coins)
              </button>
              <button className="btn block secondary" onClick={() => (idx < ALGEBRA.length - 1 ? s.setIdx('algebra', idx + 1) : s.go('assigned'))}>
                {idx < ALGEBRA.length - 1 ? 'Next problem' : 'Review my assignment'}
              </button>
            </>
          ) : (
            <>
              <button className="btn block" onClick={() => (mode === 'pen' ? checkPen() : submit(draft))}>
                {!checksOn ? 'Save my step' : mode === 'pen' ? 'Check my work' : wrongIdx >= 0 ? 'Check my fix' : 'Check my step'}
              </button>
              <button className="btn block secondary" onClick={() => s.go('ladder', { subject: 'algebra' })}>
                <Icon name="bulb" /> Get a hint (free)
              </button>
            </>
          )
        }
      >
        <Problem verb="Solve" tone="algebra">{pretty(problem)}</Problem>
        {mode === 'pen' ? <PenCanvas key={idx} lines={sampleInk(problem)} checked={penChecked || w.solved} solved={w.solved} onChange={(v) => { setPen(v); setMsg(null) }} /> : stepsView}
        {mode === 'pen' && penChecked && !w.solved && <RetryCard why={`Step 3 is where it changes. Compare it with the line above. Did the same thing happen to both sides?`} />}
        {mode !== 'pen' && entry}
        <AnimatePresence>
          {msg && (
            <motion.div className="note red" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert">
              <Icon name="warn" size={20} /> {msg}
            </motion.div>
          )}
        </AnimatePresence>
        {!checksOn && <div className="note plain"><Icon name="lock" size={20} /> Step checks are turned off by your district. Hints are still free.</div>}
        {w.solved && (
          <div className="note">
            <Icon name="check" size={20} stroke={3} /> {w.answerBought ? 'You bought the answer for this one. Solving the next one yourself earns coins again.' : 'Solved. Every step on this page is yours.'}
          </div>
        )}
      </Frame>
      <SolvedSheet
        open={celebrate}
        onClose={() => setCelebrate(false)}
        title={w.hadWrong ? 'You fixed it yourself' : 'Solved it'}
        body={w.hadWrong ? 'You found the step that was off and repaired it. That is the hard part of learning.' : 'Every step was yours. Want to prove it sticks with AI switched off?'}
        actions={
          <>
            <button className="btn block" onClick={() => { setCelebrate(false); s.go('twin', { idx }) }}>
              Try one yourself (+{EARN.twin} coins)
            </button>
            <button className="btn block secondary" onClick={() => { setCelebrate(false); idx < ALGEBRA.length - 1 ? s.setIdx('algebra', idx + 1) : s.go('assigned') }}>
              {idx < ALGEBRA.length - 1 ? 'Next problem' : 'Review my assignment'}
            </button>
          </>
        }
      />
    </>
  )
}

// ---------- Speak ----------
function Speak({ problem, onHeard, draft }: { problem: string; onHeard: (t: string) => void; draft: string }) {
  const [state, setState] = useState<'idle' | 'listening'>('idle')
  const [said, setSaid] = useState('')
  const [sample, setSample] = useState(false)
  const rec = useRef<any>(null)
  const samples = useMemo(() => {
    const ink = sampleInk(problem)
    return [ink[1].text, ink[2].text]
  }, [problem])
  const count = useRef(0)
  const toWords = (m: string) =>
    m.replace(/=/g, 'equals').replace(/−/g, 'minus').replace(/\+/g, 'plus').replace(/(\d+)x/g, '$1 x')

  const fallback = () => {
    setSample(true)
    const phrase = toWords(samples[count.current++ % samples.length])
    let i = 0
    const words = phrase.split(' ')
    const t = setInterval(() => {
      i++
      setSaid(words.slice(0, i).join(' '))
      if (i >= words.length) {
        clearInterval(t)
        setState('idle')
        onHeard(pretty(speechToMath(phrase)))
      }
    }, 260)
  }

  const start = () => {
    setSaid('')
    setState('listening')
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return fallback()
    try {
      const r = new SR()
      rec.current = r
      r.lang = 'en-US'
      r.interimResults = true
      let got = false
      r.onresult = (e: any) => {
        got = true
        const text = Array.from(e.results).map((x: any) => x[0].transcript).join(' ')
        setSaid(text)
        if (e.results[e.results.length - 1].isFinal) {
          setState('idle')
          onHeard(pretty(speechToMath(text)))
        }
      }
      r.onerror = () => !got && fallback()
      r.onend = () => got && setState('idle')
      r.start()
    } catch {
      fallback()
    }
  }
  const stop = () => {
    rec.current?.stop?.()
    setState('idle')
  }

  return (
    <div className="card flat row" style={{ gap: 20, padding: 18 }}>
      <motion.button className={`btn ${state === 'listening' ? 'danger' : ''}`} onClick={state === 'listening' ? stop : start} aria-label={state === 'listening' ? 'Stop listening' : 'Start speaking'} animate={state === 'listening' ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={{ duration: 1, repeat: state === 'listening' ? Infinity : 0 }} style={{ width: 84, height: 84, borderRadius: 28, padding: 0 }}>
        <Icon name="mic" size={36} />
      </motion.button>
      <div className="col grow" style={{ gap: 4 }}>
        <p className="t-sm t-muted" style={{ fontWeight: 800 }}>{state === 'listening' ? 'Listening…' : draft ? 'I heard this. Check it, or tap the mic to say it again.' : 'Tap the mic and say your next step.'}</p>
        <p className="t-h2" style={{ minHeight: 30 }}>{state === 'listening' ? (said ? `“${said}”` : ' ') : draft || '“x equals eight divided by two”'}</p>
        {sample && <p className="t-sm t-faint">Speech is not available in this browser, so this is a sample phrase.</p>}
      </div>
    </div>
  )
}

// ---------- Chemistry ----------
function ChemWork() {
  const s = useStore()
  const idx = s.idx.chemistry
  const rx = CHEMISTRY[idx]
  const w = chemWork(s, idx)
  const [mode, setMode] = useState<InputMode>(s.a11y.input === 'pen' ? 'pen' : 'type')
  const [checked, setChecked] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const [pen, setPen] = useState<PenVerdict>('unchanged')
  const [penChecked, setPenChecked] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const t = tally(rx, w.coeffs)
  const all = [...rx.left, ...rx.right]

  useEffect(() => {
    setChecked(false)
    setPenChecked(false)
    setPen('unchanged')
    setMsg(null)
  }, [idx])

  const bump = (i: number, d: number) => {
    if (w.solved) return
    setChecked(false)
    s.patchChem(idx, (p) => ({ ...p, coeffs: p.coeffs.map((c, j) => (j === i ? Math.max(1, Math.min(9, c + d)) : c)) }))
  }
  const finish = (fixed: boolean) => {
    s.patchChem(idx, (p) => ({ ...p, solved: true, tried: true, coeffs: fixed && mode === 'pen' ? rx.answer : p.coeffs }))
    if (!w.answerBought) s.earn(fixed ? EARN.fix : EARN.step, fixed ? 'You fixed it yourself' : 'for showing your work')
    setTimeout(() => setCelebrate(true), 700)
  }
  const check = () => {
    setChecked(true)
    if (t.balanced && t.lowest) return finish(w.hadWrong)
    if (!w.tried && !w.answerBought) s.earn(EARN.step, 'for showing your work')
    s.patchChem(idx, (p) => ({ ...p, tried: true, hadWrong: true }))
  }
  const checkPen = () => {
    if (!penChecked) {
      setPenChecked(true)
      if (!w.tried && !w.answerBought) s.earn(EARN.step, 'for showing your work')
      s.patchChem(idx, (p) => ({ ...p, tried: true, hadWrong: true }))
      return
    }
    if (pen === 'fixed') finish(true)
    else setMsg(pen === 'erased-only' ? 'Write your new count where you erased, then check again.' : 'The oxygen count still needs another look. Erase it and count again.')
  }

  const first = rx.left[0]
  const secondEl = t.elements[1] ?? t.elements[0]
  const ink: InkLine[] = [
    { id: 0, text: reactionText(rx), x: 44 },
    { id: 1, text: `${t.elements[0]}: ${Object.values(first.atoms)[0]} → ${Object.values(first.atoms)[0]}`, x: 60, ok: true },
    { id: 2, text: `${secondEl}: 2 → 1`, x: 60, flag: 'red', note: 'Count again.' },
    { id: 3, text: 'Balanced!', x: 60, flag: 'amber', note: 'Is it?' },
  ]

  return (
    <>
      <Frame
        subject="chemistry"
        mode={mode}
        setMode={setMode}
        modes={['pen', 'type']}
        footer={
          w.solved ? (
            <>
              <button className="btn block" disabled={idx >= CHEMISTRY.length - 1} onClick={() => s.setIdx('chemistry', idx + 1)}>
                Next problem
              </button>
              <button className="btn block secondary" onClick={() => s.home('home')}>
                Back to your subjects
              </button>
            </>
          ) : (
            <>
              <button className="btn block" onClick={mode === 'pen' ? checkPen : check}>
                Check my work
              </button>
              <button className="btn block secondary" onClick={() => s.go('ladder', { subject: 'chemistry' })}>
                <Icon name="bulb" /> Get a hint (free)
              </button>
            </>
          )
        }
      >
        <Problem verb="Balance" tone="chemistry">{reactionText(rx)}</Problem>
        {mode === 'pen' ? (
          <>
            <PenCanvas key={idx} lines={ink} checked={penChecked || w.solved} solved={w.solved} onChange={(v) => { setPen(v); setMsg(null) }} />
            {penChecked && !w.solved && <RetryCard why="Count the atoms of that element on each side of the arrow, one formula at a time." />}
          </>
        ) : (
          <div style={{ borderRadius: 22, background: 'var(--paper)', boxShadow: '0 3px 0 var(--line)', padding: '26px 20px', display: 'flex', flexDirection: 'column', gap: 26 }}>
            <p className="t-body t-muted" style={{ textAlign: 'center' }}>Set the number in front of each formula.</p>
            <div className="row" style={{ justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              {all.map((sp, i) => (
                <div key={i} className="row" style={{ gap: 10 }}>
                  {i > 0 && <span className="t-math t-faint">{i === rx.left.length ? '→' : '+'}</span>}
                  <div className="col" style={{ alignItems: 'center', gap: 8 }}>
                    <button className="btn sm secondary" onClick={() => bump(i, 1)} aria-label={`More ${sp.formula}`} style={{ width: 52, padding: 0 }}>
                      <Icon name="plus" size={18} />
                    </button>
                    <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
                      <motion.span key={w.coeffs[i]} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={pop} className="t-math" style={{ color: 'var(--green-ink)', minWidth: 22, textAlign: 'right' }}>
                        {w.coeffs[i]}
                      </motion.span>
                      <span className="t-math">{sp.formula}</span>
                    </div>
                    <button className="btn sm secondary" onClick={() => bump(i, -1)} aria-label={`Fewer ${sp.formula}`} style={{ width: 52, padding: 0 }} disabled={w.coeffs[i] <= 1}>
                      <Icon name="minus" size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <AnimatePresence>
              {(checked || w.solved) && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="col" style={{ gap: 8 }}>
                  {t.elements.map((el) => {
                    const ok = (t.left[el] ?? 0) === (t.right[el] ?? 0)
                    return (
                      <div key={el} className="row between" style={{ padding: '10px 16px', borderRadius: 14, border: '3px solid transparent', background: ok ? 'var(--surface-2)' : 'var(--red-tint)' }}>
                        <span className="t-h3">{el}</span>
                        <span className="t-body" style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                          {t.left[el] ?? 0} on the left · {t.right[el] ?? 0} on the right
                        </span>
                        {ok ? <Stamp><Icon name="check" size={16} stroke={3.4} /> Even</Stamp> : <span className="chip red"><Icon name="book" size={16} /> Look again</span>}
                      </div>
                    )
                  })}
                  {t.balanced && !t.lowest && <div className="note gold">It balances, but every number can be divided down. Use the smallest whole numbers.</div>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {msg && <div className="note red" role="alert"><Icon name="warn" size={20} /> {msg}</div>}
        {w.solved && <div className="note"><Icon name="check" size={20} stroke={3} /> Balanced: {reactionText(rx, w.coeffs)}</div>}
      </Frame>
      <SolvedSheet
        open={celebrate}
        onClose={() => setCelebrate(false)}
        title="Balanced"
        body="Every element has the same count on both sides, and you got there yourself."
        actions={
          <>
            <button className="btn block" onClick={() => { setCelebrate(false); idx < CHEMISTRY.length - 1 && s.setIdx('chemistry', idx + 1) }}>
              Next problem
            </button>
            <button className="btn block secondary" onClick={() => { setCelebrate(false); s.home('home') }}>
              Back to your subjects
            </button>
          </>
        }
      />
    </>
  )
}

// ---------- Social Studies ----------
function SocialWork() {
  const s = useStore()
  const so = s.social
  const [flags, setFlags] = useState<(ReturnType<typeof checkSentence> | 'ok' | null)[]>(so.checked ? so.sentences.map((t) => checkSentence(t) ?? 'ok') : so.sentences.map(() => null))
  const [docs, setDocs] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const done = so.checked && flags.every((f) => f === 'ok') && so.sentences.filter((t) => t.trim()).length >= 3

  const edit = (i: number, text: string) => {
    s.patchSocial({ sentences: so.sentences.map((t, j) => (j === i ? text : t)) })
    setFlags((f) => f.map((x, j) => (j === i ? null : x)))
  }
  const check = () => {
    const next = so.sentences.map((t) => (t.trim() ? (checkSentence(t) ?? 'ok') : null))
    const repaired = next.filter((f, i) => f === 'ok' && flags[i] === null && so.checked).length
    const wasFlagged = flags.some((f) => f && f !== 'ok') || so.fixed > 0
    setFlags(next)
    if (!so.tried && !so.answerBought) s.earn(EARN.step, 'for showing your work')
    const allOk = next.every((f) => f === 'ok' || f === null) && next.filter((f) => f === 'ok').length >= 3
    if (so.checked && repaired > 0 && wasFlagged && so.fixed < 2 && !so.answerBought) {
      s.earn(EARN.fix, 'You fixed it yourself')
      s.patchSocial({ fixed: so.fixed + 1 })
    }
    s.patchSocial({ checked: true, tried: true })
    if (allOk) setTimeout(() => setCelebrate(true), 700)
  }
  const firstFlag = flags.find((f) => f && f !== 'ok') as Exclude<ReturnType<typeof checkSentence>, null> | undefined

  return (
    <>
      <Frame
        subject="social"
        footer={
          <>
            <button className="btn block" onClick={check}>
              Check my work
            </button>
            <div className="row" style={{ gap: 14 }}>
              <button className="btn secondary grow" onClick={() => s.go('ladder', { subject: 'social' })}>
                <Icon name="bulb" /> Get a hint (free)
              </button>
              <button className="btn secondary grow" onClick={() => s.go('coach', { step: 1 })}>
                <Icon name="edit" /> Get essay help
              </button>
            </div>
          </>
        }
      >
        <div className="card flat col rings" style={{ gap: 8, padding: '20px 130px 20px 24px', background: FILL.social[0], color: '#fff', ['--ring' as any]: '60px', ['--ring-x' as any]: '34px' }}>
          <span className="t-body" style={{ fontWeight: 800 }}>Prompt</span>
          <span className="t-h2">{SOCIAL.prompt}</span>
          <button className="chip" style={{ alignSelf: 'flex-start', height: 36, marginTop: 4, background: '#fff', color: 'var(--ink)' }} onClick={() => setDocs(true)}>
            <Icon name="file" size={16} /> Open the 3 documents
          </button>
        </div>
        <div style={{ borderRadius: 22, background: 'var(--paper)', boxShadow: '0 3px 0 var(--line)', padding: '20px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {so.sentences.map((text, i) => {
            const f = flags[i]
            const flag = f && f !== 'ok' ? f : null
            const c = flag ? (flag.level === 'red' ? 'var(--red)' : 'var(--amber)') : 'transparent'
            return (
              <motion.div key={i} layout className="row" style={{ gap: 12, alignItems: 'flex-start', position: 'relative' }}>
                <span className={`num ${f === 'ok' ? '' : 'mute'}`} style={{ marginTop: 12 }}>{i + 1}</span>
                <div className="grow" style={{ position: 'relative' }}>
                  <textarea value={text} onChange={(e) => edit(i, e.target.value)} rows={2} aria-label={`Sentence ${i + 1}`} placeholder="Write a sentence…" style={{ width: '100%', resize: 'none', padding: '12px 14px', borderRadius: 16, border: `3px ${flag?.level === 'amber' ? 'dashed' : 'solid'} ${flag ? c : 'var(--line)'}`, background: 'var(--surface)', fontSize: 'calc(21px * var(--ts))', fontWeight: 700, lineHeight: 'var(--lh)', outline: 'none', color: 'var(--ink)' }} />
                  {flag && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop} className="row" style={{ gap: 6, position: 'absolute', top: -14, right: 12, height: 30, padding: '0 12px', borderRadius: 10, background: c, color: '#fff', fontWeight: 900, fontSize: 'calc(14px * var(--ts))' }}>
                      <Icon name="book" size={16} /> {flag.note}
                    </motion.span>
                  )}
                </div>
                {f === 'ok' && <Icon name="check" size={30} stroke={3.2} style={{ color: 'var(--green)', marginTop: 16 }} />}
              </motion.div>
            )
          })}
          <div className="row" style={{ gap: 10 }}>
            <button className="btn sm secondary" onClick={() => { s.patchSocial({ sentences: [...so.sentences, ''] }); setFlags((f) => [...f, null]) }}>
              <Icon name="plus" size={18} /> Add a sentence
            </button>
            {so.sentences.length > 1 && (
              <button className="btn sm ghost" onClick={() => { s.patchSocial({ sentences: so.sentences.slice(0, -1) }); setFlags((f) => f.slice(0, -1)) }}>
                Remove last
              </button>
            )}
          </div>
          {firstFlag && <RetryCard why={firstFlag.why} level={firstFlag.level} />}
        </div>
        {done && <div className="note"><Icon name="check" size={20} stroke={3} /> Each claim on this page now has something behind it.</div>}
      </Frame>
      <Sheet open={docs} onClose={() => setDocs(false)}>
        <h2 className="t-h2">Documents for this prompt</h2>
        {SOCIAL.documents.map((d) => (
          <div key={d.id} className="card flat">
            <p className="t-h3">{d.title}</p>
            <p className="t-body t-muted">{d.text}</p>
          </div>
        ))}
        <p className="t-sm t-faint">Sample documents for this prototype.</p>
        <button className="btn" onClick={() => setDocs(false)}>Back to my writing</button>
      </Sheet>
      <SolvedSheet
        open={celebrate}
        onClose={() => setCelebrate(false)}
        title="Your argument holds up"
        body="Every claim points to evidence, and the words are all yours."
        actions={
          <>
            <button className="btn block" onClick={() => { setCelebrate(false); s.go('coach', { step: 1 }) }}>
              Plan the full essay
            </button>
            <button className="btn block secondary" onClick={() => { setCelebrate(false); s.home('home') }}>
              Back to your subjects
            </button>
          </>
        }
      />
    </>
  )
}
