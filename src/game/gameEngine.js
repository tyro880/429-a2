import { judge, JUDGEMENT, NOTE_TYPE, getTrackKey, getKeyTrack, getTrackColor, getJudgementColor, getHoldColor, SCORE, HOLD_WINDOW } from './judgement'

export class GameEngine {
  constructor(options) {
    this.canvas = options.canvas
    this.ctx = this.canvas.getContext('2d')
    this.song = options.song
    this.onJudgement = options.onJudgement
    this.onScoreUpdate = options.onScoreUpdate
    this.onComboUpdate = options.onComboUpdate
    this.onHealthUpdate = options.onHealthUpdate
    this.onGameOver = options.onGameOver

    this.NOTE_SPEED = 350
    this.HIT_LINE_Y = this.canvas.height - 120
    this.TRACK_WIDTH = this.canvas.width / 4
    this.NOTE_HEIGHT = 40
    this.NOTE_WIDTH = this.TRACK_WIDTH - 20
    
    this.MAX_HEALTH = 100
    this.MISS_DAMAGE = 5
    this.HOLD_TICK_INTERVAL = 1000

    this.notes = [...this.song.notes]
    this.activeNotes = []
    this.hitEffects = []
    this.trackFlashes = []
    this.judgementPopups = []
    
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.health = this.MAX_HEALTH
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
    
    this.activeHolds = {
      0: null,
      1: null,
      2: null,
      3: null
    }
    
    this.holdTickTimers = {
      0: 0,
      1: 0,
      2: 0,
      3: 0
    }
    
    this.trackHitEffects = [
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 }
    ]
    
    this.trackHoldGlows = [
      { active: false, intensity: 0 },
      { active: false, intensity: 0 },
      { active: false, intensity: 0 },
      { active: false, intensity: 0 }
    ]
    
    this.holdTickEffects = []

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
      this.tryRelease(track)
    }
  }

  tryHit(track) {
    const currentTime = this.getCurrentTime()
    
    let closestNote = null
    let closestDiff = Infinity
    
    for (let i = 0; i < this.activeNotes.length; i++) {
      const note = this.activeNotes[i]
      if (note.track !== track || note.hit || note.holdStarted) continue
      
      const window = note.type === NOTE_TYPE.HOLD ? HOLD_WINDOW.START : 200
      const diff = currentTime - note.time
      const absDiff = Math.abs(diff)
      
      if (absDiff < closestDiff && diff <= window && diff >= -window) {
        closestDiff = absDiff
        closestNote = { note, index: i }
      }
    }

    if (closestNote) {
      if (closestNote.note.type === NOTE_TYPE.HOLD) {
        this.startHold(closestNote.note, closestNote.index, currentTime)
      } else {
        this.hitNote(closestNote.note, closestNote.index, currentTime)
      }
    } else {
      this.showJudgement('MISS', track)
      this.resetCombo()
      this.takeDamage()
    }
  }
  
  tryRelease(track) {
    const currentTime = this.getCurrentTime()
    const activeHold = this.activeHolds[track]
    
    if (activeHold) {
      const note = activeHold.note
      const releaseDiff = currentTime - note.endTime
      
      if (releaseDiff < 0) {
        this.endHold(note, track, 'MISS')
      } else if (releaseDiff <= 150) {
        this.endHold(note, track, 'PERFECT')
      } else {
        this.endHold(note, track, 'GOOD')
      }
    }
  }

  hitNote(note, index, hitTime) {
    const result = judge(note.time, hitTime)
    
    if (result) {
      note.hit = true
      note.judgement = result.judgement
      
      this.addJudgementPopup(result.judgement, note.track)
      this.addTrackFlash(note.track, result.judgement)
      this.addHitEffect(note.track, result.judgement)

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
      
      if (this.onJudgement) {
        this.onJudgement(result.judgement, note.track)
      }
    } else {
      this.showJudgement('MISS', note.track)
      this.resetCombo()
      this.takeDamage()
    }
  }
  
  startHold(note, index, hitTime) {
    const result = judge(note.time, hitTime)
    
    if (result) {
      note.holdStarted = true
      note.holdStartJudgement = result.judgement
      
      this.activeHolds[note.track] = {
        note: note,
        index: index,
        startTime: hitTime,
        lastTickTime: hitTime
      }
      
      this.holdTickTimers[note.track] = 0
      this.trackHoldGlows[note.track].active = true
      
      this.addJudgementPopup(result.judgement, note.track)
      this.addTrackFlash(note.track, result.judgement)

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
        this.takeDamage()
      }
      
      if (this.onJudgement) {
        this.onJudgement(result.judgement, note.track)
      }
    } else {
      this.showJudgement('MISS', note.track)
      this.resetCombo()
      this.takeDamage()
    }
  }
  
  endHold(note, track, judgement) {
    const activeHold = this.activeHolds[track]
    if (!activeHold) return
    
    note.hit = true
    note.judgement = judgement
    
    this.activeHolds[track] = null
    this.trackHoldGlows[track].active = false
    
    if (judgement === 'MISS') {
      this.judgements.miss++
      this.resetCombo()
      this.takeDamage()
    } else {
      if (judgement === 'PERFECT') {
        this.judgements.perfect++
      } else if (judgement === 'GOOD') {
        this.judgements.good++
      }
      
      this.combo++
      if (this.combo > this.maxCombo) {
        this.maxCombo = this.combo
      }
      this.updateCombo()
    }
    
    this.addJudgementPopup(judgement, track)
    this.addTrackFlash(track, judgement)
    
    if (this.onJudgement) {
      this.onJudgement(judgement, track)
    }
  }
  
  takeDamage() {
    this.health = Math.max(0, this.health - this.MISS_DAMAGE)
    this.updateHealth()
    if (this.health <= 0 && this.isPlaying) {
      this.endGame()
    }
  }
  
  updateHealth() {
    if (this.onHealthUpdate) {
      this.onHealthUpdate(this.health)
    }
  }
  
  addHoldScore(track) {
    this.score += SCORE.HOLD_TICK
    this.updateScore()
    
    this.holdTickEffects.push({
      track: track,
      startTime: this.getCurrentTime(),
      duration: 600,
      y: this.HIT_LINE_Y,
      score: SCORE.HOLD_TICK
    })
  }

  missNote(note) {
    note.hit = true
    note.judgement = 'MISS'
    this.judgements.miss++
    this.resetCombo()
    this.showJudgement('MISS', note.track)
    this.addJudgementPopup('MISS', note.track)
    
    if (note.type === NOTE_TYPE.HOLD && this.activeHolds[note.track]) {
      this.activeHolds[note.track] = null
      this.trackHoldGlows[note.track].active = false
    }
    
    this.takeDamage()
    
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

  showJudgement(judgement, track) {
  }

  addJudgementPopup(judgement, track) {
    this.judgementPopups.push({
      judgement: judgement,
      track: track,
      startTime: this.getCurrentTime(),
      duration: 600,
      y: this.HIT_LINE_Y
    })
  }

  addTrackFlash(track, judgement) {
    const effect = this.trackHitEffects[track]
    effect.active = true
    effect.alpha = 1
    effect.scale = 1.3
    effect.judgement = judgement
  }

  addHitEffect(track, judgement) {
    this.hitEffects.push({
      track: track,
      judgement: judgement,
      startTime: this.getCurrentTime(),
      duration: 500,
      particles: this.createParticles(track, judgement)
    })
  }

  createParticles(track, judgement) {
    const particles = []
    const color = getJudgementColor(judgement)
    const baseX = track * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
    const baseY = this.HIT_LINE_Y
    
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 / 12) * i + Math.random() * 0.3
      const speed = 80 + Math.random() * 120
      particles.push({
        x: baseX,
        y: baseY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        size: 4 + Math.random() * 6,
        color: color,
        alpha: 1
      })
    }
    
    return particles
  }

  getCurrentTime() {
    return performance.now() - this.startTime
  }

  start() {
    this.isPlaying = true
    this.startTime = performance.now()
    this.lastFrameTime = performance.now()
    this.noteIndex = 0
    this.activeNotes = []
    this.hitEffects = []
    this.judgementPopups = []
    this.trackFlashes = []
    this.score = 0
    this.combo = 0
    this.maxCombo = 0
    this.health = this.MAX_HEALTH
    this.judgements = {
      perfect: 0,
      good: 0,
      miss: 0
    }
    
    this.activeHolds = {
      0: null,
      1: null,
      2: null,
      3: null
    }
    
    this.holdTickTimers = {
      0: 0,
      1: 0,
      2: 0,
      3: 0
    }
    
    this.trackHitEffects = [
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 },
      { active: false, alpha: 0, scale: 1 }
    ]
    
    this.trackHoldGlows = [
      { active: false, intensity: 0 },
      { active: false, intensity: 0 },
      { active: false, intensity: 0 },
      { active: false, intensity: 0 }
    ]
    
    this.holdTickEffects = []
    
    this.updateScore()
    this.updateCombo()
    this.updateHealth()
    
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
    const now = performance.now()
    const deltaTime = (now - this.lastFrameTime) / 1000
    this.lastFrameTime = now

    while (this.noteIndex < this.notes.length) {
      const note = this.notes[this.noteIndex]
      const travelDistance = this.HIT_LINE_Y + this.NOTE_HEIGHT
      const travelTime = (travelDistance / this.NOTE_SPEED) * 1000
      const noteAppearTime = note.time - travelTime
      
      if (currentTime >= noteAppearTime) {
        const noteStartY = -this.NOTE_HEIGHT
        this.activeNotes.push({
          ...note,
          y: noteStartY,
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
        
        if (note.type === NOTE_TYPE.HOLD && note.holdStarted) {
          continue
        }
        
        const noteHitTime = note.type === NOTE_TYPE.HOLD ? note.endTime : note.time
        if (currentTime > noteHitTime + 150) {
          this.missNote(note)
        }
      }
      
      if (note.hit && note.y > this.canvas.height + 100) {
        this.activeNotes.splice(i, 1)
      }
    }
    
    this.updateActiveHolds(currentTime, deltaTime)

    this.updateTrackEffects(deltaTime)
    this.updateHoldGlows(deltaTime)
    this.updateParticles(deltaTime)
    this.cleanupEffects(currentTime)

    if (currentTime >= this.song.duration && this.activeNotes.every(n => n.hit)) {
      this.endGame()
      return
    }

    this.render()
    this.animationId = requestAnimationFrame(() => this.gameLoop())
  }

  updateTrackEffects(deltaTime) {
    for (let i = 0; i < 4; i++) {
      const effect = this.trackHitEffects[i]
      if (effect.active) {
        effect.alpha -= deltaTime * 3
        effect.scale = 1 + (effect.scale - 1) * 0.9
        
        if (effect.alpha <= 0) {
          effect.active = false
          effect.alpha = 0
          effect.scale = 1
        }
      }
    }
  }
  
  updateActiveHolds(currentTime, deltaTime) {
    for (let track = 0; track < 4; track++) {
      const activeHold = this.activeHolds[track]
      if (!activeHold) continue
      
      const note = activeHold.note
      
      this.holdTickTimers[track] += deltaTime * 1000
      if (this.holdTickTimers[track] >= this.HOLD_TICK_INTERVAL) {
        this.holdTickTimers[track] -= this.HOLD_TICK_INTERVAL
        this.addHoldScore(track)
        
        this.combo++
        if (this.combo > this.maxCombo) {
          this.maxCombo = this.combo
        }
        this.updateCombo()
      }
      
      if (currentTime >= note.endTime + 300) {
        if (this.keyStates[track]) {
          this.endHold(note, track, 'PERFECT')
        }
      }
    }
  }
  
  updateHoldGlows(deltaTime) {
    for (let i = 0; i < 4; i++) {
      const glow = this.trackHoldGlows[i]
      if (glow.active) {
        glow.intensity = 0.7 + Math.sin(performance.now() / 100) * 0.3
      } else {
        glow.intensity *= 0.9
        if (glow.intensity < 0.01) {
          glow.intensity = 0
        }
      }
    }
  }

  updateParticles(deltaTime) {
    for (const effect of this.hitEffects) {
      for (const particle of effect.particles) {
        particle.x += particle.vx * deltaTime
        particle.y += particle.vy * deltaTime
        particle.vy += 200 * deltaTime
        particle.alpha -= deltaTime * 2
      }
    }
  }

  cleanupEffects(currentTime) {
    for (let i = this.hitEffects.length - 1; i >= 0; i--) {
      const effect = this.hitEffects[i]
      if (currentTime - effect.startTime > effect.duration) {
        this.hitEffects.splice(i, 1)
      }
    }
    
    for (let i = this.judgementPopups.length - 1; i >= 0; i--) {
      const popup = this.judgementPopups[i]
      if (currentTime - popup.startTime > popup.duration) {
        this.judgementPopups.splice(i, 1)
      }
    }
    
    for (let i = this.holdTickEffects.length - 1; i >= 0; i--) {
      const effect = this.holdTickEffects[i]
      if (currentTime - effect.startTime > effect.duration) {
        this.holdTickEffects.splice(i, 1)
      }
    }
  }

  render() {
    const ctx = this.ctx
    const canvas = this.canvas

    ctx.fillStyle = '#0a0a1a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    this.drawTracks()
    this.drawTrackFlashes()
    this.drawNotes()
    this.drawHitLine()
    this.drawParticles()
    this.drawJudgementPopups()
    this.drawHoldTickEffects()
    this.drawComboDisplay()
    this.drawKeys()
  }

  drawTracks() {
    const ctx = this.ctx
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH
      const color = getTrackColor(i)
      
      const gradient = ctx.createLinearGradient(x, 0, x, this.canvas.height)
      gradient.addColorStop(0, color + '05')
      gradient.addColorStop(0.5, color + '10')
      gradient.addColorStop(1, color + '05')
      
      ctx.fillStyle = gradient
      ctx.fillRect(x + 2, 0, this.TRACK_WIDTH - 4, this.canvas.height)
      
      ctx.strokeStyle = color + '30'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, this.canvas.height)
      ctx.stroke()
      
      ctx.beginPath()
      ctx.moveTo(x + this.TRACK_WIDTH, 0)
      ctx.lineTo(x + this.TRACK_WIDTH, this.canvas.height)
      ctx.stroke()
    }
  }

  drawTrackFlashes() {
    const ctx = this.ctx
    
    for (let i = 0; i < 4; i++) {
      const effect = this.trackHitEffects[i]
      const glow = this.trackHoldGlows[i]
      const x = i * this.TRACK_WIDTH
      
      if (glow.intensity > 0) {
        const holdColor = getHoldColor()
        ctx.globalAlpha = glow.intensity * 0.5
        
        const gradient = ctx.createLinearGradient(x, 0, x, this.canvas.height)
        gradient.addColorStop(0, 'transparent')
        gradient.addColorStop(0.3, holdColor + Math.floor(glow.intensity * 60).toString(16).padStart(2, '0'))
        gradient.addColorStop(0.5, holdColor + Math.floor(glow.intensity * 80).toString(16).padStart(2, '0'))
        gradient.addColorStop(0.7, holdColor + Math.floor(glow.intensity * 60).toString(16).padStart(2, '0'))
        gradient.addColorStop(1, 'transparent')
        
        ctx.fillStyle = gradient
        ctx.fillRect(x + 5, 0, this.TRACK_WIDTH - 10, this.canvas.height)
        
        const hitGlow = ctx.createRadialGradient(
          x + this.TRACK_WIDTH / 2, this.HIT_LINE_Y, 0,
          x + this.TRACK_WIDTH / 2, this.HIT_LINE_Y, this.TRACK_WIDTH
        )
        hitGlow.addColorStop(0, holdColor + Math.floor(glow.intensity * 100).toString(16).padStart(2, '0'))
        hitGlow.addColorStop(1, 'transparent')
        
        ctx.fillStyle = hitGlow
        ctx.fillRect(x, this.HIT_LINE_Y - 80, this.TRACK_WIDTH, 160)
        
        ctx.globalAlpha = 1
      }
      
      if (effect.active && effect.alpha > 0) {
        const color = getTrackColor(i)
        
        ctx.globalAlpha = effect.alpha * 0.3
        
        const gradient = ctx.createRadialGradient(
          x + this.TRACK_WIDTH / 2, this.HIT_LINE_Y, 0,
          x + this.TRACK_WIDTH / 2, this.HIT_LINE_Y, this.TRACK_WIDTH
        )
        gradient.addColorStop(0, color)
        gradient.addColorStop(1, 'transparent')
        
        ctx.fillStyle = gradient
        ctx.fillRect(x, 0, this.TRACK_WIDTH, this.canvas.height)
        
        ctx.globalAlpha = 1
      }
    }
  }

  drawNotes() {
    const ctx = this.ctx
    
    for (const note of this.activeNotes) {
      if (note.hit) continue
      
      const trackX = note.track * this.TRACK_WIDTH
      const noteX = trackX + (this.TRACK_WIDTH - this.NOTE_WIDTH) / 2
      
      if (note.type === NOTE_TYPE.HOLD) {
        this.drawHoldNote(ctx, note, trackX, noteX)
      } else {
        this.drawNormalNote(ctx, note, trackX, noteX)
      }
    }
  }
  
  drawNormalNote(ctx, note, trackX, noteX) {
    const color = getTrackColor(note.track)
    const noteY = note.y
    
    const glowGradient = ctx.createLinearGradient(noteX, noteY, noteX, noteY + this.NOTE_HEIGHT)
    glowGradient.addColorStop(0, 'transparent')
    glowGradient.addColorStop(0.3, color + '60')
    glowGradient.addColorStop(0.7, color + '60')
    glowGradient.addColorStop(1, 'transparent')
    
    ctx.fillStyle = glowGradient
    ctx.fillRect(trackX + 5, noteY - 20, this.TRACK_WIDTH - 10, this.NOTE_HEIGHT + 40)
    
    ctx.shadowColor = color
    ctx.shadowBlur = 25
    
    const noteGradient = ctx.createLinearGradient(noteX, noteY, noteX, noteY + this.NOTE_HEIGHT)
    noteGradient.addColorStop(0, color)
    noteGradient.addColorStop(0.5, this.lightenColor(color, 20))
    noteGradient.addColorStop(1, color)
    
    ctx.fillStyle = noteGradient
    this.roundRect(ctx, noteX, noteY, this.NOTE_WIDTH, this.NOTE_HEIGHT, 8)
    ctx.fill()
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
    this.roundRect(ctx, noteX + 6, noteY + 6, this.NOTE_WIDTH - 12, this.NOTE_HEIGHT / 2 - 6, 4)
    ctx.fill()
    
    ctx.shadowBlur = 0
    
    const distanceToLine = Math.abs(noteY + this.NOTE_HEIGHT / 2 - this.HIT_LINE_Y)
    if (distanceToLine < 100) {
      const highlightAlpha = 1 - distanceToLine / 100
      ctx.globalAlpha = highlightAlpha * 0.5
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      ctx.setLineDash([5, 5])
      this.roundRect(ctx, noteX - 4, noteY - 4, this.NOTE_WIDTH + 8, this.NOTE_HEIGHT + 8, 10)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.globalAlpha = 1
    }
  }
  
  drawHoldNote(ctx, note, trackX, noteX) {
    const holdColor = getHoldColor()
    const headY = note.y
    const duration = note.duration
    const tailY = headY + (duration / 1000) * this.NOTE_SPEED
    
    if (note.holdStarted) {
      const passedY = this.HIT_LINE_Y - this.NOTE_HEIGHT / 2
      if (passedY < tailY) {
        const bodyStartY = Math.max(headY, this.HIT_LINE_Y - this.NOTE_HEIGHT / 2)
        this.drawHoldBody(ctx, noteX, trackX, bodyStartY, tailY, holdColor, 0.5)
      }
    } else {
      this.drawHoldBody(ctx, noteX, trackX, headY, tailY, holdColor, 1)
    }
    
    if (!note.holdStarted) {
      ctx.shadowColor = holdColor
      ctx.shadowBlur = 30
      
      const headGradient = ctx.createLinearGradient(noteX, headY, noteX, headY + this.NOTE_HEIGHT)
      headGradient.addColorStop(0, holdColor)
      headGradient.addColorStop(0.5, this.lightenColor(holdColor, 20))
      headGradient.addColorStop(1, holdColor)
      
      ctx.fillStyle = headGradient
      this.roundRect(ctx, noteX, headY, this.NOTE_WIDTH, this.NOTE_HEIGHT, 8)
      ctx.fill()
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
      this.roundRect(ctx, noteX + 6, headY + 6, this.NOTE_WIDTH - 12, this.NOTE_HEIGHT / 2 - 6, 4)
      ctx.fill()
      
      ctx.font = 'bold 16px Arial'
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
      ctx.textAlign = 'center'
      ctx.fillText('HOLD', noteX + this.NOTE_WIDTH / 2, headY + this.NOTE_HEIGHT + 20)
      
      ctx.shadowBlur = 0
      
      const distanceToLine = Math.abs(headY + this.NOTE_HEIGHT / 2 - this.HIT_LINE_Y)
      if (distanceToLine < 100) {
        const highlightAlpha = 1 - distanceToLine / 100
        ctx.globalAlpha = highlightAlpha * 0.5
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 3
        ctx.setLineDash([5, 5])
        this.roundRect(ctx, noteX - 4, headY - 4, this.NOTE_WIDTH + 8, this.NOTE_HEIGHT + 8, 10)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
    }
  }
  
  drawHoldBody(ctx, noteX, trackX, startY, endY, color, alpha) {
    const bodyWidth = this.NOTE_WIDTH * 0.85
    const bodyX = noteX + (this.NOTE_WIDTH - bodyWidth) / 2
    const bodyHeight = endY - startY
    
    if (bodyHeight <= 0) return
    
    ctx.globalAlpha = alpha
    
    const bodyGradient = ctx.createLinearGradient(bodyX, startY, bodyX, endY)
    bodyGradient.addColorStop(0, color + '60')
    bodyGradient.addColorStop(0.5, color + '80')
    bodyGradient.addColorStop(1, color + '60')
    
    ctx.fillStyle = bodyGradient
    this.roundRect(ctx, bodyX, startY, bodyWidth, bodyHeight, 6)
    ctx.fill()
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.fillRect(bodyX + bodyWidth / 2 - 3, startY, 6, bodyHeight)
    
    ctx.globalAlpha = 1
  }

  drawHitLine() {
    const ctx = this.ctx
    
    const lineGradient = ctx.createLinearGradient(0, this.HIT_LINE_Y - 3, 0, this.HIT_LINE_Y + 3)
    lineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)')
    lineGradient.addColorStop(0.5, 'rgba(255, 255, 255, 1)')
    lineGradient.addColorStop(1, 'rgba(255, 255, 255, 0.3)')
    
    ctx.fillStyle = lineGradient
    ctx.fillRect(0, this.HIT_LINE_Y - 3, this.canvas.width, 6)
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const isPressed = this.keyStates[i]
      const color = getTrackColor(i)
      
      if (isPressed) {
        const hitGradient = ctx.createRadialGradient(x, this.HIT_LINE_Y, 0, x, this.HIT_LINE_Y, 50)
        hitGradient.addColorStop(0, color + '80')
        hitGradient.addColorStop(1, 'transparent')
        
        ctx.fillStyle = hitGradient
        ctx.beginPath()
        ctx.arc(x, this.HIT_LINE_Y, 50, 0, Math.PI * 2)
        ctx.fill()
      }
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 35, 0, Math.PI * 2)
      ctx.fillStyle = isPressed ? color + '40' : 'rgba(255, 255, 255, 0.08)'
      ctx.fill()
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 35, 0, Math.PI * 2)
      ctx.strokeStyle = isPressed ? color : 'rgba(255, 255, 255, 0.3)'
      ctx.lineWidth = 3
      ctx.stroke()
      
      ctx.beginPath()
      ctx.arc(x, this.HIT_LINE_Y, 25, 0, Math.PI * 2)
      ctx.strokeStyle = isPressed ? color + '80' : 'rgba(255, 255, 255, 0.15)'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  drawParticles() {
    const ctx = this.ctx
    
    for (const effect of this.hitEffects) {
      for (const particle of effect.particles) {
        if (particle.alpha <= 0) continue
        
        ctx.globalAlpha = Math.max(0, particle.alpha)
        ctx.fillStyle = particle.color
        ctx.shadowColor = particle.color
        ctx.shadowBlur = 10
        
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fill()
        
        ctx.shadowBlur = 0
        ctx.globalAlpha = 1
      }
    }
  }

  drawJudgementPopups() {
    const ctx = this.ctx
    const currentTime = this.getCurrentTime()
    
    for (const popup of this.judgementPopups) {
      const elapsed = currentTime - popup.startTime
      const progress = elapsed / popup.duration
      
      if (progress >= 1) continue
      
      const trackX = popup.track * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const baseY = this.HIT_LINE_Y - 60
      const offsetY = -progress * 80
      const scale = 1 + Math.sin(progress * Math.PI) * 0.2
      const alpha = 1 - progress
      
      ctx.save()
      ctx.translate(trackX, baseY + offsetY)
      ctx.scale(scale, scale)
      ctx.globalAlpha = alpha
      
      let text = popup.judgement
      let fontSize = 36
      let color = getJudgementColor(popup.judgement)
      
      ctx.shadowColor = color
      ctx.shadowBlur = 15
      
      ctx.font = `bold ${fontSize}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.fillText(text, 2, 2)
      
      ctx.fillStyle = color
      ctx.fillText(text, 0, 0)
      
      ctx.shadowBlur = 0
      ctx.restore()
    }
  }
  
  drawHoldTickEffects() {
    const ctx = this.ctx
    const currentTime = this.getCurrentTime()
    
    for (const effect of this.holdTickEffects) {
      const elapsed = currentTime - effect.startTime
      const progress = elapsed / effect.duration
      
      if (progress >= 1) continue
      
      const trackX = effect.track * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const baseY = this.HIT_LINE_Y - 30
      const offsetY = -progress * 60
      const scale = 1 + Math.sin(progress * Math.PI) * 0.3
      const alpha = 1 - progress
      
      ctx.save()
      ctx.translate(trackX, baseY + offsetY)
      ctx.scale(scale, scale)
      ctx.globalAlpha = alpha
      
      const holdColor = getHoldColor()
      
      ctx.shadowColor = holdColor
      ctx.shadowBlur = 12
      
      const pulseSize = 20 + progress * 10
      ctx.beginPath()
      ctx.arc(0, 0, pulseSize, 0, Math.PI * 2)
      ctx.strokeStyle = holdColor
      ctx.lineWidth = 2
      ctx.stroke()
      
      ctx.font = 'bold 20px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      const scoreText = '+' + effect.score
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.fillText(scoreText, 1, 1)
      
      ctx.fillStyle = holdColor
      ctx.fillText(scoreText, 0, 0)
      
      ctx.shadowBlur = 0
      ctx.restore()
    }
  }

  drawComboDisplay() {
    if (this.combo < 2) return
    
    const ctx = this.ctx
    const x = this.canvas.width / 2
    const y = 100
    
    ctx.save()
    ctx.translate(x, y)
    
    const pulse = 1 + Math.sin(this.getCurrentTime() / 100) * 0.05
    ctx.scale(pulse, pulse)
    
    ctx.font = 'bold 64px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    ctx.fillStyle = '#fbbf24'
    ctx.shadowColor = '#fbbf24'
    ctx.shadowBlur = 20
    ctx.fillText(this.combo.toString(), 0, 0)
    
    ctx.font = 'bold 20px Arial'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.shadowBlur = 0
    ctx.fillText('COMBO', 0, 40)
    
    ctx.restore()
  }

  drawKeys() {
    const ctx = this.ctx
    
    for (let i = 0; i < 4; i++) {
      const x = i * this.TRACK_WIDTH + this.TRACK_WIDTH / 2
      const key = getTrackKey(i)
      const isPressed = this.keyStates[i]
      const color = getTrackColor(i)
      
      const keyY = this.HIT_LINE_Y + 60
      
      ctx.font = 'bold 24px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      if (isPressed) {
        ctx.fillStyle = color
        ctx.shadowColor = color
        ctx.shadowBlur = 15
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
        ctx.shadowBlur = 0
      }
      
      ctx.fillText(key, x, keyY)
      ctx.shadowBlur = 0
    }
  }

  roundRect(ctx, x, y, width, height, radius) {
    if (width < 2 * radius) radius = width / 2
    if (height < 2 * radius) radius = height / 2
    
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + width, y, x + width, y + height, radius)
    ctx.arcTo(x + width, y + height, x, y + height, radius)
    ctx.arcTo(x, y + height, x, y, radius)
    ctx.arcTo(x, y, x + width, y, radius)
    ctx.closePath()
  }

  lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16)
    const amt = Math.round(2.55 * percent)
    const R = (num >> 16) + amt
    const G = (num >> 8 & 0x00FF) + amt
    const B = (num & 0x0000FF) + amt
    
    return '#' + (
      0x1000000 +
      (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)
    ).toString(16).slice(1)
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