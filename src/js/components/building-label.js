import { BUILDING_DATA } from '@/constants/constants.js'
import gsap from 'gsap'
import * as THREE from 'three'

export default class BuildingLabel {
  static canvas = null
  static ctx = null
  static globalVisible = true
  static allLabels = new Set()

  constructor(building, options = {}) {
    this.building = building
    this.options = {
      offsetY: 0.5,
      width: 512,
      height: 256,
      scale: 1.5,
      fontSize: 36,
      ...options,
    }

    this.sprite = null
    this.isVisible = true
    this.isHovered = false
    this.currentStatus = 'normal'

    this.initCanvas()
    this.createSprite()
    this.updatePosition()

    BuildingLabel.allLabels.add(this)
  }

  static initGlobalCanvas() {
    if (!BuildingLabel.canvas) {
      BuildingLabel.canvas = document.createElement('canvas')
      BuildingLabel.canvas.width = 512
      BuildingLabel.canvas.height = 256
      BuildingLabel.ctx = BuildingLabel.canvas.getContext('2d')
    }
  }

  initCanvas() {
    BuildingLabel.initGlobalCanvas()
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.options.width
    this.canvas.height = this.options.height
    this.ctx = this.canvas.getContext('2d')
  }

  createSprite() {
    this.updateTexture()

    const material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    })

    this.sprite = new THREE.Sprite(material)
    this.sprite.scale.set(this.options.scale, this.options.scale * 0.5, 1)
    this.sprite.raycast = () => {}
    this.sprite.userData.buildingLabel = this

    this.fadeIn()
  }

  getBuildingInfo() {
    const building = this.building
    const type = building.type
    const level = building.level
    const data = BUILDING_DATA[type]
    const levelData = data?.levels?.[level] || {}

    let name = data?.name?.zh || type
    if (level > 1) {
      name = `${name} Lv.${level}`
    }

    let coinOutput = levelData.coinOutput || 0
    if (typeof building.getEconomy === 'function') {
      const economy = building.getEconomy()
      if (economy > 0)
        coinOutput = economy
    }

    let population = 0
    const maxPopulation = levelData.maxPopulation || 0
    if (typeof building.getPopulation === 'function') {
      population = building.getPopulation()
    }

    let statusIcon = '✅'
    if (building.activeDebuffs && building.activeDebuffs.length > 0) {
      const debuff = building.activeDebuffs[0]
      const statusMap = {
        MISSING_ROAD: '🛣️',
        MISSING_POWER: '⚡',
        MISSING_POPULATION: '👥',
        OVER_POPULATION: '👥',
        MISSING_POLLUTION: '💨',
      }
      statusIcon = statusMap[debuff.statusType] || '⚠️'
    }
    else if (building.activeBuffs && building.activeBuffs.length > 0) {
      statusIcon = '✨'
    }

    return {
      name,
      coinOutput,
      population,
      maxPopulation,
      statusIcon,
    }
  }

  updateTexture() {
    const ctx = this.ctx
    const w = this.options.width
    const h = this.options.height

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 15)
    ctx.fill()

    const info = this.getBuildingInfo()
    const fontSize = this.options.fontSize

    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${fontSize}px Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'

    ctx.fillText(info.name, w / 2, 20)

    const coinText = `+${info.coinOutput}/s`
    ctx.fillText(`🪙 ${coinText}`, w / 2, 75)

    if (info.maxPopulation > 0) {
      const popText = `👤 ${info.population}/${info.maxPopulation}`
      ctx.fillText(popText, w / 2, 130)
    }

    ctx.font = `${fontSize + 8}px Arial, sans-serif`
    ctx.fillText(info.statusIcon, w / 2, 185)

    if (this.texture) {
      this.texture.needsUpdate = true
    }
    else {
      this.texture = new THREE.CanvasTexture(this.canvas)
      this.texture.colorSpace = THREE.SRGBColorSpace
      this.texture.minFilter = THREE.LinearFilter
      this.texture.magFilter = THREE.LinearFilter
      this.texture.generateMipmaps = false
    }
  }

  updatePosition() {
    if (!this.sprite || !this.building.mesh)
      return

    const box = new THREE.Box3().setFromObject(this.building.mesh)
    const height = box.max.y
    this.sprite.position.set(0, height + this.options.offsetY, 0)
  }

  setHover(hovered) {
    if (this.isHovered === hovered)
      return
    this.isHovered = hovered

    const baseScale = this.options.scale
    const targetScale = hovered ? baseScale * 1.5 : baseScale
    gsap.to(this.sprite.scale, {
      x: targetScale,
      y: targetScale * 0.5,
      duration: 0.2,
      ease: 'power2.out',
    })
  }

  fadeIn() {
    if (!this.sprite)
      return
    gsap.to(this.sprite.material, {
      opacity: BuildingLabel.globalVisible && this.isVisible ? 1 : 0,
      duration: 0.3,
      ease: 'power2.out',
    })
  }

  fadeOut(onComplete) {
    if (!this.sprite) {
      if (onComplete)
        onComplete()
      return
    }
    gsap.to(this.sprite.material, {
      opacity: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        if (onComplete)
          onComplete()
      },
    })
  }

  show() {
    this.isVisible = true
    if (BuildingLabel.globalVisible)
      this.fadeIn()
  }

  hide() {
    this.isVisible = false
    this.fadeOut()
  }

  update() {
    this.updateTexture()
    this.updatePosition()
  }

  dispose() {
    BuildingLabel.allLabels.delete(this)

    if (this.sprite) {
      if (this.sprite.parent) {
        this.sprite.parent.remove(this.sprite)
      }
      if (this.sprite.material) {
        this.sprite.material.dispose()
      }
    }

    if (this.texture) {
      this.texture.dispose()
    }

    this.sprite = null
    this.texture = null
    this.building = null
  }

  static setGlobalVisible(visible) {
    BuildingLabel.globalVisible = visible
    BuildingLabel.allLabels.forEach((label) => {
      if (visible && label.isVisible) {
        label.fadeIn()
      }
      else {
        label.fadeOut()
      }
    })
  }

  static toggleGlobalVisible() {
    BuildingLabel.setGlobalVisible(!BuildingLabel.globalVisible)
    return BuildingLabel.globalVisible
  }

  static updateAll() {
    BuildingLabel.allLabels.forEach((label) => {
      label.update()
    })
  }

  static disposeAll() {
    BuildingLabel.allLabels.forEach((label) => {
      label.dispose()
    })
    BuildingLabel.allLabels.clear()
  }
}

if (typeof window !== 'undefined') {
  window.BuildingLabel = BuildingLabel
}
