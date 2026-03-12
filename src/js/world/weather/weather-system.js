import gsap from 'gsap'
import * as THREE from 'three'
import Experience from '../../experience.js'
import { eventBus } from '../../utils/event-bus.js'
import ParticleSystem from './particle-system.js'
import { WeatherConfig, WeatherEvents, WeatherType } from './weather-config.js'

/**
 * 天气系统主类
 * 管理天气状态切换、光照变化和粒子效果
 */
export default class WeatherSystem {
  constructor(environment = null) {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.environment = environment
    this.time = this.experience.time

    // 当前天气状态
    this.currentWeather = WeatherType.SUNNY
    this.isTransitioning = false

    // 粒子系统
    this.particleSystem = null

    // 雾效
    this.fog = null

    // 目标配置（用于过渡）
    this.targetConfig = null
    this.currentConfig = null

    // 初始化
    this.init()

    // 如果 environment 已传入，直接设置初始天气
    if (this.environment) {
      this.setupInitialWeather()
    }
  }

  init() {
    // 初始化雾效
    this.initFog()

    // 注册事件监听
    this.setupEventListeners()
  }

  initFog() {
    const config = WeatherConfig[WeatherType.SUNNY].fog
    this.fog = new THREE.Fog(config.color, config.near, config.far)
    this.scene.fog = this.fog
  }

  setupEventListeners() {
    // 监听天气切换事件
    eventBus.on('weather:change', ({ type, immediate = false }) => {
      this.changeWeather(type, immediate)
    })

    // 监听获取当前天气事件
    eventBus.on('weather:get', (callback) => {
      if (typeof callback === 'function') {
        callback(this.currentWeather)
      }
    })
  }

  setupInitialWeather() {
    // 设置初始天气为晴天
    this.applyWeatherConfig(WeatherType.SUNNY, true)
  }

  /**
   * 切换天气
   * @param {string} weatherType 天气类型
   * @param {boolean} immediate 是否立即切换（无过渡）
   */
  changeWeather(weatherType, immediate = false) {
    if (this.isTransitioning) {
      // eslint-disable-next-line no-console
      console.warn('[WeatherSystem] 天气正在切换中，请稍后再试')
      return
    }

    if (!WeatherConfig[weatherType]) {
      // eslint-disable-next-line no-console
      console.error(`[WeatherSystem] 未知的天气类型: ${weatherType}`)
      return
    }

    if (this.currentWeather === weatherType) {
      return
    }

    // 检查环境是否已初始化
    if (!this.environment) {
      // eslint-disable-next-line no-console
      console.warn('[WeatherSystem] 环境尚未初始化，使用立即切换模式')
      immediate = true
    }

    // eslint-disable-next-line no-console
    console.log(`[WeatherSystem] 切换天气: ${this.currentWeather} -> ${weatherType}`)

    // 发送天气开始切换事件
    eventBus.emit(WeatherEvents.WEATHER_CHANGING, {
      from: this.currentWeather,
      to: weatherType,
    })

    if (immediate) {
      this.applyWeatherConfig(weatherType, true)
      this.finalizeWeatherChange(weatherType)
    }
    else {
      this.transitionToWeather(weatherType)
    }
  }

  /**
   * 执行天气过渡动画
   */
  transitionToWeather(weatherType) {
    // 如果环境未初始化，直接应用配置
    if (!this.environment) {
      this.applyWeatherConfig(weatherType, true)
      this.finalizeWeatherChange(weatherType)
      return
    }

    this.isTransitioning = true
    const targetConfig = WeatherConfig[weatherType]
    const duration = WeatherConfig.general.transitionDuration

    // 创建过渡对象
    const transitionObj = {
      sunIntensity: this.environment.sunLight.intensity,
      ambientIntensity: this.environment.ambientLight.intensity,
      hemiIntensity: this.environment.hemisphereLight.intensity,
      fogNear: this.scene.fog.near,
      fogFar: this.scene.fog.far,
    }

    // 解析颜色
    const currentSunColor = this.environment.sunLight.color.clone()
    const targetSunColor = new THREE.Color(targetConfig.lighting.sunLight.color)

    const currentHemiSkyColor = this.environment.hemisphereLight.color.clone()
    const targetHemiSkyColor = new THREE.Color(targetConfig.lighting.hemisphereLight.skyColor)

    const currentHemiGroundColor = this.environment.hemisphereLight.groundColor.clone()
    const targetHemiGroundColor = new THREE.Color(targetConfig.lighting.hemisphereLight.groundColor)

    const currentFogColor = this.scene.fog.color.clone()
    const targetFogColor = new THREE.Color(targetConfig.fog.color)

    // 使用 GSAP 执行过渡动画
    gsap.to(transitionObj, {
      sunIntensity: targetConfig.lighting.sunLight.intensity,
      ambientIntensity: targetConfig.lighting.ambientLight.intensity,
      hemiIntensity: targetConfig.lighting.hemisphereLight.intensity,
      fogNear: targetConfig.fog.near,
      fogFar: targetConfig.fog.far,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        // 更新光照强度
        this.environment.sunLight.intensity = transitionObj.sunIntensity
        this.environment.ambientLight.intensity = transitionObj.ambientIntensity
        this.environment.hemisphereLight.intensity = transitionObj.hemiIntensity

        // 更新雾效范围
        this.scene.fog.near = transitionObj.fogNear
        this.scene.fog.far = transitionObj.fogFar

        // 插值颜色
        this.environment.sunLight.color.lerpColors(currentSunColor, targetSunColor, 0.05)
        this.environment.hemisphereLight.color.lerpColors(currentHemiSkyColor, targetHemiSkyColor, 0.05)
        this.environment.hemisphereLight.groundColor.lerpColors(currentHemiGroundColor, targetHemiGroundColor, 0.05)
        this.scene.fog.color.lerpColors(currentFogColor, targetFogColor, 0.05)
      },
      onComplete: () => {
        this.finalizeWeatherChange(weatherType)
      },
    })

    // 处理粒子系统过渡
    this.transitionParticles(weatherType, duration)
  }

  /**
   * 粒子系统过渡
   */
  transitionParticles(weatherType, duration) {
    const targetConfig = WeatherConfig[weatherType]
    const currentConfig = WeatherConfig[this.currentWeather]

    // 检查是否需要重新创建粒子系统（类型不同或从无到有）
    const needNewSystem = targetConfig.particles.enabled && (
      !this.particleSystem
      || !currentConfig.particles.enabled
      || currentConfig.particles.type !== targetConfig.particles.type
    )

    if (targetConfig.particles.enabled) {
      // 如果需要新的粒子系统，先销毁旧的
      if (needNewSystem && this.particleSystem) {
        this.particleSystem.dispose()
        this.particleSystem = null
      }

      // 创建新的粒子系统
      if (!this.particleSystem) {
        this.particleSystem = new ParticleSystem(targetConfig.particles)
      }
      else {
        // 更新现有粒子系统配置
        this.particleSystem.updateConfig(targetConfig.particles)
      }

      // 淡入粒子
      if (this.particleSystem.instancedMesh) {
        gsap.fromTo(
          this.particleSystem.instancedMesh.material,
          { opacity: 0 },
          { opacity: targetConfig.particles.opacity, duration: duration * 0.5 },
        )
      }
    }
    else {
      // 如果目标天气不需要粒子效果，淡出并清理
      if (this.particleSystem) {
        gsap.to(this.particleSystem.instancedMesh.material, {
          opacity: 0,
          duration: duration * 0.5,
          onComplete: () => {
            if (this.particleSystem) {
              this.particleSystem.setVisible(false)
            }
          },
        })
      }
    }
  }

  /**
   * 立即应用天气配置
   */
  applyWeatherConfig(weatherType, _immediate = false) {
    const config = WeatherConfig[weatherType]

    if (!this.environment) {
      // eslint-disable-next-line no-console
      console.warn('[WeatherSystem] 环境尚未初始化')
      return
    }

    // 应用光照配置
    this.environment.sunLight.color.set(config.lighting.sunLight.color)
    this.environment.sunLight.intensity = config.lighting.sunLight.intensity
    this.environment.sunLight.position.copy(config.lighting.sunLight.position)

    this.environment.ambientLight.color.setHex(config.lighting.ambientLight.color)
    this.environment.ambientLight.intensity = config.lighting.ambientLight.intensity

    this.environment.hemisphereLight.color.set(config.lighting.hemisphereLight.skyColor)
    this.environment.hemisphereLight.groundColor.set(config.lighting.hemisphereLight.groundColor)
    this.environment.hemisphereLight.intensity = config.lighting.hemisphereLight.intensity

    // 应用雾效配置
    this.scene.fog.color.set(config.fog.color)
    this.scene.fog.near = config.fog.near
    this.scene.fog.far = config.fog.far

    // 应用粒子效果
    if (config.particles.enabled) {
      // 检查是否需要重新创建粒子系统
      const needNewSystem = !this.particleSystem
        || this.currentConfig?.particles?.type !== config.particles.type

      if (needNewSystem) {
        if (this.particleSystem) {
          this.particleSystem.dispose()
        }
        this.particleSystem = new ParticleSystem(config.particles)
      }
      else {
        this.particleSystem.updateConfig(config.particles)
        this.particleSystem.setVisible(true)
      }
    }
    else if (this.particleSystem) {
      this.particleSystem.setVisible(false)
    }

    this.currentWeather = weatherType
    this.currentConfig = config

    // 发送天气切换完成事件
    eventBus.emit(WeatherEvents.WEATHER_CHANGED, {
      weather: weatherType,
      config,
    })
  }

  /**
   * 完成天气切换
   */
  finalizeWeatherChange(weatherType) {
    this.currentWeather = weatherType
    this.currentConfig = WeatherConfig[weatherType]
    this.isTransitioning = false

    // 发送过渡完成事件
    eventBus.emit(WeatherEvents.TRANSITION_COMPLETE, {
      weather: weatherType,
    })

    // eslint-disable-next-line no-console
    console.log(`[WeatherSystem] 天气切换完成: ${weatherType}`)
  }

  /**
   * 获取当前天气
   */
  getCurrentWeather() {
    return this.currentWeather
  }

  /**
   * 获取天气配置
   */
  getWeatherConfig(weatherType = null) {
    const type = weatherType || this.currentWeather
    return WeatherConfig[type]
  }

  /**
   * 更新（每帧调用）
   */
  update() {
    // 更新粒子系统
    if (this.particleSystem && this.currentConfig?.particles?.enabled) {
      this.particleSystem.update()
    }
  }

  /**
   * 销毁
   */
  dispose() {
    if (this.particleSystem) {
      this.particleSystem.dispose()
      this.particleSystem = null
    }

    if (this.fog) {
      this.scene.fog = null
      this.fog = null
    }

    // 移除事件监听
    eventBus.off('weather:change')
    eventBus.off('weather:get')
  }
}
