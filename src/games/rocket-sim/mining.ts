export interface MineProblem {
  prompt: string
  answer: string
  choices: string[]
}

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function shuffle(items: string[]) {
  return [...items].sort(() => Math.random() - 0.5)
}

export function makeMineProblem(tier = 1): MineProblem {
  if (tier <= 1) {
    const a = rand(2, 12)
    const b = rand(1, 9)
    const answer = String(a + b)
    return { prompt: `${a} + ${b} = ?`, answer, choices: shuffle([answer, String(a + b + 1), String(Math.max(0, a + b - 1)), String(a)]) }
  }
  if (tier === 2) {
    const a = rand(12, 40)
    const b = rand(5, 18)
    const answer = String(a - b)
    return { prompt: `${a} − ${b} = ?`, answer, choices: shuffle([answer, String(a - b + 2), String(a), String(b)]) }
  }
  const kind = rand(0, 3)
  if (kind === 0) {
    const a = rand(3, 12)
    const b = rand(3, 12)
    const answer = String(a * b)
    return { prompt: `${a} × ${b} = ?`, answer, choices: shuffle([answer, String(a * b + a), String(a + b), String(Math.max(1, a * b - b))]) }
  }
  if (kind === 1) {
    const b = rand(2, 9)
    const q = rand(3, 12)
    const a = b * q
    const answer = String(q)
    return { prompt: `${a} ÷ ${b} = ?`, answer, choices: shuffle([answer, String(q + 1), String(b), String(Math.max(1, q - 1))]) }
  }
  if (kind === 2) {
    const a = rand(24, 180)
    const b = rand(13, 90)
    const answer = String(a + b)
    return { prompt: `${a} + ${b} = ?`, answer, choices: shuffle([answer, String(a + b + 10), String(a + b - 1), String(a + b + 2)]) }
  }
  const a = rand(80, 240)
  const b = rand(12, 60)
  const answer = String(a - b)
  return { prompt: `${a} − ${b} = ?`, answer, choices: shuffle([answer, String(a - b + 10), String(a + b), String(Math.abs(a - b - 2))]) }
}
