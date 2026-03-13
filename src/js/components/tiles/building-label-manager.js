import { eventBus } from '@/js/utils/event-bus.js'

class BuildingLabelManager {
  constructor() {
    this.city = null
    this.isVisible = true
    this.hoveredBuilding = null
  }

  get experience() {
    return window.Experience
  }

  get gameState() {
    return this.experience?.gameState
  }

  _onBuildingHover(building) {
    if (this.hoveredBuilding === building)
      return

    if (this.hoveredBuilding) {
      this.hoveredBuilding.setLabelHovered(false)
    }

    this.hoveredBuilding = building
    if (building) {
      building.setLabelHovered(true)
    }
  }

  _onBuildingHoverEnd() {
    if (this.hoveredBuilding) {
      this.hoveredBuilding.setLabelHovered(false)
      this.hoveredBuilding = null
    }
  }

  setCity(city) {
    this.city = city
  }

  toggleVisibility() {
    this.isVisible = !this.isVisible
    this._updateAllLabels()
    return this.isVisible
  }

  showAll() {
    this.isVisible = true
    this._updateAllLabels()
  }

  hideAll() {
    this.isVisible = false
    this._updateAllLabels()
  }

  _updateAllLabels() {
    if (!this.city || !this.city.meshes)
      return

    for (const row of this.city.meshes) {
      for (const tile of row) {
        if (tile.buildingInstance && tile.buildingInstance.label) {
          tile.buildingInstance.setLabelVisible(this.isVisible)
        }
      }
    }
  }

  update() {
    if (!this.isVisible)
      return
  }

  dispose() {
    this.city = null
    this.hoveredBuilding = null
  }
}

const buildingLabelManager = new BuildingLabelManager()
export default buildingLabelManager
