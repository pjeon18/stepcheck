import { motion } from 'framer-motion'
import { Icon } from '../../components/icons'
import { Segmented, SettingRow, Toggle, spring } from '../../components/ui'
import { COSTS, HELP_LEVELS } from '../../lib/content'
import { useStore, type Band, type District } from '../../lib/store'
import { PageHead, nav, say, type StaffParams } from './shared'

type Level = 0 | 1 | 2 | 3
const BANDS: { id: Band; label: string }[] = [
  { id: '6-8', label: 'Grades 6–8' },
  { id: '9-12', label: 'Grades 9–12' },
]

const SUMMARY: Record<Level, string> = {
  0: 'Students get nudges, guiding questions and concept reminders. StepCheck will not check their steps, show a worked example or show an answer.',
  1: 'Students get hints and can have each step checked. They cannot see a worked example or the answer.',
  2: `Students get hints, step checks and a worked example of a similar problem for ${COSTS.example} coins. They cannot see the answer to their own problem.`,
  3: `Students get every kind of help, including the answer to their own problem for ${COSTS.answer} coins once they have tried a step.`,
}

const save = (fn: (d: District) => District) => {
  useStore.getState().setDistrict(fn)
  say('Saved')
}

export function Settings({ params }: { params: StaffParams }) {
  const section: 'help' | 'privacy' | 'a11y' = params.section === 'a11y' || params.section === 'privacy' ? params.section : 'help'
  return (
    <>
      <PageHead
        title="District settings"
        sub={section === 'help' ? 'Choose the most help StepCheck can give each grade band. Changes save as you make them.' : section === 'privacy' ? 'Choose what is shared and with whom. Changes save as you make them.' : 'Set the defaults students start with. Students can still change their own settings.'}
        right={
          <Segmented
            id="settings-section"
            value={section}
            onChange={(v) => nav({ tab: 'settings', section: v })}
            options={[
              { value: 'help', label: 'Help level' },
              { value: 'privacy', label: 'Privacy', icon: 'shield' },
              { value: 'a11y', label: 'Accessibility', icon: 'access' },
            ]}
          />
        }
      />
      {section === 'help' ? <HelpLevels /> : section === 'privacy' ? <Privacy /> : <Accessibility />}
    </>
  )
}

function HelpLevels() {
  const district = useStore((s) => s.district)
  return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1, minHeight: 0 }}>
        {BANDS.map((b) => {
          const level = district.ceiling[b.id]
          return (
            <section key={b.id} className="card col" style={{ gap: 14, padding: 22 }}>
              <h2 className="t-h2" id={`band-${b.id}`}>{b.label}</h2>
              <div role="radiogroup" aria-labelledby={`band-${b.id}`} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, flex: 1 }}>
                {HELP_LEVELS.map((name, l) => {
                  const on = l === level
                  return (
                    <button
                      key={name}
                      role="radio"
                      aria-checked={on}
                      className={`card press ${on ? 'selected' : ''}`}
                      style={{ padding: '14px 16px', minHeight: 96, background: on ? undefined : 'var(--surface-2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}
                      onClick={() => !on && save((d) => ({ ...d, ceiling: { ...d.ceiling, [b.id]: l as Level } }))}
                    >
                      <span className="row between" style={{ width: '100%' }}>
                        <span className={`num ${on ? '' : 'mute'}`} style={{ width: 28, height: 28, fontSize: 'calc(14px * var(--ts))' }}>{l + 1}</span>
                        {on && (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} style={{ color: 'var(--green-ink)', display: 'grid' }}>
                            <Icon name="check" size={22} stroke={3} />
                          </motion.span>
                        )}
                      </span>
                      <span className="t-h3" style={{ color: on ? 'var(--green-ink)' : 'var(--ink)' }}>{name}</span>
                    </button>
                  )
                })}
              </div>
              <p className="t-body t-muted" aria-live="polite" style={{ minHeight: '4.2em' }}>{SUMMARY[level]}</p>
            </section>
          )
        })}
      </div>
  )
}

function Privacy() {
  const p = useStore((s) => s.district.privacy)
  const setPrivacy = (k: keyof District['privacy'], v: boolean) => save((d) => ({ ...d, privacy: { ...d.privacy, [k]: v } }))
  return (
      <section className="card col" style={{ gap: 0, padding: '22px 26px 12px' }}>
        <h2 className="t-h2" style={{ marginBottom: 6 }}>Privacy and reporting</h2>
        <SettingRow title="No student names or IDs sent to the AI" sub="Work is sent without personal information.">
          <Toggle on={p.noNames} onChange={(v) => setPrivacy('noNames', v)} label="No student names or IDs sent to the AI" />
        </SettingRow>
        <hr className="divider" />
        <SettingRow title="Teachers see AI-use summaries" sub="Shows where students use help most, by topic.">
          <Toggle on={p.teacherSummaries} onChange={(v) => setPrivacy('teacherSummaries', v)} label="Teachers see AI-use summaries" />
        </SettingRow>
        <hr className="divider" />
        <SettingRow title="Weekly parent summary" sub="One conversation starter and a plain-language note on school AI rules.">
          <Toggle on={p.parentSummary} onChange={(v) => setPrivacy('parentSummary', v)} label="Weekly parent summary" />
        </SettingRow>
      </section>
  )
}

type BoolKey = Exclude<keyof District['a11y'], 'textSize'>
const DEFAULTS: { key: BoolKey; title: string; sub: string }[] = [
  { key: 'textMode', title: 'Text mode for every student', sub: 'A step-by-step list that works with screen readers.' },
  { key: 'allInputs', title: 'Pen, Type, and Speak input', sub: 'Students choose how they write steps.' },
  { key: 'themes', title: 'Dark and high-contrast modes', sub: 'Students can switch in their settings.' },
]
const READING: { key: BoolKey; title: string; sub: string }[] = [
  { key: 'readAloud', title: 'Read aloud on by default', sub: 'Spoken hints with captions.' },
  { key: 'simplerFirst', title: 'Explain simpler on by default', sub: 'Shows the simpler wording first.' },
  { key: 'captions', title: 'Captions and transcripts', sub: 'Always on for any audio.' },
  { key: 'dyslexia', title: 'Dyslexia-friendly font available', sub: 'Offered in student settings.' },
  { key: 'reduceMotion', title: 'Reduce motion by default', sub: 'Instant changes instead of fades.' },
]
const SIZES = ['Small', 'Default', 'Large', 'Extra large']
const SIZE_PX = [16, 18, 20.5, 23.5]

function Accessibility() {
  const a = useStore((s) => s.district.a11y)
  const setA = (patch: Partial<District['a11y']>) => save((d) => ({ ...d, a11y: { ...d.a11y, ...patch } }))
  const rows = (list: typeof DEFAULTS) =>
    list.map((r, i) => (
      <div key={r.key}>
        {i > 0 && <hr className="divider" />}
        <SettingRow title={r.title} sub={r.sub}>
          <Toggle on={a[r.key]} onChange={(v) => setA({ [r.key]: v })} label={r.title} />
        </SettingRow>
      </div>
    ))
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
      <section className="card col" style={{ gap: 0, padding: '18px 24px 8px' }}>
        <h2 className="t-h2" style={{ marginBottom: 4 }}>Defaults for all students</h2>
        {rows(DEFAULTS.slice(0, 2))}
        <hr className="divider" />
        <div className="col" style={{ gap: 8, padding: '10px 0' }}>
          <p className="t-body" style={{ fontWeight: 800 }} id="size-label">Default text size</p>
          <Segmented id="district-size" size="sm" value={a.textSize} onChange={(v) => v !== a.textSize && setA({ textSize: v })} options={SIZES.map((label, i) => ({ value: i as Level, label }))} />
          <div className="note plain" style={{ alignItems: 'center', minHeight: 50, padding: '8px 14px' }}>
            <motion.span layout transition={spring} style={{ fontSize: SIZE_PX[a.textSize], fontWeight: 700, color: 'var(--ink)' }}>
              Subtract 6 from both sides.
            </motion.span>
          </div>
        </div>
        <hr className="divider" />
        {rows(DEFAULTS.slice(2))}
      </section>
      <section className="card col" style={{ gap: 0, padding: '18px 24px 8px' }}>
        <h2 className="t-h2" style={{ marginBottom: 4 }}>Reading support</h2>
        {rows(READING)}
      </section>
    </div>
  )
}
