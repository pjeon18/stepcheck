import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Icon } from '../../components/icons'
import { spring } from '../../components/ui'
import { HELP_LEVELS } from '../../lib/content'
import { useStore } from '../../lib/store'
import { Check, PageHead, nav, say } from './shared'
import { CLASSES, SUBJECT_OPTIONS, fmtDue, useStaff, type ClassId, type Material } from './staffStore'

const PER = 4

export function MaterialReview({ m, onBack }: { m: Material; onBack: () => void }) {
  const patch = useStaff((s) => s.patch)
  const ceiling = useStore((s) => s.district.ceiling['9-12'])
  const firstUnclear = m.problems.findIndex((p) => p.unclear)
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState('')

  const total = m.problems.length
  const selected = m.problems.filter((p) => p.selected).length
  const unclear = m.problems.filter((p) => p.unclear).length
  const blocking = m.problems.filter((p) => p.unclear && p.selected).length
  const pages = Math.max(1, Math.ceil(m.problems.length / PER))
  const pg = Math.min(page, pages - 1)
  const shown = m.problems.map((p, i) => ({ p, i })).slice(pg * PER, pg * PER + PER)
  const cls = CLASSES[m.classId]
  const assigned = m.status === 'assigned'

  const setAll = (v: boolean) => patch(m.id, (x) => ({ ...x, problems: x.problems.map((p) => ({ ...p, selected: v })) }))
  const toggle = (i: number, v: boolean) => patch(m.id, (x) => ({ ...x, problems: x.problems.map((p, j) => (j === i ? { ...p, selected: v } : p)) }))
  const startEdit = (i: number) => {
    setEditing(i)
    setDraft(m.problems[i].text)
  }
  const saveEdit = () => {
    if (editing === null) return
    const text = draft.trim()
    if (!text) return
    const changed = text !== m.problems[editing].text
    patch(m.id, (x) => {
      const problems = x.problems.map((p, j) => (j === editing ? { ...p, text, unclear: changed ? false : p.unclear } : p))
      const stillUnclear = problems.some((p) => p.unclear)
      return { ...x, problems, status: x.status === 'review' && !stillUnclear ? 'ready' : x.status }
    })
    if (changed) say(m.problems[editing].unclear ? 'Problem rewritten' : 'Problem updated')
    setEditing(null)
  }
  const assign = () => {
    patch(m.id, (x) => ({ ...x, status: 'assigned', assignedTo: x.classId, problems: x.problems.map((p) => (p.selected ? p : { ...p, unclear: false })) }))
    say(`Assigned ${selected} ${selected === 1 ? 'problem' : 'problems'} to ${cls.name}, due ${fmtDue(m.due)}`)
    onBack()
  }

  const sub = assigned
    ? `Assigned to ${CLASSES[m.assignedTo ?? m.classId].name}. You can still change it.`
    : unclear
      ? `${total} problems found. ${unclear} ${unclear === 1 ? 'needs' : 'need'} a rewrite before you assign.`
      : `${total} problems found. Check them before you assign.`

  return (
    <>
      <PageHead title={m.name} sub={sub} onBack={onBack} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: 16, alignItems: 'stretch', flex: 1, minHeight: 0 }}>
        <section className="card col" style={{ gap: 2, padding: '16px 20px 10px' }}>
          <div className="row between" style={{ paddingBottom: 8 }}>
            <h2 className="t-h2" style={{ fontVariantNumeric: 'tabular-nums' }}>Problems ({selected} of {total} selected)</h2>
            <button className="btn secondary sm" onClick={() => setAll(selected === 0)} disabled={total === 0}>
              {selected === 0 ? 'Select all' : 'Select none'}
            </button>
          </div>
          {total === 0 && <p className="t-body t-muted" style={{ padding: '18px 0' }}>No problems were found in this file.</p>}
          <AnimatePresence initial={false}>
            {shown.map(({ p, i }) => (
              <motion.div key={i} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} style={{ overflow: 'hidden' }}>
                <div className="row" style={{ gap: 14, padding: '11px 4px', borderTop: '1px solid var(--line)', alignItems: editing === i ? 'flex-start' : 'center' }}>
                  <Check on={p.selected} onChange={(v) => toggle(i, v)} label={`Include problem ${i + 1}`} />
                  {editing === i ? (
                    <div className="col grow" style={{ gap: 10 }}>
                      <textarea
                        className="sf-area"
                        style={{ minHeight: 58 }}
                        rows={draft.length > 60 ? 2 : 1}
                        autoFocus
                        value={draft}
                        aria-label={`Problem ${i + 1} text`}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            saveEdit()
                          }
                          if (e.key === 'Escape') setEditing(null)
                        }}
                      />
                      <div className="row" style={{ gap: 10 }}>
                        <button className="btn sm" onClick={saveEdit} disabled={!draft.trim()}>Save</button>
                        <button className="btn ghost sm" onClick={() => setEditing(null)}>Cancel</button>
                        {p.unclear && <span className="t-sm t-muted">Type the problem the way students should see it.</span>}
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="grow t-body" style={{ fontWeight: 700, color: p.selected ? 'var(--ink)' : 'var(--ink-3)', fontVariantNumeric: 'tabular-nums' }}>
                        {i + 1}. {p.text}
                      </span>
                      {p.unclear && <span className="chip amber"><Icon name="warn" size={15} /> Unclear</span>}
                      <button className={`btn sm ${p.unclear ? '' : 'secondary'}`} onClick={() => startEdit(i)} aria-label={`${p.unclear ? 'Rewrite' : 'Edit'} problem ${i + 1}`}>
                        <Icon name="edit" size={17} /> {p.unclear ? 'Rewrite' : 'Edit'}
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {pages > 1 && (
            <div className="row" style={{ justifyContent: 'center', gap: 12, paddingTop: 8, marginTop: 'auto', borderTop: '1px solid var(--line)' }}>
              <button className="btn sm secondary" aria-label="Previous problems" disabled={pg === 0} onClick={() => setPage(pg - 1)} style={{ padding: '0 12px' }}><Icon name="back" size={18} /></button>
              <span className="t-sm" style={{ fontWeight: 800 }}>Page {pg + 1} of {pages}</span>
              <button className="btn sm secondary" aria-label="More problems" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} style={{ padding: '0 12px' }}><Icon name="next" size={18} /></button>
            </div>
          )}
        </section>

        <section className="card col" style={{ gap: 11, padding: '16px 20px' }}>
          <h2 className="t-h2">Assign</h2>
          <div className="col" style={{ gap: 8 }}>
            <span className="t-sm" style={{ fontWeight: 800 }} id="class-label">Class</span>
            <div role="radiogroup" aria-labelledby="class-label" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {(Object.keys(CLASSES) as ClassId[]).map((id) => {
                const on = m.classId === id
                return (
                  <button key={id} role="radio" aria-checked={on} className={`card press flat row between ${on ? 'selected' : ''}`} style={{ display: 'flex', padding: '10px 12px', background: on ? undefined : 'var(--surface-2)' }} onClick={() => patch(m.id, (x) => ({ ...x, classId: id }))}>
                    <span className="col" style={{ gap: 0, alignItems: 'flex-start' }}><span className="t-body" style={{ fontWeight: 800 }}>{CLASSES[id].name}</span><span className="t-sm t-muted">{CLASSES[id].students} students</span></span>
                    {on && <Icon name="check" size={20} stroke={3} style={{ color: 'var(--green-ink)' }} />}
                  </button>
                )
              })}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label className="col" style={{ gap: 6, minWidth: 0 }}>
            <span className="t-sm" style={{ fontWeight: 800 }}>Due · {fmtDue(m.due)}</span>
            <input type="date" className="field sf-field" value={m.due} min="2026-11-15" onChange={(e) => e.target.value && patch(m.id, (x) => ({ ...x, due: e.target.value }))} />
          </label>
          <label className="col" style={{ gap: 6, minWidth: 0 }}>
            <span className="t-sm" style={{ fontWeight: 800 }}>Subject</span>
            <select className="field sf-field" value={m.subject} onChange={(e) => patch(m.id, (x) => ({ ...x, subject: e.target.value }))}>
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          </div>
          <div className="t-sm t-muted" style={{ display: 'block' }}>
            Help is capped by your district: {HELP_LEVELS[ceiling]} (Grades 9–12).{' '}
            <button className="sf-link" onClick={() => nav({ tab: 'settings' })}>Change in Settings</button>
          </div>
          {blocking > 0 && (
            <button className="note gold" style={{ textAlign: 'left', color: 'var(--amber)', background: 'var(--amber-tint)' }} onClick={() => { setPage(Math.floor(firstUnclear / PER)); startEdit(firstUnclear) }}>
              <Icon name="warn" size={20} />
              <span>Rewrite or untick the {blocking} unclear {blocking === 1 ? 'problem' : 'problems'} first.</span>
            </button>
          )}
          <button className="btn block" style={{ marginTop: 'auto' }} disabled={selected === 0 || blocking > 0} onClick={assign}>
            {selected === 0 ? 'Select at least one problem' : assigned ? `Update for ${cls.name}` : `Assign to ${cls.name}`}
          </button>
          {assigned && (
            <button
              className="btn ghost sm"
              onClick={() => {
                patch(m.id, (x) => ({ ...x, status: 'ready', assignedTo: undefined }))
                say(`${m.name} is no longer assigned`)
                onBack()
              }}
            >
              Unassign
            </button>
          )}
        </section>
      </div>
    </>
  )
}
