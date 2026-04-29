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
  const startTime = 2000
  const endTime = duration - 500
  
  const trackOccupied = [
    [],
    [],
    [],
    []
  ]
  
  function isTrackAvailable(track, noteStartTime, noteEndTime) {
    const occupied = trackOccupied[track]
    for (let i = 0; i < occupied.length; i++) {
      const interval = occupied[i]
      if (!(noteEndTime < interval.start - 50 || noteStartTime > interval.end + 50)) {
        return false
      }
    }
    return true
  }
  
  function findAvailableTrack(noteStartTime, noteEndTime) {
    const tracks = [0, 1, 2, 3].sort(() => Math.random() - 0.5)
    for (const track of tracks) {
      if (isTrackAvailable(track, noteStartTime, noteEndTime)) {
        return track
      }
    }
    return null
  }
  
  function markTrackOccupied(track, noteStartTime, noteEndTime) {
    trackOccupied[track].push({
      start: noteStartTime,
      end: noteEndTime
    })
  }
  
  let time = startTime
  
  while (time < endTime) {
    const isHold = Math.random() < 0.25
    
    if (isHold) {
      const holdDuration = noteInterval * (1.5 + Math.random() * 2.5)
      const noteEndTime = Math.min(time + holdDuration, duration - 100)
      
      const track = findAvailableTrack(time, noteEndTime)
      if (track !== null) {
        notes.push({
          time: time,
          track: track,
          type: 'hold',
          duration: noteEndTime - time,
          endTime: noteEndTime
        })
        markTrackOccupied(track, time, noteEndTime)
        time = noteEndTime + noteInterval * 0.3
      } else {
        time += noteInterval * 0.5
      }
    } else {
      const noteEndTime = time + 50
      const track = findAvailableTrack(time, noteEndTime)
      
      if (track !== null) {
        notes.push({
          time: time,
          track: track,
          type: 'normal'
        })
        markTrackOccupied(track, time, noteEndTime)
      }
      
      time += noteInterval * (0.7 + Math.random() * 1.3)
    }
  }
  
  notes.sort((a, b) => a.time - b.time)
  
  return notes
}

export function getSongById(id) {
  return songs.find(song => song.id === id)
}

export { generateNotes }
