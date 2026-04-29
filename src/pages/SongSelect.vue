<template>
  <div class="song-select-page">
    <div class="header">
      <button class="back-btn" @click="$emit('back')">
        ← 返回
      </button>
      <h1 class="title">选择歌曲</h1>
      <div class="spacer"></div>
    </div>
    
    <div class="song-grid">
      <div 
        v-for="song in songs" 
        :key="song.id"
        class="song-card"
        :style="{ '--accent-color': song.color }"
        @click="selectSong(song)"
      >
        <div class="card-header">
          <div class="difficulty-badge" :class="song.difficulty.toLowerCase()">
            {{ song.difficulty }}
          </div>
          <div class="bpm-info">
            <span class="bpm-label">BPM</span>
            <span class="bpm-value">{{ song.bpm }}</span>
          </div>
        </div>
        
        <div class="song-info">
          <h3 class="song-name">{{ song.name }}</h3>
          <p class="song-artist">{{ song.artist }}</p>
        </div>
        
        <div class="card-footer">
          <div class="duration">
            <span class="icon">⏱</span>
            <span>{{ formatDuration(song.duration) }}</span>
          </div>
          <div class="note-count">
            <span class="icon">🎵</span>
            <span>{{ song.notes.length }} 音符</span>
          </div>
        </div>
        
        <div class="hover-overlay">
          <span class="play-icon">▶</span>
          <span class="play-text">开始游玩</span>
        </div>
      </div>
    </div>
    
    <div class="controls-hint">
      <p>按 <span class="key">D</span> <span class="key">F</span> <span class="key">J</span> <span class="key">K</span> 击打音符</p>
    </div>
  </div>
</template>

<script>
import { songs } from '@/game/songs'

export default {
  name: 'SongSelect',
  emits: ['back', 'select-song'],
  setup(props, { emit }) {
    const formatDuration = (ms) => {
      const seconds = Math.floor(ms / 1000)
      const minutes = Math.floor(seconds / 60)
      const secs = seconds % 60
      return `${minutes}:${secs.toString().padStart(2, '0')}`
    }
    
    const selectSong = (song) => {
      console.log('Selecting song:', song.id, song.name)
      emit('select-song', song)
    }
    
    return {
      songs,
      formatDuration,
      selectSong
    }
  }
}
</script>

<style scoped>
.song-select-page {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 30px 40px;
  box-sizing: border-box;
  animation: fadeIn 0.5s ease;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 40px;
}

.back-btn {
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: white;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateX(-4px);
}

.title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin: 0;
}

.spacer {
  width: 100px;
}

.song-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
  flex: 1;
  overflow-y: auto;
  padding-right: 10px;
  align-content: start;
}

.song-grid::-webkit-scrollbar {
  width: 6px;
}

.song-grid::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.song-grid::-webkit-scrollbar-thumb {
  background: rgba(139, 92, 246, 0.5);
  border-radius: 3px;
}

.song-card {
  position: relative;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.song-card:hover {
  transform: translateY(-8px);
  border-color: var(--accent-color);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}

.song-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--accent-color);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.difficulty-badge {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.difficulty-badge.easy {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.difficulty-badge.normal {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.difficulty-badge.hard {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.bpm-info {
  text-align: right;
}

.bpm-label {
  display: block;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.bpm-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--accent-color);
}

.song-info {
  margin-bottom: 20px;
}

.song-name {
  color: white;
  font-size: 22px;
  font-weight: 700;
  margin: 0 0 8px 0;
}

.song-artist {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

.card-footer {
  display: flex;
  gap: 20px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.card-footer .icon {
  margin-right: 6px;
}

.hover-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--accent-color);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.song-card:hover .hover-overlay {
  opacity: 0.95;
}

.play-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.play-text {
  color: white;
  font-size: 18px;
  font-weight: 700;
}

.controls-hint {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.controls-hint p {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  margin: 0;
}

.controls-hint .key {
  display: inline-block;
  padding: 4px 10px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  color: white;
  font-weight: 600;
  margin: 0 4px;
}
</style>