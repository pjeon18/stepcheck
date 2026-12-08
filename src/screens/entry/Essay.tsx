import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Coin, Icon } from '../../components/icons'
import { Bar, Rich, Screen, Sheet, Stamp, Support, TopBar, pop, spring } from '../../components/ui'
import { COSTS, EARN, SOCIAL } from '../../lib/content'
import { useStore } from '../../lib/store'
import { fs, toDraft, useEntry, words, type ResultKind } from './shared'

type Option = 'coach' | ResultKind
const OPTIONS: { id: Option; title: string; sub: string; cost: number; icon: string; noun: string; button: string; needsTop: boolean }[] = [
  { id: 'coach', title: 'Coaching questions', sub: 'Guiding questions about your draft', cost: 0, icon: 'question', noun: 'coaching', button: 'Get coaching questions (free)', needsTop: false },
  { id: 'outline', title: 'Outline', sub: 'A structure to fill in yourself', cost: COSTS.outline, icon: 'list', noun: 'an outline', button: `Get outline (${COSTS.outline} coins)`, needsTop: false },
  { id: 'paragraph', title: 'Model paragraph', sub: 'One example paragraph', cost: COSTS.paragraph, icon: 'file', noun: 'a model paragraph', button: `Get model paragraph (${COSTS.paragraph} coins)`, needsTop: true },
  { id: 'essay', title: 'Full essay', sub: 'A complete essay, written for you', cost: COSTS.essay, icon: 'book', noun: 'a full essay', button: `Get essay (${COSTS.essay} coins)`, needsTop: true },
]

const WARNING: Record<ResultKind, string> = {
  outline: 'The outline is only a structure. You fill it in yourself, so you can still earn coins on this assignment.',
  paragraph: 'The paragraph is written for you as an example. It is marked AI-written if you submit it, so write your own version.',
  essay: 'The essay is written for you. It is marked AI-written when you submit, and you won’t earn coins for this assignment.',
}

// ---------- ES1 to ES3 ----------
export function Essay({ params }: { params: Record<string, any> }) {
  const s = useStore()
  const e = useEntry()
  const top = s.district.ceiling[s.band] >= 3
  const locked = (o: (typeof OPTIONS)[number]) => o.needsTop && !top
  const first = OPTIONS.find((o) => o.id === params.pick)
  const [pick, setPick] = useState<Option>(first && !locked(first) ? first.id : 'coach')
  const [sheet, setSheet] = useState<null | 'need' | 'confirm'>(null)
  const opt = OPTIONS.find((o) => o.id === pick)!
  const hasPrompt = e.prompt.trim().length >= 3

  const coaching = () => {
    setSheet(null)
    s.go('coach', { step: 3 })
  }
  const primary = () => {
    if (!hasPrompt) return s.toast('Write your prompt first')
    if (pick === 'coach') return coaching()
    setSheet(s.coins < opt.cost ? 'need' : 'confirm')
  }
  const confirm = () => {
    setSheet(null)
    if (s.spend(opt.cost, opt.title)) s.go('essayResult', { kind: pick })
  }

  return (
    <Screen
      top={<TopBar />}
      footer={
        <>
          <button className="btn block" onClick={primary}>
            {opt.button}
          </button>
          {pick !== 'coach' && (
            <button className="btn ghost block" onClick={coaching}>
              Get free coaching instead
            </button>
          )}
        </>
      }
    >
      <div className="card flat col rings" style={{ gap: 4, padding: '14px 120px 14px 24px', background: 'var(--grad-violet)', color: '#fff', ['--ring' as any]: '60px', ['--ring-x' as any]: '36px' }}>
        <h1 className="t-h1">Essay Studio</h1>
        <p className="t-body">Write your prompt and pick what you want back.</p>
      </div>

      <div className="col" style={{ gap: 8 }}>
        <div className="row between">
          <label htmlFor="essay-prompt" className="t-h3">
            Your prompt
          </label>
          {e.fromCoach ? (
            <span className="chip green">
              <Icon name="check" size={15} stroke={3.2} /> Improved with Prompt Coach
            </span>
          ) : (
            <button className="btn secondary sm" onClick={() => s.go('coach', { step: 1 })}>
              Improve it with Prompt Coach
            </button>
          )}
        </div>
        <textarea id="essay-prompt" className="field" rows={4} value={e.prompt} onChange={(ev) => e.set({ prompt: ev.target.value })} placeholder="What do you want help with? Say what you are writing and where you are stuck." style={{ resize: 'none' }} />
      </div>

      <h2 className="t-h2" style={{ marginTop: 8 }}>
        What do you want back?
      </h2>
      <div className="col" style={{ gap: 12 }} role="radiogroup">
        {OPTIONS.map((o) => {
          const on = pick === o.id
          const off = locked(o)
          return (
            <motion.button
              key={o.id}
              role="radio"
              aria-checked={on}
              aria-disabled={off}
              className={`card press ${on ? 'selected' : ''} ${off ? 'locked' : ''}`}
              animate={{ scale: on ? 1.012 : 1 }}
              transition={pop}
              onClick={() => (off ? s.toast('Your district has turned this off') : setPick(o.id))}
              style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px' }}
            >
              <span style={{ width: 50, height: 50, flex: 'none', borderRadius: 14, display: 'grid', placeItems: 'center', background: on ? 'var(--green)' : 'var(--surface-2)', color: on ? '#fff' : off ? 'var(--ink-3)' : 'var(--ink-2)', transition: 'background 140ms' }}>
                <Icon name={off ? 'lock' : o.icon} size={25} />
              </span>
              <span className="grow col" style={{ gap: 2 }}>
                <span className="t-h3">{o.title}</span>
                <span className="t-sm t-muted">{off ? 'Turned off by your district' : o.sub}</span>
              </span>
              {o.cost === 0 ? (
                <span className="chip green">Free</span>
              ) : (
                <span className="chip gold" style={{ opacity: off ? 0.5 : 1 }}>
                  <Coin size={18} /> {o.cost} coins
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* ES2: not enough coins */}
      <Sheet open={sheet === 'need'} onClose={() => setSheet(null)}>
        <h2 className="t-h2">
          You need {Math.max(0, opt.cost - s.coins)} more coins for {opt.noun}
        </h2>
        <div className="col" style={{ gap: 8 }}>
          <Bar value={s.coins} max={opt.cost || 1} color="var(--gold)" height={16} />
          <span className="t-sm t-muted row" style={{ gap: 6 }}>
            <Coin size={18} /> {s.coins} of {opt.cost} coins
          </span>
        </div>
        <p className="t-body" style={{ fontWeight: 800 }}>
          Earn coins by doing the thinking:
        </p>
        <div className="col" style={{ gap: 0 }}>
          {[
            ['Show a step on the canvas', EARN.step],
            ['Fix your own mistake', EARN.fix],
            ['Finish a twin problem with AI off', EARN.twin],
          ].map(([label, n], i) => (
            <div key={label} className="row between" style={{ padding: '10px 0', borderTop: i ? '2px solid var(--line)' : undefined }}>
              <span className="t-body">{label}</span>
              <span className="chip gold">
                <Coin size={18} /> +{n}
              </span>
            </div>
          ))}
        </div>
        <div className="row">
          <button className="btn secondary grow" onClick={coaching}>
            Try free coaching
          </button>
          <button className="btn grow" onClick={toDraft}>
            Keep working on my draft
          </button>
        </div>
        <button className="btn ghost sm" style={{ alignSelf: 'center' }} onClick={() => { s.setCoins(200); setSheet('confirm') }}>
          Prototype only: jump to a 200-coin balance
        </button>
      </Sheet>

      {/* ES3: confirm */}
      <Sheet open={sheet === 'confirm'} onClose={() => setSheet(null)}>
        <h2 className="t-h2">
          Spend {opt.cost} coins for {opt.noun}?
        </h2>
        <div className="row" style={{ gap: 10, fontSize: fs(26), fontWeight: 900, color: 'var(--gold-ink)' }}>
          <Coin size={30} />
          <span>{s.coins}</span>
          <Icon name="next" size={22} />
          <span>{s.coins - opt.cost} left</span>
        </div>
        {pick !== 'coach' && (
          <div className="note plain">
            <Icon name="warn" />
            <span>{WARNING[pick]}</span>
          </div>
        )}
        <div className="row">
          <button className="btn secondary grow" onClick={coaching}>
            Try free coaching first
          </button>
          <button className="btn gold grow" onClick={confirm}>
            Spend {opt.cost} coins
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}

// ---------- ES4 ----------
const ESSAY = [
  'The Industrial Revolution was good for some workers, but not all. New factories created jobs and raised wages for some families, yet long hours and unsafe conditions meant the gains were uneven.',
  'Document 2 reports that factory wages were higher than many families could earn on farms. This suggests that industrial jobs offered new income, especially for people who moved to cities.',
  'However, Document 3 describes long shifts and dangerous machines. Its author was a reformer, so the account may stress the worst conditions, but it still shows that higher pay came with costs.',
  'In conclusion, the Industrial Revolution opened new opportunities while exposing workers to serious risks. Its benefits depended on who the worker was and where they worked.',
]
const ESSAY_SIMPLE = [
  'The Industrial Revolution helped some workers, but not all of them. Factories gave people jobs and better pay. But the hours were long and the work was not safe.',
  'Document 2 says factories paid more than farms did. So factory jobs gave families more money, mostly families who moved to cities.',
  'Document 3 says the shifts were long and the machines were dangerous. A reformer wrote it, so it may show the worst parts. It still shows that better pay had a cost.',
  'So the Industrial Revolution gave workers new chances and new dangers. How good it was depended on who you were and where you worked.',
]

const OUTLINE: { id: string; part: string; ask: string; simple: string; hint: string }[] = [
  { id: 'claim', part: 'Claim', ask: 'State your thesis in one sentence.', simple: 'What do you think? Say it in one sentence.', hint: 'The Industrial Revolution was … for workers because …' },
  { id: 'e1', part: 'Evidence', ask: 'Name a document and the detail from it that supports your claim.', simple: 'Which document backs you up? What does it say?', hint: 'Document 2 shows that …' },
  { id: 'r1', part: 'Reasoning', ask: 'Explain how that evidence supports your claim.', simple: 'Why does that fact prove your point?', hint: 'This matters because …' },
  { id: 'e2', part: 'Evidence', ask: 'Name a second document, ideally one that complicates the first.', simple: 'Which other document shows a different side?', hint: 'Document 3 describes …' },
  { id: 'r2', part: 'Reasoning', ask: 'Explain what the second document changes about your claim.', simple: 'What does this second fact change?', hint: 'Even so, …' },
  { id: 'end', part: 'Conclusion', ask: 'Restate your claim in light of both documents.', simple: 'Say your main point again, using both documents.', hint: 'Overall, …' },
]

const NEED = 20

export function EssayResult({ params }: { params: Record<string, any> }) {
  const kind: ResultKind = params.kind === 'outline' || params.kind === 'paragraph' ? params.kind : 'essay'
  const s = useStore()
  const e = useEntry()
  const [simpler, setSimpler] = useState(s.a11y.simplerFirst)
  const [rewriting, setRewriting] = useState(false)
  const cost = COSTS[kind]

  const source = simpler ? ESSAY_SIMPLE : ESSAY
  const paras = kind === 'essay' ? source : kind === 'paragraph' ? [source[1]] : []
  const mine = e.rewrites[kind] ?? paras.map(() => '')
  const done = paras.map((_, i) => words(mine[i] ?? '') >= NEED)
  const allDone = paras.length > 0 && done.every(Boolean)

  useEffect(() => {
    if (allDone && !e.rewarded[kind]) {
      e.set({ rewarded: { ...e.rewarded, [kind]: true } })
      s.earn(2, 'You rewrote it yourself')
    }
  }, [allDone])

  const filled = OUTLINE.filter((o) => (e.outline[o.id] ?? '').trim().length > 0).length
  const spoken = kind === 'outline' ? OUTLINE.map((o) => `${o.part}. ${simpler ? o.simple : o.ask}`).join(' ') : paras.join(' ')

  const chips = (
    <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
      <span className="chip gold">
        <Coin size={18} /> −{cost} coins · {s.coins} left
      </span>
      {kind !== 'outline' && <span className="chip">AI-written</span>}
      <span className="chip">Sample text</span>
    </div>
  )

  // ----- rewrite view -----
  if (rewriting && kind !== 'outline') {
    return (
      <Screen
        top={<TopBar title="Essay Studio" onBack={() => setRewriting(false)} />}
        footer={
          <>
            <div className="col" style={{ gap: 8 }}>
              <div className="row between">
                <span className="t-sm" style={{ fontWeight: 800 }}>
                  {done.filter(Boolean).length} of {paras.length} {paras.length === 1 ? 'paragraph' : 'paragraphs'} in your own words
                </span>
                {e.rewarded[kind] && (
                  <span className="chip gold">
                    <Coin size={18} /> +2 earned
                  </span>
                )}
              </div>
              <Bar value={done.filter(Boolean).length} max={paras.length} />
            </div>
            <button className="btn block" onClick={allDone ? toDraft : () => setRewriting(false)}>
              {allDone ? 'Take my version back to my draft' : `Back to the ${kind === 'essay' ? 'essay' : 'paragraph'}`}
            </button>
          </>
        }
      >
        <h1 className="t-h1">Rewrite it in your own words</h1>
        <p className="t-body t-muted">
          Read each part, then write your version underneath. {NEED} words of your own earns the stamp, and finishing all of them earns 2 coins.
        </p>
        {paras.map((p, i) => {
          const n = words(mine[i] ?? '')
          return (
            <div key={i} className="col" style={{ gap: 8, marginTop: 6 }}>
              <div className="card flat col" style={{ gap: 8, background: 'var(--surface-2)' }}>
                <div className="row between">
                  <span className="chip" style={{ background: 'var(--surface)' }}>
                    AI-written{paras.length > 1 ? ` · paragraph ${i + 1}` : ''}
                  </span>
                </div>
                <p className="t-body t-muted">{p}</p>
              </div>
              <div style={{ position: 'relative' }}>
                <textarea className="field" rows={4} value={mine[i] ?? ''} onChange={(ev) => e.set({ rewrites: { ...e.rewrites, [kind]: paras.map((_, j) => (j === i ? ev.target.value : (mine[j] ?? ''))) } })} placeholder="Say the same idea your own way." aria-label={`Your version of paragraph ${i + 1}`} style={{ resize: 'none', borderColor: done[i] ? 'var(--green)' : undefined, paddingBottom: 44 }} />
                <div className="row between" style={{ position: 'absolute', left: 18, right: 14, bottom: 12, pointerEvents: 'none' }}>
                  <span className="t-sm" style={{ color: done[i] ? 'var(--green-ink)' : 'var(--ink-3)', fontWeight: 800 }}>
                    {done[i] ? `${n} words` : `${n} of ${NEED} words`}
                  </span>
                  {done[i] && (
                    <Stamp>
                      <Icon name="check" size={15} stroke={3.4} /> Yours
                    </Stamp>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </Screen>
    )
  }

  // ----- read view -----
  return (
    <Screen
      top={<TopBar title="Essay Studio" />}
      footer={
        kind === 'outline' ? (
          <>
            <button className="btn block" onClick={toDraft}>
              Back to my draft
            </button>
            <button className="btn ghost block" onClick={s.back}>
              Back to Essay Studio
            </button>
          </>
        ) : (
          <>
            <button className="btn block" onClick={() => setRewriting(true)}>
              <Icon name="edit" size={21} /> Rewrite it in my own words
            </button>
            <button className="btn ghost block" onClick={s.back}>
              Back to Essay Studio
            </button>
          </>
        )
      }
    >
      {chips}
      <Support text={spoken} simpler={simpler} onSimpler={setSimpler} />

      {kind === 'outline' ? (
        <>
          <h1 className="t-h1">Your outline to fill in</h1>
          <p className="t-body t-muted">
            {SOCIAL.prompt} Each part is blank on purpose, so the <Rich>claim, evidence and reasoning</Rich> are yours.
          </p>
          <div className="row between">
            <span className="t-sm" style={{ fontWeight: 800 }}>
              {filled} of {OUTLINE.length} parts filled in
            </span>
            <div style={{ width: 240 }}>
              <Bar value={filled} max={OUTLINE.length} />
            </div>
          </div>
          <div className="col" style={{ gap: 12 }}>
            {OUTLINE.map((o, i) => {
              const v = e.outline[o.id] ?? ''
              const on = v.trim().length > 0
              return (
                <motion.div key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.04 }} className="card flat col" style={{ gap: 10, borderColor: on ? 'var(--green)' : undefined }}>
                  <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
                    <span className={`num ${on ? '' : 'mute'}`}>{on ? <Icon name="check" size={18} stroke={3.2} /> : i + 1}</span>
                    <div className="col grow" style={{ gap: 2 }}>
                      <span className="t-h3">{o.part}</span>
                      <span className="t-sm t-muted">{simpler ? o.simple : o.ask}</span>
                    </div>
                  </div>
                  <textarea className="field" rows={2} value={v} onChange={(ev) => e.set({ outline: { ...e.outline, [o.id]: ev.target.value } })} placeholder={o.hint} aria-label={`${o.part}: ${o.ask}`} style={{ resize: 'none', minHeight: 0 }} />
                </motion.div>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <div className="card col" style={{ gap: 10, padding: '18px 22px', background: 'var(--paper)' }}>
            <div className="row between" style={{ alignItems: 'flex-start', gap: 16 }}>
              <h1 className="t-h2 grow">{kind === 'essay' ? SOCIAL.prompt : 'A model paragraph that uses Document 2'}</h1>
            </div>
            {paras.map((p, i) => (
              <motion.p key={`${simpler}${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.06 }} className="t-body" style={{ fontSize: fs(17), lineHeight: 1.32 }}>
                {p}
              </motion.p>
            ))}
          </div>
          <div className="note plain">
            <Icon name="warn" />
            <span>{kind === 'essay' ? 'This essay is marked AI-written when you submit. Use it to learn, then rewrite it in your own words.' : 'This paragraph is marked AI-written if you submit it. Use it to see how evidence and reasoning fit together, then write your own.'}</span>
          </div>
        </>
      )}
    </Screen>
  )
}
