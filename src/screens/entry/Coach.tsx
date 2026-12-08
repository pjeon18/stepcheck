import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Coin, Icon } from '../../components/icons'
import { Rich, Screen, Sheet, Support, TopBar, spring } from '../../components/ui'
import { COSTS, SOCIAL } from '../../lib/content'
import { useStore } from '../../lib/store'
import { CheckRow, Pick, Tick, fs, listDocs, toDraft, useEntry, type HelpKind, type Stuck } from './shared'

const CHECKS = ['I wrote a draft or an outline first', 'I know which part I’m stuck on', 'I reread the prompt and the documents', 'I want to understand, not just finish']

const AREAS: { id: Stuck; label: string }[] = [
  { id: 'thesis', label: 'Thesis' },
  { id: 'documents', label: 'Using documents' },
  { id: 'sourcing', label: 'Sourcing' },
  { id: 'context', label: 'Context' },
  { id: 'counter', label: 'Counterargument' },
]

const HELP: { id: HelpKind; label: string; ask: string }[] = [
  { id: 'questions', label: 'Ask me guiding questions', ask: 'Can you ask me questions that help me work it out myself?' },
  { id: 'weak', label: 'Point out my weakest part', ask: 'Can you point out the weakest part so I can fix it?' },
  { id: 'explain', label: 'Explain an idea', ask: 'Can you explain the idea without writing it for me?' },
]

type Q = { q: string; simple: string }
const QUESTIONS: Record<Stuck, { qs: Q[]; tryThis: string; more: string[] }> = {
  thesis: {
    qs: [
      { q: 'In one sentence, what is your claim about whether the Industrial Revolution was good for workers?', simple: 'In one sentence, what do you think? Was it good for workers?' },
      { q: 'Could someone reasonably disagree with your thesis? If not, how could you make it more specific?', simple: 'Could someone disagree with you? If not, make your thesis more exact.' },
      { q: 'Which two documents give the strongest evidence for your thesis, and why those two?', simple: 'Which two documents help your thesis the most?' },
    ],
    tryThis: 'Write your thesis as one sentence that uses the word “because”. Then check it with StepCheck.',
    more: ['Which word in your thesis is doing the most work, and is it exact enough?', 'If you had to cut your thesis to ten words, which words would you keep?', 'Which group of workers is your thesis really about?'],
  },
  documents: {
    qs: [
      { q: 'What claim does Document 2 make about workers’ wages?', simple: 'What does Document 2 say about pay?' },
      { q: 'Does Document 3 agree or disagree? How could that contrast support your thesis?', simple: 'Does Document 3 say the same thing, or something different?' },
      { q: 'Who wrote each document, and how might that shape what it says?', simple: 'Who wrote each one? Why might that matter?' },
    ],
    tryThis: 'Write one sentence that connects Document 2 to your thesis. Then check it with StepCheck.',
    more: ['Which exact detail in Document 2 would you quote, and why that detail?', 'What does Document 1 add that Documents 2 and 3 leave out?', 'After your evidence, what sentence explains how it supports your claim?'],
  },
  sourcing: {
    qs: [
      { q: 'Who created Document 2, and what did they have to gain from describing wages that way? That question is sourcing.', simple: 'Who made Document 2? What did they want people to believe?' },
      { q: 'The author of Document 3 was a reformer. How might that purpose affect which details were included?', simple: 'Document 3 was written by a reformer. What would a reformer want to show?' },
      { q: 'Which document would a factory worker of the time trust more, and what does that tell you about the evidence?', simple: 'Which document would a worker trust more? Why?' },
    ],
    tryThis: 'Add one sentence that says who wrote Document 3 and why that matters for your thesis.',
    more: ['When was each document made, and does the date change how you read it?', 'Who was the audience for the mill owner’s report?', 'What would you want to know about the author that the document does not tell you?'],
  },
  context: {
    qs: [
      { q: 'What was happening in cities at the time that explains why so many people took factory jobs?', simple: 'Why were so many people moving to cities for factory jobs?' },
      { q: 'What did work look like for most families before factories, and how does that comparison help your thesis?', simple: 'What was work like before factories? How does that compare?' },
      { q: 'Which piece of background would a reader need before your evidence makes sense?', simple: 'What does a reader need to know first?' },
    ],
    tryThis: 'Write two sentences of background that come before your thesis. Then check them with StepCheck.',
    more: ['Which decade are your documents from, and what changed during it?', 'Were there laws about working hours at the time? How could you find out?', 'What from class notes connects to this period?'],
  },
  counter: {
    qs: [
      { q: 'What is the strongest counterargument someone could make against your thesis?', simple: 'What would someone who disagrees with you say?' },
      { q: 'Which document would that person point to, and what does it actually show?', simple: 'Which document would they use against you?' },
      { q: 'How can you answer that point with evidence and reasoning without ignoring it?', simple: 'How can you answer them with a fact, and still be fair?' },
    ],
    tryThis: 'Write one sentence that starts with “Some might argue” and one that answers it with a document.',
    more: ['Is the other side partly right? How could your thesis admit that and still stand?', 'Which word in your claim is easiest to attack?', 'Would a mill owner and a reformer disagree about your thesis? On what, exactly?'],
  },
}

/** Builds the stronger prompt from what the student has entered. */
function assemble(e: { raw: string; thesis: string; stuck: Stuck | null; docs: number[]; help: HelpKind | null }) {
  const raw = e.raw.trim()
  const thesis = e.thesis.trim().replace(/^["“]|["”]$/g, '')
  const docs = listDocs(e.docs)
  const has = { task: raw.length >= 3, thesis: thesis.length >= 3, stuck: !!e.stuck, help: !!e.help }
  const parts: string[] = []
  if (has.task) parts.push(`I’m writing ${/dbq/i.test(raw) ? 'a DBQ' : 'an essay'} on whether the Industrial Revolution was good for workers.`)
  if (has.thesis) parts.push(`My thesis is: “${thesis.replace(/\.$/, '')}.”`)
  if (e.stuck) {
    const where: Record<Stuck, string> = {
      thesis: 'making my thesis clear and specific',
      documents: `using ${docs || 'the documents'} as evidence`,
      sourcing: `sourcing ${docs || 'the documents'}`,
      context: 'adding historical context',
      counter: 'answering a counterargument',
    }
    parts.push(`I’m stuck on ${where[e.stuck]}.`)
    if (docs && (e.stuck === 'thesis' || e.stuck === 'context' || e.stuck === 'counter')) parts.push(`I’m working with ${docs}.`)
  } else if (docs) parts.push(`I’m working with ${docs}.`)
  if (e.help) parts.push(HELP.find((h) => h.id === e.help)!.ask)
  return { text: parts.join(' '), has }
}

export function Coach({ params }: { params: Record<string, any> }) {
  const step = Math.min(3, Math.max(1, Number(params.step) || 1))
  if (step === 1) return <Before />
  if (step === 2) return <Stronger />
  return <Response />
}

// ---------- E1 ----------
function Before() {
  const go = useStore((s) => s.go)
  const e = useEntry()
  const ticked = e.checks.filter(Boolean).length
  return (
    <Screen
      top={<TopBar title="Social Studies" />}
      footer={
        <>
          {ticked === 0 && <p className="t-sm t-muted" style={{ textAlign: 'center' }}>Tick at least one to continue.</p>}
          <button className="btn block" disabled={ticked === 0} onClick={() => go('coach', { step: 2 })}>
            Continue
          </button>
        </>
      }
    >
      <h1 className="t-h1">Before you ask for essay help</h1>
      <p className="t-body t-muted">Take a minute. Better questions get better help.</p>
      <div className="col" style={{ gap: 12 }}>
        {CHECKS.map((c, i) => (
          <CheckRow key={c} on={e.checks[i]} onChange={(v) => e.set({ checks: e.checks.map((x, j) => (j === i ? v : x)) })}>
            {c}
          </CheckRow>
        ))}
      </div>
      <h2 className="t-h2" style={{ marginTop: 12 }}>
        Which part are you stuck on?
      </h2>
      <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
        {AREAS.map((a) => (
          <Pick key={a.id} on={e.stuck === a.id} onClick={() => e.set({ stuck: e.stuck === a.id ? null : a.id })}>
            {a.label}
          </Pick>
        ))}
      </div>
      <p className="t-sm t-muted">{e.stuck ? 'Your coaching questions will focus on this part.' : 'Not sure yet? You can choose on the next screen.'}</p>
    </Screen>
  )
}

// ---------- E2 ----------
function Stronger() {
  const go = useStore((s) => s.go)
  const simplerFirst = useStore((s) => s.a11y.simplerFirst)
  const e = useEntry()
  const [simpler, setSimpler] = useState(simplerFirst)
  const built = assemble(e)
  const editing = e.edited !== null
  const final = (editing ? e.edited! : built.text).trim()
  // Read aloud follows the prompt once typing pauses, so it does not restart on every key.
  const [settled, setSettled] = useState(final)
  useEffect(() => {
    const t = setTimeout(() => setSettled(final), 700)
    return () => clearTimeout(t)
  }, [final])
  const added = [
    { label: 'Your task and the question', on: built.has.task },
    { label: 'Your draft thesis', on: built.has.thesis },
    { label: 'Where you’re stuck', on: built.has.stuck },
    { label: 'The kind of help you want', on: built.has.help },
  ]
  const count = added.filter((a) => a.on).length
  const label = { fontSize: fs(17), fontWeight: 800 } as const

  const send = () => {
    e.set({ prompt: final, fromCoach: true })
    go('essay')
  }

  return (
    <Screen
      top={<TopBar title="Social Studies" />}
      footer={
        <div className="row">
          <button className="btn secondary grow" disabled={!final} onClick={() => { e.set({ prompt: final, fromCoach: true }); go('coach', { step: 3 }) }}>
            Get free coaching
          </button>
          <button className="btn grow" disabled={!final} onClick={send}>
            Send in Essay Studio
          </button>
        </div>
      }
    >
      <h1 className="t-h1">Make your question stronger</h1>
      <p className="t-body t-muted">{simpler ? 'Tell StepCheck what you need. A clear question gets you better help.' : 'A clear question gets you guidance, not a finished essay.'}</p>
      <Support text={settled || 'Your stronger prompt will appear here as you fill in the parts.'} simpler={simpler} onSimpler={setSimpler} />

      <label className="col" style={{ gap: 8 }}>
        <span style={label}>Your prompt</span>
        <textarea className="field" rows={2} value={e.raw} onChange={(ev) => e.set({ raw: ev.target.value })} placeholder="What do you want help with?" style={{ resize: 'none' }} />
      </label>
      <label className="col" style={{ gap: 8 }}>
        <span style={label}>Your draft thesis</span>
        <input className="field" value={e.thesis} onChange={(ev) => e.set({ thesis: ev.target.value })} placeholder="It helped some workers but not all" />
      </label>
      <div className="col" style={{ gap: 8 }}>
        <span style={label}>Which documents are you using?</span>
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          {SOCIAL.documents.map((d) => {
            const on = e.docs.includes(d.id)
            return (
              <Pick key={d.id} on={on} onClick={() => e.set({ docs: on ? e.docs.filter((x) => x !== d.id) : [...e.docs, d.id] })}>
                {d.title}
              </Pick>
            )
          })}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span style={label}>Where are you stuck?</span>
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          {AREAS.map((a) => (
            <Pick key={a.id} on={e.stuck === a.id} onClick={() => e.set({ stuck: e.stuck === a.id ? null : a.id })}>
              {a.label}
            </Pick>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span style={label}>What kind of help do you want?</span>
        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          {HELP.map((h) => (
            <Pick key={h.id} on={e.help === h.id} onClick={() => e.set({ help: e.help === h.id ? null : h.id })}>
              {h.label}
            </Pick>
          ))}
        </div>
      </div>

      <div className="card selected col" style={{ gap: 14, marginTop: 6 }}>
        <div className="row between">
          <h2 className="t-h3" style={{ color: 'var(--green-ink)' }}>
            Stronger prompt
          </h2>
          <button className="btn secondary sm" onClick={() => e.set({ edited: editing ? null : built.text })}>
            <Icon name={editing ? 'undo' : 'edit'} size={18} /> {editing ? 'Use the built version' : 'Edit it myself'}
          </button>
        </div>
        {editing ? (
          <textarea className="field" rows={5} autoFocus value={e.edited!} onChange={(ev) => e.set({ edited: ev.target.value })} aria-label="Stronger prompt" style={{ resize: 'none' }} />
        ) : built.text ? (
          <motion.p layout="position" transition={spring} className="t-body" style={{ fontSize: fs(20) }}>
            {built.text}
          </motion.p>
        ) : (
          <p className="t-body t-muted">Fill in the parts above and your stronger prompt builds itself here.</p>
        )}
        <hr className="divider" />
        <div className="row between">
          <span className="t-h3">What we added</span>
          <span className="t-sm t-muted">
            {count} of {added.length} parts
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px' }}>
          {added.map((a) => (
            <div key={a.label} className="row" style={{ gap: 10 }}>
              <Tick on={a.on} size={26} />
              <span className="t-sm" style={{ fontWeight: 700, color: a.on ? 'var(--ink)' : 'var(--ink-3)' }}>
                {a.label}
              </span>
            </div>
          ))}
        </div>
        {editing && <p className="t-sm t-muted">The ticks show what the built version includes. Your edited text is what gets sent.</p>}
      </div>
    </Screen>
  )
}

// ---------- E3 ----------
function Response() {
  const go = useStore((s) => s.go)
  const simplerFirst = useStore((s) => s.a11y.simplerFirst)
  const e = useEntry()
  const [simpler, setSimpler] = useState(simplerFirst)
  const [ask, setAsk] = useState(false)
  const [text, setText] = useState('')
  const [reply, setReply] = useState<string | null>(null)
  const area = e.stuck ?? 'documents'
  const set = QUESTIONS[area]
  const shown = set.qs.map((q) => (simpler ? q.simple : q.q))
  const docs = listDocs(e.docs.length ? e.docs : [2, 3])
  const spoken = `${shown.join(' ')} Try this. ${set.tryThis}`

  const submit = () => {
    const next = set.more[e.followUps.length % set.more.length]
    setReply(next)
    e.set({ followUps: [...e.followUps, next] })
    setText('')
  }
  const closeAsk = () => {
    setAsk(false)
    setTimeout(() => setReply(null), 300)
  }

  return (
    <Screen
      top={<TopBar title="Social Studies" />}
      footer={
        <div className="row">
          <button className="btn secondary grow" onClick={() => setAsk(true)}>
            Ask a follow-up
          </button>
          <button className="btn grow" onClick={toDraft}>
            Back to my draft
          </button>
        </div>
      }
    >
      <h1 className="t-h1">Here’s how to think about it</h1>
      <Support text={spoken} simpler={simpler} onSimpler={setSimpler} />

      <div className="card col" style={{ gap: 4 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <h2 className="t-h3">{simpler ? 'StepCheck asks, in simpler words' : 'StepCheck asks'}</h2>
          <span className="chip">{AREAS.find((a) => a.id === area)!.label}</span>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {[...shown, ...e.followUps].map((q, i) => (
            <motion.div key={`${simpler && i < 3 ? 's' : 'o'}${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ...spring, delay: i < 3 ? i * 0.05 : 0 }} className="row" style={{ gap: 14, padding: '12px 0', alignItems: 'flex-start', borderTop: i ? '2px solid var(--line)' : undefined }}>
              <span className="num">{i + 1}</span>
              <p className="t-body grow" style={{ fontSize: fs(20), paddingTop: 3 }}>
                <Rich>{q}</Rich>
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
        <p className="t-sm t-faint" style={{ marginTop: 6 }}>Underlined words can be tapped for a definition.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 14 }}>
        <div className="card flat col" style={{ gap: 6 }}>
          <div className="row" style={{ gap: 8, color: 'var(--ink-2)' }}>
            <Icon name="book" size={20} />
            <h2 className="t-h3">Sources</h2>
          </div>
          <p className="t-sm t-muted">{docs} from your assignment (sample)</p>
        </div>
        <div className="note" style={{ alignItems: 'flex-start' }}>
          <Icon name="pen" />
          <div className="col" style={{ gap: 4 }}>
            <span style={{ fontWeight: 900 }}>Try this</span>
            <span>
              <Rich>{set.tryThis}</Rich>
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Offer title="Want a model paragraph instead?" body={`It costs ${COSTS.paragraph} coins. You’ll earn more by drafting first.`} cost={COSTS.paragraph} onClick={() => go('essay', { pick: 'paragraph' })} />
        <Offer title="Want a full essay instead?" body={`Essay Studio costs ${COSTS.essay} coins. Drafting first earns coins.`} cost={COSTS.essay} onClick={() => go('essay', { pick: 'essay' })} />
      </div>

      <Sheet open={ask} onClose={closeAsk}>
        <h2 className="t-h2">Ask a follow-up</h2>
        {reply ? (
          <>
            <div className="note plain">
              <Icon name="question" />
              <div className="col" style={{ gap: 4 }}>
                <span style={{ fontWeight: 900, color: 'var(--ink)' }}>StepCheck asks back</span>
                <span className="t-body" style={{ color: 'var(--ink)' }}>
                  <Rich>{reply}</Rich>
                </span>
              </div>
            </div>
            <p className="t-sm t-muted">Coaching answers with a question, never with the answer. It was added to your list.</p>
            <div className="row">
              <button className="btn secondary grow" onClick={() => setReply(null)}>
                Ask another
              </button>
              <button className="btn grow" onClick={closeAsk}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="t-body t-muted">Ask about your draft. You will get another guiding question back.</p>
            <textarea className="field" rows={3} autoFocus value={text} onChange={(ev) => setText(ev.target.value)} placeholder="What are you still unsure about?" aria-label="Your follow-up question" style={{ resize: 'none' }} />
            <div className="row">
              <button className="btn secondary grow" onClick={closeAsk}>
                Cancel
              </button>
              <button className="btn grow" disabled={text.trim().length < 3} onClick={submit}>
                <Icon name="send" size={20} /> Ask
              </button>
            </div>
          </>
        )}
      </Sheet>
    </Screen>
  )
}

function Offer({ title, body, cost, onClick }: { title: string; body: string; cost: number; onClick: () => void }) {
  return (
    <button className="card press col" onClick={onClick} style={{ display: 'flex', gap: 8, padding: 18 }}>
      <span className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="t-h3 grow">{title}</span>
        <span className="chip gold">
          <Coin size={18} /> {cost}
        </span>
      </span>
      <span className="t-sm t-muted">{body}</span>
    </button>
  )
}
