import * as THREE from 'three'
import Experience from '../experience.js'
import gsap from 'gsap'

/**
 * 建筑悬浮标识牌类
 * 使用 Canvas 动态生成纹理，通过 Sprite 始终面向相机
 */
export default class BuildingLabel {
  /**
   * @param {Object} options - 配置选项
   * @param {string} options.name - 建筑名称
   * @param {number} options.level - 建筑等级
   * @param {number} options.coinRate - 金币产出速率
   * @param {number} options.population - 当前居民数量
   * @param {number} options.maxPopulation - 最大居民容量
   * @param {string} options.status - 状态图标类型
   * @param {number} options.offsetY - Y轴偏移量（相对于建筑顶部）
   */
  constructor(options = {}) {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.camera = this.experience.camera

    // 配置参数
    this.options = {
      name: options.name || '建筑',
      level: options.level || 1,
      coinRate: options.coinRate || 0,
      population: options.population || 0,
      maxPopulation: options.maxPopulation || 0,
      status: options.status || null,
      offsetY: options.offsetY || 2,
    }

    // Canvas 尺寸
    this.canvasWidth = 256
    this.canvasHeight = 128

    // 缩放配置
    this.baseScale = 2
    this.hoverScale = 2.4 // 1.2倍放大
    this.currentScale = this.baseScale

    // 动画状态
    this.isVisible = true
    this.isHovered = false
    this.fadeTween = null

    // 创建 Canvas 和纹理
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.canvasWidth
    this.canvas.height = this.canvasHeight
    this.ctx = this.canvas.getContext('2d')

    // 创建纹理和材质
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.minFilter = THREE.LinearFilter
    this.texture.magFilter = THREE.LinearFilter

    // 创建 Sprite 材质
    this.material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    })

    // 创建 Sprite 对象
    this.sprite = new THREE.Sprite(this.material)
    this.sprite.scale.set(this.baseScale, this.baseScale * 0.5, 1)

    // 初始绘制
    this.draw()

    // 淡入动画
    this.fadeIn()
  }

  /**
   * 绘制标识牌内容到 Canvas
   */
  draw() {
    const ctx = this.ctx
    const width = this.canvasWidth
    const height = this.canvasHeight

    // 清空画布
    ctx.clearRect(0, 0, width, height)

    // 绘制背景 - 半透明圆角矩形
    const padding = 8
    const cornerRadius = 12
    const bgX = padding
    const bgY = padding
    const bgWidth = width - padding * 2
    const bgHeight = height - padding * 2

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
    this.drawRoundRect(ctx, bgX, bgY, bgWidth, bgHeight, cornerRadius)
    ctx.fill()

    // 绘制边框
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.lineWidth = 2
    ctx.stroke()

    // 设置文字样式
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'

    // 绘制建筑名称和等级
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px Arial, "Microsoft YaHei", sans-serif'
    const nameText = `${this.options.name} Lv.${this.options.level}`
    ctx.fillText(nameText, 20, 30)

    // 绘制金币产出速率
    if (this.options.coinRate > 0) {
      ctx.font = '16px Arial, "Microsoft YaHei", sans-serif'
      ctx.fillStyle = '#ffd700' // 金色
      ctx.fillText(`💰 +${this.options.coinRate}/s`, 20, 55)
    }

    // 绘制居民数量
    if (this.options.maxPopulation > 0) {
      ctx.font = '16px Arial, "Microsoft YaHei", sans-serif'
      ctx.fillStyle = '#87ceeb' // 浅蓝色
      const popText = `👤 ${this.options.population}/${this.options.maxPopulation}`
      ctx.fillText(popText, 20, 78)
    }

    // 绘制状态图标
    if (this.options.status) {
      const statusEmoji = this.getStatusEmoji(this.options.status)
      ctx.font = '24px Arial, sans-serif'
      ctx.fillText(statusEmoji, width - 45, height / 2)
    }

    // 更新纹理
    this.texture.needsUpdate = true
  }

  /**
   * 绘制圆角矩形
   */
  drawRoundRect(ctx, x, y, width, height, radius) {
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

  /**
   * 获取状态对应的 emoji
   */
  getStatusEmoji(status) {
    const emojiMap = {
      'normal': '✅',
      'crowded': '⚠️',
      'no-power': '⚡',
      'no-road': '🚫',
      'happy': '😊',
      'sad': '😢',
      'upgrade': '⬆️',
    }
    return emojiMap[status] || 'ℹ️'
  }

  /**
   * 更新标识牌数据
   * @param {Object} newOptions - 新的配置选项
   */
  update(newOptions) {
    let needsRedraw = false

    for (const key in newOptions) {
      if (this.options[key] !== newOptions[key]) {
        this.options[key] = newOptions[key]
        needsRedraw = true
      }
    }

    if (needsRedraw) {
      this.draw()
    }
  }

  /**
   * 设置标识牌位置
   * @param {THREE.Vector3} position - 世界坐标位置
   */
  setPosition(position) {
    if (this.sprite) {
      this.sprite.position.copy(position)
      this.sprite.position.y += this.options.offsetY
    }
  }

  /**
   * 添加到场景
   * @param {THREE.Object3D} parent - 父对象
   */
  addTo(parent) {
    if (this.sprite && parent) {
      parent.add(this.sprite)
    }
  }

  /**
   * 从场景中移除
   */
  removeFromParent() {
    if (this.sprite && this.sprite.parent) {
      this.sprite.parent.remove(this.sprite)
    }
  }

  /**
   * 淡入动画
   */
  fadeIn() {
    if (this.fadeTween) {
      this.fadeTween.kill()
    }

    this.isVisible = true
    this.fadeTween = gsap.to(this.material, {
      opacity: 1,
      duration: 0.3,
      ease: 'power2.out',
    })
  }

  /**
   * 淡出动画
   * @param {Function} onComplete - 完成回调
   */
  fadeOut(onComplete) {
    if (this.fadeTween) {
      this.fadeTween.kill()
    }

    this.fadeTween = gsap.to(this.material, {
      opacity: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        this.isVisible = false
        if (onComplete) onComplete()
      },
    })
  }

  /**
   * 设置悬停状态
   * @param {boolean} hovered - 是否悬停
   */
  setHovered(hovered) {
    if (this.isHovered === hovered) return

    this.isHovered = hovered
    const targetScale = hovered ? this.hoverScale : this.baseScale

    gsap.to(this.sprite.scale, {
      x: targetScale,
      y: targetScale * 0.5,
      duration: 0.2,
      ease: 'power2.out',
    })
  }

  /**
   * 显示标识牌
   */
  show() {
    if (!this.isVisible) {
      this.fadeIn()
    }
  }

  /**
   * 隐藏标识牌
   */
  hide() {
    if (this.isVisible) {
      this.fadeOut()
    }
  }

  /**
   * 设置全局可见性（用于全局开关）
   * @param {boolean} visible - 是否可见
   */
  setGlobalVisible(visible) {
    this.sprite.visible = visible
  }

  /**
   * 销毁标识牌，释放资源
   */
  destroy() {
    // 停止动画
    if (this.fadeTween) {
      this.fadeTween.kill()
      this.fadeTween = null
    }

    // 从父对象移除
    this.removeFromParent()

    // 释放材质和纹理
    if (this.material) {
      this.material.dispose()
      this.material = null
    }

    if (this.texture) {
      this.texture.dispose()
      this.texture = null
    }

    // 清理 Canvas
    this.ctx = null
    this.canvas = null

    // 清理 Sprite
    if (this.sprite) {
      this.sprite = null
    }
  }
}
