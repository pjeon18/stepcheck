// A small linear-equation engine. It really evaluates what a student types:
// any step that keeps the same solution as the problem is "on track".

export type Lin = { a: number; b: number } // a·x + b

const EPS = 1e-9

function normalize(s: string) {
  return s
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/X/g, 'x')
    .replace(/\s+/g, '')
}

class Parser {
  i = 0
  s: string
  constructor(s: string) {
    this.s = s
  }
  peek() {
    return this.s[this.i]
  }
  expr(): Lin {
    let v = this.term()
    while (this.peek() === '+' || this.peek() === '-') {
      const op = this.s[this.i++]
      const t = this.term()
      v = op === '+' ? { a: v.a + t.a, b: v.b + t.b } : { a: v.a - t.a, b: v.b - t.b }
    }
    return v
  }
  term(): Lin {
    let v = this.factor()
    for (;;) {
      const c = this.peek()
      if (c === '*' || c === '/') {
        this.i++
        const f = this.factor()
        v = c === '*' ? mul(v, f) : div(v, f)
      } else if (c === 'x' || c === '(' || (c !== undefined && /\d/.test(c) && false)) {
        v = mul(v, this.factor()) // implicit multiplication: 2x, 3(x+1)
      } else break
    }
    return v
  }
  factor(): Lin {
    const c = this.peek()
    if (c === '-') {
      this.i++
      const f = this.factor()
      return { a: -f.a, b: -f.b }
    }
    if (c === '+') {
      this.i++
      return this.factor()
    }
    if (c === '(') {
      this.i++
      const v = this.expr()
      if (this.peek() !== ')') throw new Error('paren')
      this.i++
      return v
    }
    if (c === 'x') {
      this.i++
      return { a: 1, b: 0 }
    }
    const m = /^\d+(\.\d+)?/.exec(this.s.slice(this.i))
    if (!m) throw new Error('token')
    this.i += m[0].length
    return { a: 0, b: parseFloat(m[0]) }
  }
}

function mul(p: Lin, q: Lin): Lin {
  if (Math.abs(p.a) > EPS && Math.abs(q.a) > EPS) throw new Error('nonlinear')
  return { a: p.a * q.b + q.a * p.b, b: p.b * q.b }
}
function div(p: Lin, q: Lin): Lin {
  if (Math.abs(q.a) > EPS || Math.abs(q.b) < EPS) throw new Error('div')
  return { a: p.a / q.b, b: p.b / q.b }
}

export function parseSide(src: string): Lin | null {
  try {
    const p = new Parser(normalize(src))
    if (!p.s.length) return null
    const v = p.expr()
    if (p.i !== p.s.length) return null
    return v
  } catch {
    return null
  }
}

export type Eq = { l: Lin; r: Lin; ls: string; rs: string }

export function parseEq(src: string): Eq | null {
  const parts = normalize(src).split('=')
  if (parts.length !== 2) return null
  const l = parseSide(parts[0])
  const r = parseSide(parts[1])
  if (!l || !r) return null
  return { l, r, ls: parts[0], rs: parts[1] }
}

export function solve(eq: Eq): number | null {
  const a = eq.l.a - eq.r.a
  const b = eq.r.b - eq.l.b
  if (Math.abs(a) < EPS) return null
  return b / a
}

export type StepResult =
  | { status: 'invalid'; why: string }
  | { status: 'ok'; solved: boolean; shape: Shape }
  | { status: 'wrong'; shape: Shape }

export type Shape = 'two-step' | 'one-step' | 'unsimplified' | 'answer' | 'other'

function shapeOf(eq: Eq): Shape {
  const xl = Math.abs(eq.l.a) > EPS
  const xr = Math.abs(eq.r.a) > EPS
  if (xl && xr) return 'other'
  const xs = xl ? eq.l : eq.r
  const raw = xl ? eq.rs : eq.ls
  const plainNumber = /^-?\d+(\.\d+)?$/.test(raw)
  if (Math.abs(xs.b) > EPS) return 'two-step'
  if (Math.abs(xs.a - 1) > EPS) return plainNumber ? 'one-step' : 'unsimplified'
  return plainNumber ? 'answer' : 'unsimplified'
}

export function checkStep(problem: string, step: string): StepResult {
  const p = parseEq(problem)
  const s = parseEq(step)
  if (!step.trim()) return { status: 'invalid', why: 'Write a step first.' }
  if (!step.includes('=')) return { status: 'invalid', why: 'A step needs an equals sign, like 2x = 8.' }
  if (!p || !s) return { status: 'invalid', why: 'I could not read that step. Use numbers, x, and + − × ÷.' }
  const want = solve(p)
  const got = solve(s)
  const shape = shapeOf(s)
  if (want === null) return { status: 'invalid', why: 'This problem has no single answer.' }
  if (got === null || Math.abs(got - want) > 1e-6) return { status: 'wrong', shape }
  return { status: 'ok', solved: shape === 'answer', shape }
}

export function pretty(s: string) {
  return s
    .replace(/\s+/g, '')
    .replace(/-/g, '−')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/([=+−×÷])/g, ' $1 ')
    .replace(/^ − /, '−')
    .replace(/= {2}− /g, '= −')
    .trim()
}

const n = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100))

/** A guiding question written from the student's own last on-track step. */
export function guidingQuestion(problem: string, lastOk: string | null, simpler: boolean): string {
  const src = lastOk ?? problem
  const eq = parseEq(src)
  const shown = pretty(src)
  if (!eq) return 'What is the first thing you could do to both sides?'
  const shape = shapeOf(eq)
  if (shape === 'two-step')
    return simpler
      ? `You have ${shown}. What can you take away from both sides so only the x part is left?`
      : `What could you do to both sides of ${shown} to get the x term alone?`
  if (shape === 'one-step')
    return simpler
      ? `You have ${shown}. What can you do to both sides to get x by itself?`
      : `What could you do to both sides of ${shown} to get x alone?`
  if (shape === 'unsimplified')
    return simpler ? `Look at ${shown}. What number does the right side make?` : `What does the right side of ${shown} work out to?`
  if (shape === 'answer') return `Put your answer back into ${pretty(problem)}. Do both sides match?`
  return `Which terms in ${shown} have an x? How could you collect them on one side?`
}

/** A nudge that points at a step without giving the fix. */
export function nudge(problem: string, steps: { text: string; status: string }[]): string {
  const wrongIdx = steps.findIndex((s) => s.status === 'wrong')
  if (wrongIdx >= 0) {
    const prev = wrongIdx === 0 ? pretty(problem) : pretty(steps[wrongIdx - 1].text)
    return `Step ${wrongIdx + 1} is where it changes. Compare it with ${prev}. Did the same thing happen to both sides?`
  }
  if (!steps.length) return `Start by copying the equation, then look at what is sitting next to the x term.`
  return `Your steps so far are on track. Look at your last line and ask what is still attached to x.`
}

export type Worked = { problem: string; steps: { math: string; why: string }[]; answer: number }

/** Solve a·x + b = c the way a textbook would, one move per line. */
export function workedSolution(problem: string): Worked | null {
  const eq = parseEq(problem)
  if (!eq) return null
  const a = eq.l.a - eq.r.a
  const b = eq.l.b
  const c = eq.r.b
  const x = solve(eq)
  if (x === null) return null
  const steps: Worked['steps'] = []
  if (Math.abs(b) > EPS) {
    const op = b > 0 ? '−' : '+'
    steps.push({ math: `${n(a)}x = ${n(c)} ${op} ${n(Math.abs(b))}`, why: `${b > 0 ? 'Subtract' : 'Add'} ${n(Math.abs(b))} ${b > 0 ? 'from' : 'to'} both sides.` })
    steps.push({ math: `${n(a)}x = ${n(c - b)}`, why: 'Simplify.' })
  }
  if (Math.abs(a - 1) > EPS) steps.push({ math: `x = ${n(c - b)} ÷ ${n(a)}`, why: `Divide both sides by ${n(a)}.` })
  const sign = b >= 0 ? '+' : '−'
  steps.push({ math: `x = ${n(x)}`, why: `Check: ${n(a)} × ${n(x)} ${sign} ${n(Math.abs(b))} = ${n(c)}.` })
  return { problem, steps, answer: x }
}

/** Turn spoken words into an equation: "x equals eight minus two" → "x = 8 - 2". */
export function speechToMath(said: string): string {
  const words: Record<string, string> = {
    zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
    eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18',
    nineteen: '19', twenty: '20', thirty: '30', forty: '40', fifty: '50',
    equals: '=', equal: '=', is: '=', plus: '+', minus: '-', times: '*', over: '/', ex: 'x', to: '2', too: '2', for: '4',
  }
  let out = said
    .toLowerCase()
    .replace(/divided by/g, '/')
    .replace(/multiplied by/g, '*')
    .replace(/[.,?!]/g, '')
    .split(/\s+/)
    .map((w) => words[w] ?? w)
    .join(' ')
  out = out.replace(/(\d0) (\d)\b/g, (_, t, u) => String(Number(t) + Number(u))) // "twenty five" → 25
  return out.replace(/\s+/g, ' ').trim()
}
