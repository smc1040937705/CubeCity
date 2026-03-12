<script setup>
import { eventBus } from '@/js/utils/event-bus.js'
import { WeatherEvents, WeatherType } from '@/js/world/weather/weather-config.js'
import { onMounted, onUnmounted, ref } from 'vue'

const currentWeather = ref(WeatherType.SUNNY)
const isTransitioning = ref(false)

const weatherOptions = [
  { type: WeatherType.SUNNY, label: '☀️ 晴天', description: '明亮温暖' },
  { type: WeatherType.RAINY, label: '🌧️ 雨天', description: '灰暗湿润' },
  { type: WeatherType.SNOWY, label: '❄️ 雪天', description: '寒冷飘雪' },
]

function changeWeather(type) {
  if (isTransitioning.value || currentWeather.value === type) {
    return
  }

  eventBus.emit('weather:change', { type, immediate: false })
}

function onWeatherChanging(_data) {
  isTransitioning.value = true
}

function onWeatherChanged(data) {
  currentWeather.value = data.weather
  isTransitioning.value = false
}

onMounted(() => {
  // 监听天气事件
  eventBus.on(WeatherEvents.WEATHER_CHANGING, onWeatherChanging)
  eventBus.on(WeatherEvents.WEATHER_CHANGED, onWeatherChanged)
  eventBus.on(WeatherEvents.TRANSITION_COMPLETE, onWeatherChanged)

  // 获取当前天气
  eventBus.emit('weather:get', (weather) => {
    currentWeather.value = weather
  })
})

onUnmounted(() => {
  // 移除事件监听
  eventBus.off(WeatherEvents.WEATHER_CHANGING, onWeatherChanging)
  eventBus.off(WeatherEvents.WEATHER_CHANGED, onWeatherChanged)
  eventBus.off(WeatherEvents.TRANSITION_COMPLETE, onWeatherChanged)
})
</script>

<template>
  <div class="weather-control">
    <div class="weather-panel">
      <div class="weather-title">
        <span class="title-icon">🌤️</span>
        <span class="title-text">天气控制</span>
      </div>

      <div class="weather-buttons">
        <button
          v-for="option in weatherOptions"
          :key="option.type"
          class="weather-btn"
          :class="{
            active: currentWeather === option.type,
            transitioning: isTransitioning,
          }"
          :disabled="isTransitioning"
          @click="changeWeather(option.type)"
        >
          <span class="btn-label">{{ option.label }}</span>
          <span class="btn-desc">{{ option.description }}</span>
        </button>
      </div>

      <div v-if="isTransitioning" class="transition-indicator">
        <span class="spinner">🔄</span>
        <span>天气切换中...</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.weather-control {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
}

.weather-panel {
  background: rgba(33, 33, 33, 0.95);
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-width: 160px;
}

.weather-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.title-icon {
  font-size: 18px;
}

.title-text {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.5px;
}

.weather-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.weather-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition: all 0.25s ease;
  text-align: left;
  width: 100%;
}

.weather-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
  transform: translateX(4px);
}

.weather-btn.active {
  background: rgba(66, 165, 245, 0.25);
  border-color: rgba(66, 165, 245, 0.5);
  box-shadow: 0 0 12px rgba(66, 165, 245, 0.3);
}

.weather-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-label {
  font-size: 13px;
  font-weight: 500;
  color: #fff;
}

.btn-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 2px;
}

.transition-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.spinner {
  animation: spin 1s linear infinite;
  display: inline-block;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
