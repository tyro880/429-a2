<template>
  <div class="app-container">
    <HomePage v-if="currentPage === 'home'" @start-game="goToSongSelect" />
    <SongSelect v-else-if="currentPage === 'songSelect'" @back="goToHome" @select-song="startGame" />
    <GamePage 
      v-else-if="currentPage === 'game'" 
      :song="selectedSong"
      @back="goToSongSelect"
      @game-over="showResult"
    />
    <ResultPage 
      v-else-if="currentPage === 'result'" 
      :score="finalScore"
      :maxCombo="finalMaxCombo"
      :accuracy="finalAccuracy"
      :judgements="finalJudgements"
      :songName="selectedSong?.name"
      :songId="selectedSong?.id"
      @back="goToHome"
      @retry="() => startGame(selectedSong)"
    />
  </div>
</template>

<script>
import { ref, reactive } from 'vue'
import HomePage from './pages/HomePage.vue'
import SongSelect from './pages/SongSelect.vue'
import GamePage from './pages/GamePage.vue'
import ResultPage from './pages/ResultPage.vue'
import { songs } from './game/songs'

export default {
  name: 'App',
  components: {
    HomePage,
    SongSelect,
    GamePage,
    ResultPage
  },
  setup() {
    const currentPage = ref('home')
    const selectedSong = ref(null)
    const finalScore = ref(0)
    const finalMaxCombo = ref(0)
    const finalAccuracy = ref(0)
    const finalJudgements = reactive({
      perfect: 0,
      good: 0,
      miss: 0
    })

    const goToHome = () => {
      currentPage.value = 'home'
      selectedSong.value = null
    }

    const goToSongSelect = () => {
      currentPage.value = 'songSelect'
    }

    const startGame = (song) => {
      selectedSong.value = song
      currentPage.value = 'game'
    }

    const showResult = (result) => {
      finalScore.value = result.score
      finalMaxCombo.value = result.maxCombo
      finalAccuracy.value = result.accuracy
      finalJudgements.perfect = result.judgements.perfect
      finalJudgements.good = result.judgements.good
      finalJudgements.miss = result.judgements.miss
      currentPage.value = 'result'
    }

    return {
      currentPage,
      selectedSong,
      finalScore,
      finalMaxCombo,
      finalAccuracy,
      finalJudgements,
      goToHome,
      goToSongSelect,
      startGame,
      showResult
    }
  }
}
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  position: relative;
}
</style>