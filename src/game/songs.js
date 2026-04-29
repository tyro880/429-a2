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
  const eighthInterval = beatInterval / 2
  const sixteenthInterval = beatInterval / 4
  
  const startTime = 1500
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
      if (!(noteEndTime < interval.start - 30 || noteStartTime > interval.end + 30)) {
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
  let beatCount = 0
  
  while (time < endTime) {
    const isStrongBeat = beatCount % 2 === 0
    const isVeryStrongBeat = beatCount % 4 === 0
    
    if (isVeryStrongBeat && Math.random() < 0.35) {
      const holdBeats = 1 + Math.floor(Math.random() * 3)
      const holdDuration = holdBeats * eighthInterval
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
        time = noteEndTime + sixteenthInterval
        beatCount += holdBeats
      } else {
        time += sixteenthInterval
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
      
      if (isStrongBeat && Math.random() < 0.7) {
        time += sixteenthInterval
        const track2 = findAvailableTrack(time, time + 50)
        if (track2 !== null && track2 !== track) {
          notes.push({
            time: time,
            track: track2,
            type: 'normal'
          })
          markTrackOccupied(track2, time, time + 50)
        }
      }
      
      time += eighthInterval - sixteenthInterval
      beatCount++
    }
  }
  
  notes.sort((a, b) => a.time - b.time)
  
  return notes
}

export function getSongById(id) {
  return songs.find(song => song.id === id)
}

export { generateNotes }
