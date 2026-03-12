export const WeatherType = {
  SUNNY: 'sunny',
  RAINY: 'rainy',
  SNOWY: 'snowy',
}

export const WeatherConfig = {
  maxParticles: 2000,
  particlePoolSize: 2000,
  spawnArea: {
    x: 30,
    y: 3,
    z: 30,
  },

  [WeatherType.SUNNY]: {
    name: '晴天',
    sunLight: {
      color: '#FFD700',
      intensity: 1.2,
    },
    ambientLight: {
      color: '#FFFFFF',
      intensity: 0.8,
    },
    hemisphereLight: {
      skyColor: '#87CEEB',
      groundColor: '#579749',
      intensity: 0.7,
    },
    fog: {
      color: '#6990b8',
      density: 0.005,
    },
    background: '#6990b8',
  },

  [WeatherType.RAINY]: {
    name: '雨天',
    sunLight: {
      color: '#555555',
      intensity: 0.3,
    },
    ambientLight: {
      color: '#444444',
      intensity: 0.4,
    },
    hemisphereLight: {
      skyColor: '#445566',
      groundColor: '#223322',
      intensity: 0.3,
    },
    fog: {
      color: '#334455',
      density: 0.015,
    },
    background: '#3b5279',
    groundReflection: {
      roughness: 0.1,
      metalness: 0.3,
    },
    particles: {
      count: 1500,
      color: '#88aaff',
      size: 3.0,
      speed: {
        x: 0.2,
        y: -1.5,
        z: 0.1,
      },
      opacity: 0.6,
      sizeVariation: 0.05,
      particleType: 1,
    },
  },

  [WeatherType.SNOWY]: {
    name: '雪天',
    sunLight: {
      color: '#e0e0ff',
      intensity: 0.5,
    },
    ambientLight: {
      color: '#b0c0d0',
      intensity: 0.6,
    },
    hemisphereLight: {
      skyColor: '#c0d0e0',
      groundColor: '#e0e0e0',
      intensity: 0.5,
    },
    fog: {
      color: '#e0e0e8',
      density: 0.01,
    },
    background: '#a0b0c0',
    particles: {
      count: 1200,
      color: '#ffffff',
      size: 4.0,
      speed: {
        x: 0.1,
        y: -0.5,
        z: 0.1,
      },
      opacity: 0.8,
      sizeVariation: 0.1,
      rotation: true,
      particleType: 0,
    },
  },
}
