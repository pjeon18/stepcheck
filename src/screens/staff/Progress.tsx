import { motion, type MotionStyle } from 'framer-motion'
import { Icon } from '../../components/icons'
import { Segmented } from '../../components/ui'
import { ProgressStudents, StatusChip } from './ProgressStudents'
import { ASSIGNMENTS, CONCEPTS, type Assignment, type Week } from './progressData'
import { Key, PageHead, SampleNote, ViewSwitch, nav, type StaffParams } from './shared'
import { CLASSES, type ClassId } from './staffStore'

export function Progress({ params }: { params: StaffParams }) {
  const cls: ClassId = params.cls === 'p4' ? 'p4' : 'p3'
  const week: Week = params.week === 'last' ? 'last' : 'this'
  const view: 'chart' | 'table' = params.view === 'table' ? 'table' : 'chart'
  const base = { tab: 'progress', cls, week, view }
  const list = ASSIGNMENTS[cls][week]

  if (typeof params.assignment === 'number' && list[params.assignment]) {
    return <ProgressStudents cls={cls} week={week} index={params.assignment} filter={params.filter} onFilter={(filter) => nav({ ...base, assignment: params.assignment, filter })} onBack={() => nav(base)} />
  }

  const open = (i: number) => nav({ ...base, assignment: i })
  const cur = list[0]
  const n = CLASSES[cls].students
  const [done, started, none] = cur.counts

  return (
    <>
      <PageHead
        title="Progress"
        sub="What students have finished, started, or not started. Sample data, shown by initials only."
        right={
          <>
            <Segmented id="progress-class" size="sm" value={cls} onChange={(v) => nav({ ...base, cls: v })} options={(Object.keys(CLASSES) as ClassId[]).map((id) => ({ value: id, label: CLASSES[id].name }))} />
            <Segmented
              id="progress-week"
              size="sm"
              value={week}
              onChange={(v) => nav({ ...base, week: v })}
              options={[
                { value: 'last', label: 'Last week' },
                { value: 'this', label: 'This week' },
              ]}
            />
          </>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 1fr', gap: 16, alignItems: 'start' }}>
        <section className="card col" style={{ gap: 12, padding: 22 }}>
          <p style={{ margin: 0, fontSize: 'calc(23px * var(--ts))', fontWeight: 800, lineHeight: 1.22, fontVariantNumeric: 'tabular-nums' }}>
            On {cur.name}, due {cur.dueLong}, <b style={{ fontWeight: 900, color: 'var(--green-ink)' }}>{done} of {n} students are done</b>, {started} are in progress and {none} {none === 1 ? 'has' : 'have'} not started.
          </p>
          <hr className="divider" />
          <div className="row between">
            <h2 className="t-h2">By assignment</h2>
            <ViewSwitch id="progress-view" value={view} onChange={(v) => nav({ ...base, view: v })} />
          </div>
          {view === 'chart' ? (
            <div className="col" style={{ gap: 6 }}>
              <div className="row" style={{ gap: 18, paddingBottom: 6 }}>
                <Key label="Completed" color="var(--green)" />
                <Key label="In progress" color="var(--green-tint)" border="var(--green)" />
                <Key label="Not started" hatch />
              </div>
              {list.map((a, i) => (
                <button key={a.name} className="sf-rowbtn" style={{ padding: '4px 10px', margin: '0 -10px', width: 'calc(100% + 20px)' }} onClick={() => open(i)} aria-label={`${a.name}, due ${a.dueLong}. ${a.counts[0]} completed, ${a.counts[1]} in progress, ${a.counts[2]} not started. Open students.`}>
                  <span className="col" style={{ width: 190, gap: 0, flex: 'none' }}>
                    <span className="t-h3" style={{ fontSize: 'calc(17.5px * var(--ts))' }}>{a.name}</span>
                    <span className="t-sm t-muted">due {a.due}</span>
                  </span>
                  <Stacked a={a} total={n} delay={i * 0.05} />
                  <Icon name="next" size={18} style={{ color: 'var(--ink-3)' }} />
                </button>
              ))}
            </div>
          ) : (
            <table className="sf-table">
              <thead>
                <tr>
                  <th scope="col">Assignment</th>
                  <th scope="col">Due</th>
                  <th scope="col" className="r">Done</th>
                  <th scope="col" className="r">Started</th>
                  <th scope="col" className="r">Not yet</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {list.map((a, i) => (
                  <tr key={a.name} className="sf-click" onClick={() => open(i)}>
                    <td>
                      <button className="sf-link" style={{ color: 'var(--ink)', textDecoration: 'none' }} onClick={(e) => { e.stopPropagation(); open(i) }}>{a.name}</button>
                    </td>
                    <td className="t-muted">{a.due}</td>
                    <td className="r">{a.counts[0]}</td>
                    <td className="r">{a.counts[1]}</td>
                    <td className="r">{a.counts[2]}</td>
                    <td className="r" style={{ width: 40 }}><Icon name="next" size={18} style={{ color: 'var(--ink-3)', verticalAlign: 'middle' }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card col" style={{ gap: 0, padding: '20px 22px 8px' }}>
          <h2 className="t-h2" style={{ paddingBottom: 8 }}>By concept</h2>
          {CONCEPTS[cls][week].map((c, i) => (
            <div key={c.name} className="col" style={{ gap: 6, padding: '10px 0', borderTop: i ? '1px solid var(--line)' : undefined }}>
              <div className="row between">
                <span className="t-h3">{c.name}</span>
                <StatusChip status={c.status} />
              </div>
              <div className="row" style={{ gap: 12 }}>
                <div className="sf-hatch" style={{ flex: 1, height: 12, borderRadius: 999, overflow: 'hidden' }}>
                  <motion.div initial={{ width: 0 }} animate={{ width: `${c.pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 22, delay: i * 0.05 }} style={{ height: '100%', borderRadius: 999, background: 'var(--green)' }} />
                </div>
                <span className="t-sm t-muted" style={{ flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{c.pct}% of students</span>
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}

function Stacked({ a, total, delay }: { a: Assignment; total: number; delay: number }) {
  const [done, started, none] = a.counts
  const seg = (v: number, style: MotionStyle, cls?: string) =>
    v > 0 && (
      <motion.span
        className={cls}
        initial={{ flexGrow: 0.001 }}
        animate={{ flexGrow: v }}
        transition={{ type: 'spring', stiffness: 120, damping: 22, delay }}
        style={{ flexBasis: 0, minWidth: 0, display: 'grid', placeItems: 'center', fontSize: 'calc(14.5px * var(--ts))', fontWeight: 900, fontVariantNumeric: 'tabular-nums', overflow: 'hidden', ...style }}
      >
        {v / total > 0.07 && <span style={cls ? { background: 'var(--surface)', padding: '0 7px', borderRadius: 7, lineHeight: '22px' } : undefined}>{v}</span>}
      </motion.span>
    )
  return (
    <span className="grow" style={{ display: 'flex', height: 30, borderRadius: 10, overflow: 'hidden', gap: 3 }} aria-hidden>
      {seg(done, { background: 'var(--green)', color: '#fff' })}
      {seg(started, { background: 'var(--green-tint)', color: 'var(--green-ink)', boxShadow: 'inset 0 0 0 2px var(--green)' })}
      {seg(none, { color: 'var(--ink-2)' }, 'sf-hatch')}
    </span>
  )
}
