import { test, expect } from '@playwright/test'

test.describe('建筑悬浮标识牌功能测试', () => {
  test.beforeEach(async ({ page }) => {
    // 启动开发服务器并访问页面
    await page.goto('http://localhost:5173')
    // 等待页面加载完成
    await page.waitForSelector('canvas', { timeout: 10000 })
    // 等待资源加载
    await page.waitForTimeout(3000)
  })

  test('建筑应该显示悬浮标识牌', async ({ page }) => {
    // 点击建造模式
    await page.click('[data-testid="mode-build"]')
    
    // 选择住宅建筑
    await page.click('[data-testid="building-house"]')
    
    // 在地图上点击建造
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    
    // 等待建筑创建动画
    await page.waitForTimeout(1000)
    
    // 验证标识牌存在（通过检查 Canvas 渲染）
    const hasLabel = await page.evaluate(() => {
      // 检查场景中是否有 Sprite 对象
      const experience = window.experience
      if (!experience || !experience.world || !experience.world.city) return false
      
      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return true
          }
        }
      }
      return false
    })
    
    expect(hasLabel).toBe(true)
  })

  test('标识牌应该始终面向相机', async ({ page }) => {
    // 建造一个建筑
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(1000)
    
    // 旋转相机
    await canvas.dragTo(canvas, { 
      sourcePosition: { x: 200, y: 300 },
      targetPosition: { x: 600, y: 300 }
    })
    await page.waitForTimeout(500)
    
    // 验证标识牌仍然面向相机
    const isFacingCamera = await page.evaluate(() => {
      const experience = window.experience
      if (!experience || !experience.camera) return false
      
      const camera = experience.camera.instance
      for (const row of experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            const label = tile.buildingInstance.label
            // Sprite 应该始终面向相机
            return label.sprite.material.rotation === 0
          }
        }
      }
      return false
    })
    
    expect(isFacingCamera).toBe(true)
  })

  test('鼠标悬停时标识牌应该放大', async ({ page }) => {
    // 建造建筑
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(1000)
    
    // 记录初始缩放
    const initialScale = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return tile.buildingInstance.label.sprite.scale.x
          }
        }
      }
      return 0
    })
    
    // 鼠标悬停在建筑上
    await canvas.moveTo({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(300)
    
    // 验证悬停后缩放变大
    const hoverScale = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return tile.buildingInstance.label.sprite.scale.x
          }
        }
      }
      return 0
    })
    
    expect(hoverScale).toBeGreaterThan(initialScale)
  })

  test('全局开关可以隐藏/显示所有标识牌', async ({ page }) => {
    // 建造多个建筑
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    
    // 建造第一个建筑
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(500)
    
    // 建造第二个建筑
    await canvas.click({ position: { x: 500, y: 300 } })
    await page.waitForTimeout(500)
    
    // 验证标识牌可见
    let labelsVisible = await page.evaluate(() => {
      const city = window.experience.world.city
      let visibleCount = 0
      let totalCount = 0
      
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            totalCount++
            if (tile.buildingInstance.label.sprite.visible) {
              visibleCount++
            }
          }
        }
      }
      return { visibleCount, totalCount }
    })
    
    expect(labelsVisible.visibleCount).toBeGreaterThan(0)
    expect(labelsVisible.visibleCount).toBe(labelsVisible.totalCount)
    
    // 隐藏所有标识牌
    await page.evaluate(() => {
      window.experience.world.city.setAllLabelsVisible(false)
    })
    await page.waitForTimeout(300)
    
    // 验证标识牌已隐藏
    labelsVisible = await page.evaluate(() => {
      const city = window.experience.world.city
      let visibleCount = 0
      
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            if (tile.buildingInstance.label.sprite.visible) {
              visibleCount++
            }
          }
        }
      }
      return visibleCount
    })
    
    expect(labelsVisible).toBe(0)
  })

  test('标识牌应该正确显示建筑信息', async ({ page }) => {
    // 建造住宅
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(1000)
    
    // 验证标识牌数据
    const labelData = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            const label = tile.buildingInstance.label
            return {
              name: label.options.name,
              level: label.options.level,
              coinRate: label.options.coinRate,
              maxPopulation: label.options.maxPopulation,
            }
          }
        }
      }
      return null
    })
    
    expect(labelData).not.toBeNull()
    expect(labelData.name).toBe('住宅')
    expect(labelData.level).toBe(1)
    expect(labelData.coinRate).toBeGreaterThan(0)
    expect(labelData.maxPopulation).toBeGreaterThan(0)
  })

  test('删除建筑时标识牌应该被销毁', async ({ page }) => {
    // 建造建筑
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(1000)
    
    // 切换到拆除模式
    await page.click('[data-testid="mode-demolish"]')
    await page.waitForTimeout(300)
    
    // 点击拆除建筑
    await canvas.click({ position: { x: 400, y: 300 } })
    await page.waitForTimeout(500)
    
    // 确认拆除
    await page.click('[data-testid="confirm-demolish"]')
    await page.waitForTimeout(1000)
    
    // 验证标识牌已被销毁
    const hasLabel = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return true
          }
        }
      }
      return false
    })
    
    expect(hasLabel).toBe(false)
  })

  test('标识牌淡入淡出动画应该正常工作', async ({ page }) => {
    // 建造建筑
    await page.click('[data-testid="mode-build"]')
    await page.click('[data-testid="building-house"]')
    const canvas = await page.locator('canvas')
    await canvas.click({ position: { x: 400, y: 300 } })
    
    // 立即检查透明度（应该正在淡入）
    const initialOpacity = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return tile.buildingInstance.label.material.opacity
          }
        }
      }
      return -1
    })
    
    // 等待淡入完成
    await page.waitForTimeout(400)
    
    const finalOpacity = await page.evaluate(() => {
      for (const row of window.experience.world.city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            return tile.buildingInstance.label.material.opacity
          }
        }
      }
      return -1
    })
    
    expect(initialOpacity).toBeLessThan(finalOpacity)
    expect(finalOpacity).toBe(1)
  })
})
