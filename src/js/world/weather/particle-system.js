import * as THREE from 'three'
import Experience from '../../experience.js'

/**
 * 粒子系统
 * 管理天气粒子的生成、更新和渲染
 */
export default class ParticleSystem {
  constructor(config) {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.time = this.experience.time
    this.config = config

    // 活跃粒子集合
    this.particles = []

    // 实例化网格
    this.instancedMesh = null
    this.dummy = new THREE.Object3D()

    this.init()
  }

  init() {
    this.createInstancedMesh()
    this.initParticles()
  }

  createInstancedMesh() {
    // 创建粒子几何体
    let geometry
    if (this.config.type === 'rain') {
      // 雨滴使用细长条
      geometry = new THREE.CylinderGeometry(0.02, 0.02, 1, 4)
      geometry.rotateX(Math.PI / 2)
    }
    else {
      // 雪花使用六边形
      geometry = new THREE.CircleGeometry(0.5, 6)
    }

    // 创建材质
    const material = new THREE.MeshBasicMaterial({
      color: this.config.color,
      transparent: true,
      opacity: this.config.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    // 创建实例化网格
    this.instancedMesh = new THREE.InstancedMesh(
      geometry,
      material,
      this.config.count,
    )
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.instancedMesh.visible = false

    // 初始化所有实例为不可见
    for (let i = 0; i < this.config.count; i++) {
      this.dummy.position.set(0, -1000, 0)
      this.dummy.updateMatrix()
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix)
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true

    this.scene.add(this.instancedMesh)
  }

  /**
   * 初始化粒子
   */
  initParticles() {
    this.particles = []
    const { spawnArea } = this.config

    for (let i = 0; i < this.config.count; i++) {
      const particle = {
        position: new THREE.Vector3(
          (Math.random() - 0.5) * spawnArea.width,
          Math.random() * spawnArea.height + 5,
          (Math.random() - 0.5) * spawnArea.depth,
        ),
        velocity: new THREE.Vector3(),
        scale: 0.5 + Math.random() * 0.5,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
      }

      // 设置速度
      const speed = this.config.speed * (0.8 + Math.random() * 0.4)
      particle.velocity.copy(this.config.direction).multiplyScalar(speed)

      // 如果是雪花，添加随机扰动
      if (this.config.turbulence) {
        particle.velocity.x += (Math.random() - 0.5) * this.config.turbulence
        particle.velocity.z += (Math.random() - 0.5) * this.config.turbulence
      }

      this.particles.push(particle)
    }
  }

  /**
   * 更新粒子
   */
  update() {
    const deltaTime = this.time.delta / 1000
    const spawnArea = this.config.spawnArea
    const time = this.time.elapsed / 1000

    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i]

      // 更新位置
      particle.position.add(
        particle.velocity.clone().multiplyScalar(deltaTime),
      )

      // 雪花添加飘动效果
      if (this.config.turbulence) {
        particle.position.x += Math.sin(time + i * 0.1) * 0.03
        particle.position.z += Math.cos(time + i * 0.1) * 0.03
        particle.rotation += particle.rotationSpeed
      }

      // 如果粒子落到地面以下，重置到顶部
      if (particle.position.y < 0) {
        particle.position.set(
          (Math.random() - 0.5) * spawnArea.width,
          spawnArea.height + 5,
          (Math.random() - 0.5) * spawnArea.depth,
        )
      }

      // 更新实例矩阵
      this.dummy.position.copy(particle.position)

      if (this.config.type === 'rain') {
        // 雨滴根据速度方向旋转
        this.dummy.lookAt(
          particle.position.clone().add(particle.velocity),
        )
        this.dummy.scale.set(
          this.config.size * particle.scale,
          this.config.size * particle.scale * 3, // 雨滴拉长
          this.config.size * particle.scale,
        )
      }
      else {
        // 雪花面向相机并旋转
        this.dummy.rotation.set(0, 0, particle.rotation)
        this.dummy.scale.setScalar(this.config.size * particle.scale)
      }

      this.dummy.updateMatrix()
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix)
    }

    // 更新实例化网格
    this.instancedMesh.instanceMatrix.needsUpdate = true
    this.instancedMesh.visible = true
  }

  /**
   * 设置可见性
   */
  setVisible(visible) {
    if (this.instancedMesh) {
      this.instancedMesh.visible = visible
    }
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig }

    // 更新材质
    if (this.instancedMesh) {
      this.instancedMesh.material.color.set(this.config.color)
      this.instancedMesh.material.opacity = this.config.opacity
    }
  }

  /**
   * 销毁
   */
  dispose() {
    if (this.instancedMesh) {
      this.scene.remove(this.instancedMesh)
      this.instancedMesh.geometry.dispose()
      this.instancedMesh.material.dispose()
      this.instancedMesh = null
    }

    this.particles = []
  }
}
