import City from '../components/tiles/city.js'
import Experience from '../experience.js'
import Interactor from '../tools/interactor.js'
import Environment from './environment.js'
import SceneMetadata from './scene-metadata.js'
import WeatherSystem from './weather/weather-system.js'

export default class World {
  constructor() {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.resources = this.experience.resources

    // 新增：场景元数据管理器
    this.experience.sceneMetadata = new SceneMetadata()

    // 天气系统（延迟初始化，等待环境准备完成）
    this.weather = null

    // Environment
    this.resources.on('ready', () => {
      // Setup
      this.environment = new Environment()

      // 初始化天气系统（现在 environment 已准备好）
      this.weather = new WeatherSystem()

      // 实例化城市地皮
      this.city = new City()

      // 交互系统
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
    // 更新天气系统
    if (this.weather && this.weather.update) {
      this.weather.update()
    }
  }
}
