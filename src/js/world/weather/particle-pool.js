import * as THREE from 'three'

/**
 * 粒子对象池
 * 用于高效复用粒子对象，避免频繁创建和销毁
 */
export default class ParticlePool {
  constructor(maxSize = 2000) {
    this.maxSize = maxSize
    this.particles = []
    this.available = []
    this.inUse = new Set()

    // 初始化粒子几何体和材质
    this.initGeometry()
    this.initMaterial()

    // 预创建粒子
    this.preallocate()
  }

  initGeometry() {
    // 使用简单的平面几何体作为粒子
    this.geometry = new THREE.PlaneGeometry(1, 1)
  }

  initMaterial() {
    // 创建基础材质，后续可通过uniforms更新
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#ffffff') },
        uOpacity: { value: 1.0 },
        uSize: { value: 1.0 },
      },
      vertexShader: `
        uniform float uSize;
        attribute float aScale;
        attribute vec3 aVelocity;
        varying float vAlpha;
        
        void main() {
          vAlpha = 1.0;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = uSize * aScale * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        
        void main() {
          // 创建圆形粒子
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;
          
          // 边缘柔和
          float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
          gl_FragColor = vec4(uColor, uOpacity * alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  }

  preallocate() {
    // 预创建所有粒子对象
    for (let i = 0; i < this.maxSize; i++) {
      const particle = this.createParticle(i)
      this.particles.push(particle)
      this.available.push(i)
    }
  }

  createParticle(index) {
    return {
      index,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      scale: 1.0,
      life: 0,
      maxLife: 0,
      active: false,
      mesh: null,
    }
  }

  /**
   * 获取一个可用粒子
   * @returns {object | null} 粒子对象或null（如果池已满）
   */
  acquire() {
    if (this.available.length === 0) {
      return null
    }

    const index = this.available.pop()
    const particle = this.particles[index]
    particle.active = true
    this.inUse.add(index)
    return particle
  }

  /**
   * 释放一个粒子回池中
   * @param {object} particle 要释放的粒子
   */
  release(particle) {
    if (!particle || !this.inUse.has(particle.index)) {
      return
    }

    particle.active = false
    particle.life = 0
    particle.position.set(0, 0, 0)
    particle.velocity.set(0, 0, 0)
    this.inUse.delete(particle.index)
    this.available.push(particle.index)
  }

  /**
   * 获取当前活跃的粒子数量
   */
  getActiveCount() {
    return this.inUse.size
  }

  /**
   * 获取可用粒子数量
   */
  getAvailableCount() {
    return this.available.length
  }

  /**
   * 重置整个池
   */
  reset() {
    this.inUse.forEach((index) => {
      this.particles[index].active = false
      this.particles[index].life = 0
      this.available.push(index)
    })
    this.inUse.clear()
  }

  /**
   * 销毁池
   */
  dispose() {
    if (this.geometry) {
      this.geometry.dispose()
    }
    if (this.material) {
      this.material.dispose()
    }
    this.particles = []
    this.available = []
    this.inUse.clear()
  }
}
