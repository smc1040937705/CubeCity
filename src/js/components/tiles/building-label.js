import { BUILDING_DATA } from '@/constants/constants.js'
import gsap from 'gsap'
import * as THREE from 'three'

const LABEL_CONFIG = {
  canvasWidth: 256,
  canvasHeight: 128,
  background: 'rgba(0, 0, 0, 0.7)',
  borderRadius: 12,
  padding: 12,
  fontSize: 18,
  titleFontSize: 22,
  lineHeight: 24,
  yOffset: 1.2,
  fadeInDuration: 0.3,
  fadeOutDuration: 0.3,
  hoverScale: 1.5,
}

const STATUS_ICONS = {
  normal: '✓',
  crowded: '👥',
  missingPower: '⚡',
  missingRoad: '🛣️',
  pollution: '💨',
  happy: '😊',
  sad: '😢',
}

export default class BuildingLabel {
  constructor(building) {
    this.building = building

    this.sprite = null
    this.canvas = null
    this.ctx = null
    this.texture = null
    this.isVisible = false
    this.isHovered = false
    this.originalScale = 1

    this._initCanvas()
    this._createSprite()
    this._updateContent()
  }

  get experience() {
    return window.Experience
  }

  get scene() {
    return this.experience?.scene
  }

  get camera() {
    return this.experience?.camera
  }

  get gameState() {
    return this.experience?.gameState
  }

  _initCanvas() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = LABEL_CONFIG.canvasWidth
    this.canvas.height = LABEL_CONFIG.canvasHeight
    this.ctx = this.canvas.getContext('2d')
  }

  _createSprite() {
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace

    const material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    })

    this.sprite = new THREE.Sprite(material)
    this.sprite.name = `building-label-${this.building.type}`
    this.sprite.raycast = () => {}
    this.sprite.scale.set(1.5, 0.75, 1)

    this._updatePosition()
    this.sprite.material.opacity = 0
  }

  _updatePosition() {
    if (!this.building.mesh)
      return

    const box = new THREE.Box3().setFromObject(this.building.mesh)
    const height = box.max.y
    this.sprite.position.set(0, height + LABEL_CONFIG.yOffset, 0)
  }

  _drawRoundedRect(x, y, width, height, radius) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + width - radius, y)
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
    ctx.lineTo(x + width, y + height - radius)
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
    ctx.lineTo(x + radius, y + height)
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
    ctx.closePath()
  }

  _updateContent() {
    const ctx = this.ctx
    const { canvasWidth, canvasHeight, background, borderRadius, padding, fontSize, titleFontSize, lineHeight } = LABEL_CONFIG

    ctx.clearRect(0, 0, canvasWidth, canvasHeight)

    this._drawRoundedRect(0, 0, canvasWidth, canvasHeight, borderRadius)
    ctx.fillStyle = background
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.lineWidth = 2
    ctx.stroke()

    const buildingData = BUILDING_DATA[this.building.type]
    const levelData = buildingData?.levels?.[this.building.level] || {}

    const language = this.gameState?.language || 'zh'
    const buildingName = buildingData?.name?.[language] || this.building.type
    const displayName = levelData?.displayName?.[language] || buildingName

    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${titleFontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(`${displayName} Lv.${this.building.level}`, padding, padding)

    let currentY = padding + titleFontSize + 8

    const coinOutput = levelData.coinOutput || 0
    if (coinOutput > 0) {
      ctx.font = `${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      ctx.fillStyle = '#FFD700'
      ctx.fillText(`💰 +${coinOutput}/s`, padding, currentY)
      currentY += lineHeight
    }

    const maxPopulation = levelData.maxPopulation || 0
    if (maxPopulation > 0) {
      ctx.font = `${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      ctx.fillStyle = '#90EE90'
      const populationText = `👤 ${maxPopulation}/${maxPopulation}`
      ctx.fillText(populationText, padding, currentY)
      currentY += lineHeight
    }

    const powerUsage = levelData.powerUsage || 0
    const powerOutput = levelData.powerOutput || 0
    if (powerUsage > 0 || powerOutput > 0) {
      ctx.font = `${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      if (powerOutput > 0) {
        ctx.fillStyle = '#00BFFF'
        ctx.fillText(`⚡ +${powerOutput}`, padding, currentY)
      }
      else if (powerUsage > 0) {
        ctx.fillStyle = '#FFA500'
        ctx.fillText(`⚡ -${powerUsage}`, padding, currentY)
      }
      currentY += lineHeight
    }

    const statusIcon = this._getStatusIcon()
    if (statusIcon) {
      ctx.font = `${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      ctx.fillStyle = '#ffffff'
      ctx.fillText(statusIcon, padding, currentY)
    }

    this.texture.needsUpdate = true
  }

  _getStatusIcon() {
    const activeDebuffs = this.building.activeDebuffs || []
    const activeBuffs = this.building.activeBuffs || []

    if (activeDebuffs.length > 0) {
      const debuffType = activeDebuffs[0].statusType
      switch (debuffType) {
        case 'MISSING_POWER':
          return STATUS_ICONS.missingPower
        case 'MISSING_ROAD':
          return STATUS_ICONS.missingRoad
        case 'OVER_POPULATION':
          return STATUS_ICONS.crowded
        case 'MISSING_POLLUTION':
        case 'POLLUTION':
          return STATUS_ICONS.pollution
        case 'SAD':
          return STATUS_ICONS.sad
        default:
          return '⚠️'
      }
    }

    if (activeBuffs.length > 0) {
      const buffType = activeBuffs[0].statusType
      if (buffType === 'HAPPY' || buffType === 'POWER_BOOST' || buffType === 'ECONOMY_BOOST') {
        return STATUS_ICONS.happy
      }
    }

    return STATUS_ICONS.normal
  }

  show() {
    if (this.isVisible)
      return

    this.isVisible = true
    if (this.sprite && this.sprite.material) {
      gsap.to(this.sprite.material, {
        opacity: 1,
        duration: LABEL_CONFIG.fadeInDuration,
        ease: 'power2.out',
      })
    }
  }

  hide() {
    if (!this.isVisible)
      return

    this.isVisible = false
    if (this.sprite && this.sprite.material) {
      gsap.to(this.sprite.material, {
        opacity: 0,
        duration: LABEL_CONFIG.fadeOutDuration,
        ease: 'power2.in',
      })
    }
  }

  setHovered(hovered) {
    if (this.isHovered === hovered)
      return

    this.isHovered = hovered
    const targetScale = hovered ? LABEL_CONFIG.hoverScale : this.originalScale

    if (this.sprite) {
      gsap.to(this.sprite.scale, {
        x: 1.5 * targetScale,
        y: 0.75 * targetScale,
        z: targetScale,
        duration: 0.2,
        ease: 'power2.out',
      })
    }
  }

  attachToMesh(mesh) {
    if (mesh && this.sprite) {
      mesh.add(this.sprite)
      this._updatePosition()
      this.show()
    }
  }

  detachFromMesh(mesh) {
    if (mesh && this.sprite && this.sprite.parent === mesh) {
      mesh.remove(this.sprite)
    }
  }

  update() {
    this._updateContent()
    this._updatePosition()
  }

  updateVisibility(globalVisible) {
    if (globalVisible && !this.isVisible) {
      this.show()
    }
    else if (!globalVisible && this.isVisible) {
      this.hide()
    }
  }

  dispose() {
    this.hide()

    if (this.sprite) {
      if (this.sprite.parent) {
        this.sprite.parent.remove(this.sprite)
      }
      if (this.sprite.material) {
        this.sprite.material.dispose()
      }
      this.sprite = null
    }

    if (this.texture) {
      this.texture.dispose()
      this.texture = null
    }

    this.canvas = null
    this.ctx = null
    this.building = null
  }
}
