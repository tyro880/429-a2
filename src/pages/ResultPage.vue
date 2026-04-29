<template>
  <div class="result-page">
    <div class="result-card">
      <div class="result-header">
        <h2 class="result-title">游戏结束</h2>
        <p class="song-name">{{ songName }}</p>
      </div>
      
      <div class="score-section">
        <div class="score-rank" :style="{ color: rankColor }">
          {{ getRank(score) }}
        </div>
        <div class="final-score">
          <span class="score-label">最终得分</span>
          <span class="score-value">{{ formatScore(score) }}</span>
        </div>
      </div>
      
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">🎯</div>
          <div class="stat-value">{{ accuracy }}%</div>
          <div class="stat-label">准确率</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon">🔥</div>
          <div class="stat-value">{{ maxCombo }}x</div>
          <div class="stat-label">最高连击</div>
        </div>
      </div>
      
      <div class="judgement-breakdown">
        <h3 class="breakdown-title">判定详情</h3>
        <div class="breakdown-grid">
          <div class="breakdown-item perfect">
            <span class="breakdown-icon">✨</span>
            <span class="breakdown-count">{{ judgements.perfect }}</span>
            <span class="breakdown-label">Perfect</span>
          </div>
          <div class="breakdown-item good">
            <span class="breakdown-icon">👍</span>
            <span class="breakdown-count">{{ judgements.good }}</span>
            <span class="breakdown-label">Good</span>
          </div>
          <div class="breakdown-item miss">
            <span class="breakdown-icon">❌</span>
            <span class="breakdown-count">{{ judgements.miss }}</span>
            <span class="breakdown-label">Miss</span>
          </div>
        </div>
      </div>
      
      <div v-if="!showNameInput" class="action-buttons">
        <button class="btn btn-secondary" @click="showNameInput = true">
          📝 保存成绩
        </button>
        <button class="btn btn-secondary" @click="$emit('retry')">
          🔄 再来一次
        </button>
        <button class="btn btn-primary" @click="$emit('back')">
          🏠 返回首页
        </button>
      </div>
      
      <div v-else class="name-input-section">
        <h3 class="input-title">输入你的名字</h3>
        <input 
          v-model="playerName" 
          type="text" 
          class="input-field"
          placeholder="输入你的名字 (最多20字符)"
          maxlength="20"
          @keyup.enter="saveAndReturn"
          autofocus
        />
        <div class="input-buttons">
          <button class="btn btn-secondary" @click="showNameInput = false">
            取消
          </button>
          <button class="btn btn-primary" @click="saveAndReturn">
            保存并返回
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue'
import { saveScore, formatScore } from '@/utils/storage'

export default {
  name: 'ResultPage',
  props: {
    score: {
      type: Number,
      required: true
    },
    maxCombo: {
      type: Number,
      required: true
    },
    accuracy: {
      type: Number,
      required: true
    },
    judgements: {
      type: Object,
      required: true
    },
    songName: {
      type: String,
      required: true
    }
  },
  emits: ['back', 'retry'],
  setup(props, { emit }) {
    const playerName = ref('')
    const showNameInput = ref(false)
    
    const rankColor = computed(() => {
      if (props.accuracy >= 95) return '#fbbf24'
      if (props.accuracy >= 80) return '#22c55e'
      if (props.accuracy >= 60) return '#3b82f6'
      return '#ef4444'
    })
    
    const getRank = (score) => {
      if (props.accuracy >= 95) return 'S'
      if (props.accuracy >= 80) return 'A'
      if (props.accuracy >= 60) return 'B'
      return 'C'
    }
    
    const saveAndReturn = () => {
      const songId = props.songName.toLowerCase().replace(/\s+/g, '-')
      
      saveScore(
        songId,
        props.songName,
        playerName.value.trim() || 'Anonymous',
        props.score,
        props.maxCombo
      )
      
      emit('back')
    }
    
    return {
      playerName,
      showNameInput,
      rankColor,
      formatScore,
      getRank,
      saveAndReturn
    }
  }
}
</script>

<style scoped>
.result-page {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  box-sizing: border-box;
  animation: fadeIn 0.5s ease;
}

.result-card {
  width: 100%;
  max-width: 500px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 40px;
  backdrop-filter: blur(10px);
  animation: slideUp 0.5s ease;
}

.result-header {
  text-align: center;
  margin-bottom: 30px;
}

.result-title {
  color: white;
  font-size: 32px;
  font-weight: 800;
  margin: 0 0 10px 0;
}

.song-name {
  color: rgba(255, 255, 255, 0.6);
  font-size: 16px;
  margin: 0;
}

.score-section {
  text-align: center;
  margin-bottom: 30px;
  padding: 30px;
  background: rgba(139, 92, 246, 0.1);
  border-radius: 16px;
  border: 1px solid rgba(139, 92, 246, 0.2);
}

.score-rank {
  font-size: 64px;
  font-weight: 800;
  margin-bottom: 10px;
  text-shadow: 0 0 30px currentColor;
}

.final-score {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 5px;
}

.score-value {
  color: white;
  font-size: 42px;
  font-weight: 800;
  font-family: 'Courier New', monospace;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  text-align: center;
  padding: 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.stat-card:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
}

.stat-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

.stat-value {
  color: white;
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 5px;
}

.stat-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.judgement-breakdown {
  margin-bottom: 30px;
}

.breakdown-title {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin: 0 0 15px 0;
  text-align: center;
}

.breakdown-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
}

.breakdown-item {
  text-align: center;
  padding: 15px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.breakdown-item.perfect {
  border-color: rgba(251, 191, 36, 0.3);
  background: rgba(251, 191, 36, 0.05);
}

.breakdown-item.good {
  border-color: rgba(34, 197, 94, 0.3);
  background: rgba(34, 197, 94, 0.05);
}

.breakdown-item.miss {
  border-color: rgba(239, 68, 68, 0.3);
  background: rgba(239, 68, 68, 0.05);
}

.breakdown-icon {
  font-size: 24px;
  display: block;
  margin-bottom: 8px;
}

.breakdown-count {
  display: block;
  color: white;
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 5px;
}

.breakdown-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
}

.breakdown-item.perfect .breakdown-label {
  color: #fbbf24;
}

.breakdown-item.good .breakdown-label {
  color: #22c55e;
}

.breakdown-item.miss .breakdown-label {
  color: #ef4444;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.name-input-section {
  text-align: center;
}

.input-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 15px 0;
}

.input-field {
  width: 100%;
  margin-bottom: 20px;
  text-align: center;
  font-size: 18px;
}

.input-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
}
</style>