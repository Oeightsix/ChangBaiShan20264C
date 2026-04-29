import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const MODEL_PATH = '/model/直隶总督属.glb'

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.dispose()
    }

    const material = mesh.material
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose())
    } else if (material) {
      material.dispose()
    }
  })
}

export default function GovernorOfficeModelViewer() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const mountRef = useRef<HTMLDivElement | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const modelRef = useRef<THREE.Object3D | null>(null)
  const resetViewRef = useRef<(() => void) | null>(null)
  const [shouldLoad, setShouldLoad] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    if (!('IntersectionObserver' in window)) {
      setShouldLoad(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setShouldLoad(true)
        observer.disconnect()
      },
      { rootMargin: '280px 0px' },
    )

    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!shouldLoad) return

    const mount = mountRef.current
    if (!mount) return

    const probe = document.createElement('canvas')
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
      setStatus('error')
      return
    }

    setStatus('loading')

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#ece2cf')
    scene.fog = new THREE.Fog('#ece2cf', 28, 88)

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000)
    camera.position.set(10, 8, 12)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 1.4
    controls.maxDistance = 80
    controls.maxPolarAngle = Math.PI * 0.48
    controlsRef.current = controls

    scene.add(new THREE.HemisphereLight('#fff4da', '#5d665a', 2.2))
    const keyLight = new THREE.DirectionalLight('#fff0cf', 3.4)
    keyLight.position.set(12, 22, 16)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight('#cfe7ff', 1.15)
    fillLight.position.set(-14, 10, -10)
    scene.add(fillLight)

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: '#e7dcc4', roughness: 0.92, metalness: 0.02 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(80, 32, '#b29e74', '#d2c4a4')
    grid.position.y = 0.012
    scene.add(grid)

    const resetCamera = (model: THREE.Object3D) => {
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z, 1)
      const distance = maxDim * 0.62

      controls.target.copy(center)
      camera.position.set(center.x + distance, center.y + maxDim * 0.34, center.z + distance)
      camera.near = Math.max(0.1, maxDim / 160)
      camera.far = Math.max(1000, maxDim * 12)
      camera.updateProjectionMatrix()
      controls.update()
    }

    resetViewRef.current = () => {
      if (modelRef.current) resetCamera(modelRef.current)
    }

    let isDisposed = false
    const loader = new GLTFLoader()
    loader.load(
      MODEL_PATH,
      (gltf) => {
        if (isDisposed) {
          disposeObject(gltf.scene)
          return
        }

        const model = gltf.scene
        model.traverse((child) => {
          const mesh = child as THREE.Mesh
          if (!mesh.isMesh) return
          mesh.castShadow = true
          mesh.receiveShadow = true
        })

        const box = new THREE.Box3().setFromObject(model)
        const center = box.getCenter(new THREE.Vector3())
        model.position.sub(center)
        model.updateMatrixWorld(true)

        const normalizedBox = new THREE.Box3().setFromObject(model)
        const minY = normalizedBox.min.y
        model.position.y -= minY
        scene.add(model)
        modelRef.current = model

        resetCamera(model)
        setStatus('ready')
      },
      (event) => {
        if (!event.total) return
        setProgress(Math.round((event.loaded / event.total) * 100))
      },
      () => {
        if (!isDisposed) setStatus('error')
      },
    )

    const resize = () => {
      const width = mount.clientWidth || 960
      const height = mount.clientHeight || 560
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(mount)
    resize()

    let frameId = 0
    const animate = () => {
      frameId = window.requestAnimationFrame(animate)
      if (modelRef.current) {
        modelRef.current.rotation.y += 0.0015
      }
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      isDisposed = true
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      controls.dispose()
      if (modelRef.current) {
        disposeObject(modelRef.current)
        modelRef.current = null
      }
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      cameraRef.current = null
      controlsRef.current = null
      resetViewRef.current = null
    }
  }, [shouldLoad])

  return (
    <div className="governor-model" ref={rootRef}>
      <div className="governor-model__head">
        <div>
          <p className="governor-model__kicker">3D Case Model</p>
          <h4>直隶总督署模型检视器</h4>
          <p>
            这个模型作为官府章节的实物化收束：前面的图表说明制度网络，这里把一座高级地方衙署的院落、屋面和尺度放到可旋转的空间里观察。
          </p>
        </div>
        <button type="button" onClick={() => resetViewRef.current?.()} disabled={status !== 'ready'}>
          重置视角
        </button>
      </div>

      <div className="governor-model__layout">
        <section className="governor-model__stage">
          <div ref={mountRef} className="governor-model__canvas" aria-label="直隶总督署三维模型">
            {status !== 'ready' ? (
              <div className="governor-model__loading">
                <span>{status === 'error' ? 'Model unavailable' : shouldLoad ? 'Loading GLB' : 'Ready to load'}</span>
                <strong>{status === 'error' ? '模型暂时无法加载' : shouldLoad ? `${progress || 1}%` : '滚动到此处后加载模型'}</strong>
                <p>{status === 'error' ? '请确认 /model/直隶总督属.glb 可访问且浏览器支持 WebGL。' : '模型文件较大，采用进入视区后加载，减少前面装置的等待时间。'}</p>
              </div>
            ) : null}
          </div>
        </section>

        <aside className="governor-model__notes">
          <div>
            <span>模型对象</span>
            <strong>直隶总督署</strong>
          </div>
          <div>
            <span>观察重点</span>
            <p>院落序列、屋顶体量、轴线关系与省级衙署尺度。</p>
          </div>
          <div>
            <span>交互方式</span>
            <p>拖拽旋转，滚轮缩放，右键平移；按钮可回到整体观察视角。</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
