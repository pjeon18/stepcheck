import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ALGEBRA, CHEMISTRY, SOCIAL, EARN, type SubjectId } from './content'

export type Route = { name: string; params?: Record<string, any> }
export type Band = '6-8' | '9-12'
export type InputMode = 'pen' | 'type' | 'speak'
export type Step = { text: string; status: 'ok' | 'wrong' | 'new' }

export type ProblemWork = {
  steps: Step[]
  solved: boolean
  tried: boolean // a step has been checked, which unlocks hints 3 to 5
  hints: number
  answerBought: boolean
  hadWrong: boolean
}
const blank = (): ProblemWork => ({ steps: [], solved: false, tried: false, hints: 0, answerBought: false, hadWrong: false })

export type A11y = {
  textSize: 0 | 1 | 2 | 3
  lineSpacing: 0 | 1 | 2
  dyslexia: boolean
  readAloud: boolean
  simplerFirst: boolean
  appearance: 'light' | 'dark' | 'hc'
  reduceMotion: boolean
  input: InputMode
}

export type District = {
  ceiling: Record<Band, 0 | 1 | 2 | 3>
  privacy: { noNames: boolean; teacherSummaries: boolean; parentSummary: boolean }
  a11y: {
    textMode: boolean
    allInputs: boolean
    textSize: 0 | 1 | 2 | 3
    themes: boolean
    readAloud: boolean
    simplerFirst: boolean
    captions: boolean
    dyslexia: boolean
    reduceMotion: boolean
  }
}

export type Toast = { id: number; kind: 'earn' | 'spend' | 'info'; text: string; delta?: number }

type State = {
  // navigation
  stack: Route[]
  go: (name: string, params?: Record<string, any>) => void
  replace: (name: string, params?: Record<string, any>) => void
  back: () => void
  home: (name: string, params?: Record<string, any>) => void

  // who is using it
  districtName: string | null
  band: Band
  aiUse: 'understand' | 'check' | 'fast' | null
  safetyDone: boolean
  onboarded: boolean
  set: (p: Partial<State>) => void

  // coins
  coins: number
  earned: number
  log: { delta: number; label: string }[]
  toasts: Toast[]
  earn: (n: number, label: string) => void
  spend: (n: number, label: string) => boolean
  setCoins: (n: number) => void
  toast: (text: string, kind?: Toast['kind']) => void
  dismissToast: (id: number) => void

  // settings
  a11y: A11y
  setA11y: (p: Partial<A11y>) => void
  district: District
  setDistrict: (fn: (d: District) => District) => void

  // student work
  idx: Record<SubjectId, number>
  algebra: Record<number, ProblemWork>
  chem: Record<number, ProblemWork & { coeffs: number[] }>
  social: { sentences: string[]; checked: boolean; fixed: number; tried: boolean; hints: number; answerBought: boolean }
  setIdx: (s: SubjectId, i: number) => void
  patchAlgebra: (i: number, fn: (w: ProblemWork) => ProblemWork) => void
  patchChem: (i: number, fn: (w: ProblemWork & { coeffs: number[] }) => ProblemWork & { coeffs: number[] }) => void
  patchSocial: (p: Partial<State['social']>) => void
  noteHint: (s: SubjectId) => void
  submitted: boolean
  twinsDone: number

  resetAll: () => void
}

const defaults = {
  stack: [{ name: 'home' }] as Route[],
  districtName: 'Cedar Valley School District' as string | null,
  band: '9-12' as Band,
  aiUse: null as State['aiUse'],
  safetyDone: true,
  onboarded: true,
  coins: 12,
  earned: 0,
  log: [] as State['log'],
  toasts: [] as Toast[],
  a11y: { textSize: 1, lineSpacing: 0, dyslexia: false, readAloud: false, simplerFirst: false, appearance: 'light', reduceMotion: false, input: 'pen' } as A11y,
  district: {
    ceiling: { '6-8': 2, '9-12': 3 },
    privacy: { noNames: true, teacherSummaries: true, parentSummary: true },
    a11y: { textMode: true, allInputs: true, textSize: 1, themes: true, readAloud: false, simplerFirst: false, captions: true, dyslexia: true, reduceMotion: false },
  } as District,
  idx: { algebra: 0, chemistry: 0, social: 0 } as Record<SubjectId, number>,
  algebra: {} as Record<number, ProblemWork>,
  chem: {} as State['chem'],
  social: { sentences: [...SOCIAL.starter], checked: false, fixed: 0, tried: false, hints: 0, answerBought: false },
  submitted: false,
  twinsDone: 0,
}

let toastId = 1

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...defaults,
      go: (name, params) => set((s) => ({ stack: [...s.stack, { name, params }] })),
      replace: (name, params) => set((s) => ({ stack: [...s.stack.slice(0, -1), { name, params }] })),
      back: () => set((s) => ({ stack: s.stack.length > 1 ? s.stack.slice(0, -1) : s.stack })),
      home: (name, params) => set({ stack: [{ name, params }] }),
      set: (p) => set(p),

      earn: (n, label) => {
        const id = toastId++
        set((s) => ({
          coins: s.coins + n,
          earned: s.earned + n,
          log: [{ delta: n, label }, ...s.log].slice(0, 30),
          toasts: [...s.toasts, { id, kind: 'earn', text: label, delta: n }],
        }))
        setTimeout(() => get().dismissToast(id), 3200)
      },
      spend: (n, label) => {
        if (get().coins < n) return false
        const id = toastId++
        set((s) => ({
          coins: s.coins - n,
          log: [{ delta: -n, label }, ...s.log].slice(0, 30),
          toasts: [...s.toasts, { id, kind: 'spend', text: label, delta: -n }],
        }))
        setTimeout(() => get().dismissToast(id), 2600)
        return true
      },
      setCoins: (n) => set({ coins: n }),
      toast: (text, kind = 'info') => {
        const id = toastId++
        set((s) => ({ toasts: [...s.toasts, { id, kind, text }] }))
        setTimeout(() => get().dismissToast(id), 2800)
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      setA11y: (p) => set((s) => ({ a11y: { ...s.a11y, ...p } })),
      setDistrict: (fn) => set((s) => ({ district: fn(s.district) })),

      setIdx: (subject, i) => set((s) => ({ idx: { ...s.idx, [subject]: i } })),
      patchAlgebra: (i, fn) => set((s) => ({ algebra: { ...s.algebra, [i]: fn(s.algebra[i] ?? blank()) } })),
      patchChem: (i, fn) =>
        set((s) => ({ chem: { ...s.chem, [i]: fn(s.chem[i] ?? { ...blank(), coeffs: CHEMISTRY[i].answer.map(() => 1) }) } })),
      patchSocial: (p) => set((s) => ({ social: { ...s.social, ...p } })),
      noteHint: (subject) => {
        const s = get()
        if (subject === 'algebra') s.patchAlgebra(s.idx.algebra, (w) => ({ ...w, hints: w.hints + 1 }))
        else if (subject === 'chemistry') s.patchChem(s.idx.chemistry, (w) => ({ ...w, hints: w.hints + 1 }))
        else s.patchSocial({ hints: s.social.hints + 1 })
      },

      resetAll: () => {
        localStorage.removeItem('stepcheck')
        localStorage.removeItem('stepcheck-staff')
        location.reload()
      },
    }),
    {
      name: 'stepcheck',
      partialize: (s) => {
        const { toasts, ...rest } = s
        return rest as any
      },
    },
  ),
)

// ---------- selectors ----------
export const algebraWork = (s: State, i: number): ProblemWork => s.algebra[i] ?? blank()
export const chemWork = (s: State, i: number) => s.chem[i] ?? { ...blank(), coeffs: CHEMISTRY[i].answer.map(() => 1) }

export function assignmentStats(s: State) {
  const works = ALGEBRA.map((_, i) => algebraWork(s, i))
  return {
    done: works.filter((w) => w.solved).length,
    started: works.filter((w) => !w.solved && w.steps.length > 0).length,
    hints: works.reduce((a, w) => a + w.hints, 0),
    answers: works.filter((w) => w.answerBought).length,
    total: ALGEBRA.length,
  }
}

/** What the district allows for this student's grade band. */
export function helpCeiling(s: State) {
  return s.district.ceiling[s.band]
}

export function isTried(s: State, subject: SubjectId) {
  if (subject === 'algebra') return algebraWork(s, s.idx.algebra).tried
  if (subject === 'chemistry') return chemWork(s, s.idx.chemistry).tried
  return s.social.tried
}

export { EARN }
