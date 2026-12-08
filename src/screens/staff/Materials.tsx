import { AnimatePresence, motion } from 'framer-motion'
import { useRef, useState } from 'react'
import { Icon } from '../../components/icons'
import { spring } from '../../components/ui'
import { MaterialCheck } from './MaterialCheck'
import { MaterialReview } from './MaterialReview'
import { PageHead, Spinner, nav, say, type StaffParams } from './shared'
import { CLASSES, useStaff, type Material } from './staffStore'

const MAX_BYTES = 20 * 1024 * 1024
const ACCEPT = '.pdf,.doc,.docx,.gdoc,.txt,image/*'

/** Adds real files from the picker or a drop to the list. Returns how many were accepted. */
export function takeFiles(files: FileList | File[] | null) {
  const list = Array.from(files ?? [])
  let added = 0
  list.forEach((f) => {
    if (f.size > MAX_BYTES) say(`${f.name} is over 20 MB, so it was skipped`)
    else {
      useStaff.getState().addFile(f.name)
      added++
    }
  })
  if (added) say(added === 1 ? `Reading ${list.find((f) => f.size <= MAX_BYTES)!.name}` : `Reading ${added} files`)
  return added
}

export function Materials({ params }: { params: StaffParams }) {
  const materials = useStaff((s) => s.materials)
  const open = params.file ? materials.find((m) => m.id === params.file) : undefined
  // Decide the view once, so a file that gets fixed does not swap views while this pane slides away.
  const asCheck = useRef(!!open?.check && open.status === 'fix')
  if (open && open.status !== 'reading') {
    const back = () => nav({ tab: 'materials' })
    return asCheck.current ? <MaterialCheck m={open} onBack={back} /> : <MaterialReview m={open} onBack={back} />
  }
  return <MaterialList materials={materials} />
}

function describe(m: Material): { line: string; chip: string; tone: string; icon?: string } {
  const n = m.problems.length
  const unclear = m.problems.filter((p) => p.unclear).length
  switch (m.status) {
    case 'reading':
      return { line: 'Finding the problems in this file', chip: 'Reading…', tone: '' }
    case 'ready':
      return { line: `${n} ${n === 1 ? 'problem' : 'problems'} found`, chip: 'Ready', tone: 'green', icon: 'check' }
    case 'review':
      return { line: `${unclear} ${unclear === 1 ? 'problem' : 'problems'} unclear`, chip: 'Review', tone: 'amber', icon: 'eye' }
    case 'assigned':
      return { line: `Assigned to ${CLASSES[m.assignedTo ?? m.classId].name}`, chip: 'Assigned', tone: '', icon: 'send' }
    case 'fix':
      return { line: 'Scan with no readable text', chip: 'Fix needed', tone: 'red', icon: 'warn' }
  }
}

function MaterialList({ materials }: { materials: Material[] }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const remove = useStaff((s) => s.remove)
  const [page, setPage] = useState(0)
  const PER = 5
  const pages = Math.max(1, Math.ceil(materials.length / PER))
  const pg = Math.min(page, pages - 1)
  return (
    <>
      <PageHead title="Materials" sub="Upload lessons, homework, or classwork. StepCheck turns them into practice your students can do and submit." />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.7fr', gap: 16, flex: 1, minHeight: 0 }}>
      <div className="col" style={{ gap: 12 }}>
      <div
        className="sf-drop col grow"
        data-over={over}
        style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 10, padding: '24px 20px' }}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          takeFiles(e.dataTransfer.files)
        }}
      >
        <motion.span animate={{ y: over ? -6 : 0 }} transition={spring} style={{ color: over ? 'var(--green-ink)' : 'var(--ink-2)', display: 'grid' }}>
          <Icon name="upload" size={34} />
        </motion.span>
        <h2 className="t-h2">{over ? 'Let go to upload' : 'Drop files here'}</h2>
        <p className="t-sm t-muted">PDF, Word, Google Docs, or photos · up to 20 MB each</p>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            takeFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <button className="btn" style={{ marginTop: 6 }} onClick={() => input.current?.click()}>
          Choose files
        </button>
      </div>
      <p className="t-sm t-faint row" style={{ gap: 8, alignItems: 'flex-start' }}>
        <Icon name="shield" size={18} style={{ flex: 'none', marginTop: 2 }} /> Student names and IDs in files are removed before anything reaches the AI. Problem counts here are sample data.
      </p>
      </div>

      <section className="card col" style={{ gap: 0, padding: '18px 12px 10px', minHeight: 0 }}>
        <div className="row between" style={{ padding: '0 14px 6px' }}>
          <h2 className="t-h2">Your materials</h2>
          {pages > 1 && (
            <div className="row" style={{ gap: 8 }}>
              <button className="btn sm secondary" aria-label="Previous files" disabled={pg === 0} onClick={() => setPage(pg - 1)} style={{ padding: '0 12px' }}><Icon name="back" size={18} /></button>
              <span className="t-sm" style={{ fontWeight: 800 }}>{pg + 1} of {pages}</span>
              <button className="btn sm secondary" aria-label="More files" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} style={{ padding: '0 12px' }}><Icon name="next" size={18} /></button>
            </div>
          )}
        </div>
        {materials.length === 0 && (
          <div className="col" style={{ alignItems: 'center', gap: 6, padding: '28px 0 32px' }}>
            <Icon name="file" size={30} style={{ color: 'var(--ink-3)' }} />
            <p className="t-body t-muted">Nothing uploaded yet. Files you add will show up here.</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {materials.slice(pg * PER, pg * PER + PER).map((m) => {
            const d = describe(m)
            const reading = m.status === 'reading'
            return (
              <motion.div key={m.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={spring} className="row" style={{ gap: 4, borderTop: '1px solid var(--line)' }}>
                <button className="sf-rowbtn" style={{ padding: '11px 14px' }} disabled={reading} aria-busy={reading} onClick={() => nav({ tab: 'materials', file: m.id })}>
                  <span style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', flex: 'none' }}>
                    <Icon name="file" />
                  </span>
                  <span className="col grow" style={{ gap: 1 }}>
                    <span className="t-h3" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
                    <span className="t-sm t-muted">{d.line}</span>
                  </span>
                  <span className={`chip ${d.tone}`}>
                    {reading ? <Spinner size={15} /> : d.icon && <Icon name={d.icon} size={15} stroke={2.8} />}
                    {d.chip}
                  </span>
                  {!reading && <Icon name="next" size={18} style={{ color: 'var(--ink-3)' }} />}
                </button>
                {m.uploaded && !reading && (
                  <button
                    className="btn ghost sm"
                    style={{ padding: '0 12px', marginRight: 6 }}
                    aria-label={`Remove ${m.name}`}
                    onClick={() => {
                      remove(m.id)
                      say(`Removed ${m.name}`)
                    }}
                  >
                    <Icon name="x" size={20} />
                  </button>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </section>

      </div>
    </>
  )
}
