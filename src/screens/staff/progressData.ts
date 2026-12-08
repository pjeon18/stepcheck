import { CLASSES, type ClassId } from './staffStore'

// Everything in this file is sample data for the prototype.
export type Week = 'this' | 'last'
export type Status = 'done' | 'started' | 'none'
export const STATUS_LABEL: Record<Status, string> = { done: 'Completed', started: 'In progress', none: 'Not started' }

export type Assignment = { name: string; due: string; dueLong: string; problems: number; counts: [number, number, number] }
export type Concept = { name: string; pct: number; status: Status }

const A = (name: string, due: string, dueLong: string, problems: number, counts: [number, number, number]): Assignment => ({ name, due, dueLong, problems, counts })

export const ASSIGNMENTS: Record<ClassId, Record<Week, Assignment[]>> = {
  p3: {
    this: [A('Algebra HW 4', 'Fri', 'Friday', 12, [14, 9, 7]), A('Chem Unit 3 classwork', 'Mon', 'Monday', 6, [20, 6, 4]), A('DBQ: Industrial Revolution', 'Wed', 'Wednesday', 4, [8, 12, 10]), A('Ratios lesson 2', 'Thu', 'Thursday', 8, [5, 6, 19])],
    last: [A('Algebra HW 3', 'Fri', 'last Friday', 10, [26, 3, 1]), A('Chem Unit 2 classwork', 'Mon', 'last Monday', 6, [27, 2, 1]), A('Reading: Factory life', 'Wed', 'last Wednesday', 4, [22, 5, 3]), A('Ratios lesson 1', 'Thu', 'last Thursday', 8, [24, 4, 2])],
  },
  p4: {
    this: [A('Algebra HW 4', 'Fri', 'Friday', 12, [11, 10, 7]), A('Chem Unit 3 classwork', 'Mon', 'Monday', 6, [17, 7, 4]), A('DBQ: Industrial Revolution', 'Wed', 'Wednesday', 4, [9, 9, 10]), A('Ratios lesson 2', 'Thu', 'Thursday', 8, [4, 8, 16])],
    last: [A('Algebra HW 3', 'Fri', 'last Friday', 10, [24, 3, 1]), A('Chem Unit 2 classwork', 'Mon', 'last Monday', 6, [25, 2, 1]), A('Reading: Factory life', 'Wed', 'last Wednesday', 4, [20, 6, 2]), A('Ratios lesson 1', 'Thu', 'last Thursday', 8, [22, 4, 2])],
  },
}

const C = (name: string, pct: number, status: Status): Concept => ({ name, pct, status })
export const CONCEPTS: Record<ClassId, Record<Week, Concept[]>> = {
  p3: {
    this: [C('Solving equations', 83, 'done'), C('Balancing equations', 55, 'started'), C('Claims and evidence', 40, 'started'), C('Ratios', 17, 'none')],
    last: [C('Solving equations', 87, 'done'), C('Balancing equations', 90, 'done'), C('Claims and evidence', 73, 'started'), C('Ratios', 80, 'done')],
  },
  p4: {
    this: [C('Solving equations', 75, 'started'), C('Balancing equations', 61, 'started'), C('Claims and evidence', 32, 'started'), C('Ratios', 14, 'none')],
    last: [C('Solving equations', 86, 'done'), C('Balancing equations', 89, 'done'), C('Claims and evidence', 71, 'started'), C('Ratios', 79, 'done')],
  },
}

const INITIALS: Record<ClassId, string[]> = {
  p3: 'J.P. M.R. A.T. S.K. D.L. K.O. R.W. E.B. T.N. L.C. H.G. N.V. C.D. P.S. I.M. B.F. Z.A. O.H. G.Y. W.J. F.E. Y.T. V.R. U.K. Q.B. X.L. A.N. M.D. S.O. R.C.'.split(' '),
  p4: 'B.A. C.M. D.R. E.S. F.T. G.L. H.P. I.K. J.W. K.N. L.B. M.V. N.C. O.D. P.F. Q.G. R.H. S.J. T.Y. U.Z. V.A. W.E. X.I. Y.O. Z.U. A.K. D.M. E.R.'.split(' '),
}

export type StudentRow = { id: string; name: string; status: Status; done: number; total: number; hints: number; answers: number; demo?: boolean }

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A stable roster whose statuses add up to the assignment's counts. */
export function roster(cls: ClassId, week: Week, index: number): StudentRow[] {
  const a = ASSIGNMENTS[cls][week][index]
  const r = rng((cls === 'p3' ? 11 : 23) * 97 + (week === 'this' ? 5 : 9) * 31 + index * 7)
  const statuses: Status[] = [...Array(a.counts[0]).fill('done'), ...Array(a.counts[1]).fill('started'), ...Array(a.counts[2]).fill('none')]
  for (let i = statuses.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[statuses[i], statuses[j]] = [statuses[j], statuses[i]]
  }
  return INITIALS[cls].slice(0, CLASSES[cls].students).map((name, i) => {
    const status = statuses[i] ?? 'none'
    const done = status === 'done' ? a.problems : status === 'started' ? 1 + Math.floor(r() * (a.problems - 1)) : 0
    const hints = status === 'none' ? 0 : Math.round(done * (0.2 + r() * 0.8))
    const answers = status !== 'none' && r() > 0.86 ? 1 : 0
    return { id: name, name, status, done, total: a.problems, hints, answers }
  })
}
