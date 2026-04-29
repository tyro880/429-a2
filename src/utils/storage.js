const LEADERBOARD_KEY = 'rhythm_game_leaderboard'

export function getLeaderboard(songId = null) {
  let leaderboard = []
  
  try {
    const stored = localStorage.getItem(LEADERBOARD_KEY)
    if (stored) {
      leaderboard = JSON.parse(stored)
    }
  } catch (error) {
    console.error('Failed to parse leaderboard:', error)
    leaderboard = []
  }
  
  if (songId) {
    leaderboard = leaderboard.filter(entry => entry.songId === songId)
  }
  
  return leaderboard.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score
    }
    return b.maxCombo - a.maxCombo
  })
}

export function getTop10(songId = null) {
  const leaderboard = getLeaderboard(songId)
  return leaderboard.slice(0, 10)
}

export function saveScore(songId, songName, playerName, score, maxCombo) {
  const leaderboard = getLeaderboard()
  
  const entry = {
    id: Date.now().toString(),
    songId,
    songName,
    playerName: playerName || 'Anonymous',
    score,
    maxCombo,
    playedAt: new Date().toISOString()
  }
  
  leaderboard.push(entry)
  
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard))
  } catch (error) {
    console.error('Failed to save leaderboard:', error)
  }
  
  return entry
}

export function clearLeaderboard() {
  try {
    localStorage.removeItem(LEADERBOARD_KEY)
  } catch (error) {
    console.error('Failed to clear leaderboard:', error)
  }
}

export function formatScore(score) {
  return score.toLocaleString()
}

export function getRank(songId, score) {
  const leaderboard = getLeaderboard(songId)
  const rankedScores = leaderboard
    .map(e => e.score)
    .sort((a, b) => b - a)
    .filter((s, i, arr) => arr.indexOf(s) === i)
  
  const rank = rankedScores.findIndex(s => score > s)
  return rank === -1 ? rankedScores.length + 1 : rank + 1
}