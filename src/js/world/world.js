import City from '../components/tiles/city.js'
import Experience from '../experience.js'
import Interactor from '../tools/interactor.js'
import Environment from './environment.js'
import SceneMetadata from './scene-metadata.js'
import WeatherSystem from './weather-system.js'

export default class World {
  constructor() {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.resources = this.experience.resources

    this.experience.sceneMetadata = new SceneMetadata()
    
    this.resources.on('ready', () => {
      this.environment = new Environment()
      this.city = new City()
      this.weatherSystem = new WeatherSystem()
      this.interactor = new Interactor(this.city.root)
    })
  }

  update() {
    if (this.city && this.city.update) {
      this.city.update()
    }
    if (this.interactor && this.interactor.update) {
      this.interactor.update()
    }
    if (this.weatherSystem && this.weatherSystem.update) {
      this.weatherSystem.update()
    }
  }
}
