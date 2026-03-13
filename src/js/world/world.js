import { useGameState } from '@/stores/useGameState.js'
import City from '../components/tiles/city.js'
import Experience from '../experience.js'
import { eventBus } from '../utils/event-bus.js'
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

    // 监听标识牌开关事件
    this._setupLabelToggleListener()

    // Environment
    this.resources.on('ready', () => {
      // Setup
      this.environment = new Environment()
      // 实例化城市地皮
      this.city = new City()

      // 交互系统
      this.interactor = new Interactor(this.city.root)

      // 初始化标识牌显示状态
      this._initLabelVisibility()
    })
  }

  /**
   * 设置标识牌开关事件监听
   */
  _setupLabelToggleListener() {
    eventBus.on('labels:toggle', (visible) => {
      if (this.city) {
        this.city.setAllLabelsVisible(visible)
      }
    })
  }

  /**
   * 初始化标识牌可见性
   */
  _initLabelVisibility() {
    const gameState = useGameState()
    if (this.city && gameState.showBuildingLabels !== undefined) {
      this.city.setAllLabelsVisible(gameState.showBuildingLabels)
    }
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
