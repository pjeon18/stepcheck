import { motion, useSpring, useTransform } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Icon } from '../../components/icons'
import { Segmented } from '../../components/ui'
import { Check, Key, PageHead, StaffSheet, ViewSwitch, nav, say, type StaffParams } from './shared'
import { useStaff } from './staffStore'

type Range = '7' | '30' | 'term'
const RANGES: { value: Range; label: string; words: string }[] = [
  { value: '7', label: 'Last 7 days', words: 'in the last 7 days' },
  { value: '30', label: '30 days', words: 'in the last 30 days' },
  { value: 'term', label: 'Term', words: 'this term' },
]
const TOPICS = ['Fractions', 'Equations', 'Geometry', 'Ratios']
const BIG_GAP = 25
const CHECK_IN = 20

// Sample numbers. Each row is [with help, on their own] per topic, in TOPICS order.
const DISTRICT: Record<Range, { bought: number; topics: [number, number][] }> = {
  '7': { bought: 9, topics: [[89, 80], [95, 53], [87, 81], [89, 62]] },
  '30': { bought: 7, topics: [[88, 79], [93, 58], [85, 80], [86, 67]] },
  term: { bought: 6, topics: [[87, 79], [91, 62], [85, 80], [85, 71]] },
}
const SCHOOLS: { name: string; grades: string; teachers: number; topics: [number, number][] }[] = [
  { name: 'Northside Middle', grades: 'Grades 6–8', teachers: 6, topics: [[87, 72], [94, 49], [84, 74], [87, 61]] },
  { name: 'Central High', grades: 'Grades 9–12', teachers: 8, topics: [[89, 75], [93, 52], [86, 77], [85, 61]] },
  { name: 'Lakeview Middle', grades: 'Grades 6–8', teachers: 5, topics: [[88, 81], [92, 66], [85, 81], [86, 75]] },
  { name: 'Eastgate High', grades: 'Grades 9–12', teachers: 7, topics: [[88, 83], [93, 73], [85, 82], [86, 78]] },
]
// On-their-own scores drift with the time range, so the school gaps move too.
const OWN_SHIFT: Record<Range, number> = { '7': -4, '30': 0, term: 3 }

const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
const schoolTopics = (i: number, range: Range) => SCHOOLS[i].topics.map(([h, o]) => [h, o + OWN_SHIFT[range]] as [number, number])
const gapOf = (t: [number, number][]) => avg(t.map(([h, o]) => h - o))
const listWords = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

function Count({ value }: { value: number }) {
  const sp = useSpring(value, { stiffness: 140, damping: 22 })
  const shown = useTransform(sp, (v) => Math.round(v).toString())
  useEffect(() => {
    sp.set(value)
  }, [value])
  return <motion.span>{shown}</motion.span>
}

export function Insights({ params }: { params: StaffParams }) {
  const range: Range = RANGES.some((r) => r.value === params.range) ? params.range : '30'
  const view: 'chart' | 'table' = params.view === 'table' ? 'table' : 'chart'
  const set = (p: StaffParams) => nav({ tab: 'insights', range, view, ...p })
  const [school, setSchool] = useState<number | null>(null)
  const [sharing, setSharing] = useState(false)
  const shared = useStaff((s) => s.shared)

  const d = DISTRICT[range]
  const help = avg(d.topics.map((t) => t[0]))
  const own = avg(d.topics.map((t) => t[1]))
  const schools = SCHOOLS.map((s, i) => ({ ...s, i, gap: gapOf(schoolTopics(i, range)) }))
  const flagged = schools.filter((s) => s.gap >= CHECK_IN)
  const worst = TOPICS[d.topics.reduce((b, t, i, a) => (t[0] - t[1] > a[b][0] - a[b][1] ? i : b), 0)].toLowerCase()
  const step = flagged.length ? `Add a 5-minute, AI-off warm-up on ${worst} at ${listWords(flagged.map((s) => s.name))}.` : `Gaps are small ${RANGES.find((r) => r.value === range)!.words}. Keep one AI-off warm-up on ${worst} each week.`
  const shareKey = `step|${range}`

  return (
    <>
      <PageHead title="District insights" sub="How students do with StepCheck help and on their own. Sample data." right={<Segmented id="insights-range" size="sm" value={range} onChange={(v) => set({ range: v })} options={RANGES} />} />

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, alignItems: 'start' }}>
        <section className="card col" style={{ gap: 10, padding: '18px 22px' }}>
          <div className="col" style={{ gap: 8 }}>
            <p style={{ margin: 0, fontSize: 'calc(23px * var(--ts))', fontWeight: 800, lineHeight: 1.2 }}>
              Students score{' '}
              <b style={{ color: 'var(--green-ink)', fontWeight: 900 }}><Count value={help} />%</b> with StepCheck help and{' '}
              <b style={{ fontWeight: 900 }}><Count value={own} />%</b> on their own, a{' '}
              <b style={{ fontWeight: 900, color: help - own >= 15 ? 'var(--amber)' : undefined }}><Count value={help - own} /> point gap</b>.
            </p>
            <p className="t-body t-muted">
              <Count value={d.bought} />% of problems had the answer bought with coins {RANGES.find((r) => r.value === range)!.words}.
            </p>
          </div>
          <hr className="divider" />
          <div className="row between">
            <h2 className="t-h2">Score by topic</h2>
            <ViewSwitch id="insights-view" value={view} onChange={(v) => set({ view: v })} />
          </div>
          {view === 'chart' ? <TopicChart topics={d.topics} /> : <TopicTable topics={d.topics} />}
        </section>

        <div className="col" style={{ gap: 14 }}>
        <section className="card col" style={{ gap: 8, padding: '18px 18px 14px' }}>
          <h2 className="t-h2">Schools to check in with</h2>
          <div className="col" style={{ gap: 6 }}>
            {schools.map((s) => (
              <button key={s.name} className="card flat press row between" style={{ display: 'flex', padding: '6px 12px', background: 'var(--surface-2)', borderRadius: 16 }} onClick={() => setSchool(s.i)}>
                <span className="col" style={{ gap: 2 }}>
                  <span className="t-h3">{s.name}</span>
                  <span className="t-sm t-muted" style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{s.grades} · gap {s.gap} pts</span>
                </span>
                <span className="row" style={{ gap: 8 }}>
                  {s.gap >= CHECK_IN ? (
                    <span className="chip amber"><Icon name="warn" size={15} /> Check in</span>
                  ) : (
                    <span className="chip green"><Icon name="check" size={15} stroke={3} /> On track</span>
                  )}
                  <Icon name="next" size={18} style={{ color: 'var(--ink-3)' }} />
                </span>
              </button>
            ))}
          </div>
        </section>
          <section className="card col rings" style={{ padding: '14px 18px', gap: 10, background: 'var(--grad-hero)', color: '#fff', boxShadow: 'none', ['--ring' as any]: '46px', ['--ring-x' as any]: '22px', ['--ring-y' as any]: '34px' }}>
            <div className="col" style={{ gap: 2 }}>
              <h2 className="t-sm" style={{ fontWeight: 800 }}>Suggested next step</h2>
              <p className="t-h3">{step}</p>
            </div>
            <button className="btn sm secondary" style={{ ['--b' as any]: '#fff', ['--e' as any]: 'rgba(0,0,0,0.25)' }} onClick={() => setSharing(true)}>
              <Icon name="send" size={18} /> {shared[shareKey] ? 'Shared. Share again' : 'Share with teachers'}
            </button>
          </section>
        </div>
      </div>


      <SchoolSheet index={school} range={range} onClose={() => setSchool(null)} />
      <ShareSheet open={sharing} onClose={() => setSharing(false)} step={step} flagged={flagged.map((s) => s.name)} shareKey={shareKey} />
    </>
  )
}

function Bars({ help, own, delay = 0 }: { help: number; own: number; delay?: number }) {
  const bar = (v: number, color: string, label: string, d: number) => (
    <div className="row" style={{ gap: 12 }}>
      <div style={{ flex: 1, height: 14, borderRadius: 999, background: 'var(--surface-2)' }}>
        <motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ type: 'spring', stiffness: 120, damping: 22, delay: d }} style={{ height: '100%', borderRadius: 999, background: color }} />
      </div>
      <span className="t-sm" style={{ width: 48, textAlign: 'right', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }} aria-label={`${label} ${v}%`}>{v}%</span>
    </div>
  )
  return (
    <div className="col grow" style={{ gap: 4 }}>
      {bar(help, 'var(--green)', 'With help', delay)}
      {bar(own, 'var(--ink-2)', 'On their own', delay + 0.05)}
    </div>
  )
}

const Legend = () => (
  <div className="row" style={{ gap: 18 }}>
    <Key label="With help" color="var(--green)" />
    <Key label="On their own" color="var(--ink-2)" />
  </div>
)

function TopicChart({ topics }: { topics: [number, number][] }) {
  return (
    <div className="col" style={{ gap: 7 }}>
      <Legend />
      {topics.map(([h, o], i) => (
        <div key={TOPICS[i]} className="row" style={{ gap: 16 }}>
          <div className="col" style={{ width: 150, gap: 4, flex: 'none', alignItems: 'flex-start' }}>
            <span className="t-h3">{TOPICS[i]}</span>
            {h - o >= BIG_GAP && <span className="chip amber"><Icon name="warn" size={15} /> Big gap</span>}
          </div>
          <Bars help={h} own={o} delay={i * 0.05} />
        </div>
      ))}
    </div>
  )
}

function TopicTable({ topics, compact = false }: { topics: [number, number][]; compact?: boolean }) {
  return (
    <table className="sf-table">
      <thead>
        <tr>
          <th scope="col">Topic</th>
          <th scope="col" className="r">With help</th>
          <th scope="col" className="r">On their own</th>
          <th scope="col" className="r">Gap</th>
        </tr>
      </thead>
      <tbody>
        {topics.map(([h, o], i) => (
          <tr key={TOPICS[i]}>
            <td style={{ fontWeight: 800 }}>{TOPICS[i]}</td>
            <td className="r">{h}%</td>
            <td className="r">{o}%</td>
            <td className="r">
              {h - o >= BIG_GAP ? <span className="chip amber">{h - o} pts{compact ? '' : ' · big gap'}</span> : `${h - o} pts`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SchoolSheet({ index, range, onClose }: { index: number | null; range: Range; onClose: () => void }) {
  const sent = useStaff((s) => s.shared)
  const markShared = useStaff((s) => s.markShared)
  // Keep the last school on screen while the sheet animates out.
  const [last, setLast] = useState(0)
  useEffect(() => {
    if (index !== null) setLast(index)
  }, [index])
  const i = index ?? last
  const s = SCHOOLS[i]
  const topics = schoolTopics(i, range)
  const gap = gapOf(topics)
  const key = `principal|${s.name}`
  return (
    <StaffSheet open={index !== null} onClose={onClose}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="col" style={{ gap: 4 }}>
          <h2 className="t-h1">{s.name}</h2>
          <p className="t-body t-muted">
            {s.grades}. Students score {gap} points lower on their own than with help {RANGES.find((r) => r.value === range)!.words}.
          </p>
        </div>
        <button aria-label="Close" className="btn ghost sm" style={{ padding: '0 10px' }} onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      <TopicTable topics={topics} compact />
      <p className="t-sm t-faint">Sample data.</p>
      <div className="row" style={{ gap: 12 }}>
        <button
          className="btn grow"
          disabled={!!sent[key]}
          onClick={() => {
            markShared(key)
            say(`Message sent to the principal of ${s.name}`)
            onClose()
          }}
        >
          <Icon name={sent[key] ? 'check' : 'send'} size={20} /> {sent[key] ? 'Message sent' : 'Message the principal'}
        </button>
        <button className="btn secondary" onClick={onClose}>Close</button>
      </div>
    </StaffSheet>
  )
}

function ShareSheet({ open, onClose, step, flagged, shareKey }: { open: boolean; onClose: () => void; step: string; flagged: string[]; shareKey: string }) {
  const groups = [...SCHOOLS.map((s) => ({ id: s.name, label: `Math teachers at ${s.name}`, n: s.teachers })), { id: 'rest', label: 'All other math teachers in the district', n: 15 }]
  const [picked, setPicked] = useState<Record<string, boolean>>({})
  const [note, setNote] = useState('')
  useEffect(() => {
    if (open) {
      setPicked(Object.fromEntries(flagged.map((f) => [f, true])))
      setNote('')
    }
  }, [open])
  const total = groups.filter((g) => picked[g.id]).reduce((a, g) => a + g.n, 0)
  return (
    <StaffSheet open={open} onClose={onClose}>
      <h2 className="t-h1">Share with teachers</h2>
      <div className="note plain">{step}</div>
      <div className="col" style={{ gap: 4 }}>
        {groups.map((g) => (
          <div key={g.id} className="row between" style={{ padding: '8px 0', gap: 14, cursor: 'pointer' }}>
            <span className="row" style={{ gap: 12 }}>
              <Check on={!!picked[g.id]} onChange={(v) => setPicked((p) => ({ ...p, [g.id]: v }))} label={g.label} />
              <span className="t-body" style={{ fontWeight: 700 }} onClick={() => setPicked((p) => ({ ...p, [g.id]: !p[g.id] }))}>{g.label}</span>
            </span>
            <span className="t-sm t-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{g.n}</span>
          </div>
        ))}
      </div>
      <label className="col" style={{ gap: 8 }}>
        <span className="t-sm" style={{ fontWeight: 800 }}>Add a note (optional)</span>
        <textarea className="sf-area" style={{ minHeight: 76 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: try this at the start of class on Monday." />
      </label>
      <div className="row" style={{ gap: 12 }}>
        <button
          className="btn grow"
          disabled={total === 0}
          onClick={() => {
            useStaff.getState().markShared(shareKey)
            say(`Shared with ${total} teachers${note.trim() ? ', with your note' : ''}`)
            onClose()
          }}
        >
          {total === 0 ? 'Pick who to share with' : `Share with ${total} teachers`}
        </button>
        <button className="btn secondary" onClick={onClose}>Cancel</button>
      </div>
    </StaffSheet>
  )
}
