import { motion } from 'framer-motion'
import { Icon } from '../../components/icons'
import { Bar, CoinPill, FILL, Screen, spring } from '../../components/ui'
import { ALGEBRA, checkSentence, CHEMISTRY, SUBJECTS, type SubjectId } from '../../lib/content'
import { pretty } from '../../lib/math'
import { algebraWork, assignmentStats, chemWork, useStore } from '../../lib/store'

export function Home() {
  const s = useStore()
  const a = assignmentStats(s)
  const chemDone = CHEMISTRY.filter((_, i) => chemWork(s, i).solved).length
  const socialDone = s.social.checked && s.social.sentences.filter((t) => t.trim()).length >= 3 && s.social.sentences.every((t) => !checkSentence(t)) ? 1 : 0
  const done: Record<SubjectId, number> = { algebra: a.done, chemistry: chemDone, social: socialDone }
  const nextIdx = Math.max(0, ALGEBRA.findIndex((_, i) => !algebraWork(s, i).solved))
  const openSubject = (id: SubjectId) => {
    if (id === 'algebra') s.setIdx('algebra', nextIdx)
    s.go('work', { subject: id })
  }

  return (
    <Screen
      top={
        <div className="row between" style={{ height: 52 }}>
          <span className="t-h2" style={{ color: 'var(--green-ink)', letterSpacing: '-0.01em' }}>StepCheck</span>
          <div className="row">
            <button className="btn sm secondary" onClick={() => s.go('a11y')}>
              <Icon name="access" size={19} /> Accessibility
            </button>
            <CoinPill />
          </div>
        </div>
      }
      gap={22}
    >
      {/* pick up where you left off */}
      <motion.button className="card press rings" onClick={() => openSubject('algebra')} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={spring} style={{ background: 'var(--grad-hero)', boxShadow: '0 5px 0 var(--green-edge)', color: '#fff', padding: '38px 30px', borderRadius: 28, ['--ring' as any]: '132px', ['--ring-x' as any]: '34px' }}>
        <div className="row" style={{ gap: 20 }}>
          <div className="col grow" style={{ gap: 8 }}>
            <span className="t-body" style={{ fontWeight: 800 }}>Pick up where you left off</span>
            <span className="t-hero" style={{ fontSize: 'calc(42px * var(--ts))' }}>{pretty(ALGEBRA[nextIdx])}</span>
            <span className="t-body" style={{ fontWeight: 800 }}>
              Algebra · Problem {nextIdx + 1} of {ALGEBRA.length}
            </span>
          </div>
          <div style={{ width: 132, height: 132, borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', marginRight: 4, flex: 'none' }}>
            <Icon name="next" size={56} stroke={3.2} style={{ color: 'var(--green)' }} />
          </div>
        </div>
      </motion.button>

      <div className="col" style={{ gap: 12 }}>
        <h2 className="t-h2">Your subjects</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {(Object.keys(SUBJECTS) as SubjectId[]).map((id, i) => {
            const m = SUBJECTS[id]
            return (
              <motion.button key={id} className="card press rings" onClick={() => openSubject(id)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.05 + i * 0.05 }} style={{ background: FILL[id][0], boxShadow: `0 5px 0 ${FILL[id][1]}`, color: '#fff', padding: 18, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', ['--ring' as any]: '84px', ['--ring-x' as any]: '14px', ['--ring-y' as any]: '58px' }}>
                <div className="row between" style={{ alignItems: 'flex-start', height: 86 }}>
                  <span className="t-sm" style={{ fontWeight: 800, background: 'rgba(0,0,0,0.18)', padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                    {done[id]} of {m.total}
                  </span>
                  <span style={{ width: 84, height: 84, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 'calc(26px * var(--ts))', marginRight: -4, marginTop: -2 }}>{m.glyph}</span>
                </div>
                <div className="col" style={{ gap: 6 }}>
                  <span className="t-h2" style={{ lineHeight: 1.1 }}>{m.name}</span>
                  <span className="t-sm" style={{ opacity: 0.95 }}>{m.unit}</span>
                  <div style={{ height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.3)', overflow: 'hidden', marginTop: 4 }} role="progressbar" aria-valuenow={done[id]} aria-valuemax={m.total}>
                    <div style={{ width: `${(done[id] / m.total) * 100}%`, height: '100%', borderRadius: 999, background: '#fff' }} />
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>

      <div className="col" style={{ gap: 12 }}>
        <h2 className="t-h2">Assigned to you</h2>
        <motion.button className="card press" onClick={() => s.go('assigned')} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.22 }} style={{ padding: 24 }}>
          <div className="row" style={{ gap: 18 }}>
            <span style={{ width: 76, height: 76, borderRadius: '50%', background: 'var(--gold-tint)', boxShadow: '0 0 0 10px color-mix(in srgb, var(--gold-tint) 45%, transparent)', color: 'var(--gold-ink)', display: 'grid', placeItems: 'center', flex: 'none', margin: 8 }}>
              <Icon name="file" size={32} />
            </span>
            <div className="col grow" style={{ gap: 8 }}>
              <div className="row between">
                <span className="t-h2">Algebra HW 4</span>
                {s.submitted ? <span className="chip green"><Icon name="check" size={16} stroke={3} /> Submitted</span> : <span className="chip amber"><Icon name="clock" size={16} /> Due Fri</span>}
              </div>
              <Bar value={a.done} max={a.total} />
              <span className="t-sm t-muted">
                From your teacher · {a.done} of {a.total} problems done
              </span>
            </div>
            <Icon name="next" style={{ color: 'var(--ink-3)' }} />
          </div>
        </motion.button>
      </div>
    </Screen>
  )
}
