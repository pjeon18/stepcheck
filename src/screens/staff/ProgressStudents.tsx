import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../../components/icons'
import { Segmented } from '../../components/ui'
import { assignmentStats, useStore } from '../../lib/store'
import { ASSIGNMENTS, STATUS_LABEL, roster, type Status, type StudentRow, type Week } from './progressData'
import { PageHead, StaffSheet, say } from './shared'
import { CLASSES, useStaff, type ClassId } from './staffStore'

export function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`chip ${status === 'done' ? 'green' : ''}`}>
      {status === 'done' && <Icon name="check" size={15} stroke={3} />}
      {status === 'none' && <span className="sf-hatch" style={{ width: 12, height: 12, borderRadius: 4 }} />}
      {STATUS_LABEL[status]}
    </span>
  )
}

type Filter = 'all' | Status
type SortKey = 'name' | 'status' | 'done' | 'hints' | 'answers'
const RANK: Record<Status, number> = { done: 2, started: 1, none: 0 }
const COLS: { key: SortKey; label: string; num?: boolean }[] = [
  { key: 'name', label: 'Student' },
  { key: 'status', label: 'Status' },
  { key: 'done', label: 'Problems', num: true },
  { key: 'hints', label: 'Hints used', num: true },
  { key: 'answers', label: 'Answers bought', num: true },
]
const PAGE = 5

/** The student using this iPad, read live from the student app's state. */
function useDemoRow(): StudentRow {
  const algebra = useStore((s) => s.algebra)
  const submitted = useStore((s) => s.submitted)
  return useMemo(() => {
    const st = assignmentStats(useStore.getState())
    const status: Status = submitted || st.done === st.total ? 'done' : st.done + st.started + st.hints > 0 ? 'started' : 'none'
    return { id: 'demo', name: 'Demo student (this iPad)', status, done: st.done, total: st.total, hints: st.hints, answers: st.answers, demo: true }
  }, [algebra, submitted])
}

export function ProgressStudents({ cls, week, index, filter: rawFilter, onFilter, onBack }: { cls: ClassId; week: Week; index: number; filter?: string; onFilter: (f: Filter) => void; onBack: () => void }) {
  const a = ASSIGNMENTS[cls][week][index]
  const filter: Filter = rawFilter === 'done' || rawFilter === 'started' || rawFilter === 'none' ? rawFilter : 'all'
  const rows = useMemo(() => roster(cls, week, index), [cls, week, index])
  const demo = useDemoRow()
  const submitted = useStore((s) => s.submitted)
  const showDemo = cls === 'p3' && week === 'this' && index === 0
  const key = `${cls}|${week}|${index}|`
  const reminded = useStaff((s) => s.reminded)
  const remind = useStaff((s) => s.remind)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null)
  const [pageRaw, setPage] = useState(0)
  const [target, setTarget] = useState<StudentRow[] | null>(null)

  const sorted = useMemo(() => {
    const list = rows.filter((r) => filter === 'all' || r.status === filter)
    if (!sort) return list
    const val = (r: StudentRow) => (sort.key === 'name' ? r.name : sort.key === 'status' ? RANK[r.status] : r[sort.key])
    return [...list].sort((x, y) => {
      const [p, q] = [val(x), val(y)]
      return (typeof p === 'string' ? p.localeCompare(q as string) : (p as number) - (q as number)) * sort.dir
    })
  }, [rows, filter, sort])
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE))
  const page = Math.min(pageRaw, pages - 1)
  const visible = sorted.slice(page * PAGE, page * PAGE + PAGE)
  const pending = rows.filter((r) => r.status === 'none' && !reminded[key + r.id])
  const notStarted = a.counts[2]
  const n = CLASSES[cls].students
  const clickSort = (k: SortKey) => setSort((s) => (s?.key !== k ? { key: k, dir: k === 'name' ? 1 : -1 } : s.dir === (k === 'name' ? 1 : -1) ? { key: k, dir: k === 'name' ? -1 : 1 } : null))

  const row = (r: StudentRow) => {
    const sent = !!reminded[key + r.id]
    return (
      <tr key={r.id} style={r.demo ? { background: 'var(--green-tint)' } : undefined}>
        <td style={{ fontWeight: 800 }}>
          <span className="row" style={{ gap: 10 }}>
            {r.demo && <Icon name="user" size={19} style={{ color: 'var(--green-ink)' }} />}
            {r.name}
            {r.demo && submitted && <span className="chip green">Submitted</span>}
          </span>
        </td>
        <td><StatusChip status={r.status} /></td>
        <td className="r">{r.done} of {r.total}</td>
        <td className="r">{r.hints}</td>
        <td className="r">{r.answers}</td>
        <td className="r" style={{ width: 210, paddingTop: 4, paddingBottom: 4, whiteSpace: 'nowrap' }}>
          {r.status === 'none' &&
            (sent ? (
              <span className="row t-sm t-muted" style={{ gap: 6, justifyContent: 'flex-end', fontWeight: 800 }}><Icon name="check" size={17} stroke={3} /> Reminder sent</span>
            ) : (
              <button className="btn secondary sm" style={{ minHeight: 38 }} onClick={() => setTarget([r])}><Icon name="bell" size={17} /> Send reminder</button>
            ))}
        </td>
      </tr>
    )
  }

  return (
    <>
      <PageHead title={`${a.name} · ${CLASSES[cls].name}`} sub={`Due ${a.dueLong}. Initials only. Sample data.`} onBack={onBack} />

      <div className="row between">
        <Segmented
          id="students-filter"
          size="sm"
          value={filter}
          onChange={(f) => {
            setPage(0)
            onFilter(f)
          }}
          options={[
            { value: 'all', label: `All ${n}` },
            { value: 'done', label: `Completed ${a.counts[0]}` },
            { value: 'started', label: `In progress ${a.counts[1]}` },
            { value: 'none', label: `Not started ${a.counts[2]}` },
          ]}
        />
        <div className="row" style={{ gap: 8 }}>
          {sort && <button className="btn ghost sm" onClick={() => setSort(null)}>Clear sorting</button>}
          {notStarted > 0 && (
            <button className="btn sm" disabled={pending.length === 0} onClick={() => setTarget(pending)}>
              <Icon name={pending.length === 0 ? 'check' : 'bell'} size={18} /> {pending.length === 0 ? 'Everyone reminded' : `Remind ${pending.length} not started`}
            </button>
          )}
        </div>
      </div>

      <section className="card" style={{ padding: '6px 12px 8px' }}>
        <table className="sf-table">
          <thead>
            <tr>
              {COLS.map((c) => {
                const on = sort?.key === c.key
                return (
                  <th key={c.key} scope="col" className={c.num ? 'r' : undefined} aria-sort={on ? (sort!.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                    <button className="sf-sort" data-on={on} onClick={() => clickSort(c.key)}>
                      {c.label}
                      <Icon name="down" size={15} stroke={3} style={{ opacity: on ? 1 : 0.25, transform: on && sort!.dir === 1 ? 'rotate(180deg)' : undefined, transition: 'transform 160ms' }} />
                    </button>
                  </th>
                )
              })}
              <th scope="col"><span className="sr-only">Reminder</span></th>
            </tr>
          </thead>
          <tbody>
            {showDemo && page === 0 && row(demo)}
            {visible.map(row)}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={6} className="t-muted" style={{ textAlign: 'center', padding: '28px 0' }}>
                  No students are {STATUS_LABEL[filter as Status]?.toLowerCase() ?? 'listed'} on this assignment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="row" style={{ justifyContent: 'center', gap: 12, paddingTop: 8, borderTop: '1px solid var(--line)' }}>
            <button className="btn sm secondary" aria-label="Previous students" disabled={page === 0} onClick={() => setPage(page - 1)} style={{ padding: '0 12px' }}><Icon name="back" size={18} /></button>
            <span className="t-sm" style={{ fontWeight: 800 }}>Page {page + 1} of {pages}</span>
            <button className="btn sm secondary" aria-label="More students" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} style={{ padding: '0 12px' }}><Icon name="next" size={18} /></button>
          </div>
        )}
      </section>

      <ReminderSheet
        target={target}
        assignment={a.name}
        due={a.dueLong}
        onClose={() => setTarget(null)}
        onSend={(list) => {
          remind(list.map((r) => key + r.id))
          say(list.length === 1 ? `Reminder sent to ${list[0].demo ? 'the demo student' : list[0].name}` : `Reminder sent to ${list.length} students`)
          setTarget(null)
        }}
      />
    </>
  )
}

function ReminderSheet({ target, assignment, due, onClose, onSend }: { target: StudentRow[] | null; assignment: string; due: string; onClose: () => void; onSend: (list: StudentRow[]) => void }) {
  const [last, setLast] = useState<StudentRow[]>([])
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (target) {
      setLast(target)
      setMsg(`${assignment} is due ${due}. Open StepCheck and try the first problem. Hints are there if you get stuck.`)
    }
  }, [target])
  const list = target ?? last
  const who = list.length === 1 ? (list[0].demo ? 'the demo student' : list[0].name) : `${list.length} students`
  return (
    <StaffSheet open={!!target} onClose={onClose}>
      <h2 className="t-h1">Send a reminder to {who}?</h2>
      <p className="t-body t-muted">{list.length === 1 ? 'They get' : 'Each student gets'} this as a notification on their iPad. It does not mention anyone else.</p>
      {list.length > 1 && <p className="t-sm t-muted" style={{ fontWeight: 800 }}>{list.map((r) => r.name).join('  ')}</p>}
      <label className="col" style={{ gap: 8 }}>
        <span className="t-sm" style={{ fontWeight: 800 }}>Message</span>
        <textarea className="sf-area" value={msg} onChange={(e) => setMsg(e.target.value)} />
      </label>
      <div className="row" style={{ gap: 12 }}>
        <button className="btn grow" disabled={!msg.trim()} onClick={() => onSend(list)}>
          <Icon name="bell" size={20} /> Send reminder
        </button>
        <button className="btn secondary" onClick={onClose}>Cancel</button>
      </div>
    </StaffSheet>
  )
}
