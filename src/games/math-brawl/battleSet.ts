import { dayBand } from '../../learn/mastery'
import {
  drawBattleProblem,
  generateBattleSet,
  type GradeMode,
  type MathProblem,
  type TopicFilter,
} from './mathGenerator'

export interface BattleDrill {
  set: MathProblem[]
  index: number
  missed: MathProblem[]
}

export function emptyDrill(): BattleDrill {
  return { set: [], index: 0, missed: [] }
}

export function openBattleDrill(
  grade: GradeMode,
  topic: TopicFilter,
  mathDays: number,
  carryOver: MathProblem[] = [],
  snappy = false,
): BattleDrill {
  const set = generateBattleSet(grade, topic, 5, carryOver, dayBand(mathDays), snappy)
  return { set, index: 0, missed: [] }
}

export function nextDrillProblem(drill: BattleDrill): { drill: BattleDrill; problem: MathProblem } {
  const drawn = drawBattleProblem(drill.set, drill.index)
  return { drill: { ...drill, index: drawn.index }, problem: drawn.problem }
}

export function noteDrillMiss(drill: BattleDrill, problem: MathProblem): BattleDrill {
  if (drill.missed.some((fact) => fact.prompt === problem.prompt)) return drill
  return { ...drill, missed: [...drill.missed, problem] }
}

export function publishBattleDebug(drill: BattleDrill, problem?: MathProblem) {
  const prompts = drill.set.map((item) => item.prompt)
  ;(window as Window & { __lbBattle?: { prompts: string[]; index: number; current?: string; missed: string[] } }).__lbBattle = {
    prompts,
    index: drill.index,
    current: problem?.prompt,
    missed: drill.missed.map((item) => item.prompt),
  }
}
