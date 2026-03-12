import * as THREE from 'three'
import Experience from '../experience.js'
import { eventBus } from '../utils/event-bus.js'

const WEATHER_CONFIG = {
  sunny: {
    name: 'sunny',
    sunLightIntensity: 0.8,
    sunLightColor: '#ffffff',
    ambientIntensity: 0.5,
    ambientColor: '#ffffff',
    hemisphereSkyColor: '#ffffff',
    hemisphereGroundColor: '#579749',
    hemisphereIntensity: 0.7,
    fogDensity: 0,
    fogColor: '#87ceeb',
    particleCount: 0,
    particleSpeed: 0,
    particleSize: 0,
    particleColor: '#ffffff',
    backgroundColor: '#87ceeb',
  },
  rainy: {
    name: 'rainy',
    sunLightIntensity: 0.4,
    sunLightColor: '#8899aa',
    ambientIntensity: 0.35,
    ambientColor: '#667788',
    hemisphereSkyColor: '#556677',
    hemisphereGroundColor: '#3d4d3d',
    hemisphereIntensity: 0.45,
    fogDensity: 0.008,
    fogColor: '#556677',
    particleCount: 800,
    particleSpeed: 20,
    particleSize: 2,
    particleColor: '#99aabb',
    backgroundColor: '#556677',
  },
  snowy: {
    name: 'snowy',
    sunLightIntensity: 0.55,
    sunLightColor: '#ddeeff',
    ambientIntensity: 0.45,
    ambientColor: '#ddeeff',
    hemisphereSkyColor: '#ccddee',
    hemisphereGroundColor: '#aabbcc',
    hemisphereIntensity: 0.5,
    fogDensity: 0.004,
    fogColor: '#ccddee',
    particleCount: 500,
    particleSpeed: 1.5,
    particleSize: 3,
    particleColor: '#ffffff',
    backgroundColor: '#aabbcc',
  },
}

const MAX_PARTICLES = 2000

export default class WeatherSystem {
  constructor() {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.camera = this.experience.camera
    this.time = this.experience.time
    
    this.currentWeather = 'sunny'
    this.targetWeather = 'sunny'
    this.transitionProgress = 1
    this.transitionDuration = 2
    
    this.rainParticles = null
    this.snowParticles = null
    this.activeParticles = 0
    
    this.init()
    this.setupEventListeners()
  }
  
  init() {
    this.createRainParticles()
    this.createSnowParticles()
    this.applyWeather('sunny', true)
  }
  
  createRainParticles() {
    const geometry = new THREE.BufferGeometry()
    
    const positions = new Float32Array(MAX_PARTICLES * 3)
    const velocities = new Float32Array(MAX_PARTICLES * 3)
    const sizes = new Float32Array(MAX_PARTICLES)
    
    for (let i = 0; i < MAX_PARTICLES; i++) {
      positions[i * 3] = 0
      positions[i * 3 + 1] = 0
      positions[i * 3 + 2] = 0
      
      velocities[i * 3] = (Math.random() - 0.5) * 0.5
      velocities[i * 3 + 1] = -15 - Math.random() * 10
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5
      
      sizes[i] = 0.5 + Math.random() * 0.5
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        uniform float uTime;
        uniform float uSize;
        uniform vec3 uCameraPosition;
        uniform float uRadius;
        
        attribute vec3 aVelocity;
        attribute float aSize;
        
        varying float vAlpha;
        
        void main() {
          vec3 pos = position;
          
          float cycleTime = mod(uTime * abs(aVelocity.y) * 0.1, 20.0);
          pos.y = 20.0 - cycleTime;
          
          pos.x += sin(uTime * 2.0 + position.x) * 0.1;
          
          vec3 cameraOffset = vec3(
            mod(pos.x - uCameraPosition.x + uRadius, uRadius * 2.0) - uRadius,
            pos.y,
            mod(pos.z - uCameraPosition.z + uRadius, uRadius * 2.0) - uRadius
          );
          
          vec4 mvPosition = modelViewMatrix * vec4(cameraOffset, 1.0);
          
          gl_Position = projectionMatrix * mvPosition;
          
          float dist = length(mvPosition.xyz);
          vAlpha = smoothstep(30.0, 5.0, dist) * 0.4;
          
          gl_PointSize = uSize * aSize * (200.0 / -mvPosition.z);
          gl_PointSize = clamp(gl_PointSize, 1.0, 4.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        
        varying float vAlpha;
        
        void main() {
          vec2 center = gl_PointCoord - vec2(0.5, 0.5);
          
          float raindrop = 1.0 - smoothstep(0.0, 0.5, abs(center.x) * 2.0);
          raindrop *= 1.0 - smoothstep(0.0, 0.8, abs(center.y));
          
          float alpha = raindrop * vAlpha;
          
          if (alpha < 0.01) discard;
          
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 2 },
        uColor: { value: new THREE.Color('#99aabb') },
        uCameraPosition: { value: new THREE.Vector3() },
        uRadius: { value: 15 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
    
    this.rainParticles = new THREE.Points(geometry, material)
    this.rainParticles.frustumCulled = false
    this.rainParticles.visible = false
    this.scene.add(this.rainParticles)
  }
  
  createSnowParticles() {
    const geometry = new THREE.BufferGeometry()
    
    const positions = new Float32Array(MAX_PARTICLES * 3)
    const randomness = new Float32Array(MAX_PARTICLES)
    const sizes = new Float32Array(MAX_PARTICLES)
    
    for (let i = 0; i < MAX_PARTICLES; i++) {
      positions[i * 3] = 0
      positions[i * 3 + 1] = 0
      positions[i * 3 + 2] = 0
      
      randomness[i] = Math.random()
      sizes[i] = 0.3 + Math.random() * 0.7
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aRandomness', new THREE.BufferAttribute(randomness, 1))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        uniform float uTime;
        uniform float uSize;
        uniform vec3 uCameraPosition;
        uniform float uRadius;
        
        attribute float aRandomness;
        attribute float aSize;
        
        varying float vAlpha;
        varying float vRandomness;
        
        void main() {
          vec3 pos = position;
          
          float cycleTime = mod(uTime * 1.5 + aRandomness * 20.0, 15.0);
          pos.y = 15.0 - cycleTime;
          
          pos.x += sin(uTime * 0.5 + aRandomness * 10.0) * 2.0;
          pos.z += cos(uTime * 0.4 + aRandomness * 8.0) * 2.0;
          
          vec3 cameraOffset = vec3(
            mod(pos.x - uCameraPosition.x + uRadius, uRadius * 2.0) - uRadius,
            pos.y,
            mod(pos.z - uCameraPosition.z + uRadius, uRadius * 2.0) - uRadius
          );
          
          vec4 mvPosition = modelViewMatrix * vec4(cameraOffset, 1.0);
          
          gl_Position = projectionMatrix * mvPosition;
          
          float dist = length(mvPosition.xyz);
          vAlpha = smoothstep(25.0, 5.0, dist) * 0.6;
          vRandomness = aRandomness;
          
          gl_PointSize = uSize * aSize * (150.0 / -mvPosition.z);
          gl_PointSize = clamp(gl_PointSize, 1.0, 6.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        
        varying float vAlpha;
        varying float vRandomness;
        
        void main() {
          vec2 center = gl_PointCoord - vec2(0.5, 0.5);
          float dist = length(center);
          
          float snowflake = 1.0 - smoothstep(0.2, 0.5, dist);
          
          float sparkle = sin(vRandomness * 100.0 + vRandomness * 10.0) * 0.2 + 0.8;
          
          float alpha = snowflake * vAlpha * sparkle;
          
          if (alpha < 0.01) discard;
          
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 3 },
        uColor: { value: new THREE.Color('#ffffff') },
        uCameraPosition: { value: new THREE.Vector3() },
        uRadius: { value: 12 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
    
    this.snowParticles = new THREE.Points(geometry, material)
    this.snowParticles.frustumCulled = false
    this.snowParticles.visible = false
    this.scene.add(this.snowParticles)
  }
  
  setupEventListeners() {
    eventBus.on('weather:change', (weather) => {
      this.setWeather(weather)
    })
  }
  
  setWeather(weather) {
    if (!WEATHER_CONFIG[weather] || weather === this.currentWeather) return
    
    this.targetWeather = weather
    this.transitionProgress = 0
  }
  
  applyWeather(weather, immediate = false) {
    const config = WEATHER_CONFIG[weather]
    if (!config) return
    
    const environment = this.experience.world?.environment
    if (!environment) return
    
    if (immediate) {
      this.currentWeather = weather
      this.targetWeather = weather
      this.transitionProgress = 1
    }
    
    environment.sunLight.intensity = config.sunLightIntensity
    environment.sunLight.color.set(config.sunLightColor)
    environment.ambientLight.intensity = config.ambientIntensity
    environment.ambientLight.color.set(config.ambientColor)
    environment.hemisphereLight.color.set(config.hemisphereSkyColor)
    environment.hemisphereLight.groundColor.set(config.hemisphereGroundColor)
    environment.hemisphereLight.intensity = config.hemisphereIntensity
    
    if (config.fogDensity > 0) {
      this.scene.fog = new THREE.FogExp2(config.fogColor, config.fogDensity)
    } else {
      this.scene.fog = null
    }
    
    this.scene.background = new THREE.Color(config.backgroundColor)
    
    this.rainParticles.visible = weather === 'rainy'
    this.snowParticles.visible = weather === 'snowy'
    
    if (weather === 'rainy') {
      this.rainParticles.material.uniforms.uSize.value = config.particleSize
      this.rainParticles.material.uniforms.uColor.value.set(config.particleColor)
      this.rainParticles.geometry.setDrawRange(0, config.particleCount)
    } else if (weather === 'snowy') {
      this.snowParticles.material.uniforms.uSize.value = config.particleSize
      this.snowParticles.material.uniforms.uColor.value.set(config.particleColor)
      this.snowParticles.geometry.setDrawRange(0, config.particleCount)
    }
    
    eventBus.emit('weather:changed', { weather, config })
  }
  
  lerpWeather(delta) {
    if (this.transitionProgress >= 1) return
    
    this.transitionProgress += delta / this.transitionDuration
    
    if (this.transitionProgress >= 1) {
      this.transitionProgress = 1
      this.currentWeather = this.targetWeather
      this.applyWeather(this.targetWeather, true)
      return
    }
    
    const fromConfig = WEATHER_CONFIG[this.currentWeather]
    const toConfig = WEATHER_CONFIG[this.targetWeather]
    const t = this.easeInOutCubic(this.transitionProgress)
    
    const environment = this.experience.world?.environment
    if (!environment) return
    
    environment.sunLight.intensity = THREE.MathUtils.lerp(
      fromConfig.sunLightIntensity,
      toConfig.sunLightIntensity,
      t
    )
    
    const sunColor = new THREE.Color(fromConfig.sunLightColor).lerp(
      new THREE.Color(toConfig.sunLightColor),
      t
    )
    environment.sunLight.color.copy(sunColor)
    
    environment.ambientLight.intensity = THREE.MathUtils.lerp(
      fromConfig.ambientIntensity,
      toConfig.ambientIntensity,
      t
    )
    
    const ambientColor = new THREE.Color(fromConfig.ambientColor).lerp(
      new THREE.Color(toConfig.ambientColor),
      t
    )
    environment.ambientLight.color.copy(ambientColor)
    
    const hemiSkyColor = new THREE.Color(fromConfig.hemisphereSkyColor).lerp(
      new THREE.Color(toConfig.hemisphereSkyColor),
      t
    )
    environment.hemisphereLight.color.copy(hemiSkyColor)
    
    const hemiGroundColor = new THREE.Color(fromConfig.hemisphereGroundColor).lerp(
      new THREE.Color(toConfig.hemisphereGroundColor),
      t
    )
    environment.hemisphereLight.groundColor.copy(hemiGroundColor)
    
    environment.hemisphereLight.intensity = THREE.MathUtils.lerp(
      fromConfig.hemisphereIntensity,
      toConfig.hemisphereIntensity,
      t
    )
    
    const bgColor = new THREE.Color(fromConfig.backgroundColor).lerp(
      new THREE.Color(toConfig.backgroundColor),
      t
    )
    this.scene.background = bgColor
    
    const fromCount = fromConfig.particleCount || 0
    const toCount = toConfig.particleCount || 0
    
    if (toConfig.name === 'rainy' || fromConfig.name === 'rainy') {
      const showRain = t > 0.5 ? toConfig.name === 'rainy' : fromConfig.name === 'rainy'
      this.rainParticles.visible = showRain || (fromConfig.name === 'rainy' && t < 1)
      
      if (this.rainParticles.visible) {
        const count = Math.round(THREE.MathUtils.lerp(fromCount, toCount, t))
        this.rainParticles.geometry.setDrawRange(0, Math.max(0, count))
        this.rainParticles.material.uniforms.uSize.value = THREE.MathUtils.lerp(
          fromConfig.particleSize || 2,
          toConfig.particleSize || 2,
          t
        )
      }
    }
    
    if (toConfig.name === 'snowy' || fromConfig.name === 'snowy') {
      const showSnow = t > 0.5 ? toConfig.name === 'snowy' : fromConfig.name === 'snowy'
      this.snowParticles.visible = showSnow || (fromConfig.name === 'snowy' && t < 1)
      
      if (this.snowParticles.visible) {
        const count = Math.round(THREE.MathUtils.lerp(fromCount, toCount, t))
        this.snowParticles.geometry.setDrawRange(0, Math.max(0, count))
        this.snowParticles.material.uniforms.uSize.value = THREE.MathUtils.lerp(
          fromConfig.particleSize || 3,
          toConfig.particleSize || 3,
          t
        )
      }
    }
    
    if (toConfig.fogDensity > 0 || fromConfig.fogDensity > 0) {
      const fogDensity = THREE.MathUtils.lerp(
        fromConfig.fogDensity,
        toConfig.fogDensity,
        t
      )
      const fogColor = new THREE.Color(fromConfig.fogColor).lerp(
        new THREE.Color(toConfig.fogColor),
        t
      )
      
      if (fogDensity > 0.001) {
        if (this.scene.fog) {
          this.scene.fog.density = fogDensity
          this.scene.fog.color.copy(fogColor)
        } else {
          this.scene.fog = new THREE.FogExp2(fogColor, fogDensity)
        }
      } else {
        this.scene.fog = null
      }
    }
  }
  
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }
  
  update() {
    if (!this.time) return
    
    const delta = this.time.delta / 1000
    
    this.lerpWeather(delta)
    
    const cameraPosition = this.camera?.instance?.position
    if (!cameraPosition) return
    
    const elapsedTime = this.time.elapsed / 1000
    
    if (this.rainParticles.visible) {
      this.rainParticles.material.uniforms.uTime.value = elapsedTime
      this.rainParticles.material.uniforms.uCameraPosition.value.copy(cameraPosition)
    }
    
    if (this.snowParticles.visible) {
      this.snowParticles.material.uniforms.uTime.value = elapsedTime
      this.snowParticles.material.uniforms.uCameraPosition.value.copy(cameraPosition)
    }
  }
  
  dispose() {
    if (this.rainParticles) {
      this.rainParticles.geometry.dispose()
      this.rainParticles.material.dispose()
      this.scene.remove(this.rainParticles)
    }
    
    if (this.snowParticles) {
      this.snowParticles.geometry.dispose()
      this.snowParticles.material.dispose()
      this.scene.remove(this.snowParticles)
    }
    
    eventBus.off('weather:change')
  }
}
