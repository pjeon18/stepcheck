import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ALGEBRA, CHEMISTRY, reactionText, twinOf } from '../../lib/content'

export type MaterialStatus = 'reading' | 'ready' | 'review' | 'assigned' | 'fix'
export type Problem = { text: string; selected: boolean; unclear?: boolean }
export type ClassId = 'p3' | 'p4'

export type Material = {
  id: string
  name: string
  status: MaterialStatus
  problems: Problem[]
  subject: string
  classId: ClassId
  due: string // yyyy-mm-dd
  assignedTo?: ClassId
  uploaded?: boolean
  /** Only for scanned files that need the accessibility check. */
  check?: { ocr: boolean; text: string; alt: string[] }
}

export const CLASSES: Record<ClassId, { name: string; students: number }> = {
  p3: { name: 'Period 3', students: 30 },
  p4: { name: 'Period 4', students: 28 },
}
export const SUBJECT_OPTIONS = ['Algebra', 'Chemistry', 'Social Studies', 'Science', 'Math', 'Other']

const minus = (s: string) => s.replace(/ - /g, ' − ')
const solve = (eq: string): Problem => ({ text: `Solve ${minus(eq)}`, selected: true })

const seed = (): Material[] => [
  { id: 'alg4', name: 'Algebra HW 4.pdf', status: 'ready', problems: ALGEBRA.map(solve), subject: 'Algebra', classId: 'p3', due: '2026-11-20' },
  {
    id: 'ratios',
    name: 'Ratios lesson plan.docx',
    status: 'review',
    subject: 'Math',
    classId: 'p3',
    due: '2026-11-19',
    problems: [
      { text: 'Write the ratio of 6 red tiles to 9 blue tiles in simplest form', selected: true },
      { text: 'A recipe uses 2 cups of flour for every 3 cups of oats. How much flour goes with 12 cups of oats?', selected: true },
      { text: 'Are 4 : 10 and 6 : 15 equivalent ratios? Explain how you know', selected: true },
      { text: 'A map scale is 1 cm to [smudged] km. How far apart are two towns that are 7 cm apart?', selected: true, unclear: true },
      { text: 'A class has 12 students in band and 18 in choir. Write the ratio of band to choir', selected: true },
      { text: 'Fill in the table of equivalent ratios: 3 : 5, 6 : __, __ : 20', selected: true },
      { text: 'See the diagram on the board and find the missing value', selected: true, unclear: true },
      { text: 'A car travels 150 miles on 5 gallons. How far does it travel on 8 gallons?', selected: true },
    ],
  },
  {
    id: 'chem3',
    name: 'Chem Unit 3 classwork.pdf',
    status: 'assigned',
    assignedTo: 'p3',
    subject: 'Chemistry',
    classId: 'p3',
    due: '2026-11-16',
    problems: CHEMISTRY.map((rx) => ({ text: `Balance ${reactionText(rx)}`, selected: true })),
  },
  {
    id: 'lab',
    name: 'Science lab scan.pdf',
    status: 'fix',
    subject: 'Science',
    classId: 'p3',
    due: '2026-11-23',
    problems: [],
    check: { ocr: false, text: 'Lab 3: Density of liquids. Measure the mass and volume of each liquid, then calculate density.', alt: ['', '', ''] },
  },
]

const LAB_PROBLEMS = [
  'Measure the mass of 50 mL of water and record it',
  'Measure the mass of 50 mL of vegetable oil and record it',
  'Calculate the density of each liquid using density = mass ÷ volume',
  'Which liquid will float on the other? Explain using your densities',
  'Name one source of error in your measurements',
]

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const invented = (name: string): Problem[] => Array.from({ length: 4 + (hash(name) % 9) }, (_, i) => solve(twinOf(i + (hash(name) % 5))))

type StaffState = {
  materials: Material[]
  /** Reminder keys already sent, for example "p3|this|0|all" or "p3|this|0|D.L." */
  reminded: Record<string, true>
  shared: Record<string, true>
  addFile: (name: string) => string
  finishReading: (id: string) => void
  patch: (id: string, fn: (m: Material) => Material) => void
  remove: (id: string) => void
  remind: (keys: string[]) => void
  markShared: (key: string) => void
}

let n = 0

export const useStaff = create<StaffState>()(
  persist(
    (set, get) => ({
      materials: seed(),
      reminded: {},
      shared: {},
      addFile: (name) => {
        const id = `u${Date.now()}-${n++}`
        const m: Material = { id, name, status: 'reading', problems: [], subject: 'Math', classId: 'p3', due: '2026-11-20', uploaded: true }
        set((s) => ({ materials: [m, ...s.materials] }))
        setTimeout(() => get().finishReading(id), 1700 + (hash(name) % 900))
        return id
      },
      finishReading: (id) => set((s) => ({ materials: s.materials.map((m) => (m.id === id && m.status === 'reading' ? { ...m, status: 'ready', problems: invented(m.name) } : m)) })),
      patch: (id, fn) => set((s) => ({ materials: s.materials.map((m) => (m.id === id ? fn(m) : m)) })),
      remove: (id) => set((s) => ({ materials: s.materials.filter((m) => m.id !== id) })),
      remind: (keys) => set((s) => ({ reminded: { ...s.reminded, ...Object.fromEntries(keys.map((k) => [k, true as const])) } })),
      markShared: (key) => set((s) => ({ shared: { ...s.shared, [key]: true } })),
    }),
    {
      name: 'stepcheck-staff',
      version: 1,
      // A file that was still being read when the page closed finishes on the next load.
      onRehydrateStorage: () => (state) => {
        state?.materials.filter((m) => m.status === 'reading').forEach((m) => state.finishReading(m.id))
      },
    },
  ),
)

export { LAB_PROBLEMS }

export function fmtDue(iso: string) {
  const d = new Date(`${iso}T12:00:00`)
  if (isNaN(d.getTime())) return 'No date'
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}
