import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Coin, Icon } from '../../components/icons'
import { Bar, pop, Rich, Screen, Sheet, spring, Support, TopBar, FILL } from '../../components/ui'
import { ALGEBRA, CHEMISTRY, checkSentence, chemWorked, CONCEPT, COSTS, EARN, exampleOf, HELP_LEVELS, reactionText, SOCIAL, SOCIAL_ANSWER, SOCIAL_EXAMPLE, SUBJECTS, tally, type SubjectId } from '../../lib/content'
import { checkStep, guidingQuestion, nudge, pretty, workedSolution } from '../../lib/math'
import { algebraWork, chemWork, helpCeiling, isTried, useStore } from '../../lib/store'

type Kind = 'nudge' | 'question' | 'concept' | 'example' | 'answer'

const RUNGS: { kind: Kind; title: string; cost: number; need: number }[] = [
  { kind: 'nudge', title: 'Nudge', cost: 0, need: 0 },
  { kind: 'question', title: 'Guiding question', cost: 0, need: 0 },
  { kind: 'concept', title: 'Concept reminder', cost: COSTS.concept, need: 1 },
  { kind: 'example', title: 'Similar example', cost: COSTS.example, need: 2 },
  { kind: 'answer', title: 'Show the answer', cost: COSTS.answer, need: 3 },
]
const SUBS: Record<SubjectId, string[]> = {
  algebra: ['A pointer to the step to re-check', 'A question to get you thinking', 'The rule you need, with a source', 'A solved problem that isn’t yours'],
  chemistry: ['A pointer to the step to re-check', 'A question to get you thinking', 'Atoms in = atoms out, with a source', 'A balanced equation that isn’t yours'],
  social: ['A pointer to the sentence to re-check', 'A question to get you thinking', 'A tip on using evidence, with a source', 'A sample argument on another topic'],
}

function EarnWays() {
  return (
    <div className="col" style={{ gap: 8 }}>
      {[
        ['Show a step on the canvas', EARN.step],
        ['Fix your own mistake', EARN.fix],
        ['Finish a twin problem with AI off', EARN.twin],
      ].map(([label, n]) => (
        <div key={label} className="row between" style={{ padding: '12px 16px', borderRadius: 14, background: 'var(--surface-2)' }}>
          <span className="t-body" style={{ fontWeight: 700 }}>{label}</span>
          <span className="chip gold"><Coin size={18} /> +{n}</span>
        </div>
      ))}
    </div>
  )
}

export function Ladder({ params }: { params: Record<string, any> }) {
  const subject = (params.subject ?? 'algebra') as SubjectId
  const s = useStore()
  const tried = isTried(s, subject)
  const ceiling = helpCeiling(s)
  const [confirm, setConfirm] = useState<(typeof RUNGS)[number] | null>(null)
  const [short, setShort] = useState<(typeof RUNGS)[number] | null>(null)
  const broke = s.coins === 0

  const open = (r: (typeof RUNGS)[number]) => {
    s.noteHint(subject)
    s.go('hint', { kind: r.kind, subject })
  }
  const pick = (r: (typeof RUNGS)[number]) => {
    if (r.cost === 0) return open(r)
    if (s.coins < r.cost) return setShort(r)
    setConfirm(r)
  }

  return (
    <Screen
      top={<TopBar title={SUBJECTS[subject].name} />}
      footer={
        <>
          {broke && subject === 'algebra' && (
            <button className="btn block" onClick={() => s.go('twin', { idx: s.idx.algebra })}>
              Try a twin problem (+{EARN.twin} coins)
            </button>
          )}
          <button className={`btn block ${broke ? 'secondary' : 'secondary'}`} onClick={s.back}>
            Back to my work
          </button>
        </>
      }
    >
      <div className="card flat rings" style={{ background: FILL[subject][0], color: '#fff', padding: '24px 150px 24px 26px', ['--ring' as any]: '70px', ['--ring-x' as any]: '38px' }}>
        <div className="col" style={{ gap: 6 }}>
          <h1 className="t-h1">What kind of help?</h1>
          <p className="t-body">{broke ? 'Free hints are always here.' : 'Start small. Pick the smallest hint that gets you moving.'}</p>
        </div>
      </div>

      <div className="col" style={{ gap: 12, position: 'relative' }}>
        <span style={{ position: 'absolute', left: 37, top: 30, bottom: 30, width: 4, borderRadius: 2, background: 'var(--line)' }} />
        {RUNGS.map((r, i) => {
          const off = ceiling < r.need
          const locked = r.cost > 0 && !tried
          const disabled = off || locked
          const need = r.cost - s.coins
          return (
            <motion.button key={r.kind} className={`card press ${disabled ? 'locked' : ''}`} disabled={disabled} onClick={() => pick(r)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.05 }} style={{ padding: '16px 18px', position: 'relative', background: disabled ? undefined : r.cost ? 'var(--gold-tint)' : 'var(--green-tint)', boxShadow: disabled ? 'none' : `0 3px 0 ${r.cost ? '#ecd9a0' : '#b4dfc0'}` }}>
              <div className="row" style={{ gap: 16 }}>
                <span className={`num ${disabled ? 'mute' : r.cost ? 'gold' : ''}`} style={{ width: 40, height: 40, zIndex: 1 }}>
                  {disabled ? <Icon name="lock" size={18} /> : i + 1}
                </span>
                <div className="col grow" style={{ gap: 2 }}>
                  <span className="t-h3">{r.title}</span>
                  <span className="t-sm t-muted">
                    {off ? 'Turned off by your district' : r.kind === 'answer' ? (need > 0 ? `You need ${need} more coins` : 'You have enough coins') : SUBS[subject][i]}
                  </span>
                  {r.kind === 'answer' && !off && (
                    <div style={{ maxWidth: 260, marginTop: 6 }}>
                      <Bar value={Math.min(s.coins, r.cost)} max={r.cost} color="var(--gold)" height={10} />
                      <span className="t-sm t-faint">{Math.min(s.coins, r.cost)} of {r.cost} coins</span>
                    </div>
                  )}
                </div>
                {r.cost === 0 ? <span className="chip green">Free</span> : <span className="chip gold"><Coin size={18} /> {r.cost} {r.cost === 1 ? 'coin' : 'coins'}</span>}
              </div>
            </motion.button>
          )
        })}
      </div>

      {broke ? (
        <div className="note gold"><Coin size={20} /> You’re out of coins. Hints 1 and 2 are still free. Earn coins with a twin problem.</div>
      ) : !tried ? (
        <div className="note"><Icon name="lock" size={20} /> Try a step first to unlock hints 3 to 5. The answer costs {COSTS.answer} coins, so earning coins comes first.</div>
      ) : ceiling < 3 ? (
        <div className="note plain"><Icon name="school" size={20} /> Your district allows up to “{HELP_LEVELS[ceiling]}” for your grade.</div>
      ) : (
        <div className="note"><Icon name="check" size={20} stroke={3} /> You showed a step, so hints 3 to 5 are open. Hints 1 and 2 stay free.</div>
      )}

      <Sheet open={!!confirm} onClose={() => setConfirm(null)}>
        {confirm && (
          <>
            <h2 className="t-h1">
              {confirm.kind === 'answer' ? `Spend ${confirm.cost} coins to see the answer?` : `Spend ${confirm.cost} ${confirm.cost === 1 ? 'coin' : 'coins'} on a ${confirm.title.toLowerCase()}?`}
            </h2>
            <div className="row" style={{ gap: 12 }}>
              <span className="chip gold" style={{ height: 40, fontSize: 'calc(18px * var(--ts))' }}><Coin size={22} /> {s.coins}</span>
              <Icon name="next" />
              <span className="chip gold" style={{ height: 40, fontSize: 'calc(18px * var(--ts))' }}><Coin size={22} /> {s.coins - confirm.cost} left</span>
            </div>
            <p className="t-body t-muted">
              {confirm.kind === 'answer' ? 'You won’t earn coins for this problem. Hints cost far less, and 1 and 2 are free.' : 'Hints 1 and 2 are always free. You can try one first.'}
            </p>
            <button
              className="btn block gold"
              onClick={() => {
                const c = confirm
                setConfirm(null)
                if (s.spend(c.cost, c.title)) open(c)
              }}
            >
              Spend {confirm.cost} {confirm.cost === 1 ? 'coin' : 'coins'}
            </button>
            <button className="btn block secondary" onClick={() => { setConfirm(null); open(RUNGS[0]) }}>
              Try a free hint first
            </button>
          </>
        )}
      </Sheet>

      <Sheet open={!!short} onClose={() => setShort(null)}>
        {short && (
          <>
            <h2 className="t-h1">You need {short.cost - s.coins} more {short.cost - s.coins === 1 ? 'coin' : 'coins'} {short.kind === 'answer' ? 'to see the answer' : `for a ${short.title.toLowerCase()}`}</h2>
            <Bar value={s.coins} max={short.cost} color="var(--gold)" height={14} />
            <p className="t-sm t-muted">{s.coins} of {short.cost} coins</p>
            <p className="t-body" style={{ fontWeight: 800 }}>Earn coins by doing the thinking</p>
            <EarnWays />
            <button className="btn block" onClick={() => { setShort(null); s.back() }}>Keep solving</button>
            <button className="btn block secondary" onClick={() => { setShort(null); open(RUNGS[0]) }}>Try a free hint</button>
            <button className="btn ghost sm" onClick={() => { s.setCoins(30); setShort(null) }}>Prototype only: jump to a 30-coin balance</button>
          </>
        )}
      </Sheet>
    </Screen>
  )
}

// ---------- one hint ----------
export function Hint({ params }: { params: Record<string, any> }) {
  const kind = params.kind as Kind
  const subject = (params.subject ?? 'algebra') as SubjectId
  const s = useStore()
  const [simpler, setSimpler] = useState(s.a11y.simplerFirst)
  const idx = s.idx[subject]
  const backToWork = () => {
    const i = s.stack.map((r) => r.name).lastIndexOf('work')
    if (i >= 0) useStore.setState({ stack: s.stack.slice(0, i + 1) })
    else s.home('home')
  }
  const another = () => s.replace('ladder', { subject })
  const cost = RUNGS.find((r) => r.kind === kind)!.cost

  // ----- content per kind -----
  let body: React.ReactNode = null
  let spoken = ''
  let footer = (
    <>
      <button className="btn block" onClick={backToWork}>Back to my work</button>
      <button className="btn block secondary" onClick={another}>Another hint</button>
    </>
  )

  if (kind === 'nudge') {
    let text = ''
    if (subject === 'algebra') text = nudge(ALGEBRA[idx], algebraWork(s, idx).steps)
    else if (subject === 'chemistry') {
      const w = chemWork(s, idx)
      const t = tally(CHEMISTRY[idx], w.coeffs)
      text = w.tried && t.off.length ? `Count the ${t.off[0]} atoms on each side of the arrow again. One side has more.` : 'Start by counting each element on the left, then on the right. Write the counts down.'
    } else {
      const i = s.social.sentences.findIndex((t) => checkSentence(t))
      text = i >= 0 ? `Look at sentence ${i + 1} again. ${checkSentence(s.social.sentences[i])!.why}` : 'Read each sentence and ask: could a reader check this in the documents?'
    }
    spoken = text
    body = (
        <motion.div className="card flat rings" initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop} style={{ background: 'var(--grad-hero)', color: '#fff', padding: '26px 150px 26px 26px', ['--ring' as any]: '70px', ['--ring-x' as any]: '38px' }}>
          <p className="t-body" style={{ fontWeight: 800, marginBottom: 6 }}>Nudge</p>
          <p className="t-h2" style={{ lineHeight: 1.3 }}>{text}</p>
        </motion.div>
    )
  }

  if (kind === 'question') return <Question subject={subject} simpler={simpler} setSimpler={setSimpler} backToWork={backToWork} another={another} />

  if (kind === 'concept') {
    const c = CONCEPT[subject]
    spoken = `${c.title}. ${simpler ? c.simpler : c.body}`
    body = (
      <>
        <div className="col" style={{ gap: 8 }}>
          <p className="t-sm t-muted" style={{ fontWeight: 800 }}>Concept reminder</p>
          <h1 className="t-h1">{c.title}</h1>
          <p className="t-body" style={{ fontSize: 'calc(21px * var(--ts))' }}><Rich>{simpler ? c.simpler : c.body}</Rich></p>
        </div>
        {subject === 'algebra' ? <Scale /> : (
          <div className="card col" style={{ alignItems: 'center', gap: 12 }}>
            <div className="row" style={{ gap: 14 }}>
              <span className="chip green" style={{ height: 52, padding: '0 20px', fontSize: 'calc(18px * var(--ts))' }}>{c.left}</span>
              <span className="t-h1">{c.mid}</span>
              <span className="chip green" style={{ height: 52, padding: '0 20px', fontSize: 'calc(18px * var(--ts))' }}>{c.right}</span>
            </div>
            <p className="t-sm t-muted">{c.caption}</p>
          </div>
        )}
        <div className="note"><Icon name="bulb" size={20} /> <span><b>Study tip.</b> {c.tip} <span style={{ opacity: 0.8 }}>Source: {c.source}</span></span></div>
      </>
    )
  }

  if (kind === 'example' || kind === 'answer') {
    const isAnswer = kind === 'answer'
    let data: { problem: string; steps: { math: string; why: string }[] }
    if (subject === 'algebra') {
      const src = isAnswer ? ALGEBRA[idx] : exampleOf(idx)
      const w = workedSolution(src)!
      data = { problem: `Solve: ${pretty(src)}`, steps: w.steps }
    } else if (subject === 'chemistry') data = chemWorked(isAnswer ? CHEMISTRY[idx] : CHEMISTRY[(idx + 1) % CHEMISTRY.length])
    else data = isAnswer ? SOCIAL_ANSWER : SOCIAL_EXAMPLE
    spoken = `${data.problem}. ${data.steps.map((st, i) => `Step ${i + 1}. ${st.math}. ${st.why}`).join(' ')}`
    body = <Worked data={data} isAnswer={isAnswer} subject={subject} />
    if (isAnswer)
      footer = (
        <>
          {subject === 'algebra' ? (
            <button className="btn block" onClick={() => s.go('twin', { idx })}>Try one yourself (+{EARN.twin} coins)</button>
          ) : (
            <button className="btn block" onClick={() => s.home('home')}>Back to your subjects</button>
          )}
          <button className="btn block secondary" onClick={backToWork}>Back to my work</button>
        </>
      )
  }

  return (
    <Screen top={<TopBar title={SUBJECTS[subject].name} onBack={another} />} footer={footer}>
      <div className="row between" style={{ flexWrap: 'wrap', rowGap: 10 }}>
        <Support text={spoken} simpler={kind === 'concept' ? simpler : undefined} onSimpler={kind === 'concept' ? setSimpler : undefined} />
        {cost > 0 && <span className="chip gold" style={{ alignSelf: 'flex-start', height: 36 }}><Coin size={18} /> −{cost} {cost === 1 ? 'coin' : 'coins'} · {s.coins} left</span>}
      </div>
      {body}
    </Screen>
  )
}

function Question({ subject, simpler, setSimpler, backToWork, another }: { subject: SubjectId; simpler: boolean; setSimpler: (v: boolean) => void; backToWork: () => void; another: () => void }) {
  const s = useStore()
  const idx = s.idx[subject]
  const [draft, setDraft] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  let last = ''
  let lastLabel = 'Your last step'
  let q = ''
  if (subject === 'algebra') {
    const w = algebraWork(s, idx)
    const lastStep = w.steps[w.steps.length - 1]
    const lastOk = [...w.steps].reverse().find((st) => st.status === 'ok')
    last = lastStep ? pretty(lastStep.text) : pretty(ALGEBRA[idx])
    if (!lastStep) lastLabel = 'Your problem'
    q = guidingQuestion(ALGEBRA[idx], lastOk?.text ?? null, simpler)
  } else if (subject === 'chemistry') {
    const w = chemWork(s, idx)
    const t = tally(CHEMISTRY[idx], w.coeffs)
    const el = t.off[0] ?? t.elements[0]
    const names: Record<string, string> = { H: 'hydrogen', O: 'oxygen', N: 'nitrogen', Na: 'sodium', Cl: 'chlorine', Mg: 'magnesium', C: 'carbon', Fe: 'iron' }
    last = reactionText(CHEMISTRY[idx], w.coeffs)
    lastLabel = 'Your equation so far'
    q = simpler ? `Count the ${names[el]} atoms on the left. Now count them on the right. Are they the same?` : `How many ${names[el]} atoms are on each side of your equation now?`
  } else {
    const i = s.social.sentences.findIndex((t) => checkSentence(t))
    const f = i >= 0 ? checkSentence(s.social.sentences[i])! : null
    last = i >= 0 ? s.social.sentences[i] : s.social.sentences[s.social.sentences.length - 1]
    lastLabel = i >= 0 ? `Sentence ${i + 1}` : 'Your last sentence'
    q = f ? (simpler ? f.simpler : f.question) : simpler ? 'Which document backs up your main point?' : 'Which document gives the strongest evidence for your claim, and why?'
  }

  const submit = () => {
    const res = checkStep(ALGEBRA[idx], draft)
    if (res.status === 'invalid') return setMsg(res.why)
    const w = algebraWork(s, idx)
    const wrongIdx = w.steps.findIndex((st) => st.status === 'wrong')
    if (res.status === 'wrong') return setMsg('Not yet. Read the question again and think about what happens to both sides.')
    s.patchAlgebra(idx, (p) => {
      const steps = [...p.steps]
      if (wrongIdx >= 0) steps[wrongIdx] = { text: draft.trim(), status: 'ok' }
      else steps.push({ text: draft.trim(), status: 'ok' })
      return { ...p, steps, tried: true, solved: res.solved }
    })
    if (!w.answerBought) s.earn(wrongIdx >= 0 ? EARN.fix : EARN.step, wrongIdx >= 0 ? 'You fixed it yourself' : 'for showing your work')
    backToWork()
  }

  return (
    <Screen
      top={<TopBar title={SUBJECTS[subject].name} onBack={another} />}
      footer={
        <>
          {subject === 'algebra' ? <button className="btn block" onClick={submit}>Check my step</button> : <button className="btn block" onClick={backToWork}>Back to my work</button>}
          <button className="btn block secondary" onClick={another}>Another hint (free)</button>
        </>
      }
    >
      <Support text={`${lastLabel}: ${last}. StepCheck asks: ${q}`} simpler={simpler} onSimpler={setSimpler} />
      <div className="card flat col" style={{ gap: 6 }}>
        <span className="t-sm t-muted" style={{ fontWeight: 800 }}>{lastLabel}</span>
        <span className={subject === 'social' ? 't-h2' : 't-math'}>{last}</span>
      </div>
        <motion.div key={q} className="card flat rings" initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={pop} style={{ background: 'var(--grad-hero)', color: '#fff', padding: '26px 150px 26px 26px', ['--ring' as any]: '70px', ['--ring-x' as any]: '38px' }}>
          <p className="t-body" style={{ fontWeight: 800, marginBottom: 6 }}>StepCheck asks{simpler ? ' (simpler words)' : ''}</p>
          <p className="t-h2" style={{ lineHeight: 1.3 }}><Rich>{q}</Rich></p>
        </motion.div>
      {simpler && (
        <div className="note plain">
          <Icon name="book" size={20} />
          <span><b>Key words.</b> {subject === 'algebra' ? 'both sides = the left and the right of the = sign' : subject === 'chemistry' ? 'atoms = the tiny pieces each element is made of' : 'evidence = a fact from a source that backs you up'}</span>
        </div>
      )}
      {subject === 'algebra' && (
        <div className="col" style={{ gap: 8 }}>
          <input className="field" value={draft} onChange={(e) => { setDraft(e.target.value); setMsg(null) }} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Try your next step…" aria-label="Your next step" style={{ fontSize: 'calc(24px * var(--ts))', fontWeight: 800 }} />
          <AnimatePresence>{msg && <motion.div className="note red" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alert">{msg}</motion.div>}</AnimatePresence>
        </div>
      )}
    </Screen>
  )
}

/** Worked steps reveal one at a time, so an example is read, not skimmed. */
function Worked({ data, isAnswer, subject }: { data: { problem: string; steps: { math: string; why: string }[] }; isAnswer: boolean; subject: SubjectId }) {
  const [shown, setShown] = useState(1)
  const s = useStore()
  const idx = s.idx[subject]
  const all = shown >= data.steps.length
  useEffect(() => {
    if (!isAnswer) return
    if (subject === 'algebra') s.patchAlgebra(idx, (p) => ({ ...p, answerBought: true, solved: true }))
    else if (subject === 'chemistry') s.patchChem(idx, (p) => ({ ...p, answerBought: true, solved: true, coeffs: CHEMISTRY[idx].answer }))
    else s.patchSocial({ answerBought: true })
  }, [])
  return (
    <>
      <div className="row between">
        <div className="col" style={{ gap: 6 }}>
          <p className="t-sm t-muted" style={{ fontWeight: 800 }}>{isAnswer ? (subject === 'social' ? 'Model answer' : 'Answer shown') : 'Worked example'}</p>
          <h1 className="t-h2" style={{ fontSize: 'calc(28px * var(--ts))' }}>{data.problem}</h1>
        </div>
        {!isAnswer && <span className="chip">Not your problem</span>}
      </div>
      <div className="col" style={{ gap: 10 }}>
        <AnimatePresence initial={false}>
          {data.steps.slice(0, shown).map((st, i) => (
            <motion.div key={i} className="card flat row" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={spring} style={{ gap: 16, alignItems: 'flex-start' }}>
              <span className="num">{i + 1}</span>
              <div className="col" style={{ gap: 2 }}>
                <span className={subject === 'social' ? 't-h3' : 't-h2'}>{st.math}</span>
                <span className="t-body t-muted">{st.why}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {!all && (
          <button className="btn secondary" onClick={() => setShown(shown + 1)}>
            Show step {shown + 1} of {data.steps.length}
          </button>
        )}
      </div>
      {all && (
        <motion.div className={`note ${isAnswer ? 'gold' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Icon name={isAnswer ? 'warn' : 'next'} size={20} />
          {isAnswer ? 'No coins earned for this problem. Solving the next one yourself earns coins again.' : 'Now go back and try yours. StepCheck will check each step.'}
        </motion.div>
      )}
    </>
  )
}

/** A balance you can tip: the fastest way to feel "same thing to both sides". */
function Scale() {
  const [left, setLeft] = useState(3)
  const [right, setRight] = useState(3)
  const tilt = Math.max(-14, Math.min(14, (left - right) * 7))
  const pan = (n: number) => (
    <div className="row" style={{ gap: 4, flexWrap: 'wrap', width: 108, justifyContent: 'center', minHeight: 30 }}>
      <AnimatePresence>
        {Array.from({ length: n }).map((_, i) => (
          <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={pop} style={{ width: 22, height: 22, borderRadius: 7, background: 'var(--green)', boxShadow: '0 3px 0 var(--green-edge)' }} />
        ))}
      </AnimatePresence>
    </div>
  )
  return (
    <div className="card col" style={{ alignItems: 'center', gap: 12, padding: 16 }}>
      <div style={{ position: 'relative', width: 420, height: 128 }}>
        <motion.div animate={{ rotate: tilt }} transition={{ type: 'spring', stiffness: 120, damping: 10 }} style={{ position: 'absolute', left: 30, right: 30, top: 50, height: 10, borderRadius: 5, background: 'var(--ink)', transformOrigin: 'center' }}>
          <div style={{ position: 'absolute', left: -20, bottom: 14 }}>{pan(left)}</div>
          <div style={{ position: 'absolute', right: -20, bottom: 14 }}>{pan(right)}</div>
        </motion.div>
        <div style={{ position: 'absolute', left: '50%', top: 54, width: 0, height: 0, marginLeft: -26, borderLeft: '26px solid transparent', borderRight: '26px solid transparent', borderBottom: '64px solid var(--line-strong)' }} />
      </div>
      <p className="t-body" style={{ fontWeight: 800 }}>{left === right ? 'Balanced. The two sides are still equal.' : 'Tipped. Only one side changed, so they are no longer equal.'}</p>
      <div className="row" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn sm secondary" onClick={() => setLeft(Math.max(0, left - 1))}>Take 1 from the left only</button>
        <button className="btn sm" onClick={() => { const m = Math.min(left, right) - 1; if (m >= 0) { setLeft(left - 1); setRight(right - 1) } }}>Take 1 from both sides</button>
        <button className="btn sm ghost" onClick={() => { setLeft(3); setRight(3) }}>Reset</button>
      </div>
    </div>
  )
}
