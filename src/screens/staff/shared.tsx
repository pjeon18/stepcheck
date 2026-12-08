import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../components/icons'
import { Segmented, Sheet } from '../../components/ui'
import { useStore } from '../../lib/store'

export type StaffParams = Record<string, any>

/** Moves inside the staff area without growing the navigation stack. */
export const nav = (params: StaffParams) => useStore.getState().replace('staff', params)
export const say = (text: string) => useStore.getState().toast(text)

// ---------- overlays ----------
// Sheets must sit on the screen root, not inside an animated (transformed) pane.
export const OverlayHost = createContext<HTMLElement | null>(null)

export function StaffSheet({ open, onClose, children, center = true }: { open: boolean; onClose: () => void; children: ReactNode; center?: boolean }) {
  const host = useContext(OverlayHost)
  if (!host) return null
  return createPortal(
    <Sheet open={open} onClose={onClose} center={center}>
      {children}
    </Sheet>,
    host,
  )
}

// ---------- local styles (scoped with the sf- prefix) ----------
export const STAFF_CSS = `
.sf-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.sf-table th { text-align: left; padding: 10px 14px; font-size: calc(14.5px * var(--ts)); font-weight: 800; color: var(--ink-2); border-bottom: 2px solid var(--line); white-space: nowrap; }
.sf-table td { padding: 10px 14px; font-size: calc(17px * var(--ts)); font-weight: 700; border-bottom: 1px solid var(--line); vertical-align: middle; }
.sf-table tbody tr:last-child td { border-bottom: 0; }
.sf-table .r { text-align: right; }
.sf-table tr.sf-click { cursor: pointer; transition: background 120ms; }
.sf-table tr.sf-click:hover { background: var(--surface-2); }
.sf-sort { display: inline-flex; align-items: center; gap: 6px; font-weight: 800; color: var(--ink-2); padding: 4px 6px; margin: -4px -6px; border-radius: 8px; }
.sf-sort:hover { background: var(--surface-2); color: var(--ink); }
.sf-sort[data-on='true'] { color: var(--ink); }
.sf-hatch { background: repeating-linear-gradient(135deg, var(--line-strong) 0 2.5px, var(--surface-2) 2.5px 8px); }
.sf-link { color: var(--green-ink); font-weight: 800; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
.sf-rowbtn { display: flex; align-items: center; gap: 16px; width: 100%; text-align: left; padding: 16px 18px; border-radius: var(--r-sm); transition: background 120ms; }
.sf-rowbtn:hover:not(:disabled) { background: var(--surface-2); }
.sf-rowbtn:disabled { cursor: default; }
.sf-box { width: 28px; height: 28px; flex: none; border-radius: 9px; border: 2px solid var(--line-strong); background: var(--surface); display: grid; place-items: center; color: #fff; transition: background 120ms, border-color 120ms; }
.sf-box[aria-checked='true'] { background: var(--green); border-color: var(--green-edge); }
.sf-drop { border: 3px dashed var(--line-strong); border-radius: var(--r-lg); background: var(--surface); transition: border-color 140ms, background 140ms; }
.sf-drop[data-over='true'] { border-color: var(--green); background: var(--green-tint); }
.sf-spin { animation: sf-spin 0.9s linear infinite; }
@keyframes sf-spin { to { transform: rotate(360deg); } }
.sf-area { width: 100%; min-height: 96px; padding: 14px 16px; border-radius: var(--r-sm); border: 2px solid var(--line-strong); background: var(--surface); font-size: calc(17px * var(--ts)); font-weight: 600; line-height: 1.45; outline: none; resize: vertical; }
.sf-area:focus { border-color: var(--green); }
.sf-field { min-height: 50px; padding: 10px 14px; font-size: calc(17px * var(--ts)); border-radius: var(--r-sm); }
select.sf-field { appearance: none; background-image: linear-gradient(45deg, transparent 50%, var(--ink-2) 50%), linear-gradient(135deg, var(--ink-2) 50%, transparent 50%); background-position: calc(100% - 22px) 22px, calc(100% - 15px) 22px; background-size: 7px 7px; background-repeat: no-repeat; padding-right: 40px; }
`

// ---------- small pieces ----------
export function PageHead({ title, sub, right, onBack }: { title: string; sub?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  return (
    <div className="row between" style={{ alignItems: 'flex-end', gap: 24 }}>
      <div className="row" style={{ gap: 16, alignItems: 'flex-start' }}>
        {onBack && (
          <button aria-label="Back" onClick={onBack} style={{ width: 46, height: 46, marginTop: 2, flex: 'none', borderRadius: '50%', background: 'var(--surface)', boxShadow: '0 3px 0 var(--line)', display: 'grid', placeItems: 'center' }}>
            <Icon name="back" />
          </button>
        )}
        <div className="col" style={{ gap: 6 }}>
          <h1 className="t-h1">{title}</h1>
          {sub && <p className="t-body t-muted" style={{ maxWidth: 640 }}>{sub}</p>}
        </div>
      </div>
      {right && <div className="row" style={{ flex: 'none' }}>{right}</div>}
    </div>
  )
}

export function ViewSwitch({ value, onChange, id }: { value: 'chart' | 'table'; onChange: (v: 'chart' | 'table') => void; id: string }) {
  return (
    <Segmented
      id={id}
      size="sm"
      value={value}
      onChange={onChange}
      options={[
        { value: 'chart', label: 'Chart', icon: 'chart' },
        { value: 'table', label: 'Table', icon: 'table' },
      ]}
    />
  )
}

export function Check({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className="sf-box" role="checkbox" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      {on && <Icon name="check" size={18} stroke={3.2} />}
    </button>
  )
}

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg className="sf-spin" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" style={{ flex: 'none' }} aria-hidden>
      <path d="M12 3a9 9 0 109 9" />
    </svg>
  )
}

/** Small square swatch used in chart legends. */
export function Key({ label, color, hatch, border }: { label: string; color?: string; hatch?: boolean; border?: string }) {
  return (
    <span className="row t-sm t-muted" style={{ gap: 8 }}>
      <span className={hatch ? 'sf-hatch' : undefined} style={{ width: 16, height: 16, borderRadius: 5, background: hatch ? undefined : color, border: border ? `2px solid ${border}` : undefined }} />
      {label}
    </span>
  )
}

export const SampleNote = ({ children = 'Sample data for this prototype.' }: { children?: ReactNode }) => (
  <p className="t-sm t-faint" style={{ textAlign: 'center', padding: '4px 0 8px' }}>
    {children}
  </p>
)
