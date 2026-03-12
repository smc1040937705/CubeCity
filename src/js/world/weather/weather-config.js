import * as THREE from 'three'

/**
 * 天气系统配置
 * 统一管理所有天气参数
 */

export const WeatherType = {
  SUNNY: 'sunny',
  RAINY: 'rainy',
  SNOWY: 'snowy',
}

export const WeatherConfig = {
  // 通用配置
  general: {
    maxParticles: 2000,
    particlePoolSize: 2000,
    transitionDuration: 1.5, // 天气切换过渡时间（秒）
  },

  // 晴天配置
  [WeatherType.SUNNY]: {
    name: '晴天',
    lighting: {
      sunLight: {
        color: '#fff5e6',
        intensity: 1.2,
        position: new THREE.Vector3(17, 12, 6.5),
      },
      ambientLight: {
        color: 0xFFFFFF,
        intensity: 0.6,
      },
      hemisphereLight: {
        skyColor: '#87ceeb',
        groundColor: '#579749',
        intensity: 0.8,
      },
    },
    fog: {
      color: '#b8d4e3',
      near: 20,
      far: 80,
    },
    particles: {
      enabled: false,
    },
  },

  // 雨天配置
  [WeatherType.RAINY]: {
    name: '雨天',
    lighting: {
      sunLight: {
        color: '#6b7a8f',
        intensity: 0.4,
        position: new THREE.Vector3(17, 8, 6.5),
      },
      ambientLight: {
        color: 0x4A5568,
        intensity: 0.3,
      },
      hemisphereLight: {
        skyColor: '#2d3748',
        groundColor: '#1a202c',
        intensity: 0.4,
      },
    },
    fog: {
      color: '#2d3748',
      near: 10,
      far: 50,
    },
    particles: {
      enabled: true,
      type: 'rain',
      count: 1500,
      speed: 25,
      size: 0.08,
      color: '#a0aec0',
      opacity: 0.6,
      direction: new THREE.Vector3(0, -1, 0.2), // 稍微倾斜
      spawnArea: {
        width: 40,
        height: 30,
        depth: 40,
      },
    },
  },

  // 雪天配置
  [WeatherType.SNOWY]: {
    name: '雪天',
    lighting: {
      sunLight: {
        color: '#e2e8f0',
        intensity: 0.7,
        position: new THREE.Vector3(17, 10, 6.5),
      },
      ambientLight: {
        color: 0xE2E8F0,
        intensity: 0.5,
      },
      hemisphereLight: {
        skyColor: '#cbd5e0',
        groundColor: '#718096',
        intensity: 0.6,
      },
    },
    fog: {
      color: '#cbd5e0',
      near: 15,
      far: 60,
    },
    particles: {
      enabled: true,
      type: 'snow',
      count: 1000,
      speed: 3,
      size: 0.15,
      color: '#ffffff',
      opacity: 0.8,
      direction: new THREE.Vector3(0.3, -1, 0.1), // 飘雪效果
      spawnArea: {
        width: 40,
        height: 25,
        depth: 40,
      },
      turbulence: 0.5, // 飘雪的随机扰动
    },
  },
}

// 天气切换事件名
export const WeatherEvents = {
  WEATHER_CHANGED: 'weather:changed',
  WEATHER_CHANGING: 'weather:changing',
  TRANSITION_COMPLETE: 'weather:transition:complete',
}
