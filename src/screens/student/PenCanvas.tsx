import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/icons'
import { pop } from '../../components/ui'

export type InkLine = { id: number; text: string; x: number; flag?: 'red' | 'amber'; note?: string; ok?: boolean }
type Stroke = { id: number; pts: [number, number][]; after: boolean }
type Tool = 'pen' | 'eraser'
type Undo = { kind: 'stroke'; id: number } | { kind: 'erase-stroke'; stroke: Stroke } | { kind: 'erase-line'; line: InkLine; idx: number }

export type PenVerdict = 'unchanged' | 'erased-only' | 'fixed' | 'unreadable'

const W = 700
const LINE_H = 82
const TOP = 34

/**
 * A freeform page: sample handwriting the student can erase and rewrite, plus real pen strokes.
 * This prototype cannot read handwriting, so a rewrite inside a flagged area counts as the fix.
 */
export function PenCanvas({ lines: initial, checked, solved, height: baseH = 400, onChange }: { lines: InkLine[]; checked: boolean; solved: boolean; height?: number; onChange: (v: PenVerdict) => void }) {
  const [lines, setLines] = useState(initial)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [tool, setTool] = useState<Tool>('pen')
  const [undo, setUndo] = useState<Undo[]>([])
  const drawing = useRef<Stroke | null>(null)
  const [, force] = useState(0)
  const svg = useRef<SVGSVGElement>(null)
  // The page grows to fill the space the screen gives it, so the drawing area is as tall as it can be.
  const paper = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(baseH)
  useEffect(() => {
    const el = paper.current
    if (!el) return
    const fit = () => el.clientWidth && setHeight(Math.max(baseH, Math.round((el.clientHeight * W) / el.clientWidth)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [baseH])
  const nextId = useRef(1)

  const flagged = initial.filter((l) => l.flag)
  const yOf = (id: number) => TOP + initial.findIndex((l) => l.id === id) * LINE_H

  const report = (ls: InkLine[], ss: Stroke[]) => {
    const left = ls.filter((l) => l.flag).length
    const zone = flagged.length ? [yOf(flagged[0].id) - 20, yOf(flagged[flagged.length - 1].id) + LINE_H] : [0, 0]
    const fresh = ss.filter((s) => s.after && s.pts.some(([, y]) => y >= zone[0] && y <= zone[1]))
    const ink = fresh.reduce((a, s) => a + s.pts.length, 0)
    if (!ls.length && ss.length) return onChange('unreadable')
    if (left === flagged.length) return onChange('unchanged')
    if (left === 0 && ink > 14) return onChange('fixed')
    onChange('erased-only')
  }

  const pt = (e: React.PointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * height]
  }

  const eraseAt = (p: [number, number]) => {
    const hitStroke = strokes.find((s) => s.pts.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 18))
    if (hitStroke) {
      const ss = strokes.filter((s) => s !== hitStroke)
      setStrokes(ss)
      setUndo((u) => [...u, { kind: 'erase-stroke', stroke: hitStroke }])
      report(lines, ss)
      return
    }
    const hitLine = lines.find((l) => {
      const y = yOf(l.id)
      return p[1] > y - 8 && p[1] < y + 58 && p[0] > l.x - 16 && p[0] < l.x + l.text.length * 21 + 16
    })
    if (hitLine && hitLine.id !== initial[0].id) {
      const ls = lines.filter((l) => l !== hitLine)
      setLines(ls)
      setUndo((u) => [...u, { kind: 'erase-line', line: hitLine, idx: lines.indexOf(hitLine) }])
      report(ls, strokes)
    }
  }

  const down = (e: React.PointerEvent) => {
    if (solved) return
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    const p = pt(e)
    if (tool === 'eraser') return eraseAt(p)
    drawing.current = { id: nextId.current++, pts: [p], after: checked }
    force((n) => n + 1)
  }
  const move = (e: React.PointerEvent) => {
    if (tool === 'eraser') {
      if (e.buttons) eraseAt(pt(e))
      return
    }
    if (!drawing.current) return
    drawing.current.pts.push(pt(e))
    force((n) => n + 1)
  }
  const up = () => {
    const d = drawing.current
    drawing.current = null
    if (!d || d.pts.length < 2) return force((n) => n + 1)
    const ss = [...strokes, d]
    setStrokes(ss)
    setUndo((u) => [...u, { kind: 'stroke', id: d.id }])
    report(lines, ss)
  }

  const doUndo = () => {
    const last = undo[undo.length - 1]
    if (!last) return
    setUndo(undo.slice(0, -1))
    let ls = lines
    let ss = strokes
    if (last.kind === 'stroke') ss = strokes.filter((s) => s.id !== last.id)
    if (last.kind === 'erase-stroke') ss = [...strokes, last.stroke]
    if (last.kind === 'erase-line') {
      ls = [...lines]
      ls.splice(last.idx, 0, last.line)
    }
    setLines(ls)
    setStrokes(ss)
    report(ls, ss)
  }

  const path = (s: Stroke) => s.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const toolBtn = (t: Tool, icon: string, label: string) => (
    <button key={t} className={`btn sm ${tool === t ? 'dark' : 'secondary'}`} onClick={() => setTool(t)} aria-pressed={tool === t}>
      <Icon name={icon} size={18} /> {label}
    </button>
  )

  return (
    <div className="col" style={{ gap: 12, flex: 1, minHeight: 0 }}>
      <div className="row" style={{ gap: 10 }}>
        {toolBtn('pen', 'pen', 'Pen')}
        {toolBtn('eraser', 'eraser', 'Eraser')}
        <button className="btn sm secondary" onClick={doUndo} disabled={!undo.length}>
          <Icon name="undo" size={18} /> Undo
        </button>
      </div>
      <div ref={paper} style={{ position: 'relative', flex: 1, minHeight: 333, borderRadius: 22, background: 'var(--paper)', boxShadow: '0 3px 0 var(--line)', overflow: 'hidden' }}>
        <svg ref={svg} viewBox={`0 0 ${W} ${height}`} width="100%" height="100%" preserveAspectRatio="xMinYMin meet" style={{ position: 'absolute', inset: 0, display: 'block', touchAction: 'none', cursor: tool === 'pen' ? 'crosshair' : 'cell' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} role="img" aria-label="Handwriting page">
          {/* handwriting already on the page */}
          {lines.map((l) => {
            const y = yOf(l.id)
            const w = l.text.length * 21 + 34
            const show = checked && !solved
            const color = l.flag === 'red' ? 'var(--red)' : 'var(--amber)'
            return (
              <g key={l.id}>
                <text x={l.x} y={y + 44} fontFamily="var(--hand)" fontSize="52" fontWeight="500" fill="var(--ink)" style={{ userSelect: 'none' }}>
                  {l.text}
                </text>
                {(show || solved) && l.ok && (
                  <motion.path d={`M${l.x + w} ${y + 28}l10 11 20-24`} fill="none" stroke="var(--green)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" {...({ initial: { pathLength: 0 }, animate: { pathLength: 1 } } as any)} transition={{ duration: 0.35 }} />
                )}
                {show && l.flag && (
                  <g>
                    <motion.rect x={l.x - 18} y={y - 4} width={w + 10} height={66} rx={12} fill="none" stroke={color} strokeWidth="4" strokeDasharray={l.flag === 'amber' ? '12 9' : undefined} initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20, delay: l.flag === 'amber' ? 0.35 : 0.1 }} style={{ transformOrigin: `${l.x + w / 2}px ${y + 30}px` }} />
                    <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...pop, delay: l.flag === 'amber' ? 0.8 : 0.55 }} style={{ transformOrigin: `${l.x + w - 20}px ${y - 4}px` }}>
                      <rect x={l.x + w - 52} y={y - 22} width="60" height="34" rx="12" fill={color} />
                      <g transform={`translate(${l.x + w - 46} ${y - 16}) scale(0.92)`} fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 6.500C10.500 5 8 4.500 4 4.500v13c4 0 6.500.500 8 2 1.500-1.500 4-2 8-2v-13c-4 0-6.500.500-8 2zM12 6.500v13" />
                      </g>
                      <text x={l.x + w - 12} y={y + 2} fontFamily="var(--font)" fontWeight="900" fontSize="18" fill="#fff" textAnchor="middle">
                        {flagged.indexOf(initial.find((i) => i.id === l.id)!) + 1}
                      </text>
                    </motion.g>
                    <motion.text x={l.x + w + 34} y={y + 40} fontFamily="var(--hand)" fontSize="34" fontWeight="700" fill={color} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: l.flag === 'amber' ? 1 : 0.75 }}>
                      {l.note}
                    </motion.text>
                  </g>
                )}
              </g>
            )
          })}
          {/* the student's own strokes */}
          {[...strokes, ...(drawing.current ? [drawing.current] : [])].map((s) => (
            <path key={s.id} d={path(s)} fill="none" stroke={solved && s.after ? 'var(--green-ink)' : 'var(--ink)'} strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
        <AnimatePresence>
          {solved && (
            <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: -8 }} transition={pop} style={{ position: 'absolute', right: 34, bottom: 30, padding: '8px 18px', border: '4px solid var(--green)', borderRadius: 14, color: 'var(--green)', fontWeight: 900, fontSize: 24, letterSpacing: '0.04em' }}>
              FIXED IT
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {!checked && <p className="t-sm t-faint">Sample handwriting. Erase a line to rewrite it, or switch to Type to enter your own steps.</p>}
    </div>
  )
}
