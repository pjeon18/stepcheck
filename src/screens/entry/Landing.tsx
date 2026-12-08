import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState, type FormEvent } from 'react'
import { Icon } from '../../components/icons'
import { Mascot } from '../../components/Mascot'
import { Sheet, spring } from '../../components/ui'
import { DISTRICTS } from '../../lib/content'
import { useStore } from '../../lib/store'
import { Preview } from './Preview'
import { BackButton, Brand } from './shared'

type P = { params: Record<string, any> }
const frame = { position: 'absolute', inset: 0, padding: '10px 48px 0', display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)' } as const
const linkStyle = { fontWeight: 800, color: 'var(--green-ink)', textDecoration: 'underline', textUnderlineOffset: 4 } as const

// ---------- sheets shared by the three landscape screens ----------
function ContactSheet({ open, onClose, about = '' }: { open: boolean; onClose: () => void; about?: string }) {
  const [msg, setMsg] = useState('')
  const [sent, setSent] = useState(false)
  const close = () => {
    onClose()
    setTimeout(() => {
      setSent(false)
      setMsg('')
    }, 300)
  }
  return (
    <Sheet open={open} onClose={close} center>
      {sent ? (
        <>
          <div className="row" style={{ gap: 14 }}>
            <span className="num" style={{ width: 44, height: 44 }}>
              <Icon name="check" stroke={3.2} />
            </span>
            <h2 className="t-h2">Your message was sent</h2>
          </div>
          <p className="t-body t-muted">We reply within two school days. Nothing is really sent in this prototype.</p>
          <button className="btn block" onClick={close}>
            Done
          </button>
        </>
      ) : (
        <>
          <h2 className="t-h2">Tell us which district to add</h2>
          <p className="t-body t-muted">Write your school or district and your city. We will look into adding it.</p>
          <textarea className="field" rows={4} autoFocus value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={about ? `I could not find “${about}”. My school is…` : 'My school is…'} aria-label="Your message" style={{ resize: 'none' }} />
          <div className="row">
            <button className="btn secondary grow" onClick={close}>
              Cancel
            </button>
            <button className="btn grow" disabled={msg.trim().length < 3} onClick={() => setSent(true)}>
              <Icon name="send" size={20} /> Send
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}

function InfoSheet({ open, onClose, title, body, action, onAction }: { open: boolean; onClose: () => void; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} center>
      <h2 className="t-h2">{title}</h2>
      <p className="t-body t-muted">{body}</p>
      <div className="row">
        {action && (
          <button className="btn grow" onClick={onAction}>
            {action}
          </button>
        )}
        <button className={`btn grow ${action ? 'secondary' : ''}`} onClick={onClose}>
          Close
        </button>
      </div>
    </Sheet>
  )
}

// ---------- 0a landing ----------
export function Landing(_: P) {
  const go = useStore((s) => s.go)
  const [q, setQ] = useState('')
  const [sheet, setSheet] = useState<null | 'contact' | 'ipad' | 'help'>(null)
  const find = (e?: FormEvent) => {
    e?.preventDefault()
    go('districts', { q: q.trim() })
  }
  return (
    <div style={frame}>
      <div className="row between" style={{ height: 60 }}>
        <Brand />
        <button className="btn ghost sm" onClick={() => setSheet('help')}>
          <Icon name="question" size={19} /> Help
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '580px 1fr', gap: 36, alignItems: 'center', paddingBottom: 26 }}>
        <div className="col" style={{ gap: 22 }}>
          <h1 className="t-hero" style={{ fontSize: 54 }}>
            Think it through
            <br />
            We’ll help
          </h1>
          <p className="t-body t-muted" style={{ fontSize: 20, maxWidth: 440 }}>
            StepCheck checks your steps and gives hints. You earn coins by doing the thinking.
          </p>

          <form onSubmit={find} className="col" style={{ gap: 10, marginTop: 6 }}>
            <label htmlFor="district-q" className="t-h3">
              Find your school or district
            </label>
            <div className="row" style={{ gap: 10 }}>
              <div className="grow" style={{ position: 'relative' }}>
                <Icon name="search" style={{ position: 'absolute', left: 18, top: 18, color: 'var(--ink-3)' }} />
                <input id="district-q" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or state" style={{ paddingLeft: 52 }} autoComplete="off" />
              </div>
              <button className="btn" type="submit">
                Find my district
              </button>
            </div>
            <p className="t-sm t-muted">
              Can’t find your district?{' '}
              <button type="button" style={linkStyle} onClick={() => setSheet('contact')}>
                Contact us
              </button>
            </p>
          </form>

          <div className="row" style={{ gap: 12, marginTop: 4 }}>
            <span className="t-h3" style={{ marginRight: 4 }}>
              Get the app
            </span>
            <button className="btn secondary sm" onClick={() => setSheet('ipad')}>
              Download for iPad
            </button>
            <button className="btn secondary sm" onClick={() => find()}>
              <Icon name="globe" size={18} /> Open in browser
            </button>
          </div>
        </div>

        <Preview />
      </div>

      <ContactSheet open={sheet === 'contact'} onClose={() => setSheet(null)} />
      <InfoSheet
        open={sheet === 'ipad'}
        onClose={() => setSheet(null)}
        title="This prototype runs in the browser"
        body="There is no iPad download yet. Everything in the app works here, so you can open it in the browser and find your district."
        action="Open in browser"
        onAction={() => {
          setSheet(null)
          find()
        }}
      />
      <InfoSheet open={sheet === 'help'} onClose={() => setSheet(null)} title="How to get started" body="Search for your school district, choose it, then sign in as a student or as staff with your school account. If your district is not listed, use Contact us and we will look into adding it." />
    </div>
  )
}

// ---------- 0b district search ----------
export function Districts({ params }: P) {
  const s = useStore()
  const [q, setQ] = useState<string>(params.q ?? '')
  const [contact, setContact] = useState(false)
  const query = q.trim()
  const results = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
    return DISTRICTS.filter((d) => {
      const hay = `${d.name} ${d.state}`.toLowerCase()
      return tokens.every((t) => hay.includes(t))
    })
  }, [query])
  const n = results.length
  const count = !query ? `Showing ${Math.min(n, 8)} of ${n} districts. Type a name to find yours.` : n === 0 ? `No districts match “${query}”` : `${n} district${n === 1 ? '' : 's'} match${n === 1 ? 'es' : ''} “${query}”`

  return (
    <div style={frame}>
      <div className="row between" style={{ height: 60 }}>
        <div className="row" style={{ gap: 16 }}>
          <BackButton onClick={() => (s.stack.length > 1 ? s.back() : s.home('landing'))} />
          <Brand />
        </div>
      </div>

      <div className="col" style={{ gap: 14, padding: '18px 0 0', maxWidth: 860, width: '100%', alignSelf: 'center', flex: 1, minHeight: 0 }}>
        <h1 className="t-h1">Find your school or district</h1>
        <div style={{ position: 'relative' }}>
          <Icon name="search" style={{ position: 'absolute', left: 18, top: 18, color: 'var(--ink-3)' }} />
          <input className="field" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or state" aria-label="Search districts" style={{ paddingLeft: 52, paddingRight: 56 }} autoComplete="off" />
          {q && (
            <button aria-label="Clear search" onClick={() => setQ('')} style={{ position: 'absolute', right: 12, top: 11, width: 36, height: 36, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
        <p className="t-body t-muted" aria-live="polite" style={{ fontWeight: 700 }}>
          {count}
        </p>

        <div className="scroll" style={{ flex: 1, minHeight: 0 }}>
          {n === 0 ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="card flat col" style={{ alignItems: 'flex-start', gap: 10, padding: 28 }}>
              <h2 className="t-h2">We could not find that one</h2>
              <p className="t-body t-muted">Check the spelling, or try the state name on its own. If your district is missing, tell us and we will look into adding it.</p>
              <div className="row" style={{ marginTop: 6 }}>
                <button className="btn sm" onClick={() => setContact(true)}>
                  Contact us
                </button>
                <button className="btn secondary sm" onClick={() => setQ('')}>
                  Show all districts
                </button>
              </div>
            </motion.div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
              <AnimatePresence initial={false} mode="popLayout">
                {results.slice(0, 8).map((d) => (
                  <motion.button
                    layout
                    key={d.name}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={spring}
                    className="card press"
                    onClick={() => {
                      s.set({ districtName: d.name })
                      s.go('signin')
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px' }}
                  >
                    <span style={{ width: 46, height: 46, flex: 'none', borderRadius: 14, background: 'var(--surface-2)', color: 'var(--ink-2)', display: 'grid', placeItems: 'center' }}>
                      <Icon name="school" />
                    </span>
                    <span className="grow col" style={{ gap: 2 }}>
                      <span className="t-h3">{d.name}</span>
                      <span className="t-sm t-muted">
                        {d.state} · {d.schools} schools
                      </span>
                    </span>
                    <Icon name="next" style={{ color: 'var(--ink-3)' }} />
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <div className="row between" style={{ padding: '12px 0 22px', maxWidth: 860, width: '100%', alignSelf: 'center' }}>
        <p className="t-sm t-muted">
          Don’t see your district?{' '}
          <button style={linkStyle} onClick={() => setContact(true)}>
            Contact us
          </button>
        </p>
        <p className="t-sm t-faint">Sample districts for this prototype.</p>
      </div>

      <ContactSheet open={contact} onClose={() => setContact(false)} about={n === 0 ? query : ''} />
    </div>
  )
}

// ---------- 0c sign in ----------
export function SignIn(_: P) {
  const s = useStore()
  const [trouble, setTrouble] = useState(false)
  const d = DISTRICTS.find((x) => x.name === s.districtName)
  const change = () => (s.stack[s.stack.length - 2]?.name === 'districts' ? s.back() : s.replace('districts', {}))

  const student = () => {
    if (!s.safetyDone) s.go('safety', { step: 1 })
    else if (!s.onboarded) s.go('setup', { step: 1 })
    else s.home('home')
  }
  const staff = () => s.home('staff', { tab: 'settings' })

  const card = { display: 'flex', flexDirection: 'column', gap: 14, padding: 28, minHeight: 300 } as const
  const tile = { width: 64, height: 64, borderRadius: 20, display: 'grid', placeItems: 'center' } as const

  return (
    <div style={frame}>
      <div className="row between" style={{ height: 60 }}>
        <Brand />
        <div className="row" style={{ gap: 14 }}>
          <span className="row t-body" style={{ gap: 10, fontWeight: 800 }}>
            <Icon name="school" style={{ color: 'var(--ink-3)' }} />
            {d ? `${d.name} · ${d.state}` : (s.districtName ?? 'No district chosen yet')}
          </span>
          <button className="btn secondary sm" onClick={change}>
            {s.districtName ? 'Change district' : 'Choose a district'}
          </button>
        </div>
      </div>

      <div className="col" style={{ flex: 1, minHeight: 0, justifyContent: 'center', gap: 26, maxWidth: 900, width: '100%', alignSelf: 'center', paddingBottom: 30 }}>
        <div className="col" style={{ gap: 8 }}>
          <h1 className="t-hero">Sign in to StepCheck</h1>
          <p className="t-body t-muted" style={{ fontSize: 20 }}>
            Choose how you’re signing in.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <button className="card press" style={card} onClick={student} disabled={!s.districtName}>
            <span style={{ ...tile, background: 'var(--green-tint)', color: 'var(--green-ink)' }}>
              <Icon name="user" size={32} />
            </span>
            <span className="t-h1">Student</span>
            <span className="t-body t-muted grow">Work on your homework with hints, never answers for free.</span>
            <span className="btn block" aria-hidden>
              Student sign in
            </span>
          </button>
          <button className="card press" style={card} onClick={staff} disabled={!s.districtName}>
            <span style={{ ...tile, background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <Icon name="chart" size={32} />
            </span>
            <span className="t-h1">Teacher or district staff</span>
            <span className="t-body t-muted grow">See insights and set how much help students get.</span>
            <span className="btn secondary block" aria-hidden>
              Staff sign in
            </span>
          </button>
        </div>

        <div className="row between">
          <p className="t-body t-muted">{s.districtName ? 'You’ll sign in with your school account. In this prototype one tap signs you in.' : 'Choose a district first, then sign in.'}</p>
          <button style={linkStyle} className="t-body" onClick={() => setTrouble(true)}>
            Trouble signing in?
          </button>
        </div>
      </div>

      <InfoSheet open={trouble} onClose={() => setTrouble(false)} title="Ask your school" body="StepCheck uses your school account, so your school can reset it. Ask a teacher or the school office. If you chose the wrong district, you can change it." action="Change district" onAction={change} />
    </div>
  )
}
