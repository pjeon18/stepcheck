import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Coin, Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { FILL, Bar, pop, Screen, Segmented, SettingRow, spring, Stamp, Toggle, TopBar, useUi } from '../../components/ui'
import { ALGEBRA, COSTS, EARN, twinOf } from '../../lib/content'
import { checkStep, pretty } from '../../lib/math'
import { algebraWork, assignmentStats, useStore, type A11y } from '../../lib/store'

// ---------- Coins ----------
export function Coins() {
  const s = useStore()
  const shown = Math.min(s.coins, 40)
  const earn: [string, number][] = [
    ['Show a step on the canvas', EARN.step],
    ['Fix your own mistake', EARN.fix],
    ['Finish a twin problem with AI off', EARN.twin],
  ]
  const spend: [string, number][] = [
    ['Concept reminder', COSTS.concept],
    ['Similar example', COSTS.example],
    ['Show the answer', COSTS.answer],
    ['Full essay', COSTS.essay],
  ]
  return (
    <Screen top={<TopBar title="Coins" coins={false} />} footer={<button className="btn block" onClick={s.back}>Back to my work</button>}>
      <div className="card flat row rings" style={{ gap: 24, padding: 22, background: 'var(--grad-gold)', color: '#fff', ['--ring' as any]: '70px', ['--ring-x' as any]: '40px' }}>
        {/* the jar fills as coins are earned */}
        <div style={{ width: 132, height: 150, borderRadius: '24px 24px 30px 30px', borderTop: '10px solid rgba(255,255,255,0.75)', position: 'relative', overflow: 'hidden', background: 'rgba(255,255,255,0.3)', flex: 'none' }} aria-hidden>
          <div style={{ position: 'absolute', inset: 'auto 8px 8px 8px', display: 'flex', flexWrap: 'wrap-reverse', gap: 3, alignContent: 'flex-start' }}>
            <AnimatePresence>
              {Array.from({ length: shown }).map((_, i) => (
                <motion.span key={i} initial={{ y: -140, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: i * 0.012 }}>
                  <Coin size={20} />
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>
        <div className="col grow" style={{ gap: 4 }}>
          <div className="row" style={{ gap: 12, alignItems: 'baseline' }}>
            <span className="t-hero" style={{ fontSize: 'calc(68px * var(--ts))' }}>{s.coins}</span>
            <span className="t-h2">{s.coins === 1 ? 'coin' : 'coins'}</span>
          </div>
          <span className="t-body" style={{ maxWidth: 300 }}>You have earned {s.earned} {s.earned === 1 ? 'coin' : 'coins'} by doing the thinking.</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1, minHeight: 0 }}>
        <div className="card col" style={{ gap: 0, padding: '18px 20px' }}>
          <h2 className="t-h2" style={{ paddingBottom: 6 }}>Earn</h2>
          {earn.map(([label, n], i) => (
            <div key={label} className="row between" style={{ gap: 10, padding: '14px 0', borderTop: i ? '2px solid var(--line)' : 0, flex: 1 }}>
              <span className="t-body" style={{ fontWeight: 800 }}>{label}</span>
              <span className="chip gold"><Coin size={18} /> +{n}</span>
            </div>
          ))}
        </div>
        <div className="card col" style={{ gap: 0, padding: '18px 20px' }}>
          <h2 className="t-h2" style={{ paddingBottom: 6 }}>Spend</h2>
          {spend.map(([label, n], i) => (
            <div key={label} className="row between" style={{ gap: 10, padding: '14px 0', borderTop: i ? '2px solid var(--line)' : 0, flex: 1 }}>
              <div>
                <p className="t-body" style={{ fontWeight: 800 }}>{label}</p>
                {s.coins < n && <p className="t-sm t-faint">{n - s.coins} more to go</p>}
              </div>
              <span className="chip"><Coin size={18} /> −{n}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="note" style={{ fontSize: 'calc(17px * var(--ts))' }}>
        <Icon name="check" />
        <span>You are never stuck. Hints 1 and 2 stay free at zero coins, and a twin problem with AI off earns {EARN.twin} coins back.</span>
      </div>
    </Screen>
  )
}

// ---------- Twin problem (AI off) ----------
export function Twin({ params }: { params: Record<string, any> }) {
  const s = useStore()
  const idx = params.idx ?? s.idx.algebra
  const problem = twinOf(idx)
  const [lines, setLines] = useState(['', '', ''])
  const [state, setState] = useState<'work' | 'wrong' | 'right'>('work')
  const [tries, setTries] = useState(0)

  const check = () => {
    const filled = lines.filter((l) => l.trim())
    const last = filled[filled.length - 1] ?? ''
    const res = checkStep(problem, last)
    if (res.status === 'ok' && res.solved) {
      setState('right')
      s.earn(EARN.twin, 'Twin problem done with AI off')
      useStore.setState({ twinsDone: s.twinsDone + 1 })
    } else {
      setState('wrong')
      setTries(tries + 1)
    }
  }
  const next = () => {
    if (idx < ALGEBRA.length - 1) s.setIdx('algebra', idx + 1)
    const i = s.stack.map((r) => r.name).lastIndexOf('work')
    if (i >= 0) useStore.setState({ stack: s.stack.slice(0, i + 1) })
    else {
      s.home('home')
      s.go('work', { subject: 'algebra' })
    }
  }

  return (
    <Screen
      top={<TopBar title="Try one yourself" />}
      footer={
        state === 'right' ? (
          <>
            <button className="btn block" onClick={next}>Next problem</button>
            <button className="btn block secondary" onClick={() => s.go('coins')}>See my coins</button>
          </>
        ) : (
          <>
            <button className="btn block" onClick={check} disabled={!lines.some((l) => l.trim())}>Check my answer</button>
            <button className="btn block secondary" onClick={s.back}>Skip for now</button>
          </>
        )
      }
    >
      <div className="note dark row" style={{ alignItems: 'center', padding: '10px 18px', borderRadius: 22, gap: 16 }}>
        <div style={{ background: 'var(--bg)', borderRadius: 18, padding: '4px 6px 0' }}>
          <Mascot mood={state === 'right' ? 'cheer' : 'sleep'} size={64} />
        </div>
        <div className="col" style={{ gap: 2 }}>
          <span className="t-h3">{state === 'right' ? 'You did that with AI switched off' : 'AI is off for this one. It’s all you.'}</span>
          <span className="t-sm" style={{ opacity: 0.8 }}>{state === 'right' ? 'That is what it sticking looks like.' : 'No step checks and no hints until you check your final answer.'}</span>
        </div>
      </div>

      <div className="card flat col rings" style={{ gap: 6, padding: '20px 24px', background: FILL.algebra[0], color: '#fff', ['--ring' as any]: '60px', ['--ring-x' as any]: '34px' }}>
        <span className="t-body" style={{ fontWeight: 800 }}>Similar problem</span>
        <span className="t-math">Solve: {pretty(problem)}</span>
      </div>

      <div style={{ borderRadius: 22, background: 'var(--paper)', boxShadow: '0 3px 0 var(--line)', padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {lines.map((l, i) => (
          <div key={i} className="row" style={{ gap: 14 }}>
            <span className="num mute">{i + 1}</span>
            <input className="field" value={l} disabled={state === 'right'} onChange={(e) => { setLines(lines.map((x, j) => (j === i ? e.target.value : x))); setState('work') }} onKeyDown={(e) => e.key === 'Enter' && check()} placeholder={i === lines.length - 1 ? 'Your answer, like x = 7' : `Step ${i + 1}…`} aria-label={`Step ${i + 1}`} autoComplete="off" style={{ fontSize: 'calc(24px * var(--ts))', fontWeight: 800 }} />
          </div>
        ))}
        {state !== 'right' && (
          <button className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setLines([...lines, ''])}>
            <Icon name="plus" size={18} /> Add a line
          </button>
        )}
        {state === 'right' && <div style={{ alignSelf: 'flex-end' }}><Stamp>Solved solo</Stamp></div>}
      </div>

      <AnimatePresence mode="wait">
        {state === 'wrong' && (
          <motion.div key={tries} className="note red" initial={{ x: -8, opacity: 0 }} animate={{ x: [0, -8, 8, -4, 0], opacity: 1 }} role="alert">
            <Icon name="warn" size={20} /> Not there yet. Your last line should be the value of x. Look back over your steps and try again.
          </motion.div>
        )}
        {state === 'work' && (
          <motion.div key="r" className="note gold" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Coin size={20} /> Finish it to earn +{EARN.twin} coins.
          </motion.div>
        )}
      </AnimatePresence>
    </Screen>
  )
}

// ---------- Assigned work ----------
export function Assigned() {
  const s = useStore()
  const a = assignmentStats(s)
  const current = Math.max(0, ALGEBRA.findIndex((_, i) => !algebraWork(s, i).solved))
  const open = (i: number) => {
    s.setIdx('algebra', i)
    s.go('work', { subject: 'algebra' })
  }
  const list = ALGEBRA
  return (
    <Screen
      top={<TopBar title="Assigned work" onBack={() => s.home('home')} />}
      footer={
        s.submitted ? (
          <button className="btn block secondary" onClick={() => s.home('home')}>Back to your subjects</button>
        ) : (
          <>
            {a.done < a.total && <button className="btn block" onClick={() => open(current)}>Continue problem {current + 1}</button>}
            <button className={`btn block ${a.done < a.total ? 'secondary' : ''}`} onClick={() => s.go('review')}>Review and submit</button>
          </>
        )
      }
    >
      <div className="card flat col rings" style={{ gap: 12, padding: '24px 26px', background: FILL.algebra[0], color: '#fff', ['--ring' as any]: '80px', ['--ring-x' as any]: '40px' }}>
        <h1 className="t-h1">Algebra HW 4</h1>
        <div className="row" style={{ gap: 10 }}>
          <span className="chip" style={{ background: '#fff', color: 'var(--ink)' }}>{s.submitted ? <><Icon name="check" size={16} stroke={3} /> Submitted</> : <><Icon name="clock" size={16} /> Due Fri, Nov 20</>}</span>
          <span className="chip" style={{ background: 'rgba(0,0,0,0.18)', color: '#fff' }}><Icon name="user" size={16} /> From your teacher</span>
        </div>
        <div className="row" style={{ gap: 14 }}>
          <div style={{ flex: 1, maxWidth: 300, height: 12, borderRadius: 999, background: 'rgba(255,255,255,0.3)', overflow: 'hidden' }} role="progressbar" aria-valuenow={a.done} aria-valuemax={a.total}>
            <div style={{ width: `${(a.done / a.total) * 100}%`, height: '100%', borderRadius: 999, background: '#fff' }} />
          </div>
          <span className="t-body" style={{ fontWeight: 800 }}>{a.done} of {a.total} done</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flex: 1, gridAutoRows: '1fr' }}>
        {list.map((p, i) => {
          const w = algebraWork(s, i)
          const status = w.solved ? 'Done' : w.steps.length || w.tried ? 'In progress' : 'Not started'
          return (
            <motion.button key={i} className="card press" onClick={() => open(i)} style={{ padding: '10px 14px', display: 'flex', alignItems: 'center' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: Math.min(i, 6) * 0.03 }}>
              <div className="row" style={{ gap: 12, width: '100%' }}>
                <span className={`num ${w.solved ? '' : 'mute'}`}>{w.solved ? <Icon name="check" size={18} stroke={3.2} /> : i + 1}</span>
                <span className="col grow" style={{ gap: 2, alignItems: 'flex-start' }}>
                  <span className="t-h3">{pretty(p)}</span>
                  <span className="t-sm" style={{ color: w.solved ? 'var(--green-ink)' : status === 'In progress' ? 'var(--amber)' : 'var(--ink-3)' }}>{w.answerBought ? 'Answer bought' : status}</span>
                </span>
              </div>
            </motion.button>
          )
        })}
      </div>
    </Screen>
  )
}

export function Review() {
  const s = useStore()
  const a = assignmentStats(s)
  const [mine, setMine] = useState(false)
  const left = a.total - a.done
  const rows: [string, string][] = [
    ['Problems completed', `${a.done} of ${a.total}`],
    ['Hints used', String(a.hints)],
    ['Answers bought', String(a.answers)],
    ['Coins earned', String(s.earned)],
  ]
  return (
    <Screen
      top={<TopBar title="Assigned work" />}
      footer={
        <>
          <button className="btn block" disabled={!mine} onClick={() => { useStore.setState({ submitted: true }); s.replace('submitted') }}>
            <Icon name="send" /> Submit to my teacher
          </button>
          <button className="btn block secondary" onClick={s.back}>Keep working</button>
        </>
      }
    >
      <div className="col" style={{ gap: 6 }}>
        <h1 className="t-h1">Ready to submit?</h1>
        <p className="t-body t-muted">Here’s what your teacher will see.</p>
      </div>
      <div className="card" style={{ padding: '6px 22px' }}>
        {rows.map(([k, v], i) => (
          <div key={k} className="row between" style={{ padding: '16px 0', borderTop: i ? '2px solid var(--line)' : 0 }}>
            <span className="t-body" style={{ fontWeight: 700 }}>{k}</span>
            <span className="t-h2" style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</span>
          </div>
        ))}
      </div>
      {left > 0 && (
        <div className="note gold"><Icon name="warn" size={20} /> {left} {left === 1 ? 'problem isn’t' : 'problems aren’t'} done yet. You can still submit. They’ll show as not done.</div>
      )}
      <button className={`card press ${mine ? 'selected' : ''}`} role="checkbox" aria-checked={mine} onClick={() => setMine(!mine)}>
        <div className="row" style={{ gap: 16 }}>
          <span style={{ width: 36, height: 36, borderRadius: 11, border: `3px solid ${mine ? 'var(--green)' : 'var(--line-strong)'}`, background: mine ? 'var(--green)' : 'var(--surface)', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}>
            {mine && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={pop} style={{ display: 'grid' }}><Icon name="check" size={22} stroke={3.4} /></motion.span>}
          </span>
          <span className="t-body" style={{ fontWeight: 800 }}>This is my own work, done with StepCheck’s guidance.</span>
        </div>
      </button>
    </Screen>
  )
}

export function Submitted() {
  const s = useStore()
  return (
    <Screen footer={<button className="btn block" onClick={() => s.home('home')}>Back to your subjects</button>} center>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 18 }}>
        <Mascot mood="cheer" size={200} />
        <h1 className="t-hero">Submitted</h1>
        <p className="t-body t-muted" style={{ maxWidth: 480, fontSize: 'calc(21px * var(--ts))' }}>Your teacher can see your work and how you got there. Unfinished problems are marked not done.</p>
      </div>
    </Screen>
  )
}

// ---------- Accessibility ----------
export function Accessibility() {
  const s = useStore()
  const a = s.a11y
  const d = s.district.a11y
  const set = (p: Partial<A11y>) => s.setA11y(p)
  const sizes = ['Small', 'Default', 'Large', 'Extra large'].map((label, value) => ({ label, value: value as A11y['textSize'] }))
  return (
    <Screen top={<TopBar title="Accessibility" />} gap={9}>
      <div className="card flat" style={{ padding: '14px 22px' }}>
        <p className="t-math">Solve: 2x + 6 = 14</p>
        <p className="t-body t-muted">What could you do to both sides to get x alone?</p>
      </div>

      <section className="col" style={{ gap: 4 }}>
        <h2 className="t-h2">Reading</h2>
        <div className="card" style={{ padding: '2px 22px' }}>
          <div className="row between" style={{ padding: '10px 0', gap: 14, flexWrap: 'wrap' }}>
            <p className="t-body" style={{ fontWeight: 800 }}>Text size</p>
            <Segmented id="ts" size="sm" value={a.textSize} options={sizes} onChange={(v) => set({ textSize: v })} />
          </div>
          <hr className="divider" />
          <div className="row between" style={{ padding: '10px 0', gap: 14, flexWrap: 'wrap' }}>
            <p className="t-body" style={{ fontWeight: 800 }}>Line spacing</p>
            <Segmented id="ls" size="sm" value={a.lineSpacing} options={[{ value: 0, label: 'Normal' }, { value: 1, label: 'Relaxed' }, { value: 2, label: 'Extra' }]} onChange={(v) => set({ lineSpacing: v as A11y['lineSpacing'] })} />
          </div>
          {d.dyslexia && (
            <>
              <hr className="divider" />
              <SettingRow title="Dyslexia-friendly font" sub="Wider letter shapes and spacing"><Toggle label="Dyslexia-friendly font" on={a.dyslexia} onChange={(v) => set({ dyslexia: v })} /></SettingRow>
            </>
          )}
          <hr className="divider" />
          <SettingRow title="Read hints aloud" sub="With captions and a transcript"><Toggle label="Read hints aloud" on={a.readAloud} onChange={(v) => set({ readAloud: v })} /></SettingRow>
          <hr className="divider" />
          <SettingRow title="Explain simpler first" sub="Show the simpler version by default"><Toggle label="Explain simpler first" on={a.simplerFirst} onChange={(v) => set({ simplerFirst: v })} /></SettingRow>
        </div>
      </section>

      <section className="col" style={{ gap: 4 }}>
        <h2 className="t-h2">Display</h2>
        <div className="card" style={{ padding: '2px 22px' }}>
          <div className="row between" style={{ padding: '10px 0', gap: 14, flexWrap: 'wrap' }}>
            <p className="t-body" style={{ fontWeight: 800 }}>Appearance</p>
            {d.themes ? (
              <Segmented id="ap" size="sm" value={a.appearance} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark', icon: 'moon' }, { value: 'hc', label: 'High contrast', icon: 'eye' }]} onChange={(v) => set({ appearance: v as A11y['appearance'] })} />
            ) : (
              <p className="t-sm t-muted">Dark and high-contrast modes are turned off by your district.</p>
            )}
          </div>
          <hr className="divider" />
          <SettingRow title="Reduce motion" sub="Replaces fades and bounces with instant changes"><Toggle label="Reduce motion" on={a.reduceMotion} onChange={(v) => set({ reduceMotion: v })} /></SettingRow>
        </div>
      </section>

      <section className="col" style={{ gap: 4 }}>
        <h2 className="t-h2">Input</h2>
        <div className="card" style={{ padding: '2px 22px' }}>
          <div className="row between" style={{ padding: '10px 0', gap: 14, flexWrap: 'wrap' }}>
            <p className="t-body" style={{ fontWeight: 800 }}>Write steps with</p>
            {d.allInputs ? (
              <Segmented id="in" size="sm" value={a.input} options={[{ value: 'pen', label: 'Pen', icon: 'pen' }, { value: 'type', label: 'Type', icon: 'keyboard' }, { value: 'speak', label: 'Speak', icon: 'mic' }]} onChange={(v) => set({ input: v as A11y['input'] })} />
            ) : (
              <p className="t-sm t-muted">Your district has set typing as the way to write steps.</p>
            )}
          </div>
        </div>
      </section>
    </Screen>
  )
}

// ---------- Transcript ----------
export function Transcript() {
  const s = useStore()
  const lines = useUi((u) => u.transcript)
  const [copied, setCopied] = useState(false)
  const mm = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
  return (
    <Screen
      top={<TopBar title="Transcript" />}
      footer={
        <>
          <button className="btn block secondary" onClick={() => { navigator.clipboard?.writeText(lines.map((l) => `${mm(l.t)} ${l.text}`).join('\n')).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1800) }}>
            <Icon name={copied ? 'check' : 'copy'} /> {copied ? 'Copied' : 'Copy transcript'}
          </button>
          <button className="btn block" onClick={s.back}>Back to the player</button>
        </>
      }
    >
      <p className="t-body t-muted">Everything StepCheck says out loud, with times.</p>
      {lines.length === 0 && <div className="note plain">Nothing has been read aloud yet. Tap “Read aloud” on any hint.</div>}
      {lines.map((l, i) => (
        <div key={i} className="card flat row" style={{ gap: 18, alignItems: 'flex-start' }}>
          <span className="chip" style={{ fontVariantNumeric: 'tabular-nums' }}>{mm(l.t)}</span>
          <p className="t-body" style={{ fontSize: 'calc(20px * var(--ts))' }}>{l.text}</p>
        </div>
      ))}
    </Screen>
  )
}
