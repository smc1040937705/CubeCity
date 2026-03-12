import gsap from 'gsap'
import * as THREE from 'three'

import { WeatherConfig, WeatherType } from '../../constants/weather-config.js'
import Experience from '../experience.js'

let instance

export default class WeatherSystem {
  constructor() {
    if (instance) {
      return instance
    }
    instance = this

    this.experience = new Experience()
    this.scene = this.experience.scene
    this.camera = this.experience.camera
    this.time = this.experience.time
    this.eventBus = this.experience.eventBus

    this.currentWeather = WeatherType.SUNNY
    this.targetWeather = WeatherType.SUNNY

    this.particlePool = []
    this.activeParticles = []
    this.particleGeometry = null
    this.particleMaterial = null
    this.particleMesh = null

    this.transitionDuration = 2

    this.originalGroundMaterials = []

    this.init()
  }

  init() {
    this.createParticlePool()
    this.setupEventListeners()
    this.setWeather(WeatherType.SUNNY, true)
  }

  setupEventListeners() {
    this.eventBus.on('weather:change', (weatherType) => {
      this.setWeather(weatherType)
    })
  }

  createParticlePool() {
    const poolSize = WeatherConfig.particlePoolSize
    this.particleGeometry = new THREE.BufferGeometry()

    const positions = new Float32Array(poolSize * 3)
    const colors = new Float32Array(poolSize * 3)
    const sizes = new Float32Array(poolSize)
    const opacities = new Float32Array(poolSize)
    const particleTypes = new Float32Array(poolSize)

    for (let i = 0; i < poolSize; i++) {
      positions[i * 3] = 0
      positions[i * 3 + 1] = -100
      positions[i * 3 + 2] = 0

      colors[i * 3] = 1
      colors[i * 3 + 1] = 1
      colors[i * 3 + 2] = 1

      sizes[i] = 0.1
      opacities[i] = 0
      particleTypes[i] = 0

      this.particlePool.push({
        index: i,
        active: false,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        rotation: 0,
        rotationSpeed: 0,
      })
    }

    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    this.particleGeometry.setAttribute('opacity', new THREE.BufferAttribute(opacities, 1))
    this.particleGeometry.setAttribute('particleType', new THREE.BufferAttribute(particleTypes, 1))

    this.particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        pixelRatio: { value: window.devicePixelRatio || 1 },
        cameraZoom: { value: 1 },
        frustumSize: { value: 10 },
        viewportHeight: { value: window.innerHeight },
      },
      vertexShader: `
        attribute float size;
        attribute float opacity;
        attribute float particleType;
        attribute vec3 color;
        varying float vOpacity;
        varying float vParticleType;
        varying vec3 vColor;
        void main() {
          vOpacity = opacity;
          vParticleType = particleType;
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vec4 clipPosition = projectionMatrix * mvPosition;
          gl_PointSize = size * 10.0;
          gl_Position = clipPosition;
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        varying float vParticleType;
        varying vec3 vColor;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          if (vParticleType > 0.5) {
            gl_FragColor = vec4(vColor, vOpacity);
          } else {
            float r = length(uv);
            if (r > 0.5) discard;
            gl_FragColor = vec4(vColor, vOpacity);
          }
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      depthTest: false,
    })

    this.particleMesh = new THREE.Points(this.particleGeometry, this.particleMaterial)
    this.particleMesh.frustumCulled = false
    this.scene.add(this.particleMesh)
  }

  spawnParticle(config) {
    const inactiveParticle = this.particlePool.find(p => !p.active)
    if (!inactiveParticle)
      return null

    const area = WeatherConfig.spawnArea
    const target = this.camera.target || { x: 8, y: 0, z: 8 }
    const x = target.x + (Math.random() - 0.5) * area.x
    const y = 5 + Math.random() * 8
    const z = target.z + (Math.random() - 0.5) * area.z

    inactiveParticle.active = true
    inactiveParticle.position.set(x, y, z)
    inactiveParticle.velocity.set(
      (Math.random() - 0.5) * 0.1 + config.speed.x,
      -Math.abs(config.speed.y) * (0.8 + Math.random() * 0.4),
      (Math.random() - 0.5) * 0.1 + config.speed.z,
    )

    const sizeVariation = config.sizeVariation || 0
    const particleSize = config.size * (1 - sizeVariation + Math.random() * sizeVariation * 2)

    const positions = this.particleGeometry.attributes.position.array
    const colors = this.particleGeometry.attributes.color.array
    const sizes = this.particleGeometry.attributes.size.array
    const opacities = this.particleGeometry.attributes.opacity.array
    const particleTypes = this.particleGeometry.attributes.particleType.array

    const i = inactiveParticle.index
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z

    const color = new THREE.Color(config.color)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b

    sizes[i] = particleSize
    opacities[i] = config.opacity || 0.8
    particleTypes[i] = config.particleType || 0

    this.particleGeometry.attributes.position.needsUpdate = true
    this.particleGeometry.attributes.color.needsUpdate = true
    this.particleGeometry.attributes.size.needsUpdate = true
    this.particleGeometry.attributes.opacity.needsUpdate = true
    this.particleGeometry.attributes.particleType.needsUpdate = true

    if (config.rotation) {
      inactiveParticle.rotation = Math.random() * Math.PI * 2
      inactiveParticle.rotationSpeed = (Math.random() - 0.5) * 0.02
    }

    this.activeParticles.push(inactiveParticle)
    return inactiveParticle
  }

  resetParticle(particle) {
    particle.active = false
    particle.position.set(0, -100, 0)
    particle.velocity.set(0, 0, 0)
    particle.rotation = 0
    particle.rotationSpeed = 0

    const positions = this.particleGeometry.attributes.position.array
    const opacities = this.particleGeometry.attributes.opacity.array
    const i = particle.index
    positions[i * 3] = 0
    positions[i * 3 + 1] = -100
    positions[i * 3 + 2] = 0
    opacities[i] = 0

    this.particleGeometry.attributes.position.needsUpdate = true
    this.particleGeometry.attributes.opacity.needsUpdate = true

    this.activeParticles = this.activeParticles.filter(p => p !== particle)
  }

  clearAllParticles() {
    while (this.activeParticles.length > 0) {
      this.resetParticle(this.activeParticles[0])
    }
  }

  setWeather(weatherType, immediate = false) {
    if (!WeatherConfig[weatherType]) {
      console.warn(`Weather type ${weatherType} not found`)
      return
    }

    this.targetWeather = weatherType
    const config = WeatherConfig[weatherType]

    if (immediate) {
      this.applyWeatherSettings(config)
      this.currentWeather = weatherType
      this.updateParticleSystem()
    }
    else {
      this.transitionWeather(config)
    }
  }

  applyWeatherSettings(config) {
    const environment = this.experience.world?.environment
    if (!environment)
      return

    if (environment.sunLight) {
      environment.sunLight.color.set(config.sunLight.color)
      environment.sunLight.intensity = config.sunLight.intensity
    }

    if (environment.ambientLight) {
      environment.ambientLight.color.set(config.ambientLight.color)
      environment.ambientLight.intensity = config.ambientLight.intensity
    }

    if (environment.hemisphereLight) {
      environment.hemisphereLight.color.set(config.hemisphereLight.skyColor)
      environment.hemisphereLight.groundColor.set(config.hemisphereLight.groundColor)
      environment.hemisphereLight.intensity = config.hemisphereLight.intensity
    }

    this.scene.background = new THREE.Color(config.background)

    if (config.fog) {
      this.scene.fog = new THREE.FogExp2(config.fog.color, config.fog.density)
    }
    else {
      this.scene.fog = null
    }

    this.applyGroundReflection(config.groundReflection)
  }

  storeOriginalGroundMaterials() {
    if (this.originalGroundMaterials.length > 0)
      return

    this.scene.traverse((object) => {
      if (object.isMesh && object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          if (material.isMeshStandardMaterial) {
            this.originalGroundMaterials.push({
              material,
              roughness: material.roughness,
              metalness: material.metalness,
            })
          }
        })
      }
    })
  }

  applyGroundReflection(reflectionConfig) {
    if (!reflectionConfig) {
      this.restoreGroundMaterials()
      return
    }

    if (this.originalGroundMaterials.length === 0) {
      this.storeOriginalGroundMaterials()
    }

    this.scene.traverse((object) => {
      if (object.isMesh && object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          if (material.isMeshStandardMaterial) {
            material.roughness = reflectionConfig.roughness
            material.metalness = reflectionConfig.metalness
          }
        })
      }
    })
  }

  restoreGroundMaterials() {
    this.originalGroundMaterials.forEach(({ material, roughness, metalness }) => {
      if (material) {
        material.roughness = roughness
        material.metalness = metalness
      }
    })
  }

  transitionGroundReflection(targetConfig) {
    if (this.originalGroundMaterials.length === 0) {
      this.storeOriginalGroundMaterials()
    }

    const allMaterials = []
    this.scene.traverse((object) => {
      if (object.isMesh && object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => {
          if (material.isMeshStandardMaterial) {
            allMaterials.push(material)
          }
        })
      }
    })

    const targetRoughness = targetConfig?.groundReflection?.roughness ?? 0.5
    const targetMetalness = targetConfig?.groundReflection?.metalness ?? 0.1

    allMaterials.forEach((material) => {
      gsap.to(material, {
        roughness: targetRoughness,
        metalness: targetMetalness,
        duration: this.transitionDuration,
      })
    })
  }

  transitionWeather(targetConfig) {
    const environment = this.experience.world?.environment
    if (!environment)
      return

    const tl = gsap.timeline()

    tl.to(environment.sunLight.color, {
      r: new THREE.Color(targetConfig.sunLight.color).r,
      g: new THREE.Color(targetConfig.sunLight.color).g,
      b: new THREE.Color(targetConfig.sunLight.color).b,
      duration: this.transitionDuration,
    })
    tl.to(environment.sunLight, {
      intensity: targetConfig.sunLight.intensity,
      duration: this.transitionDuration,
    }, '<')

    tl.to(environment.ambientLight.color, {
      r: new THREE.Color(targetConfig.ambientLight.color).r,
      g: new THREE.Color(targetConfig.ambientLight.color).g,
      b: new THREE.Color(targetConfig.ambientLight.color).b,
      duration: this.transitionDuration,
    }, '<')
    tl.to(environment.ambientLight, {
      intensity: targetConfig.ambientLight.intensity,
      duration: this.transitionDuration,
    }, '<')

    tl.to(environment.hemisphereLight.color, {
      r: new THREE.Color(targetConfig.hemisphereLight.skyColor).r,
      g: new THREE.Color(targetConfig.hemisphereLight.skyColor).g,
      b: new THREE.Color(targetConfig.hemisphereLight.skyColor).b,
      duration: this.transitionDuration,
    }, '<')
    tl.to(environment.hemisphereLight.groundColor, {
      r: new THREE.Color(targetConfig.hemisphereLight.groundColor).r,
      g: new THREE.Color(targetConfig.hemisphereLight.groundColor).g,
      b: new THREE.Color(targetConfig.hemisphereLight.groundColor).b,
      duration: this.transitionDuration,
    }, '<')
    tl.to(environment.hemisphereLight, {
      intensity: targetConfig.hemisphereLight.intensity,
      duration: this.transitionDuration,
    }, '<')

    const currentBg = this.scene.background || new THREE.Color('#6990b8')
    tl.to(currentBg, {
      r: new THREE.Color(targetConfig.background).r,
      g: new THREE.Color(targetConfig.background).g,
      b: new THREE.Color(targetConfig.background).b,
      duration: this.transitionDuration,
      onUpdate: () => {
        this.scene.background = currentBg
      },
    }, '<')

    if (targetConfig.fog && this.scene.fog) {
      const targetFogColor = new THREE.Color(targetConfig.fog.color)
      tl.to(this.scene.fog.color, {
        r: targetFogColor.r,
        g: targetFogColor.g,
        b: targetFogColor.b,
        duration: this.transitionDuration,
      }, '<')
      tl.to(this.scene.fog, {
        density: targetConfig.fog.density,
        duration: this.transitionDuration,
      }, '<')
    }
    else if (targetConfig.fog) {
      this.scene.fog = new THREE.FogExp2(targetConfig.fog.color, 0)
      tl.to(this.scene.fog, {
        density: targetConfig.fog.density,
        duration: this.transitionDuration,
      }, '<')
    }
    else if (this.scene.fog) {
      tl.to(this.scene.fog, {
        density: 0,
        duration: this.transitionDuration,
        onComplete: () => {
          this.scene.fog = null
        },
      }, '<')
    }

    tl.call(() => {
      this.transitionGroundReflection(targetConfig)
    }, '<')

    tl.call(() => {
      this.currentWeather = this.targetWeather
      this.updateParticleSystem()
    })
  }

  updateParticleSystem() {
    const targetConfig = WeatherConfig[this.targetWeather]

    if (!targetConfig.particles) {
      this.clearAllParticles()
      return
    }

    const currentParticleType = this.activeParticles.length > 0
      ? this.particleGeometry.attributes.particleType.array[this.activeParticles[0].index]
      : -1
    const targetParticleType = targetConfig.particles.particleType || 0

    if (currentParticleType !== -1 && currentParticleType !== targetParticleType) {
      this.clearAllParticles()
    }

    const targetCount = targetConfig.particles.count
    const currentCount = this.activeParticles.length

    if (currentCount < targetCount) {
      for (let i = currentCount; i < targetCount; i++) {
        this.spawnParticle(targetConfig.particles)
      }
    }
    else if (currentCount > targetCount) {
      for (let i = currentCount - 1; i >= targetCount; i--) {
        this.resetParticle(this.activeParticles[i])
      }
    }
  }

  update() {
    if (!this.particleMesh)
      return

    const config = WeatherConfig[this.targetWeather]
    const particleConfig = config?.particles

    if (particleConfig) {
      while (this.activeParticles.length < particleConfig.count) {
        this.spawnParticle(particleConfig)
      }
    }



    const positions = this.particleGeometry.attributes.position.array
    const area = WeatherConfig.spawnArea

    for (let i = this.activeParticles.length - 1; i >= 0; i--) {
      const particle = this.activeParticles[i]

      particle.position.x += particle.velocity.x
      particle.position.y += particle.velocity.y
      particle.position.z += particle.velocity.z

      if (particle.rotationSpeed) {
        particle.rotation += particle.rotationSpeed
      }

      const target = this.camera.target || { x: 8, y: 0, z: 8 }
      const relX = particle.position.x - target.x
      const relZ = particle.position.z - target.z

      if (
        particle.position.y < 0
        || Math.abs(relX) > area.x * 0.75
        || Math.abs(relZ) > area.z * 0.75
      ) {
        particle.position.y = 5 + Math.random() * 8
        particle.position.x = target.x + (Math.random() - 0.5) * area.x
        particle.position.z = target.z + (Math.random() - 0.5) * area.z
      }

      const idx = particle.index
      positions[idx * 3] = particle.position.x
      positions[idx * 3 + 1] = particle.position.y
      positions[idx * 3 + 2] = particle.position.z
    }

    this.particleGeometry.attributes.position.needsUpdate = true
    this.particleGeometry.attributes.color.needsUpdate = true
    this.particleGeometry.attributes.size.needsUpdate = true
    this.particleGeometry.attributes.opacity.needsUpdate = true
    this.particleGeometry.attributes.particleType.needsUpdate = true
    this.particleMaterial.uniforms.time.value = this.time.elapsed * 0.001
    this.particleMaterial.uniforms.cameraZoom.value = this.camera.instance.zoom || 1
    this.particleMaterial.uniforms.frustumSize.value = this.camera.frustumSize || 10
    this.particleMaterial.uniforms.viewportHeight.value = window.innerHeight
  }

  dispose() {
    this.clearAllParticles()
    this.particleGeometry.dispose()
    this.particleMaterial.dispose()
    this.scene.remove(this.particleMesh)
  }
}
