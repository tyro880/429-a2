import { judge, JUDGEMENT, getTrackKey, getKeyTrack, getTrackColor } from './judgement'

export class GameEngine {
  constructor(options) {
    this.canvas = options.canvas
    this.ctx = this.canvas.getContext('2d')
    this.song = options.song
    this.onJudgement = options.onJudgement
    this.onScoreUpdate = options.onScoreUpdate
    this.onComboUpdate = options.onComboUpdate
    this.onGameOver = options.onGameOver

    this.NOTE_SPEED = 400
    this.HIT_LINE_Y = this.canvas.height - 100
    this.TRACK_WIDTH = this.canvas.width / 4

    this.notes = [...this.song.notes]
    this.activeNotes = []
    this.hitEffectNotes = []
    
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.judgements = {
      perfect: 0,
      good: 0,
      miss: 0
    }

    this.isPlaying = false
    this.startTime = 0
    this.lastFrameTime = 0
    this.noteIndex = 0

    this.keyStates = {
      0: false,
      1: false,
      2: false,
      3: false
    }

    this.judgementDisplay = null
    this.judgementDisplayTimer = 0

    this.animationId = null
    
    this.bindEvents()
  }

  bindEvents() {
    this.handleKeyDown = this.handleKeyDown.bind(this)
    this.handleKeyUp = this.handleKeyUp.bind(this)
    
    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
  }

  unbindEvents() {
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
  }

  handleKeyDown(e) {
    if (!this.isPlaying) return
    
    const track = getKeyTrack(e.key)
    if (track !== undefined && !this.keyStates[track]) {
      this.keyStates[track] = true
      this.tryHit(track)
    }
  }

  handleKeyUp(e) {
    const track = getKeyTrack(e.key)
    if (track !== undefined) {
      this.keyStates[track] = false
    }
  }

  tryHit(track) {
    const currentTime = this.getCurrentTime()
    
    let closestNote = null
    let closestDiff = Infinity
    
    for (let i = 0; i < this.activeNotes.length; i++) {
      const note = this.activeNotes[i]
      if (note.track !== track || note.hit) continue
      
      const diff = Math.abs(currentTime - note.time)
      if (diff < closestDiff && diff <= 120) {
        closestDiff = diff
        closestNote = { note, index: i }
      }
    }

    if (closestNote) {
      this.hitNote(closestNote.note, closestNote.index, currentTime)
    } else {
      this.showJudgement('MISS')
      this.resetCombo()
    }
  }

  hitNote(note, index, hitTime) {
    const result = judge(note.time, hitTime)
    
    if (result) {
      note.hit = true
      note.judgement = result.judgement
      
      this.hitEffectNotes.push({
        ...note,
        hitTime: this.getCurrentTime(),
        alpha: 1
      })

      this.score += result.score
      this.updateScore()

      if (result.judgement === 'PERFECT' || result.judgement === 'GOOD') {
        this.combo++
        if (this.combo > this.maxCombo) {
          this.maxCombo = this.combo
        }
        this.updateCombo()
      }

      if (result.judgement === 'PERFECT') {
        this.judgements.perfect++
      } else if (result.judgement === 'GOOD') {
        this.judgements.good++
      } else {
        this.judgements.miss++
        this.resetCombo()
      }

      this.showJudgement(result.judgement)
      
      if (this.onJudgement) {
        this.onJudgement(result.judgement, note.track)
      }
    }
  }

  missNote(note) {
    note.hit = true
    note.judgement = 'MISS'
    this.judgements.miss++
    this.resetCombo()
    this.showJudgement('MISS')
    
    if (this.onJudgement) {
      this.onJudgement('MISS', note.track)
    }
  }

  resetCombo() {
    this.combo = 0
    this.updateCombo()
  }

  updateScore() {
    if (this.onScoreUpdate) {
      this.onScoreUpdate(this.score)
    }
  }

  updateCombo() {
    if (this.onComboUpdate) {
      this.onComboUpdate(this.combo, this.maxCombo)
    }
  }

  showJudgement(judgement) {
    this.judgementDisplay = judgement
    this.judgementDisplayTimer = 30
  }

  getCurrentTime() {
    return performance.now() - this.startTime
  }

  start() {
    this.isPlaying = true
    this.startTime = performance.now()
    this.lastFrameTime = this.startTime
    this.noteIndex = 0
    this.activeNotes = []
    this.hitEffectNotes = []
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.judgements = {
      perfect: 0,
      good: 0,
      miss: 0
    }
    
    this.updateScore()
    this.updateCombo()
    
    this.gameLoop()
  }

  stop() {
    this.isPlaying = false
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    this.unbindEvents()
  }

  gameLoop() {
    if (!this.isPlaying) return

    const currentTime = this.getCurrentTime()
    const deltaTime = (currentTime - (this.lastFrameTime - (performance.now() - this.startTime))) / 1000
    
    this.lastFrameTime = performance.now()

    while (this.noteIndex < this.notes.length) {
      const note = this.notes[this.noteIndex]
      const noteAppearTime = note.time - (this.canvas.height / this.NOTE_SPEED) * 1000
      
      if (currentTime >= noteAppearTime) {
        this.activeNotes.push({
          ...note,
          y: -50,
          hit: false,
          judgement: null
        })
        this.noteIndex++
      } else {
        break
      }
    }

    for (let i = this.activeNotes.length - 1; i >= 0; i--) {
      const note = this.activeNotes[i]
      
      if (!note.hit) {
        note.y += this.NOTE_SPEED * deltaTime
        
        const noteHitTime = note.time
        if (currentTime > noteHitTime + 120) {
          this.missNote(note)
        }
      }
      
      if (note.hit && note.y > this.canvas.height + 50) {
        this.activeNotes.splice(i, 1)
      }
    }

    for (let i = this.hitEffectNotes.length - 1; i >= 0; i--) {
      const effect = this.hitEffectNotes[i]
      effect.alpha -= 0.02
      
      if (effect.alpha <= 0) {
        this.hitEffectNotes.splice(i, 1)
      }
    }

    if (this.judgementDisplayTimer > 0) {
      this.judgementDisplayTimer--
      if (this.judgementDisplayTimer === 0) {
        this.judgementDisplay = null
      }
    }

    if (currentTime >= this.song.duration && this.activeNotes.every(n => n.hit)) {
      this.endGame()
      return
    }

    this.render()
    this.animationId = requestAnimationFrame(() => this.gameLoop())
  }

  render() {
    const ctx = this.ctx
    const canvas = this.canvas

    ctx.fillStyle = '#0a0a1a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    this.drawTracks()
    this.drawNotes()
    this.drawHitLine()
    this.drawHitEffects()
    this.drawJudgement()
    this.drawKeys()
  }

  drawTracks() {
    const ctx = this.ctx
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)'
      ctx.fillRect(x + 2, 0, this.TRACK_WIDTH - 4, this.canvas.height)
      
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, this.canvas.height)
      ctx.stroke()
    }
  }

  drawNotes() {
    const ctx = this.ctx
    
    for (const note of this.activeNotes) {
      if (note.hit) continue
      
      const x = note.track * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const color = getTrackColor(note.track)
      
      const gradient = ctx.createLinearGradient(x, note.y - 30, x, note.y + 30)
      gradient.addColorStop(0, 'transparent')
      gradient.addColorStop(0.5, color + '80')
      gradient.addColorStop(1, 'transparent')
      
      ctx.fillStyle = gradient
      ctx.fillRect(note.track * this.TRACK_WIDTH + 10, note.y - 50, this.TRACK_WIDTH - 20, 100)
      
      ctx.shadowColor = color
      ctx.shadowBlur = 20
      
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(
        note.track * this.TRACK_WIDTH + 15,
        note.y - 25,
        this.TRACK_WIDTH - 30,
        50,
        8
      )
      ctx.fill()
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
      ctx.beginPath()
      ctx.roundRect(
        note.track * this.TRACK_WIDTH + 20,
        note.y - 20,
        this.TRACK_WIDTH - 40,
        15,
        4
      )
      ctx.fill()
      
      ctx.shadowBlur = 0
    }
  }

  drawHitLine() {
    const ctx = this.ctx
    
    const gradient = ctx.createLinearGradient(0, this.HIT_LINE_Y - 2, 0, this.HIT_LINE_Y + 2)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)')
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)')
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)')
    
    ctx.fillStyle = gradient
    ctx.fillRect(0, this.HIT_LINE_Y - 2, this.canvas.width, 4)
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const isPressed = this.keyStates[i]
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 30, 0, Math.PI * 2)
      ctx.fillStyle = isPressed ? getTrackColor(i) + '40' : 'rgba(255, 255, 255, 0.1)'
      ctx.fill()
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 30, 0, Math.PI * 2)
      ctx.strokeStyle = isPressed ? getTrackColor(i) : 'rgba(255, 255, 255, 0.3)'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  drawHitEffects() {
    const ctx = this.ctx
    
    for (const effect of this.hitEffectNotes) {
      const x = effect.track * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const color = getTrackColor(effect.track)
      
      ctx.globalAlpha = effect.alpha
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 50 * (1 - effect.alpha) + 30, 0, Math.PI * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.stroke()
      
      ctx.globalAlpha = 1
    }
  }

  drawJudgement() {
    if (!this.judgementDisplay) return
    
    const ctx = this.ctx
    const scale = 1 + (30 - this.judgementDisplayTimer) * 0.02
    const alpha = this.judgementDisplayTimer / 30
    
    ctx.save()
    ctx.translate(this.canvas.width / 2, this.HIT_LINE_Y - 80)
    ctx.scale(scale, scale)
    ctx.globalAlpha = alpha
    
    ctx.font = 'bold 48px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    let color = '#ffffff'
    switch (this.judgementDisplay) {
      case 'PERFECT':
        color = '#fbbf24'
        break
      case 'GOOD':
        color = '#22c55e'
        break
      case 'MISS':
        color = '#ef4444'
        break
    }
    
    ctx.fillStyle = color
    ctx.fillText(this.judgementDisplay, 0, 0)
    
    ctx.restore()
  }

  drawKeys() {
    const ctx = this.ctx
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const key = getTrackKey(i)
      const isPressed = this.keyStates[i]
      
      ctx.font = 'bold 20px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = isPressed ? getTrackColor(i) : 'rgba(255, 255, 255, 0.5)'
      ctx.fillText(key, x, this.HIT_LINE_Y + 50)
    }
  }

  endGame() {
    this.stop()
    
    if (this.onGameOver) {
      const totalNotes = this.judgements.perfect + this.judgements.good + this.judgements.miss
      const weightedScore = this.judgements.perfect * 100 + this.judgements.good * 50
      const maxScore = totalNotes * 100
      const accuracy = totalNotes > 0 ? Math.round((weightedScore / maxScore) * 100 * 100) / 100 : 100
      
      this.onGameOver({
        score: this.score,
        maxCombo: this.maxCombo,
        accuracy: accuracy,
        judgements: { ...this.judgements }
      })
    }
  }
}