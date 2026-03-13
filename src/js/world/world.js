import City from '../components/tiles/city.js'
import buildingLabelManager from '../components/tiles/building-label-manager.js'
import Experience from '../experience.js'
import Interactor from '../tools/interactor.js'
import Environment from './environment.js'
import SceneMetadata from './scene-metadata.js'

export default class World {
  constructor() {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.resources = this.experience.resources

    // 新增：场景元数据管理器
    this.experience.sceneMetadata = new SceneMetadata()
    // Environment
    this.resources.on('ready', () => {
      this.environment = new Environment()
      this.city = new City()

      buildingLabelManager.setCity(this.city)

      this.interactor = new Interactor(this.city.root)
    })
  }

  update() {
    // 若 city 有 update 行为可调用
    if (this.city && this.city.update) {
      this.city.update()
    }
    if (this.interactor && this.interactor.update) {
      this.interactor.update()
    }
  }
}
