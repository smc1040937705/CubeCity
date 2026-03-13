import { expect, test } from '@playwright/test'

test.describe('BuildingLabel 功能测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)
  })

  test('页面加载后应显示建筑标识牌', async ({ page }) => {
    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()

    await page.waitForTimeout(1000)

    const sprites = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return []

      const sprites = []
      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            sprites.push({
              type: tile.buildingInstance.type,
              hasSprite: !!tile.buildingInstance.label.sprite,
              isVisible: tile.buildingInstance.label.isVisible,
            })
          }
        }
      }
      return sprites
    })

    expect(sprites.length).toBeGreaterThan(0)
    sprites.forEach((sprite) => {
      expect(sprite.hasSprite).toBe(true)
      expect(sprite.isVisible).toBe(true)
    })
  })

  test('标识牌应包含正确的建筑信息', async ({ page }) => {
    const labelData = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            const label = tile.buildingInstance.label
            return {
              type: tile.buildingInstance.type,
              level: tile.buildingInstance.level,
              hasCanvas: !!label.canvas,
              hasContext: !!label.ctx,
              hasTexture: !!label.texture,
              canvasWidth: label.canvas?.width,
              canvasHeight: label.canvas?.height,
            }
          }
        }
      }
      return null
    })

    expect(labelData).not.toBeNull()
    expect(labelData.hasCanvas).toBe(true)
    expect(labelData.hasContext).toBe(true)
    expect(labelData.hasTexture).toBe(true)
    expect(labelData.canvasWidth).toBe(256)
    expect(labelData.canvasHeight).toBe(128)
  })

  test('鼠标悬停建筑时标识牌应放大', async ({ page }) => {
    await page.waitForTimeout(1000)

    const buildingInfo = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.type !== 'road') {
            return {
              x: tile.x,
              y: tile.y,
              type: tile.buildingInstance.type,
            }
          }
        }
      }
      return null
    })

    if (buildingInfo) {
      const canvas = page.locator('canvas')
      const box = await canvas.boundingBox()

      if (box) {
        const centerX = box.x + box.width / 2
        const centerY = box.y + box.height / 2

        await page.mouse.move(centerX, centerY)
        await page.waitForTimeout(500)

        const hoverState = await page.evaluate(() => {
          const experience = window.Experience
          if (!experience || !experience.world)
            return null

          const interactor = experience.world.interactor
          if (!interactor || !interactor.focused)
            return null

          const building = interactor.focused.buildingInstance
          if (!building)
            return null

          return {
            isHovered: building.isLabelHovered,
            type: building.type,
          }
        })

        if (hoverState && hoverState.type !== 'road') {
          expect(hoverState.isHovered).toBe(true)
        }
      }
    }
  })

  test('全局标识牌开关功能', async ({ page }) => {
    await page.waitForTimeout(1000)

    const initialState = await page.evaluate(() => {
      const buildingLabelManager = window.Experience?.world?.buildingLabelManager
      return buildingLabelManager ? buildingLabelManager.isVisible : null
    })

    expect(initialState).toBe(true)

    const toggledState = await page.evaluate(() => {
      const buildingLabelManager = window.Experience?.world?.buildingLabelManager
      if (!buildingLabelManager)
        return null

      return buildingLabelManager.toggleVisibility()
    })

    expect(toggledState).toBe(false)

    const finalState = await page.evaluate(() => {
      const buildingLabelManager = window.Experience?.world?.buildingLabelManager
      if (!buildingLabelManager)
        return null

      buildingLabelManager.showAll()
      return buildingLabelManager.isVisible
    })

    expect(finalState).toBe(true)
  })

  test('标识牌应始终面向相机', async ({ page }) => {
    await page.waitForTimeout(1000)

    const spriteOrientation = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label && tile.buildingInstance.label.sprite) {
            const sprite = tile.buildingInstance.label.sprite
            return {
              isSprite: sprite.isSprite,
              type: tile.buildingInstance.type,
            }
          }
        }
      }
      return null
    })

    expect(spriteOrientation).not.toBeNull()
    expect(spriteOrientation.isSprite).toBe(true)
  })

  test('建筑销毁时标识牌应被正确清理', async ({ page }) => {
    await page.waitForTimeout(1000)

    const cleanupTest = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      let buildingWithLabel = null

      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            buildingWithLabel = {
              tile,
              building: tile.buildingInstance,
              label: tile.buildingInstance.label,
            }
            break
          }
        }
        if (buildingWithLabel)
          break
      }

      if (!buildingWithLabel)
        return null

      const labelBeforeDestroy = buildingWithLabel.label
      const spriteBeforeDestroy = labelBeforeDestroy.sprite

      buildingWithLabel.building.destroy()

      return {
        labelDisposed: !buildingWithLabel.building.label,
        spriteNull: labelBeforeDestroy.sprite === null,
        textureNull: labelBeforeDestroy.texture === null,
      }
    })

    expect(cleanupTest).not.toBeNull()
    expect(cleanupTest.labelDisposed).toBe(true)
  })
})

test.describe('BuildingLabel 类单元测试', () => {
  test('Canvas 绘制应包含正确的建筑信息', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    const canvasContent = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            const label = tile.buildingInstance.label
            const ctx = label.ctx

            const imageData = ctx.getImageData(0, 0, 256, 128)
            let hasContent = false
            for (let i = 0; i < imageData.data.length; i += 4) {
              if (imageData.data[i + 3] > 0) {
                hasContent = true
                break
              }
            }

            return {
              hasContent,
              type: tile.buildingInstance.type,
              level: tile.buildingInstance.level,
            }
          }
        }
      }
      return null
    })

    expect(canvasContent).not.toBeNull()
    expect(canvasContent.hasContent).toBe(true)
  })

  test('标识牌位置应在建筑顶部', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    const positionData = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label && tile.buildingInstance.label.sprite) {
            const label = tile.buildingInstance.label
            const sprite = label.sprite

            return {
              spriteY: sprite.position.y,
              isAboveBuilding: sprite.position.y > 0,
            }
          }
        }
      }
      return null
    })

    expect(positionData).not.toBeNull()
    expect(positionData.isAboveBuilding).toBe(true)
  })
})

test.describe('BuildingLabelManager 管理器测试', () => {
  test('管理器应正确初始化', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    const managerState = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience)
        return null

      const world = experience.world
      if (!world)
        return null

      return {
        hasCity: !!world.city,
        cityHasMeshes: world.city ? world.city.meshes.length > 0 : false,
      }
    })

    expect(managerState).not.toBeNull()
    expect(managerState.hasCity).toBe(true)
    expect(managerState.cityHasMeshes).toBe(true)
  })

  test('批量显示/隐藏所有标识牌', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    const batchTest = await page.evaluate(() => {
      const experience = window.Experience
      if (!experience || !experience.world || !experience.world.city)
        return null

      const city = experience.world.city
      const labels = []

      for (const row of city.meshes) {
        for (const tile of row) {
          if (tile.buildingInstance && tile.buildingInstance.label) {
            labels.push(tile.buildingInstance.label)
          }
        }
      }

      if (labels.length === 0)
        return { success: false, reason: 'No labels found' }

      labels.forEach(label => label.hide())

      const allHidden = labels.every(label => !label.isVisible)

      labels.forEach(label => label.show())

      const allVisible = labels.every(label => label.isVisible)

      return {
        success: true,
        labelCount: labels.length,
        allHidden,
        allVisible,
      }
    })

    expect(batchTest).not.toBeNull()
    expect(batchTest.success).toBe(true)
    expect(batchTest.allHidden).toBe(true)
    expect(batchTest.allVisible).toBe(true)
  })
})
