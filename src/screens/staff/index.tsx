import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Icon } from '../../components/icons'
import { Segmented, spring } from '../../components/ui'
import { useStore } from '../../lib/store'
import { Insights } from './Insights'
import { Materials } from './Materials'
import { Progress } from './Progress'
import { Settings } from './Settings'
import { OverlayHost, STAFF_CSS, nav, type StaffParams } from './shared'

type Tab = 'settings' | 'insights' | 'materials' | 'progress'
const TABS: { value: Tab; label: string }[] = [
  { value: 'settings', label: 'Settings' },
  { value: 'insights', label: 'Insights' },
  { value: 'materials', label: 'Materials' },
  { value: 'progress', label: 'Progress' },
]
const PANES: Record<Tab, React.FC<{ params: StaffParams }>> = { settings: Settings, insights: Insights, materials: Materials, progress: Progress }

function StaffApp({ params }: { params: StaffParams }) {
  const districtName = useStore((s) => s.districtName)
  const home = useStore((s) => s.home)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const tab: Tab = TABS.some((t) => t.value === params.tab) ? params.tab : 'settings'
  const Pane = PANES[tab]
  // A sub-view (a file, an assignment) gets its own pane so it slides in and out.
  const sub = params.file ?? params.assignment ?? ''

  return (
    <div ref={setHost} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)' }}>
      <style>{STAFF_CSS}</style>
      <OverlayHost.Provider value={host}>
        <header className="row between" style={{ padding: '8px 40px 10px', gap: 20, borderBottom: '2px solid var(--line)', background: 'var(--surface)' }}>
          <div className="col" style={{ gap: 0, minWidth: 0 }}>
            <span className="t-h3" style={{ whiteSpace: 'nowrap' }}>StepCheck for districts</span>
            <span className="t-sm t-muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{districtName ?? 'Your district'}</span>
          </div>
          <nav aria-label="Sections">
            <Segmented id="staff-tabs" value={tab} options={TABS} onChange={(t) => nav({ tab: t })} />
          </nav>
          <button className="btn secondary sm" onClick={() => home('landing')}>
            <Icon name="power" size={18} /> Sign out
          </button>
        </header>

        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={tab + sub}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={spring}
              className="scroll"
              style={{ position: 'absolute', inset: 0, padding: '16px 40px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <Pane params={params} />
            </motion.div>
          </AnimatePresence>
        </div>
      </OverlayHost.Provider>
    </div>
  )
}

export const staffScreens: Record<string, React.FC<{ params: Record<string, any> }>> = { staff: StaffApp }
