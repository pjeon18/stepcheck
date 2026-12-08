import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { Coin, Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { pop, spring } from '../../components/ui'

/**
 * A small looping picture of the idea: a handwritten step gets circled, the character asks a
 * question, the student fixes it, a coin is earned.
 */
const LAST = 7
const HOLD = [900, 1500, 1500, 1500, 2100, 1700, 1500, 2600]

export function Preview() {
  const [p, setP] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setP((x) => (x >= LAST ? 0 : x + 1)), HOLD[p])
    return () => clearTimeout(t)
  }, [p, playing])

  const bubble = p >= 7 ? 'You fixed it yourself' : p >= 4 && p < 6 ? 'What undoes adding 6?' : null

  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 26 }} aria-label="A looping preview of how StepCheck works" role="img">
        <div className="row between" style={{ padding: '14px 20px', borderBottom: '2px solid var(--line)' }}>
          <span className="t-h3" style={{ color: 'var(--ink-2)' }}>
            Solve: 2x + 6 = 14
          </span>
          <motion.span key={p >= 7 ? 'b' : 'a'} initial={p >= 7 ? { scale: 1.25 } : false} animate={{ scale: 1 }} transition={pop} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 14px 0 9px', borderRadius: 999, background: 'var(--gold-tint)', color: 'var(--gold-ink)', fontWeight: 900, fontSize: 17, border: '2px solid var(--gold)' }}>
            <Coin size={22} />
            {p >= 7 ? 14 : 12}
          </motion.span>
        </div>

        <div style={{ position: 'relative', height: 398, background: 'var(--paper)', backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 65px, var(--line) 65px 67px)', backgroundPosition: '0 26px', padding: '30px 34px 0', fontFamily: 'var(--hand)', fontSize: 46, lineHeight: '67px', color: 'var(--ink)' }}>
          <Write show={p >= 1}>2x + 6 = 14</Write>

          <div style={{ position: 'relative', width: 'fit-content' }}>
            <Write show={p >= 2}>
              <span style={{ opacity: p >= 5 ? 0.38 : 1, textDecoration: p >= 5 ? 'line-through' : 'none', transition: 'opacity 300ms' }}>2x = 14 + 6</span>
            </Write>
            <svg viewBox="0 0 200 70" preserveAspectRatio="none" style={{ position: 'absolute', inset: '-2px -18px', width: 'calc(100% + 36px)', height: 'calc(100% + 4px)', overflow: 'visible', pointerEvents: 'none' }}>
              <motion.path d="M22 14C70 0 160 2 186 22c18 16-6 40-70 44C56 70 6 60 6 38 6 22 24 12 48 9" fill="none" stroke="var(--red)" strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={false} animate={{ pathLength: p >= 3 && p < 5 ? 1 : 0, opacity: p >= 3 && p < 5 ? 1 : 0 } as any} transition={{ pathLength: { duration: p >= 3 && p < 5 ? 0.7 : 0.01 }, opacity: { duration: 0.25 } }} />
            </svg>
            <AnimatePresence>
              {p >= 3 && p < 5 && (
                <motion.span initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ ...spring, delay: 0.5 }} style={{ position: 'absolute', left: 'calc(100% + 34px)', top: 6, whiteSpace: 'nowrap', fontSize: 30, color: 'var(--red)' }}>
                  look again
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <Write show={p >= 5}>2x = 14 − 6</Write>
          <div className="row" style={{ gap: 18 }}>
            <Write show={p >= 6}>x = 4</Write>
            <AnimatePresence>
              {p >= 7 && (
                <motion.span initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={pop} style={{ color: 'var(--green)', display: 'grid' }}>
                  <Icon name="check" size={36} stroke={3.4} />
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* the character and what it says */}
          <AnimatePresence>
            {p >= 4 && (
              <motion.div key="m" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={spring} style={{ position: 'absolute', right: 22, bottom: 14, display: 'flex', alignItems: 'flex-end', gap: 6, fontFamily: 'var(--font)', lineHeight: 1.3 }}>
                <AnimatePresence mode="wait">
                  {bubble && (
                    <motion.span key={bubble} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={pop} style={{ marginBottom: 46, padding: '10px 16px', borderRadius: '18px 18px 4px 18px', background: 'var(--surface)', border: '2px solid var(--line-strong)', borderBottomWidth: 4, fontSize: 17, fontWeight: 800, transformOrigin: 'bottom right', whiteSpace: 'nowrap' }}>
                      {bubble}
                    </motion.span>
                  )}
                </AnimatePresence>
                <Mascot mood={p >= 7 ? 'cheer' : p >= 6 ? 'idle' : 'think'} size={84} still={!playing} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* the coin */}
          <AnimatePresence>
            {p >= 7 && (
              <motion.div key="c" initial={{ y: 30, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ ...pop, delay: 0.25 }} style={{ position: 'absolute', left: 34, bottom: 22, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 16px 9px 10px', borderRadius: 999, background: 'var(--gold)', color: '#3d2900', boxShadow: '0 4px 0 var(--gold-edge)', fontFamily: 'var(--font)', fontSize: 17, fontWeight: 900, lineHeight: 1 }}>
                <Coin size={24} /> +2 for fixing it
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="row between">
        <span className="t-sm t-faint">A sample problem, playing on a loop.</span>
        <button className="btn ghost sm" onClick={() => setPlaying(!playing)} aria-pressed={!playing} style={{ minHeight: 38 }}>
          <Icon name={playing ? 'pause' : 'play'} size={17} /> {playing ? 'Pause' : 'Play'}
        </button>
      </div>
    </div>
  )
}

/** Reveals a line left to right, like it is being written. */
function Write({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <motion.div initial={false} animate={{ clipPath: show ? 'inset(-10% -4% -10% 0%)' : 'inset(-10% 100% -10% 0%)' }} transition={{ duration: show ? 0.85 : 0.01, ease: [0.3, 0.1, 0.3, 1] }} style={{ width: 'fit-content', whiteSpace: 'nowrap' }}>
      {children}
    </motion.div>
  )
}
