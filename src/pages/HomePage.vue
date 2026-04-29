<template>
  <div class="home-page">
    <div class="header">
      <h1 class="title">RHYTHM<span>GAME</span></h1>
      <p class="subtitle">四轨下落式音游</p>
    </div>
    
    <div class="leaderboard-section">
      <h2 class="section-title">🏆 排行榜</h2>
      
      <div class="song-tabs">
        <button 
          v-for="song in songs" 
          :key="song.id"
          class="tab-btn"
          :class="{ active: selectedSongId === song.id }"
          @click="selectSongTab(song.id)"
          :style="{ '--accent-color': song.color }"
        >
          {{ song.name }}
        </button>
      </div>
      
      <div class="leaderboard-container">
        <div v-if="currentLeaderboard.length === 0" class="no-data">
          <p>暂无记录</p>
          <p class="hint">开始游戏来创建你的第一个记录！</p>
        </div>
        
        <div v-else class="leaderboard-list">
          <div class="leaderboard-header">
            <span class="rank-col">排名</span>
            <span class="name-col">玩家</span>
            <span class="score-col">分数</span>
            <span class="combo-col">最高连击</span>
          </div>
          
          <div 
            v-for="(entry, index) in currentLeaderboard" 
            :key="entry.id"
            class="leaderboard-item"
            :class="`rank-${getRankClass(index)}`"
          >
            <span class="rank-col">
              <span class="rank-number">{{ index + 1 }}</span>
              <span v-if="index < 3" class="rank-medal">{{ getMedal(index) }}</span>
            </span>
            <span class="name-col">{{ entry.playerName }}</span>
            <span class="score-col">{{ formatScore(entry.score) }}</span>
            <span class="combo-col">{{ entry.maxCombo }}x</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="action-section">
      <button class="btn btn-primary start-btn" @click="$emit('start-game')">
        <span class="btn-icon">▶</span>
        开始游戏
      </button>
      
      <div class="controls-info">
        <p>按键控制：</p>
        <div class="key-display">
          <span class="key-btn">D</span>
          <span class="key-btn">F</span>
          <span class="key-btn">J</span>
          <span class="key-btn">K</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue'
import { songs } from '@/game/songs'
import { getTop10, formatScore } from '@/utils/storage'

export default {
  name: 'HomePage',
  emits: ['start-game'],
  setup() {
    const selectedSongId = ref(songs[0]?.id || '')
    
    const currentLeaderboard = computed(() => {
      return getTop10(selectedSongId.value)
    })
    
    const selectSongTab = (songId) => {
      selectedSongId.value = songId
    }
    
    const getRankClass = (index) => {
      switch (index) {
        case 0: return 'gold'
        case 1: return 'silver'
        case 2: return 'bronze'
        default: return 'normal'
      }
    }
    
    const getMedal = (index) => {
      const medals = ['🥇', '🥈', '🥉']
      return medals[index] || ''
    }
    
    return {
      songs,
      selectedSongId,
      currentLeaderboard,
      selectSongTab,
      getRankClass,
      getMedal,
      formatScore
    }
  }
}
</script>

<style scoped>
.home-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px;
  box-sizing: border-box;
  animation: fadeIn 0.5s ease;
}

.header {
  text-align: center;
  margin-bottom: 40px;
}

.title {
  font-size: 48px;
  font-weight: 800;
  color: white;
  text-transform: uppercase;
  letter-spacing: 4px;
  margin: 0;
  text-shadow: 0 0 30px rgba(139, 92, 246, 0.5);
}

.title span {
  color: #8b5cf6;
}

.subtitle {
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  margin-top: 10px;
  letter-spacing: 2px;
}

.leaderboard-section {
  width: 100%;
  max-width: 800px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.section-title {
  font-size: 24px;
  color: white;
  margin: 0 0 20px 0;
  text-align: center;
}

.song-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  justify-content: center;
}

.tab-btn {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.tab-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.tab-btn.active {
  background: var(--accent-color);
  border-color: var(--accent-color);
  color: white;
  box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
}

.leaderboard-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 10px;
}

.leaderboard-container::-webkit-scrollbar {
  width: 6px;
}

.leaderboard-container::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.leaderboard-container::-webkit-scrollbar-thumb {
  background: rgba(139, 92, 246, 0.5);
  border-radius: 3px;
}

.no-data {
  text-align: center;
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.no-data p {
  margin: 10px 0;
}

.no-data .hint {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.3);
}

.leaderboard-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.leaderboard-header {
  display: grid;
  grid-template-columns: 80px 1fr 120px 100px;
  padding: 12px 16px;
  background: rgba(139, 92, 246, 0.2);
  border-radius: 8px;
  margin-bottom: 8px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.leaderboard-item {
  display: grid;
  grid-template-columns: 80px 1fr 120px 100px;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  align-items: center;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.leaderboard-item:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.1);
}

.leaderboard-item.rank-gold {
  background: linear-gradient(90deg, rgba(251, 191, 36, 0.2) 0%, rgba(255, 255, 255, 0.03) 100%);
  border-color: rgba(251, 191, 36, 0.3);
}

.leaderboard-item.rank-silver {
  background: linear-gradient(90deg, rgba(156, 163, 175, 0.2) 0%, rgba(255, 255, 255, 0.03) 100%);
  border-color: rgba(156, 163, 175, 0.3);
}

.leaderboard-item.rank-bronze {
  background: linear-gradient(90deg, rgba(217, 119, 6, 0.2) 0%, rgba(255, 255, 255, 0.03) 100%);
  border-color: rgba(217, 119, 6, 0.3);
}

.rank-col {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.rank-number {
  color: rgba(255, 255, 255, 0.8);
  font-size: 16px;
}

.rank-medal {
  font-size: 20px;
}

.name-col {
  color: white;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.score-col {
  color: #8b5cf6;
  font-weight: 700;
  font-size: 16px;
}

.combo-col {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.action-section {
  margin-top: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.start-btn {
  padding: 16px 48px;
  font-size: 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  animation: pulse 2s ease-in-out infinite;
}

.btn-icon {
  font-size: 20px;
}

.controls-info {
  text-align: center;
  color: rgba(255, 255, 255, 0.5);
}

.controls-info p {
  margin: 0 0 12px 0;
  font-size: 14px;
}

.key-display {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.key-btn {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: white;
  font-weight: 700;
  font-size: 18px;
}
</style>