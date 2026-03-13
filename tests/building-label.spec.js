import { expect, test } from '@playwright/test'

test.describe('BuildingLabel 3D Floating Labels', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('#game-container', { state: 'visible', timeout: 30000 })
    await page.waitForTimeout(2000)
  })

  test('建筑上方应显示悬浮标识牌', async ({ page }) => {
    const hasLabels = await page.evaluate(() => {
      const sprites = document.querySelectorAll('.sprite')
      return sprites.length > 0
    })
    expect(hasLabels).toBe(true)
  })

  test('BuildingLabel 全局显示/隐藏控制', async ({ page }) => {
    await page.evaluate(() => {
      if (window.BuildingLabel) {
        window.BuildingLabel.setGlobalVisible(false)
      }
    })

    const afterHide = await page.evaluate(() => {
      return window.BuildingLabel?.globalVisible ?? true
    })
    expect(afterHide).toBe(false)

    await page.evaluate(() => {
      if (window.BuildingLabel) {
        window.BuildingLabel.setGlobalVisible(true)
      }
    })

    const afterShow = await page.evaluate(() => {
      return window.BuildingLabel?.globalVisible ?? true
    })
    expect(afterShow).toBe(true)
  })

  test('标识牌应始终面向相机', async ({ page }) => {
    const isSprite = await page.evaluate(() => {
      const BuildingLabel = window.BuildingLabel
      if (!BuildingLabel || BuildingLabel.allLabels.size === 0)
        return false
      const firstLabel = BuildingLabel.allLabels.values().next().value
      return firstLabel.sprite instanceof window.THREE.Sprite
    })
    expect(isSprite).toBe(true)
  })

  test('鼠标悬停时标识牌应放大', async ({ page }) => {
    await page.evaluate(() => {
      const BuildingLabel = window.BuildingLabel
      if (!BuildingLabel || BuildingLabel.allLabels.size === 0)
        return
      const firstLabel = BuildingLabel.allLabels.values().next().value
      firstLabel.setHover(true)
    })

    await page.waitForTimeout(300)

    const scaled = await page.evaluate(() => {
      const BuildingLabel = window.BuildingLabel
      if (!BuildingLabel || BuildingLabel.allLabels.size === 0)
        return false
      const firstLabel = BuildingLabel.allLabels.values().next().value
      return firstLabel.sprite.scale.x > 1.1
    })
    expect(scaled).toBe(true)
  })
})
