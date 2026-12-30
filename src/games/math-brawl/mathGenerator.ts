export type GradeMode = '3' | '4' | 'mix'
export type TopicFilter = 'all' | 'muldiv' | 'addsub' | 'word'

export interface MathProblem {
  prompt: string
  answer: string
  choices: string[]
  kind: 'integer' | 'fraction'
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(items: T[]): T {
  return items[randInt(0, items.length - 1)]
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function normalizeAnswer(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '')
  if (trimmed.includes('/')) {
    const [nRaw, dRaw] = trimmed.split('/')
    const n = Number(nRaw)
    const d = Number(dRaw)
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return trimmed
    const sign = n * d < 0 ? -1 : 1
    const nn = Math.abs(n)
    const dd = Math.abs(d)
    const g = gcd(nn, dd)
    return `${(sign * nn) / g}/${dd / g}`
  }
  const num = Number(trimmed)
  return Number.isFinite(num) ? String(num) : trimmed
}

export function answersMatch(given: string, expected: string): boolean {
  return normalizeAnswer(given) === normalizeAnswer(expected)
}

function integerChoices(correct: number, extras: number[]): string[] {
  const set = new Set<number>([correct])
  for (const extra of extras) {
    if (Number.isInteger(extra) && extra >= 0 && extra !== correct) set.add(extra)
    if (set.size >= 4) break
  }
  let bump = 1
  while (set.size < 4) {
    if (correct + bump >= 0) set.add(correct + bump)
    if (set.size < 4 && correct - bump >= 0) set.add(correct - bump)
    bump += 1
  }
  return shuffle([...set].slice(0, 4).map(String))
}

function fractionChoices(correct: string, extras: string[]): string[] {
  const set = new Set<string>([correct])
  for (const extra of extras) {
    if (extra && extra !== correct) set.add(extra)
    if (set.size >= 4) break
  }
  const fallbacks = ['1/2', '1/3', '2/3', '1/4', '3/4', '2/5', '3/5', '4/5', '1/5']
  for (const extra of fallbacks) {
    if (set.size >= 4) break
    if (extra !== correct) set.add(extra)
  }
  return shuffle([...set].slice(0, 4))
}

function nearby(correct: number): number[] {
  return shuffle([
    correct + 1,
    correct - 1,
    correct + 2,
    correct - 2,
    correct + 10,
    correct - 10,
    correct + 5,
    Math.max(0, correct * 2),
    Math.max(0, Math.floor(correct / 2)),
    correct + 9,
    Math.abs(correct - 11),
  ])
}

function mulProblem(maxFactor: number): MathProblem {
  const a = randInt(2, maxFactor)
  const b = randInt(2, maxFactor)
  const answer = a * b
  return {
    prompt: `${a} × ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, [a * (b + 1), a * Math.max(1, b - 1), (a + 1) * b, a + b, answer + a, answer - b]),
    kind: 'integer',
  }
}

function divProblem(maxFactor: number): MathProblem {
  const b = randInt(2, maxFactor)
  const answer = randInt(2, maxFactor)
  const a = b * answer
  return {
    prompt: `${a} ÷ ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, [answer + 1, answer - 1, b, a - b, answer + 2, Math.max(1, answer + b)]),
    kind: 'integer',
  }
}

function addProblem(digits: 2 | 3 | 4): MathProblem {
  const max = digits === 2 ? 99 : digits === 3 ? 999 : 4999
  const min = digits === 2 ? 12 : digits === 3 ? 110 : 1200
  const a = randInt(min, max)
  const b = randInt(min, Math.min(max, digits === 4 ? 2999 : max))
  const answer = a + b
  return {
    prompt: `${a} + ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, nearby(answer).concat([a + b + 9, a + b - 11, Number(`${a}`.slice(0, -1) + `${b}`.slice(-1))])),
    kind: 'integer',
  }
}

function subProblem(digits: 2 | 3 | 4): MathProblem {
  const max = digits === 2 ? 99 : digits === 3 ? 999 : 4999
  const min = digits === 2 ? 20 : digits === 3 ? 150 : 1500
  const a = randInt(min, max)
  const b = randInt(Math.floor(min / 2), a - 1)
  const answer = a - b
  return {
    prompt: `${a} − ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, nearby(answer).concat([a - b + 10, Math.abs(a - b - 9), b])),
    kind: 'integer',
  }
}

function missingMul(maxFactor: number): MathProblem {
  const a = randInt(2, maxFactor)
  const missing = randInt(2, maxFactor)
  const product = a * missing
  const leftBlank = Math.random() < 0.5
  return {
    prompt: leftBlank ? `? × ${a} = ${product}` : `${a} × ? = ${product}`,
    answer: String(missing),
    choices: integerChoices(missing, [missing + 1, missing - 1, a, product - a, missing + 2, Math.max(1, a + 1)]),
    kind: 'integer',
  }
}

function missingAdd(): MathProblem {
  const a = randInt(12, 80)
  const missing = randInt(8, 60)
  const sum = a + missing
  return {
    prompt: pick([`${a} + ? = ${sum}`, `? + ${a} = ${sum}`, `${sum} − ? = ${a}`]),
    answer: String(missing),
    choices: integerChoices(missing, nearby(missing)),
    kind: 'integer',
  }
}

function twoByOne(): MathProblem {
  const a = randInt(12, 48)
  const b = randInt(3, 9)
  const answer = a * b
  return {
    prompt: `${a} × ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, [a * (b + 1), a * (b - 1), (a + 1) * b, a + b, answer + 10, answer - a]),
    kind: 'integer',
  }
}

function twoDigitDiv(): MathProblem {
  const b = randInt(2, 9)
  const answer = randInt(11, 24)
  const a = b * answer
  return {
    prompt: `${a} ÷ ${b} = ?`,
    answer: String(answer),
    choices: integerChoices(answer, [answer + 1, answer - 1, b, answer + 2, Math.floor(a / (b + 1)), answer + b]),
    kind: 'integer',
  }
}

function fractionAdd(): MathProblem {
  const den = pick([3, 4, 5, 6, 8])
  const a = randInt(1, den - 2)
  const b = randInt(1, den - a)
  const sum = a + b
  const answer = `${sum}/${den}`
  return {
    prompt: `${a}/${den} + ${b}/${den} = ?`,
    answer,
    choices: fractionChoices(answer, [`${a}/${den}`, `${b}/${den}`, `${sum + 1}/${den}`, `${Math.max(1, sum - 1)}/${den}`, `${sum}/${den + 1}`]),
    kind: 'fraction',
  }
}

function areaOrPerimeter(): MathProblem {
  const w = randInt(3, 12)
  const h = randInt(3, 12)
  const area = Math.random() < 0.5
  const answer = area ? w * h : 2 * (w + h)
  return {
    prompt: area
      ? `A rectangle is ${w} cm by ${h} cm. What is the area in square cm?`
      : `A rectangle is ${w} cm by ${h} cm. What is the perimeter in cm?`,
    answer: String(answer),
    choices: integerChoices(answer, [w * h, 2 * (w + h), w + h, answer + 2, answer - 2, w * h + w]),
    kind: 'integer',
  }
}

function wordProblem(grade: 3 | 4): MathProblem {
  const kind = pick(['mul', 'div', 'add', 'sub'] as const)
  if (kind === 'mul') {
    const a = randInt(3, grade === 3 ? 10 : 12)
    const b = randInt(3, grade === 3 ? 9 : 12)
    const answer = a * b
    return {
      prompt: `${pick(['Maya', 'Sam', 'Leo', 'Ava'])} has ${a} bags with ${b} marbles in each bag. How many marbles in all?`,
      answer: String(answer),
      choices: integerChoices(answer, [a + b, a * (b + 1), answer + a, answer - b]),
      kind: 'integer',
    }
  }
  if (kind === 'div') {
    const b = randInt(3, grade === 3 ? 8 : 9)
    const answer = randInt(3, grade === 3 ? 10 : 12)
    const total = b * answer
    return {
      prompt: `${total} stickers are shared equally among ${b} friends. How many stickers does each friend get?`,
      answer: String(answer),
      choices: integerChoices(answer, [b, answer + 1, total - b, answer + 2]),
      kind: 'integer',
    }
  }
  if (kind === 'add') {
    const a = grade === 3 ? randInt(24, 180) : randInt(120, 860)
    const b = grade === 3 ? randInt(18, 160) : randInt(90, 740)
    const answer = a + b
    return {
      prompt: `${pick(['Ava', 'Noah', 'Mia'])} read ${a} pages on Monday and ${b} pages on Tuesday. How many pages in all?`,
      answer: String(answer),
      choices: integerChoices(answer, nearby(answer)),
      kind: 'integer',
    }
  }
  const a = grade === 3 ? randInt(80, 240) : randInt(250, 980)
  const b = randInt(18, a - 20)
  const answer = a - b
  return {
    prompt: `${pick(['Leo', 'Zoe', 'Ben'])} had ${a} coins and spent ${b}. How many coins are left?`,
    answer: String(answer),
    choices: integerChoices(answer, nearby(answer).concat([a + b])),
    kind: 'integer',
  }
}

function grade3(topic: TopicFilter): MathProblem {
  const pool: TopicFilter[] = topic === 'all' ? ['muldiv', 'addsub', 'word'] : [topic]
  const chosen = pick(pool)
  if (chosen === 'muldiv') return Math.random() < 0.5 ? mulProblem(10) : divProblem(10)
  if (chosen === 'addsub') return Math.random() < 0.5 ? addProblem(pick([2, 3])) : subProblem(pick([2, 3]))
  return Math.random() < 0.45 ? pick([missingMul(10), missingAdd()]) : wordProblem(3)
}

function grade4(topic: TopicFilter): MathProblem {
  const pool: TopicFilter[] = topic === 'all' ? ['muldiv', 'addsub', 'word'] : [topic]
  const chosen = pick(pool)
  if (chosen === 'muldiv') {
    const roll = Math.random()
    if (roll < 0.34) return mulProblem(12)
    if (roll < 0.67) return twoByOne()
    return twoDigitDiv()
  }
  if (chosen === 'addsub') {
    const roll = Math.random()
    if (roll < 0.4) return addProblem(pick([3, 4]))
    if (roll < 0.75) return subProblem(pick([3, 4]))
    return fractionAdd()
  }
  const roll = Math.random()
  if (roll < 0.34) return missingMul(12)
  if (roll < 0.67) return areaOrPerimeter()
  return wordProblem(4)
}

export function generateProblem(grade: GradeMode, topic: TopicFilter, avoidPrompt?: string): MathProblem {
  const resolved: 3 | 4 = grade === 'mix' ? (Math.random() < 0.5 ? 3 : 4) : grade === '3' ? 3 : 4
  let problem = resolved === 3 ? grade3(topic) : grade4(topic)
  let guard = 0
  while (avoidPrompt && problem.prompt === avoidPrompt && guard < 8) {
    problem = resolved === 3 ? grade3(topic) : grade4(topic)
    guard += 1
  }
  const unique = Array.from(new Set(problem.choices))
  if (!unique.includes(problem.answer) || unique.length < 4) {
    problem.choices =
      problem.kind === 'fraction'
        ? fractionChoices(problem.answer, unique)
        : integerChoices(Number(problem.answer), unique.map(Number))
  } else {
    problem.choices = shuffle(unique).slice(0, 4)
  }
  return problem
}
