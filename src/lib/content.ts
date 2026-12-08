export type SubjectId = 'algebra' | 'chemistry' | 'social'

export const SUBJECTS: Record<SubjectId, { name: string; glyph: string; unit: string; total: number; noun: string }> = {
  algebra: { name: 'Algebra', glyph: 'x²', unit: 'Equations', total: 12, noun: 'Problem' },
  chemistry: { name: 'Chemistry', glyph: 'H₂O', unit: 'Balancing equations', total: 6, noun: 'Problem' },
  social: { name: 'Social Studies', glyph: 'Aa', unit: 'Building an argument', total: 4, noun: 'Prompt' },
}

/** Algebra HW 4, the assignment the teacher uploads in Materials. */
export const ALGEBRA: string[] = [
  '2x + 6 = 14',
  '3x - 4 = 11',
  '5x + 3 = 28',
  '4x + 7 = 31',
  '6x - 5 = 19',
  '2x + 9 = 25',
  '7x - 6 = 22',
  '3x + 8 = 29',
  '9x - 7 = 20',
  '4x + 15 = 43',
  '8x - 9 = 31',
  '5x + 12 = 47',
]

/** A similar problem with different numbers, used for worked examples and twin problems. */
export function twinOf(idx: number): string {
  const twins = ['3x + 5 = 20', '4x - 3 = 13', '2x + 7 = 19', '5x + 4 = 29', '3x - 8 = 10', '6x + 5 = 23', '4x - 9 = 15', '2x + 11 = 27', '5x - 6 = 19', '3x + 14 = 35', '6x - 7 = 29', '4x + 9 = 37']
  return twins[idx % twins.length]
}
export function exampleOf(idx: number): string {
  const ex = ['5x + 3 = 28', '2x - 5 = 9', '4x + 6 = 26', '3x + 2 = 17', '2x - 7 = 11', '5x + 8 = 33', '3x - 5 = 16', '6x + 4 = 28', '2x - 9 = 5', '7x + 10 = 45', '3x - 4 = 20', '6x + 7 = 43']
  return ex[idx % ex.length]
}

// ---------- Chemistry ----------
export type Species = { formula: string; atoms: Record<string, number> }
export type Reaction = { left: Species[]; right: Species[]; answer: number[] }

const sp = (formula: string, atoms: Record<string, number>): Species => ({ formula, atoms })

export const CHEMISTRY: Reaction[] = [
  { left: [sp('H₂', { H: 2 }), sp('O₂', { O: 2 })], right: [sp('H₂O', { H: 2, O: 1 })], answer: [2, 1, 2] },
  { left: [sp('N₂', { N: 2 }), sp('H₂', { H: 2 })], right: [sp('NH₃', { N: 1, H: 3 })], answer: [1, 3, 2] },
  { left: [sp('Na', { Na: 1 }), sp('Cl₂', { Cl: 2 })], right: [sp('NaCl', { Na: 1, Cl: 1 })], answer: [2, 1, 2] },
  { left: [sp('Mg', { Mg: 1 }), sp('O₂', { O: 2 })], right: [sp('MgO', { Mg: 1, O: 1 })], answer: [2, 1, 2] },
  { left: [sp('CH₄', { C: 1, H: 4 }), sp('O₂', { O: 2 })], right: [sp('CO₂', { C: 1, O: 2 }), sp('H₂O', { H: 2, O: 1 })], answer: [1, 2, 1, 2] },
  { left: [sp('Fe', { Fe: 1 }), sp('O₂', { O: 2 })], right: [sp('Fe₂O₃', { Fe: 2, O: 3 })], answer: [4, 3, 2] },
]

export function tally(rx: Reaction, coeffs: number[]) {
  const left: Record<string, number> = {}
  const right: Record<string, number> = {}
  rx.left.forEach((s, i) => Object.entries(s.atoms).forEach(([el, k]) => (left[el] = (left[el] ?? 0) + k * coeffs[i])))
  rx.right.forEach((s, i) => Object.entries(s.atoms).forEach(([el, k]) => (right[el] = (right[el] ?? 0) + k * coeffs[rx.left.length + i])))
  const elements = Object.keys({ ...left, ...right })
  const off = elements.filter((el) => (left[el] ?? 0) !== (right[el] ?? 0))
  const g = coeffs.reduce((a, b) => gcd(a, b))
  return { left, right, elements, off, balanced: off.length === 0, lowest: g === 1 }
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

export function reactionText(rx: Reaction, coeffs?: number[]) {
  const side = (list: Species[], o: number) => list.map((s, i) => `${coeffs && coeffs[o + i] > 1 ? coeffs[o + i] : ''}${s.formula}`).join(' + ')
  return `${side(rx.left, 0)} → ${side(rx.right, rx.left.length)}`
}

// ---------- Social Studies ----------
export const SOCIAL = {
  prompt: 'Was the Industrial Revolution good for workers?',
  starter: ['Factories created many new jobs in cities.', 'So the Industrial Revolution was good for everyone.', 'Everyone knows factories paid well.'],
  documents: [
    { id: 1, title: 'Document 1', text: 'A city census table showing the number of factory jobs growing each decade.' },
    { id: 2, title: 'Document 2', text: 'A mill owner’s report saying factory wages were higher than most families earned on farms.' },
    { id: 3, title: 'Document 3', text: 'A reformer’s account of twelve-hour shifts and injuries from unguarded machines.' },
  ],
}

export type SentenceFlag = { level: 'red' | 'amber'; note: string; why: string; question: string; simpler: string }

/** Reads one sentence of an argument and flags weak reasoning. Rule-based, so it responds to real edits. */
export function checkSentence(s: string): SentenceFlag | null {
  const t = s.toLowerCase()
  if (!t.trim()) return null
  const hasEvidence = /(document|doc\.? ?\d|according to|census|report|account|source|because|shows|\d{2,})/.test(t)
  if (/(everyone knows|obviously|of course|it is clear that|clearly)/.test(t) && !/(document|according to)/.test(t))
    return {
      level: 'amber',
      note: 'How do you know?',
      why: 'This sentence says something is well known but does not point to a source.',
      question: 'What evidence could show this? Which document could you point to?',
      simpler: 'Where did you learn this? Name the document.',
    }
  if (/\b(everyone|everybody|all workers|always|never|no one|nobody)\b/.test(t))
    return {
      level: 'red',
      note: 'Check this claim.',
      why: 'Words like “everyone” or “always” make a claim very hard to prove.',
      question: 'Was it true for every worker? Who might disagree, and what would they point to?',
      simpler: 'Is this true for all workers, or only some?',
    }
  if (/\b(good|bad|great|terrible|better|worse|paid well)\b/.test(t) && !hasEvidence)
    return {
      level: 'amber',
      note: 'Add evidence.',
      why: 'This is a judgment without evidence behind it yet.',
      question: 'What evidence could support this? Where could you find it?',
      simpler: 'What fact backs this up?',
    }
  return null
}

// ---------- Hint content that is not generated ----------
export const CONCEPT: Record<SubjectId, { title: string; body: string; left: string; right: string; mid: string; caption: string; source: string; tip: string; simpler: string }> = {
  algebra: {
    title: 'Do the same thing to both sides',
    body: 'An equation is like a balanced scale. Whatever you do to one side, do to the other so it stays balanced.',
    simpler: 'Think of a seesaw that is level. If you take 3 off one end, take 3 off the other end too.',
    left: 'Left side',
    mid: '=',
    right: 'Right side',
    caption: 'Same move on both sides',
    source: 'Algebra 1 textbook, Section 2.1 (sample)',
    tip: 'Say each step out loud: “I do the same thing to both sides.”',
  },
  chemistry: {
    title: 'Atoms in = atoms out',
    body: 'In a reaction, atoms are rearranged, never created or destroyed. Each element needs the same count on both sides.',
    simpler: 'Count each kind of atom before the arrow and after it. The two counts have to match.',
    left: 'Atoms on the left',
    mid: '=',
    right: 'Atoms on the right',
    caption: 'Same count of each element',
    source: 'Chemistry textbook, Chapter 7 (sample)',
    tip: 'Make a tally table: one row per element, one column per side.',
  },
  social: {
    title: 'Claim, evidence, reasoning',
    body: 'A strong claim is backed by evidence, and you explain how the evidence supports it.',
    simpler: 'Say what you think. Show a fact. Then say why that fact proves it.',
    left: 'Claim',
    mid: '+',
    right: 'Evidence + Reasoning',
    caption: 'Every claim needs evidence',
    source: 'Social Studies textbook, Skills Handbook (sample)',
    tip: 'After each claim, ask yourself: “How do I know?”',
  },
}

export const SOCIAL_EXAMPLE = {
  problem: 'Did the printing press change society?',
  steps: [
    { math: 'Claim', why: 'The printing press spread ideas faster.' },
    { math: 'Evidence', why: 'Books became cheaper, so more people could read them.' },
    { math: 'Reasoning', why: 'Cheaper books meant more readers, so ideas reached more people.' },
    { math: 'Check', why: 'Could someone find your evidence? Name your source.' },
  ],
}
export const SOCIAL_ANSWER = {
  problem: SOCIAL.prompt,
  steps: [
    { math: 'Claim', why: 'The Industrial Revolution was good for some workers, but not all.' },
    { math: 'Evidence', why: 'Many factories paid wages, but hours were long and pay was often low (sample).' },
    { math: 'Reasoning', why: 'Jobs helped some families, but harsh conditions show the gains were uneven.' },
    { math: 'Your turn', why: 'Rewrite this in your own words and add your own source.' },
  ],
}

export function chemWorked(rx: Reaction) {
  const a = rx.answer
  const t0 = tally(rx, a.map(() => 1))
  const steps = [
    { math: 'Count atoms', why: t0.elements.map((el) => `${el}: ${t0.left[el] ?? 0} left, ${t0.right[el] ?? 0} right.`).join(' ') },
    ...rx.left.concat(rx.right).map((s, i) => (a[i] > 1 ? { math: `Put a ${a[i]} in front of ${s.formula}`, why: `That gives ${Object.entries(s.atoms).map(([el, k]) => `${k * a[i]} ${el}`).join(' and ')}.` } : null)).filter(Boolean) as { math: string; why: string }[],
  ]
  const t1 = tally(rx, a)
  steps.push({ math: reactionText(rx, a), why: `Check: ${t1.elements.map((el) => `${el} is ${t1.left[el]} = ${t1.right[el]}`).join(' and ')}.` })
  return { problem: `Balance: ${reactionText(rx)}`, steps }
}

export const GLOSSARY: Record<string, { kind: string; def: string }> = {
  thesis: { kind: 'noun', def: 'Your main claim in one sentence. Everything else in your essay should support it.' },
  element: { kind: 'noun', def: 'A basic kind of atom, like hydrogen or oxygen. Each one has its own symbol.' },
  equation: { kind: 'noun', def: 'A statement that two things are equal, with an = sign between them.' },
  'both sides': { kind: 'phrase', def: 'The left and the right of the = sign.' },
  evidence: { kind: 'noun', def: 'A fact, quote, or number from a source that backs up what you say.' },
  claim: { kind: 'noun', def: 'What you are arguing is true.' },
  reasoning: { kind: 'noun', def: 'Your explanation of why the evidence supports the claim.' },
  coefficient: { kind: 'noun', def: 'The number in front of a formula or a variable. In 2H₂O, the coefficient is 2.' },
  atoms: { kind: 'noun', def: 'The tiny building blocks that everything is made of.' },
  sourcing: { kind: 'noun', def: 'Asking who made a document, when, and why, before you trust it.' },
  counterargument: { kind: 'noun', def: 'A reasonable point someone could make against your claim.' },
}

export const COSTS = { concept: 1, example: 3, answer: 25, outline: 10, paragraph: 25, essay: 150 }
export const EARN = { step: 1, fix: 2, twin: 3 }

export const DISTRICTS = [
  { name: 'Cedar Valley School District', state: 'Alabama', schools: 14 },
  { name: 'Cedar Ridge Public Schools', state: 'Oregon', schools: 9 },
  { name: 'Cedar Grove Unified School District', state: 'Massachusetts', schools: 21 },
  { name: 'Cedar Hills Schools', state: 'Alabama', schools: 6 },
  { name: 'Maple Fork City Schools', state: 'Alabama', schools: 11 },
  { name: 'Riverbend Public Schools', state: 'Massachusetts', schools: 17 },
  { name: 'Pine Hollow School District', state: 'Oregon', schools: 8 },
  { name: 'Lakeview Unified School District', state: 'Oregon', schools: 12 },
  { name: 'Northside Area Schools', state: 'Massachusetts', schools: 7 },
]

export const HELP_LEVELS = ['Hints only', 'Hints + step checks', 'Worked example of a similar problem', 'Answer for coins']
