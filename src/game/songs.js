export const songs = [
  {
    id: 'neon-dreams',
    name: 'Neon Dreams',
    artist: 'CyberBeats',
    bpm: 140,
    duration: 60000,
    difficulty: 'Normal',
    color: '#8b5cf6',
    notes: generateNotes(140, 60000)
  },
  {
    id: 'digital-fury',
    name: 'Digital Fury',
    artist: 'TechnoStorm',
    bpm: 170,
    duration: 60000,
    difficulty: 'Hard',
    color: '#ef4444',
    notes: generateNotes(170, 60000)
  },
  {
    id: 'synthwave-odyssey',
    name: 'Synthwave Odyssey',
    artist: 'RetroWave',
    bpm: 120,
    duration: 60000,
    difficulty: 'Easy',
    color: '#06b6d4',
    notes: generateNotes(120, 60000)
  }
]

function generateNotes(bpm, duration) {
  const notes = []
  const beatInterval = 60000 / bpm
  const noteInterval = beatInterval / 2
  
  let time = 2000
  
  while (time < duration - 1000) {
    const track = Math.floor(Math.random() * 4)
    const isHold = Math.random() < 0.25
    
    if (isHold) {
      const holdDuration = noteInterval * (1.5 + Math.random() * 3)
      const holdEndTime = time + holdDuration
      
      notes.push({
        time: time,
        track: track,
        type: 'hold',
        duration: holdDuration,
        endTime: holdEndTime
      })
      
      time = holdEndTime + noteInterval * 0.5
    } else {
      notes.push({
        time: time,
        track: track,
        type: 'normal'
      })
      
      const nextNoteOffset = noteInterval * (0.8 + Math.random() * 1.5)
      time += nextNoteOffset
    }
  }
  
  notes.sort((a, b) => a.time - b.time)
  
  return notes
}

export function getSongById(id) {
  return songs.find(song => song.id === id)
}

export { generateNotes }