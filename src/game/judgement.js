export const NOTE_TYPE = {
  NORMAL: 'normal',
  HOLD: 'hold'
}

export const JUDGEMENT = {
  PERFECT: 'PERFECT',
  GOOD: 'GOOD',
  MISS: 'MISS'
}

export const JUDGEMENT_WINDOW = {
  PERFECT: 70,
  GOOD: 140,
  MISS: 200
}

export const HOLD_WINDOW = {
  START: 500,
  END: 150
}

export const SCORE = {
  PERFECT: 100,
  GOOD: 50,
  MISS: 0,
  HOLD_TICK: 20
}

export function judge(noteTime, hitTime) {
  const diff = Math.abs(hitTime - noteTime)
  
  if (diff <= JUDGEMENT_WINDOW.PERFECT) {
    return { judgement: JUDGEMENT.PERFECT, score: SCORE.PERFECT, diff }
  } else if (diff <= JUDGEMENT_WINDOW.GOOD) {
    return { judgement: JUDGEMENT.GOOD, score: SCORE.GOOD, diff }
  } else if (diff <= JUDGEMENT_WINDOW.MISS) {
    return { judgement: JUDGEMENT.MISS, score: SCORE.MISS, diff }
  }
  
  return null
}

export function calculateAccuracy(perfect, good, miss) {
  const total = perfect + good + miss
  if (total === 0) return 100
  
  const weightedScore = perfect * SCORE.PERFECT + good * SCORE.GOOD
  const maxScore = total * SCORE.PERFECT
  
  return Math.round((weightedScore / maxScore) * 100 * 100) / 100
}

export function getJudgementColor(judgement) {
  switch (judgement) {
    case JUDGEMENT.PERFECT:
      return '#fbbf24'
    case JUDGEMENT.GOOD:
      return '#22c55e'
    case JUDGEMENT.MISS:
      return '#ef4444'
    default:
      return '#ffffff'
  }
}

export function getTrackColor(track) {
  const colors = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7']
  return colors[track] || '#ffffff'
}

export function getHoldColor() {
  return '#a855f7'
}

export function getTrackKey(track) {
  const keys = ['D', 'F', 'J', 'K']
  return keys[track] || ''
}

export function getKeyTrack(key) {
  const keyMap = {
    'd': 0,
    'D': 0,
    'f': 1,
    'F': 1,
    'j': 2,
    'J': 2,
    'k': 3,
    'K': 3
  }
  return keyMap[key]
}