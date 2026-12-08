import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../components/icons'
import { Bar } from '../../components/ui'
import { PageHead, StaffSheet, say } from './shared'
import { LAB_PROBLEMS, useStaff, type Material } from './staffStore'

const DIAGRAMS = ['Diagram 1, page 1: the lab setup', 'Diagram 2, page 2: reading a graduated cylinder', 'Diagram 3, page 3: the results table']
const PLACEHOLDERS = ['A balance with a beaker of liquid on it', 'A graduated cylinder with the liquid level at 50 mL', 'An empty table with columns for mass, volume and density']

type Tone = 'red' | 'amber' | 'green'
const CHIP: Record<Tone, { label: string; icon: string }> = { red: { label: 'Fix needed', icon: 'warn' }, amber: { label: 'Review', icon: 'eye' }, green: { label: 'OK', icon: 'check' } }

function Issue({ tone, title, body, children }: { tone: Tone; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="row" style={{ gap: 16, padding: '16px 0', borderTop: '1px solid var(--line)', alignItems: 'flex-start' }}>
      <span className={`chip ${tone}`} style={{ width: 118, justifyContent: 'center', flex: 'none', marginTop: 2 }}>
        <Icon name={CHIP[tone].icon} size={15} stroke={2.8} /> {CHIP[tone].label}
      </span>
      <div className="col grow" style={{ gap: 10, alignItems: 'flex-start' }}>
        <div className="col" style={{ gap: 2 }}>
          <h3 className="t-h3">{title}</h3>
          <p className="t-sm t-muted">{body}</p>
        </div>
        {children}
      </div>
    </div>
  )
}

export function MaterialCheck({ m, onBack }: { m: Material; onBack: () => void }) {
  const patch = useStaff((s) => s.patch)
  const check = m.check!
  const [progress, setProgress] = useState<number | null>(null)
  const [altOpen, setAltOpen] = useState(false)
  const [drafts, setDrafts] = useState<string[]>(check.alt)
  const timer = useRef<any>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => () => clearInterval(timer.current), [])

  const described = check.alt.filter((a) => a.trim()).length
  const altOk = described === DIAGRAMS.length
  const allOk = check.ocr && altOk
  const left = (check.ocr ? 0 : 1) + (altOk ? 0 : 1)

  const runOcr = () => {
    if (progress !== null) return
    let p = 0
    setProgress(0)
    timer.current = setInterval(() => {
      p += 1
      setProgress(Math.min(4, p))
      if (p >= 5) {
        clearInterval(timer.current)
        setProgress(null)
        patch(m.id, (x) => ({ ...x, check: { ...x.check!, ocr: true } }))
        say('Text recognized on all 4 pages')
      }
    }, 520)
  }

  const finish = () => {
    patch(m.id, (x) => ({ ...x, status: 'ready', problems: LAB_PROBLEMS.map((text) => ({ text, selected: true })) }))
    say(`${m.name} is ready to review and assign`)
    onBack()
  }

  return (
    <>
      <PageHead title={m.name} sub="Check this file before you assign it." onBack={onBack} />
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 22, alignItems: 'start' }}>
        <section className="card col" style={{ gap: 0, padding: '22px 24px 8px' }}>
          <h2 className="t-h2" style={{ paddingBottom: 14 }}>Accessibility check</h2>
          <Issue tone={check.ocr ? 'green' : 'red'} title={check.ocr ? 'Text recognized' : 'Scanned pages with no text'} body={check.ocr ? 'All 4 pages now have text that screen readers and StepCheck can read.' : 'All 4 pages are images. Screen readers and StepCheck can’t read them.'}>
            {!check.ocr &&
              (progress === null ? (
                <button className="btn sm" onClick={runOcr}>Run text recognition</button>
              ) : (
                <div className="col" style={{ gap: 8, width: '100%' }} aria-live="polite">
                  <span className="t-sm" style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>Reading page {Math.min(4, progress + 1)} of 4…</span>
                  <Bar value={progress + 0.5} max={4.5} />
                </div>
              ))}
          </Issue>
          <Issue
            tone={altOk ? 'green' : 'amber'}
            title={altOk ? 'Images described' : 'Images without descriptions'}
            body={altOk ? 'All 3 diagrams have alt text.' : described ? `${described} of 3 diagrams described. ${3 - described} still ${3 - described === 1 ? 'needs' : 'need'} alt text.` : '3 diagrams need alt text.'}
          >
            <button
              className={`btn sm ${altOk ? 'secondary' : ''}`}
              onClick={() => {
                setDrafts(check.alt)
                setAltOpen(true)
              }}
            >
              {altOk ? 'Edit descriptions' : described ? 'Finish descriptions' : 'Add descriptions'}
            </button>
          </Issue>
          <Issue tone="green" title="Reading order" body="Headings and steps are in a logical order." />
        </section>

        <section className="card col" style={{ gap: 14, padding: 24 }}>
          <h2 className="t-h2">What students will get</h2>
          {check.ocr ? (
            <>
              <label className="col" style={{ gap: 8 }}>
                <span className="row between">
                  <span className="t-sm" style={{ fontWeight: 800 }}>Recognized text (sample)</span>
                  <span className="chip">91% confident</span>
                </span>
                <textarea className="sf-area" style={{ minHeight: 132 }} value={check.text} onChange={(e) => patch(m.id, (x) => ({ ...x, check: { ...x.check!, text: e.target.value } }))} />
              </label>
              <p className="t-sm t-muted">Check the recognized text before you assign. Diagrams and handwriting may need edits.</p>
            </>
          ) : (
            <div className="col" style={{ alignItems: 'center', gap: 8, padding: '34px 20px', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', textAlign: 'center' }}>
              <Icon name="file" size={30} style={{ color: 'var(--ink-3)' }} />
              <p className="t-body t-muted">Nothing readable yet. Run text recognition to see what students will get.</p>
            </div>
          )}
          <hr className="divider" />
          <button className="btn block" disabled={!allOk || !check.text.trim()} onClick={finish}>
            Fix and continue
          </button>
          {!allOk && <p className="t-sm t-muted" style={{ textAlign: 'center' }}>{left === 1 ? '1 item is' : `${left} items are`} left to fix first.</p>}
          <input
            ref={input}
            type="file"
            accept=".pdf,.doc,.docx,.gdoc,.txt,image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              if (f.size > 20 * 1024 * 1024) return say(`${f.name} is over 20 MB`)
              useStaff.getState().remove(m.id)
              useStaff.getState().addFile(f.name)
              say(`Replaced with ${f.name}`)
              onBack()
            }}
          />
          <button className="btn secondary block" onClick={() => input.current?.click()}>
            <Icon name="upload" size={20} /> Upload a different file
          </button>
        </section>
      </div>

      <StaffSheet open={altOpen} onClose={() => setAltOpen(false)}>
        <h2 className="t-h1">Describe the diagrams</h2>
        <p className="t-sm t-muted">Say what each diagram shows in a sentence. Screen readers read this aloud.</p>
        {DIAGRAMS.map((d, i) => (
          <label key={d} className="col" style={{ gap: 6 }}>
            <span className="t-sm" style={{ fontWeight: 800 }}>{d}</span>
            <input className="field sf-field" value={drafts[i] ?? ''} placeholder={PLACEHOLDERS[i]} onChange={(e) => setDrafts((a) => a.map((v, j) => (j === i ? e.target.value : v)))} />
          </label>
        ))}
        <div className="row" style={{ gap: 12, marginTop: 4 }}>
          <button
            className="btn grow"
            onClick={() => {
              const n = drafts.filter((a) => a.trim()).length
              patch(m.id, (x) => ({ ...x, check: { ...x.check!, alt: drafts.map((a) => a.trim()) } }))
              say(n === 3 ? 'All 3 descriptions saved' : `${n} of 3 descriptions saved`)
              setAltOpen(false)
            }}
          >
            Save descriptions
          </button>
          <button className="btn secondary" onClick={() => setAltOpen(false)}>Cancel</button>
        </div>
      </StaffSheet>
    </>
  )
}
