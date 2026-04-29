<template>
  <div class="game-page">
    <div class="game-header">
      <button class="back-btn" @click="backToSongSelect">
        ← 退出
      </button>
      
      <div class="song-info-display">
        <span class="song-name">{{ song?.name }}</span>
        <span class="song-artist">{{ song?.artist }}</span>
      </div>
      
      <div class="health-display">
        <span class="health-label">HP</span>
        <div class="health-bar-container">
          <div class="health-bar" :class="{ low: healthPercent <= 30 }" :style="{ width: healthPercent + '%' }"></div>
        </div>
      </div>
      
      <div class="score-display">
        <span class="score-label">SCORE</span>
        <span class="score-value">{{ formatScore(score) }}</span>
      </div>
    </div>
    
    <div class="game-container">
      <canvas 
        ref="gameCanvas" 
        class="game-canvas"
        :width="canvasWidth"
        :height="canvasHeight"
      ></canvas>
      
      <div class="game-ui">
        <div class="combo-display" :class="{ 'combo-active': combo > 1 }">
          <span class="combo-value">{{ combo }}</span>
          <span class="combo-label">COMBO</span>
        </div>
        
        <div class="judgement-stats">
          <div class="stat-item">
            <span class="stat-label perfect">Perfect</span>
            <span class="stat-value">{{ judgements.perfect }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label good">Good</span>
            <span class="stat-value">{{ judgements.good }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label miss">Miss</span>
            <span class="stat-value">{{ judgements.miss }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="controls-hint">
      <div class="key-row">
        <span class="key-hint" :class="{ pressed: keyStates[0] }">D</span>
        <span class="key-hint" :class="{ pressed: keyStates[1] }">F</span>
        <span class="key-hint" :class="{ pressed: keyStates[2] }">J</span>
        <span class="key-hint" :class="{ pressed: keyStates[3] }">K</span>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { GameEngine } from '@/game/gameEngine'
import { getKeyTrack } from '@/game/judgement'
import { formatScore } from '@/utils/storage'

export default {
  name: 'GamePage',
  props: {
    song: {
      type: Object,
      required: true
    }
  },
  emits: ['back', 'game-over'],
  setup(props, { emit }) {
    const gameCanvas = ref(null)
    const canvasWidth = ref(600)
    const canvasHeight = ref(800)
    
    const score = ref(0)
    const combo = ref(0)
    const maxCombo = ref(0)
    const health = ref(100)
    const healthPercent = ref(100)
    const judgements = reactive({
      perfect: 0,
      good: 0,
      miss: 0
    })
    
    const keyStates = reactive({
      0: false,
      1: false,
      2: false,
      3: false
    })
    
    let gameEngine = null
    
    const handleKeyDown = (e) => {
      const track = getKeyTrack(e.key)
      if (track !== undefined) {
        keyStates[track] = true
      }
    }
    
    const handleKeyUp = (e) => {
      const track = getKeyTrack(e.key)
      if (track !== undefined) {
        keyStates[track] = false
      }
    }
    
    const backToSongSelect = () => {
      if (gameEngine) {
        gameEngine.stop()
        gameEngine = null
      }
      emit('back')
    }
    
    const handleScoreUpdate = (newScore) => {
      score.value = newScore
    }
    
    const handleComboUpdate = (newCombo, newMaxCombo) => {
      combo.value = newCombo
      maxCombo.value = newMaxCombo
    }
    
    const handleJudgement = (judgement, track) => {
      if (judgement === 'PERFECT') {
        judgements.perfect++
      } else if (judgement === 'GOOD') {
        judgements.good++
      } else if (judgement === 'MISS') {
        judgements.miss++
      }
    }
    
    const handleHealthUpdate = (newHealth) => {
      health.value = newHealth
      healthPercent.value = newHealth
    }
    
    const handleGameOver = (result) => {
      emit('game-over', {
        ...result,
        maxCombo: maxCombo.value
      })
    }
    
    onMounted(() => {
      window.addEventListener('keydown', handleKeyDown)
      window.addEventListener('keyup', handleKeyUp)
      
      if (gameCanvas.value && props.song) {
        gameEngine = new GameEngine({
          canvas: gameCanvas.value,
          song: props.song,
          onJudgement: handleJudgement,
          onScoreUpdate: handleScoreUpdate,
          onComboUpdate: handleComboUpdate,
          onHealthUpdate: handleHealthUpdate,
          onGameOver: handleGameOver
        })
        
        setTimeout(() => {
          gameEngine.start()
        }, 500)
      }
    })
    
    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      
      if (gameEngine) {
        gameEngine.stop()
        gameEngine = null
      }
    })
    
    return {
      gameCanvas,
      canvasWidth,
      canvasHeight,
      score,
      combo,
      maxCombo,
      health,
      healthPercent,
      judgements,
      keyStates,
      formatScore,
      backToSongSelect
    }
  }
}
</script>

<style scoped>
.game-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%);
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 40px;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.back-btn {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(239, 68, 68, 0.3);
  border-color: rgba(239, 68, 68, 0.5);
  color: white;
}

.song-info-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.song-info-display .song-name {
  color: white;
  font-size: 18px;
  font-weight: 700;
}

.song-info-display .song-artist {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.health-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.health-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.health-bar-container {
  width: 150px;
  height: 16px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  overflow: hidden;
}

.health-bar {
  height: 100%;
  background: linear-gradient(90deg, #22c55e 0%, #4ade80 50%, #22c55e 100%);
  border-radius: 7px;
  transition: width 0.3s ease;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
}

.health-bar.low {
  background: linear-gradient(90deg, #ef4444 0%, #f87171 50%, #ef4444 100%);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
}

.score-display {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.score-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.score-value {
  color: #8b5cf6;
  font-size: 28px;
  font-weight: 800;
  font-family: 'Courier New', monospace;
}

.game-container {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 30px;
  padding: 20px;
  position: relative;
}

.game-canvas {
  border-radius: 16px;
  border: 2px solid rgba(139, 92, 246, 0.3);
  box-shadow: 0 0 50px rgba(139, 92, 246, 0.2);
}

.game-ui {
  display: flex;
  flex-direction: column;
  gap: 30px;
  min-width: 150px;
}

.combo-display {
  text-align: center;
  padding: 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  opacity: 0.5;
  transition: all 0.3s ease;
}

.combo-display.combo-active {
  opacity: 1;
  border-color: rgba(251, 191, 36, 0.5);
  background: rgba(251, 191, 36, 0.1);
  animation: pulse 0.5s ease;
}

.combo-value {
  display: block;
  color: #fbbf24;
  font-size: 48px;
  font-weight: 800;
  line-height: 1;
}

.combo-label {
  display: block;
  color: rgba(251, 191, 36, 0.7);
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-top: 8px;
}

.judgement-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  font-size: 14px;
  font-weight: 600;
}

.stat-label.perfect {
  color: #fbbf24;
}

.stat-label.good {
  color: #22c55e;
}

.stat-label.miss {
  color: #ef4444;
}

.stat-value {
  color: white;
  font-size: 18px;
  font-weight: 700;
  font-family: 'Courier New', monospace;
}

.controls-hint {
  padding: 20px;
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.key-row {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.key-hint {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: white;
  font-size: 20px;
  font-weight: 700;
  transition: all 0.1s ease;
}

.key-hint:nth-child(1) {
  border-color: rgba(239, 68, 68, 0.3);
}

.key-hint:nth-child(2) {
  border-color: rgba(34, 197, 94, 0.3);
}

.key-hint:nth-child(3) {
  border-color: rgba(59, 130, 246, 0.3);
}

.key-hint:nth-child(4) {
  border-color: rgba(168, 85, 247, 0.3);
}

.key-hint.pressed {
  transform: scale(0.9);
  background: rgba(139, 92, 246, 0.4);
  border-color: #8b5cf6;
  box-shadow: 0 0 20px rgba(139, 92, 246, 0.5);
}

.key-hint.pressed:nth-child(1) {
  background: rgba(239, 68, 68, 0.4);
  border-color: #ef4444;
  box-shadow: 0 0 20px rgba(239, 68, 68, 0.5);
}

.key-hint.pressed:nth-child(2) {
  background: rgba(34, 197, 94, 0.4);
  border-color: #22c55e;
  box-shadow: 0 0 20px rgba(34, 197, 94, 0.5);
}

.key-hint.pressed:nth-child(3) {
  background: rgba(59, 130, 246, 0.4);
  border-color: #3b82f6;
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
}

.key-hint.pressed:nth-child(4) {
  background: rgba(168, 85, 247, 0.4);
  border-color: #a855f7;
  box-shadow: 0 0 20px rgba(168, 85, 247, 0.5);
}
</style>