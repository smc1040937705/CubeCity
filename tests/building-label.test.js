import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as THREE from 'three'
import BuildingLabel from '../src/js/components/building-label.js'

// Mock Experience 类
vi.mock('../src/js/experience.js', () => {
  return {
    default: class MockExperience {
      constructor() {
        if (!MockExperience.instance) {
          MockExperience.instance = this
          this.scene = new THREE.Scene()
          this.camera = { instance: new THREE.PerspectiveCamera() }
          this.canvas = document.createElement('canvas')
        }
        return MockExperience.instance
      }
      static getInstance() {
        if (!MockExperience.instance) {
          MockExperience.instance = new MockExperience()
        }
        return MockExperience.instance
      }
    },
  }
})

describe('BuildingLabel', () => {
  let label
  let parent

  beforeEach(() => {
    parent = new THREE.Object3D()
  })

  afterEach(() => {
    if (label) {
      label.destroy()
      label = null
    }
  })

  describe('构造函数', () => {
    it('应该使用默认参数创建 BuildingLabel', () => {
      label = new BuildingLabel()

      expect(label).toBeDefined()
      expect(label.options.name).toBe('建筑')
      expect(label.options.level).toBe(1)
      expect(label.options.coinRate).toBe(0)
      expect(label.options.population).toBe(0)
      expect(label.options.maxPopulation).toBe(0)
      expect(label.options.status).toBeNull()
    })

    it('应该使用自定义参数创建 BuildingLabel', () => {
      const options = {
        name: '住宅',
        level: 2,
        coinRate: 5,
        population: 12,
        maxPopulation: 15,
        status: 'normal',
        offsetY: 2.5,
      }
      label = new BuildingLabel(options)

      expect(label.options.name).toBe('住宅')
      expect(label.options.level).toBe(2)
      expect(label.options.coinRate).toBe(5)
      expect(label.options.population).toBe(12)
      expect(label.options.maxPopulation).toBe(15)
      expect(label.options.status).toBe('normal')
      expect(label.options.offsetY).toBe(2.5)
    })

    it('应该创建 Canvas 和纹理', () => {
      label = new BuildingLabel()

      expect(label.canvas).toBeDefined()
      expect(label.canvas.width).toBe(256)
      expect(label.canvas.height).toBe(128)
      expect(label.ctx).toBeDefined()
      expect(label.texture).toBeInstanceOf(THREE.CanvasTexture)
    })

    it('应该创建 Sprite 对象', () => {
      label = new BuildingLabel()

      expect(label.sprite).toBeInstanceOf(THREE.Sprite)
      expect(label.material).toBeInstanceOf(THREE.SpriteMaterial)
      expect(label.material.transparent).toBe(true)
      expect(label.material.depthTest).toBe(false)
      expect(label.material.depthWrite).toBe(false)
    })
  })

  describe('draw 方法', () => {
    it('应该绘制建筑名称和等级', () => {
      label = new BuildingLabel({ name: '住宅', level: 3 })

      // 验证 Canvas 被绘制（通过检查 texture.needsUpdate）
      expect(label.texture.needsUpdate).toBe(true)
    })

    it('应该绘制金币产出速率', () => {
      label = new BuildingLabel({ coinRate: 10 })

      expect(label.texture.needsUpdate).toBe(true)
    })

    it('应该绘制居民数量', () => {
      label = new BuildingLabel({ population: 8, maxPopulation: 20 })

      expect(label.texture.needsUpdate).toBe(true)
    })

    it('应该绘制状态图标', () => {
      label = new BuildingLabel({ status: 'upgrade' })

      expect(label.texture.needsUpdate).toBe(true)
    })
  })

  describe('getStatusEmoji 方法', () => {
    beforeEach(() => {
      label = new BuildingLabel()
    })

    it('应该返回正确的中文状态 emoji', () => {
      expect(label.getStatusEmoji('normal')).toBe('✅')
      expect(label.getStatusEmoji('crowded')).toBe('⚠️')
      expect(label.getStatusEmoji('no-power')).toBe('⚡')
      expect(label.getStatusEmoji('no-road')).toBe('🚫')
      expect(label.getStatusEmoji('happy')).toBe('😊')
      expect(label.getStatusEmoji('sad')).toBe('😢')
      expect(label.getStatusEmoji('upgrade')).toBe('⬆️')
    })

    it('应该对未知状态返回默认 emoji', () => {
      expect(label.getStatusEmoji('unknown')).toBe('ℹ️')
    })
  })

  describe('update 方法', () => {
    it('应该更新标识牌数据', () => {
      label = new BuildingLabel({ status: 'normal' })

      // 重置标记
      label.texture.needsUpdate = false

      label.update({ status: 'upgrade' })

      expect(label.options.status).toBe('upgrade')
      expect(label.texture.needsUpdate).toBe(true)
    })

    it('不应该在数据未改变时重绘', () => {
      label = new BuildingLabel({ status: 'normal' })

      // 重置标记
      label.texture.needsUpdate = false

      label.update({ status: 'normal' })

      expect(label.texture.needsUpdate).toBe(false)
    })
  })

  describe('位置控制', () => {
    it('应该设置 Sprite 位置', () => {
      label = new BuildingLabel({ offsetY: 2 })
      const position = new THREE.Vector3(10, 5, 10)

      label.setPosition(position)

      expect(label.sprite.position.x).toBe(10)
      expect(label.sprite.position.y).toBe(7) // 5 + 2
      expect(label.sprite.position.z).toBe(10)
    })

    it('应该添加到父对象', () => {
      label = new BuildingLabel()

      label.addTo(parent)

      expect(parent.children).toContain(label.sprite)
    })

    it('应该从父对象移除', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      label.removeFromParent()

      expect(parent.children).not.toContain(label.sprite)
    })
  })

  describe('可见性控制', () => {
    it('应该显示标识牌', () => {
      label = new BuildingLabel()
      label.isVisible = false
      label.material.opacity = 0

      label.show()

      expect(label.isVisible).toBe(true)
    })

    it('应该隐藏标识牌', () => {
      label = new BuildingLabel()
      label.isVisible = true

      label.hide()

      // 注意：hide 会触发动画，不会立即改变 isVisible
      expect(label.fadeTween).toBeDefined()
    })

    it('应该设置全局可见性', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      label.setGlobalVisible(false)
      expect(label.sprite.visible).toBe(false)

      label.setGlobalVisible(true)
      expect(label.sprite.visible).toBe(true)
    })
  })

  describe('悬停效果', () => {
    it('应该在悬停时放大', () => {
      label = new BuildingLabel()
      const initialScale = label.sprite.scale.x

      label.setHovered(true)

      // 动画会在下一帧执行，这里检查目标值是否设置
      expect(label.isHovered).toBe(true)
    })

    it('应该在取消悬停时恢复大小', () => {
      label = new BuildingLabel()
      label.setHovered(true)
      label.setHovered(false)

      expect(label.isHovered).toBe(false)
    })

    it('不应该重复设置相同悬停状态', () => {
      label = new BuildingLabel()
      label.setHovered(true)

      // 第二次设置相同状态不应该触发任何操作
      label.setHovered(true)

      expect(label.isHovered).toBe(true)
    })
  })

  describe('销毁', () => {
    it('应该正确销毁并释放资源', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      const materialDisposeSpy = vi.spyOn(label.material, 'dispose')
      const textureDisposeSpy = vi.spyOn(label.texture, 'dispose')

      label.destroy()

      expect(materialDisposeSpy).toHaveBeenCalled()
      expect(textureDisposeSpy).toHaveBeenCalled()
      expect(parent.children).not.toContain(label.sprite)
      expect(label.material).toBeNull()
      expect(label.texture).toBeNull()
      expect(label.sprite).toBeNull()
    })

    it('应该停止动画', () => {
      label = new BuildingLabel()
      label.fadeTween = { kill: vi.fn() }

      label.destroy()

      expect(label.fadeTween.kill).toHaveBeenCalled()
    })
  })
})
