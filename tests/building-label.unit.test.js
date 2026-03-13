/**
 * BuildingLabel 单元测试
 * 使用原生 JavaScript 测试方式
 */

import * as THREE from 'three'
import BuildingLabel from '../src/js/components/building-label.js'

// 模拟 Experience 类
const mockExperience = {
  scene: new THREE.Scene(),
  camera: {
    instance: new THREE.PerspectiveCamera()
  },
  canvas: document.createElement('canvas')
}

// 模拟模块
jest.mock('../src/js/experience.js', () => ({
  __esModule: true,
  default: class {
    constructor() {
      return mockExperience
    }
  }
}))

describe('BuildingLabel 单元测试', () => {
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

  describe('基本功能测试', () => {
    test('应该正确创建 BuildingLabel 实例', () => {
      label = new BuildingLabel({
        name: '测试建筑',
        level: 2,
        coinRate: 10,
        population: 5,
        maxPopulation: 20,
        status: 'normal'
      })

      expect(label).toBeTruthy()
      expect(label.options.name).toBe('测试建筑')
      expect(label.options.level).toBe(2)
      expect(label.options.coinRate).toBe(10)
      expect(label.options.population).toBe(5)
      expect(label.options.maxPopulation).toBe(20)
      expect(label.options.status).toBe('normal')
    })

    test('应该创建有效的 Canvas 纹理', () => {
      label = new BuildingLabel({ name: '住宅', level: 1 })

      expect(label.canvas).toBeInstanceOf(HTMLCanvasElement)
      expect(label.canvas.width).toBe(256)
      expect(label.canvas.height).toBe(128)
      expect(label.texture).toBeInstanceOf(THREE.CanvasTexture)
    })

    test('应该创建 Sprite 对象', () => {
      label = new BuildingLabel({ name: '商店', level: 1 })

      expect(label.sprite).toBeInstanceOf(THREE.Sprite)
      expect(label.material).toBeInstanceOf(THREE.SpriteMaterial)
      expect(label.sprite.scale.x).toBeGreaterThan(0)
      expect(label.sprite.scale.y).toBeGreaterThan(0)
    })
  })

  describe('状态图标测试', () => {
    test('应该返回正确的状态 emoji', () => {
      label = new BuildingLabel()

      expect(label.getStatusEmoji('normal')).toBe('✅')
      expect(label.getStatusEmoji('crowded')).toBe('⚠️')
      expect(label.getStatusEmoji('no-power')).toBe('⚡')
      expect(label.getStatusEmoji('no-road')).toBe('🚫')
      expect(label.getStatusEmoji('happy')).toBe('😊')
      expect(label.getStatusEmoji('sad')).toBe('😢')
      expect(label.getStatusEmoji('upgrade')).toBe('⬆️')
    })

    test('未知状态应该返回默认 emoji', () => {
      label = new BuildingLabel()

      expect(label.getStatusEmoji('unknown')).toBe('ℹ️')
      expect(label.getStatusEmoji(null)).toBe('ℹ️')
      expect(label.getStatusEmoji(undefined)).toBe('ℹ️')
    })
  })

  describe('位置控制测试', () => {
    test('应该正确设置位置', () => {
      label = new BuildingLabel({ offsetY: 2 })
      const position = new THREE.Vector3(10, 5, 10)

      label.setPosition(position)

      expect(label.sprite.position.x).toBe(10)
      expect(label.sprite.position.y).toBe(7) // 5 + 2
      expect(label.sprite.position.z).toBe(10)
    })

    test('应该正确添加到父对象', () => {
      label = new BuildingLabel()

      label.addTo(parent)

      expect(parent.children).toContain(label.sprite)
    })

    test('应该正确从父对象移除', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      label.removeFromParent()

      expect(parent.children).not.toContain(label.sprite)
    })
  })

  describe('数据更新测试', () => {
    test('应该更新标识牌数据', () => {
      label = new BuildingLabel({ status: 'normal' })
      
      // 重置 needsUpdate 标志
      label.texture.needsUpdate = false
      
      label.update({ status: 'upgrade' })

      expect(label.options.status).toBe('upgrade')
      expect(label.texture.needsUpdate).toBe(true)
    })

    test('数据未改变时不应该重绘', () => {
      label = new BuildingLabel({ status: 'normal' })
      
      // 重置 needsUpdate 标志
      label.texture.needsUpdate = false
      
      label.update({ status: 'normal' })

      expect(label.texture.needsUpdate).toBe(false)
    })
  })

  describe('可见性控制测试', () => {
    test('应该显示标识牌', () => {
      label = new BuildingLabel()
      label.isVisible = false
      label.material.opacity = 0

      label.show()

      expect(label.isVisible).toBe(true)
    })

    test('应该设置全局可见性', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      label.setGlobalVisible(false)
      expect(label.sprite.visible).toBe(false)

      label.setGlobalVisible(true)
      expect(label.sprite.visible).toBe(true)
    })
  })

  describe('悬停效果测试', () => {
    test('应该设置悬停状态', () => {
      label = new BuildingLabel()

      expect(label.isHovered).toBe(false)

      label.setHovered(true)
      expect(label.isHovered).toBe(true)

      label.setHovered(false)
      expect(label.isHovered).toBe(false)
    })

    test('重复设置相同状态不应该触发操作', () => {
      label = new BuildingLabel()
      label.setHovered(true)

      // 再次设置相同状态
      label.setHovered(true)

      expect(label.isHovered).toBe(true)
    })
  })

  describe('销毁测试', () => {
    test('应该正确销毁并释放资源', () => {
      label = new BuildingLabel()
      label.addTo(parent)

      const materialDisposeSpy = jest.spyOn(label.material, 'dispose')
      const textureDisposeSpy = jest.spyOn(label.texture, 'dispose')

      label.destroy()

      expect(materialDisposeSpy).toHaveBeenCalled()
      expect(textureDisposeSpy).toHaveBeenCalled()
      expect(parent.children).not.toContain(label.sprite)
    })

    test('销毁后应该清理所有引用', () => {
      label = new BuildingLabel()
      label.destroy()

      expect(label.material).toBeNull()
      expect(label.texture).toBeNull()
      expect(label.sprite).toBeNull()
    })
  })

  describe('Canvas 绘制测试', () => {
    test('应该绘制圆角矩形背景', () => {
      label = new BuildingLabel()
      
      // 验证 Canvas 有内容（通过检查像素数据）
      const ctx = label.ctx
      const imageData = ctx.getImageData(0, 0, label.canvas.width, label.canvas.height)
      
      // 应该有一些非透明像素
      let hasNonTransparentPixel = false
      for (let i = 3; i < imageData.data.length; i += 4) {
        if (imageData.data[i] > 0) {
          hasNonTransparentPixel = true
          break
        }
      }
      
      expect(hasNonTransparentPixel).toBe(true)
    })

    test('应该正确绘制所有信息', () => {
      label = new BuildingLabel({
        name: '住宅',
        level: 2,
        coinRate: 5,
        population: 12,
        maxPopulation: 15,
        status: 'upgrade'
      })

      // 验证 texture 被标记为需要更新
      expect(label.texture.needsUpdate).toBe(true)
    })
  })
})

// 运行测试
console.log('BuildingLabel 单元测试已加载')
