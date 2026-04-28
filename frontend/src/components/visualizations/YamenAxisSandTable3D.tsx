import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { ArchiveItem, YamenLayoutData, YamenTourData } from '../../types/data'

interface YamenAxisSandTable3DProps {
  layout: YamenLayoutData
  tourData: YamenTourData
  archives?: ArchiveItem[]
}

interface SandNode {
  id: string
  name: string
  function: string
  zone: string
  threshold: string
  detail: string
  ritualSignal: string
  publicness: number
  width: number
  depth: number
  bodyHeight: number
  roofHeight: number
  z: number
  color: string
}

interface SceneNodeRef {
  node: SandNode
  group: THREE.Group
  meshes: THREE.Mesh[]
}

const NODE_COLORS = ['#5f7f61', '#6f826a', '#8a5b44', '#7a664f', '#5f6f5a', '#8b7355', '#607669']

const ACCESS_BANDS = [
  { label: '公共', min: 78, color: '#5f8b62' },
  { label: '半公共', min: 54, color: '#8d985f' },
  { label: '行政', min: 30, color: '#b08d4c' },
  { label: '内署', min: 12, color: '#8a5b44' },
  { label: '私密', min: 0, color: '#5b4a3d' },
]

const CASE_FLOW = [
  { label: '击鼓鸣冤', nodeIndex: 0, note: '诉求先抵达官署入口，空间仍面向城中公众。' },
  { label: '过仪门', nodeIndex: 1, note: '门序把来访者从街市秩序转入礼制秩序。' },
  { label: '大堂审理', nodeIndex: 2, note: '案件在最具公开性的审理空间被听取与裁断。' },
  { label: '案卷流转', nodeIndex: 3, note: '文书、证供和判牍进入日常行政处理。' },
  { label: '二堂议事', nodeIndex: 4, note: '事务转入更内向的讨论、复核与执行安排。' },
]

const DAY_SLICES = [
  { label: '晨', time: '卯时', nodeIndex: 2, title: '升堂理事', color: '#8a5b44' },
  { label: '午', time: '午时', nodeIndex: 3, title: '收文审案', color: '#b08d4c' },
  { label: '昏', time: '酉时', nodeIndex: 4, title: '巡查归档', color: '#6f826a' },
  { label: '夜', time: '亥时', nodeIndex: 5, title: '关闭门户', color: '#5b4a3d' },
]

function normalizeText(value: string | undefined, fallback: string) {
  return value?.trim() || fallback
}

function createLabel(text: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return new THREE.Sprite()

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.font = '600 30px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = 'rgba(247, 241, 225, 0.92)'
  context.strokeStyle = 'rgba(42, 34, 26, 0.45)'
  context.lineWidth = 6
  context.strokeText(text, canvas.width / 2, canvas.height / 2)
  context.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  sprite.scale.set(5.8, 1.45, 1)
  return sprite
}

function buildGableRoof(width: number, depth: number, height: number) {
  const halfW = width / 2
  const halfD = depth / 2
  const vertices = new Float32Array([
    -halfW, 0, -halfD,
    halfW, 0, -halfD,
    halfW, 0, halfD,
    -halfW, 0, halfD,
    0, height, -halfD,
    0, height, halfD,
  ])
  const indices = [
    0, 1, 4,
    3, 5, 2,
    0, 4, 5, 0, 5, 3,
    1, 2, 5, 1, 5, 4,
    0, 3, 2, 0, 2, 1,
  ]
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function addMesh(group: THREE.Group, mesh: THREE.Mesh, nodeId: string, meshes: THREE.Mesh[]) {
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.userData.id = nodeId
  group.add(mesh)
  meshes.push(mesh)
  return mesh
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
  nodeId: string,
  meshes: THREE.Mesh[],
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...position)
  return addMesh(group, mesh, nodeId, meshes)
}

function addWall(
  group: THREE.Group,
  width: number,
  depth: number,
  z: number,
  material: THREE.Material,
  nodeId: string,
  meshes: THREE.Mesh[],
) {
  addBox(group, [width, 0.62, 0.18], [0, 0.35, z - depth / 2], material, nodeId, meshes)
  addBox(group, [width, 0.62, 0.18], [0, 0.35, z + depth / 2], material, nodeId, meshes)
  addBox(group, [0.18, 0.62, depth], [-width / 2, 0.35, z], material, nodeId, meshes)
  addBox(group, [0.18, 0.62, depth], [width / 2, 0.35, z], material, nodeId, meshes)
}

function formatPublicness(value: number) {
  if (value >= 78) return '公开空间'
  if (value >= 54) return '半公开空间'
  if (value >= 30) return '行政空间'
  if (value >= 12) return '内署空间'
  return '私密空间'
}

export default function YamenAxisSandTable3D({ layout, tourData, archives = [] }: YamenAxisSandTable3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const objectsRef = useRef<SceneNodeRef[]>([])
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const activeIdRef = useRef('')
  const hoverIdRef = useRef<string | null>(null)
  const targetCameraRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const [activeId, setActiveId] = useState('')
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [renderFallback, setRenderFallback] = useState(false)
  const [activeArchiveId, setActiveArchiveId] = useState('')

  const nodes = useMemo<SandNode[]>(() => {
    const detailedStops = tourData.sites[0]?.stops ?? []
    const total = Math.max(layout.yamen_layout.length, 1)
    const spacing = 7.2
    const startZ = -((total - 1) * spacing) / 2

    return layout.yamen_layout.map((item, index) => {
      const stop = detailedStops[index]
      const publicness = stop?.publicness ?? Math.max(12, 96 - index * 14)
      const isMainHall = index === 2
      const isBack = index >= total - 2
      return {
        id: `yamen-node-${index}`,
        name: normalizeText(stop?.name, item.name),
        function: normalizeText(stop?.function, item.function),
        zone: normalizeText(stop?.zone, index <= 1 ? '门序礼制' : index <= 3 ? '前朝理事' : '后署内廷'),
        threshold: normalizeText(stop?.threshold, '由外部城市界面进入官署中轴秩序。'),
        detail: normalizeText(stop?.detail, '这一节点共同参与县衙空间从公开到内署的层层递进。'),
        ritualSignal: normalizeText(stop?.ritual_signal, '门序、轴线与视线共同强化官署威仪。'),
        publicness,
        width: Math.max(4.2, 5.4 + (isMainHall ? 2.2 : 0) - index * 0.18),
        depth: Math.max(3.2, 3.7 + (isMainHall ? 1.1 : 0) - index * 0.06),
        bodyHeight: Math.max(1.2, 1.7 + (isMainHall ? 1.15 : 0) - (isBack ? 0.22 : 0)),
        roofHeight: isMainHall ? 1.05 : 0.72,
        z: startZ + index * spacing,
        color: NODE_COLORS[index % NODE_COLORS.length],
      }
    })
  }, [layout.yamen_layout, tourData.sites])

  useEffect(() => {
    setActiveId((current) => (nodes.some((node) => node.id === current) ? current : nodes[2]?.id ?? nodes[0]?.id ?? ''))
  }, [nodes])

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  useEffect(() => {
    hoverIdRef.current = hoverId
  }, [hoverId])

  const activeNode = nodes.find((node) => node.id === activeId) ?? nodes[0]
  const activeTour = tourData.sites[0]
  const activeArchive =
    archives.find((archive) => archive.id === activeArchiveId) ??
    archives.find((archive) => archive.id === activeTour?.archive_id) ??
    archives[0] ??
    null
  const activeCaseTour = tourData.sites.find((site) => site.archive_id === activeArchive?.id) ?? activeTour
  const caseStops = activeCaseTour?.stops?.length
    ? activeCaseTour.stops
    : nodes.map((node) => ({
        id: node.id,
        name: node.name,
        function: node.function,
        zone: node.zone,
        threshold: node.threshold,
        publicness: node.publicness,
        detail: node.detail,
        ritual_signal: node.ritualSignal,
      }))
  const caseAveragePublicness = Math.round(
    caseStops.reduce((sum, stop) => sum + stop.publicness, 0) / Math.max(caseStops.length, 1),
  )
  const caseZoneCount = new Set(caseStops.map((stop) => stop.zone)).size
  const activeImage = activeArchive?.images[0] ?? null
  const activeArchiveHasModel = activeArchive?.name.includes('直隶总督署') ?? false

  useEffect(() => {
    if (activeArchiveId && archives.some((archive) => archive.id === activeArchiveId)) return
    setActiveArchiveId(activeTour?.archive_id ?? archives[0]?.id ?? '')
  }, [activeArchiveId, activeTour?.archive_id, archives])

  const focusNode = useCallback((node: SandNode | undefined) => {
    if (!node) return
    const target = new THREE.Vector3(0, 1.8, node.z)
    const position = new THREE.Vector3(10, 13, node.z + 15)
    targetCameraRef.current = { position, target }
  }, [])

  useEffect(() => {
    focusNode(activeNode)
  }, [activeNode, focusNode])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || nodes.length === 0) return

    const probe = document.createElement('canvas')
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
      setRenderFallback(true)
      return
    }

    setRenderFallback(false)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#eee7d5')
    scene.fog = new THREE.Fog('#eee7d5', 36, 74)

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 180)
    camera.position.set(13, 15, 24)
    cameraRef.current = camera

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
    } catch {
      setRenderFallback(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 12
    controls.maxDistance = 58
    controls.maxPolarAngle = Math.PI * 0.48
    controls.target.set(0, 1.8, 0)
    controlsRef.current = controls

    scene.add(new THREE.HemisphereLight('#fff6dd', '#606b5a', 2.4))
    const keyLight = new THREE.DirectionalLight('#fff2d3', 3.4)
    keyLight.position.set(-18, 28, 14)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    keyLight.shadow.camera.left = -34
    keyLight.shadow.camera.right = 34
    keyLight.shadow.camera.top = 34
    keyLight.shadow.camera.bottom = -34
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight('#dcefff', 1.2)
    fillLight.position.set(16, 16, -24)
    scene.add(fillLight)

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(30, Math.max(58, nodes.length * 9)),
      new THREE.MeshStandardMaterial({ color: '#efe5cc', roughness: 0.9 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    const grid = new THREE.GridHelper(Math.max(58, nodes.length * 9), nodes.length * 2, '#b8a77c', '#ddd0ad')
    grid.position.y = 0.02
    scene.add(grid)

    const axisMaterial = new THREE.MeshStandardMaterial({ color: '#7b6a50', roughness: 0.72 })
    addBox(scene as unknown as THREE.Group, [0.18, 0.08, Math.max(48, nodes.length * 7.6)], [0, 0.06, 0], axisMaterial, 'axis', [])

    const courtyardMaterial = new THREE.MeshStandardMaterial({
      color: '#d5c4a0',
      roughness: 0.86,
      transparent: true,
      opacity: 0.72,
    })
    const wallMaterial = new THREE.MeshStandardMaterial({ color: '#b9afa0', roughness: 0.84 })
    const woodMaterial = new THREE.MeshStandardMaterial({ color: '#5b342a', roughness: 0.74 })
    const trimMaterial = new THREE.MeshStandardMaterial({ color: '#c7a456', roughness: 0.62 })

    const sceneObjects: SceneNodeRef[] = []

    nodes.forEach((node, index) => {
      const group = new THREE.Group()
      group.position.z = node.z
      const meshes: THREE.Mesh[] = []

      const courtyardWidth = 11.8 - Math.min(index, 4) * 0.45
      const courtyardDepth = 5.6
      addBox(group, [courtyardWidth, 0.08, courtyardDepth], [0, 0.05, 0], courtyardMaterial, node.id, meshes)
      addWall(group, courtyardWidth, courtyardDepth, 0, wallMaterial, node.id, meshes)

      const platformMaterial = new THREE.MeshStandardMaterial({ color: '#bfae8a', roughness: 0.82 })
      addBox(group, [node.width * 1.24, 0.38, node.depth * 1.22], [0, 0.25, 0], platformMaterial, node.id, meshes)
      addBox(group, [node.width, node.bodyHeight, node.depth], [0, 0.44 + node.bodyHeight / 2, 0], woodMaterial, node.id, meshes)

      const doorCount = index <= 1 ? 3 : 2
      Array.from({ length: doorCount }).forEach((_, doorIndex) => {
        const t = doorIndex / (doorCount - 1)
        const x = -node.width * 0.28 + t * node.width * 0.56
        addBox(group, [0.48, node.bodyHeight * 0.66, 0.08], [x, 0.55 + node.bodyHeight * 0.34, -node.depth / 2 - 0.05], trimMaterial, node.id, meshes)
      })

      const roofMaterial = new THREE.MeshStandardMaterial({ color: node.color, roughness: 0.64 })
      const roof = new THREE.Mesh(buildGableRoof(node.width * 1.34, node.depth * 1.42, node.roofHeight), roofMaterial)
      roof.position.set(0, 0.5 + node.bodyHeight, 0)
      addMesh(group, roof, node.id, meshes)
      addBox(group, [node.width * 1.42, 0.16, node.depth * 1.48], [0, 0.5 + node.bodyHeight, 0], trimMaterial, node.id, meshes)

      if (index === 2) {
        ;[-1, 1].forEach((side) => {
          addBox(group, [1.15, node.bodyHeight * 0.72, node.depth * 0.72], [side * node.width * 0.66, 0.48 + node.bodyHeight * 0.36, 0.1], woodMaterial, node.id, meshes)
        })
      }

      const label = createLabel(node.name)
      label.position.set(0, 0.62, -courtyardDepth * 0.72)
      group.add(label)

      scene.add(group)
      sceneObjects.push({ node, group, meshes })
    })

    objectsRef.current = sceneObjects

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const updateSize = () => {
      const rect = mount.getBoundingClientRect()
      const width = Math.max(1, rect.width)
      const height = Math.max(1, rect.height)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    const resolveIntersect = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const meshes = sceneObjects.flatMap((entry) => entry.meshes)
      return raycaster.intersectObjects(meshes, false)[0]?.object.userData.id as string | undefined
    }

    const handlePointerMove = (event: PointerEvent) => {
      const id = resolveIntersect(event) ?? null
      setHoverId((current) => (current === id ? current : id))
      renderer.domElement.style.cursor = id ? 'pointer' : 'grab'
    }

    const handlePointerLeave = () => {
      setHoverId(null)
      renderer.domElement.style.cursor = 'grab'
    }

    const handleClick = (event: PointerEvent) => {
      const id = resolveIntersect(event)
      const node = sceneObjects.find((entry) => entry.node.id === id)?.node
      if (!node) return
      setActiveId(node.id)
      focusNode(node)
    }

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    renderer.domElement.addEventListener('click', handleClick)

    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(mount)
    updateSize()
    focusNode(nodes[2] ?? nodes[0])

    let frameId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      frameId = window.requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      const targetCamera = targetCameraRef.current
      if (targetCamera) {
        camera.position.lerp(targetCamera.position, 0.065)
        controls.target.lerp(targetCamera.target, 0.075)
        if (camera.position.distanceTo(targetCamera.position) < 0.08) {
          targetCameraRef.current = null
        }
      }

      sceneObjects.forEach((entry) => {
        const isActive = entry.node.id === activeIdRef.current
        const isHovered = entry.node.id === hoverIdRef.current
        const pulse = 0.5 + Math.sin(elapsed * 3.4) * 0.5
        entry.group.position.y = isActive ? 0.2 : isHovered ? 0.1 + pulse * 0.08 : 0
        entry.meshes.forEach((mesh) => {
          const material = mesh.material as THREE.MeshStandardMaterial
          material.emissive = new THREE.Color(isHovered || isActive ? '#b08d4c' : '#000000')
          material.emissiveIntensity = isActive ? 0.18 : isHovered ? 0.22 + pulse * 0.12 : 0
        })
      })

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)
      renderer.domElement.removeEventListener('click', handleClick)
      controls.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Sprite) {
          if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
            object.geometry?.dispose?.()
          }
          const material = object.material
          if (Array.isArray(material)) {
            material.forEach((item) => item.dispose())
          } else {
            material?.dispose?.()
          }
        }
      })
      renderer.dispose()
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement)
      }
      objectsRef.current = []
    }
  }, [focusNode, nodes])

  if (!activeNode) {
    return <div className="viz-empty-state">衙署三维沙盘所需的空间序列数据为空。</div>
  }

  const selectedIndex = Math.max(0, nodes.findIndex((node) => node.id === activeNode.id))
  const selectNodeByIndex = (nodeIndex: number) => {
    const node = nodes[Math.min(Math.max(nodeIndex, 0), nodes.length - 1)]
    if (!node) return
    setActiveId(node.id)
    focusNode(node)
  }

  return (
    <div className="yamen-3d">
      <header className="yamen-3d__head">
        <span>3D Axis Sand Table</span>
        <h4>沿中轴进入一座地方官府</h4>
        <p>
          {activeTour?.intro ??
            '县衙空间通常沿中轴由外向内展开，前朝处理政务，后部转入内署与起居，门序、院落和厅堂共同构成地方治理的空间秩序。'}
        </p>
      </header>

      <div className="yamen-3d__body">
        <aside className="yamen-3d__side yamen-3d__side--story">
          <section className="yamen-3d__case-flow" aria-label="公案流程动线图">
            <strong>公案流程动线</strong>
            <div className="yamen-3d__flow-line">
              {CASE_FLOW.map((step, index) => (
                <button
                  key={step.label}
                  type="button"
                  className={selectedIndex === Math.min(step.nodeIndex, nodes.length - 1) ? 'is-active' : ''}
                  onClick={() => selectNodeByIndex(step.nodeIndex)}
                >
                  <i>{String(index + 1).padStart(2, '0')}</i>
                  <span>{step.label}</span>
                  <em>{step.note}</em>
                </button>
              ))}
            </div>
          </section>
          <section className="yamen-3d__day-dial" aria-label="一日县衙时间盘">
            <strong>一日县衙</strong>
            <div className="yamen-3d__dial">
              {DAY_SLICES.map((slice, index) => (
                <button
                  key={slice.label}
                  type="button"
                  className={selectedIndex === Math.min(slice.nodeIndex, nodes.length - 1) ? 'is-active' : ''}
                  style={{
                    '--dial-color': slice.color,
                    '--dial-rotate': `${index * 90}deg`,
                  } as React.CSSProperties}
                  onClick={() => selectNodeByIndex(slice.nodeIndex)}
                >
                  <span>{slice.label}</span>
                  <em>{slice.time}</em>
                </button>
              ))}
              <div className="yamen-3d__dial-core">
                <span>{DAY_SLICES.find((slice) => Math.min(slice.nodeIndex, nodes.length - 1) === selectedIndex)?.time ?? '轴线'}</span>
                <strong>{DAY_SLICES.find((slice) => Math.min(slice.nodeIndex, nodes.length - 1) === selectedIndex)?.title ?? activeNode.name}</strong>
              </div>
            </div>
          </section>
        </aside>

        <section className="yamen-3d__stage">
          <div
            ref={mountRef}
            className={`yamen-3d__canvas${renderFallback ? ' is-fallback' : ''}`}
            aria-label="官府中轴三维沙盘"
          >
            {renderFallback ? (
              <div className="yamen-3d__fallback">
                <span>3D Preview</span>
                <strong>当前环境未能创建 WebGL 画布</strong>
                <p>沙盘数据已加载，浏览器支持 WebGL 后会显示可旋转的官府中轴模型。</p>
              </div>
            ) : null}
          </div>

          <div className="yamen-3d__sequence" aria-label="官府空间节点">
            {nodes.map((node, index) => (
              <button
                key={node.id}
                type="button"
                className={node.id === activeNode.id ? 'is-active' : ''}
                onClick={() => {
                  setActiveId(node.id)
                  focusNode(node)
                }}
              >
                <i style={{ '--node-color': node.color } as React.CSSProperties} />
                <strong>{node.name}</strong>
                <span>{String(index + 1).padStart(2, '0')} / {formatPublicness(node.publicness)}</span>
              </button>
            ))}
          </div>
        </section>

        <aside className="yamen-3d__panel">
          <span className="yamen-3d__panel-kicker">Current Node</span>
          <h5>{activeNode.name}</h5>
          <p>{activeNode.function}</p>
          <dl>
            <div>
              <dt>空间段落</dt>
              <dd>{activeNode.zone}</dd>
            </div>
            <div>
              <dt>公开性</dt>
              <dd>{activeNode.publicness}%</dd>
            </div>
            <div>
              <dt>中轴位置</dt>
              <dd>{selectedIndex + 1} / {nodes.length}</dd>
            </div>
          </dl>
          <div className="yamen-3d__publicness">
            <span style={{ width: `${activeNode.publicness}%` }} />
          </div>
          <section className="yamen-3d__heatmap" aria-label="官府公开性热力条">
            <div className="yamen-3d__heat-track">
              {nodes.map((node, index) => (
                <button
                  key={`${node.id}-heat`}
                  type="button"
                  className={node.id === activeNode.id ? 'is-active' : ''}
                  style={{
                    '--heat-color': node.color,
                    '--heat-opacity': Math.max(0.32, node.publicness / 100),
                  } as React.CSSProperties}
                  onClick={() => selectNodeByIndex(index)}
                >
                  <span>{node.name}</span>
                </button>
              ))}
            </div>
            <div className="yamen-3d__heat-legend">
              {ACCESS_BANDS.map((band) => (
                <span key={band.label}>
                  <i style={{ background: band.color }} />
                  {band.label}
                </span>
              ))}
            </div>
          </section>
          <section className="yamen-3d__text-block">
            <strong>空间阈值</strong>
            <p>{activeNode.threshold}</p>
          </section>
          <section className="yamen-3d__text-block">
            <strong>节点说明</strong>
            <p>{activeNode.detail}</p>
          </section>
          <section className="yamen-3d__text-block">
            <strong>礼制信号</strong>
            <p>{activeNode.ritualSignal}</p>
          </section>
          {activeTour?.route_summary ? (
            <p className="yamen-3d__note">{activeTour.route_summary}</p>
          ) : null}
        </aside>
      </div>

      <section className="yamen-3d__case-study" aria-label="县衙实例分析">
        <div className="yamen-3d__case-head">
          <span>Case Evidence</span>
          <h5>县衙实例分析</h5>
        </div>
        <div className="yamen-3d__case-tabs" role="tablist" aria-label="县衙实例切换">
          {archives.map((archive) => (
            <button
              key={archive.id}
              type="button"
              className={archive.id === activeArchive?.id ? 'is-active' : ''}
              onClick={() => setActiveArchiveId(archive.id)}
            >
              <span>{archive.province}</span>
              <strong>{archive.name}</strong>
            </button>
          ))}
        </div>
        <div className="yamen-3d__case-media">
          {activeImage ? (
            <img src={activeImage.src} alt={activeImage.alt} loading="lazy" decoding="async" />
          ) : (
            <div className="yamen-3d__case-placeholder">
              <strong>{activeArchive?.name ?? activeTour?.title ?? '县衙案例'}</strong>
              <span>图像资料待补</span>
            </div>
          )}
        </div>
        <div className="yamen-3d__case-copy">
          <span>Selected Case</span>
          <h5>{activeArchive?.name ?? activeTour?.title ?? '典型县衙空间实例'}</h5>
          <p>
            {activeArchive?.intro_long ||
              activeArchive?.intro_short ||
              activeCaseTour?.subtitle ||
              '以具体县衙案例验证中轴门序、审理空间与后署空间的层层递进。'}
          </p>
          {activeArchive?.story ? <p>{activeArchive.story}</p> : null}
          {activeArchiveHasModel ? (
            <Link className="yamen-3d__case-model-link" to="/platform/governance-order/governor-office-model">
              查看三维模型
            </Link>
          ) : null}
        </div>
        <div className="yamen-3d__case-meta">
          <div>
            <span>地域 / 年代</span>
            <strong>{activeArchive ? `${activeArchive.province} / ${activeArchive.dynasty}` : activeCaseTour?.subtitle ?? '县衙样本'}</strong>
          </div>
          <div>
            <span>档案类型</span>
            <strong>{activeArchive?.type ?? '官府实例'}</strong>
          </div>
          <section className="yamen-3d__case-chart" aria-label="县衙空间公开性剖面图">
            <div className="yamen-3d__case-chart-head">
              <span>空间公开性</span>
              <strong>{caseAveragePublicness}</strong>
            </div>
            <svg viewBox="0 0 360 164" role="img">
              <line x1="20" y1="118" x2="340" y2="118" />
              {caseStops.map((stop, index) => {
                const total = Math.max(caseStops.length, 1)
                const barWidth = Math.min(28, 220 / total)
                const gap = total > 1 ? (300 - barWidth * total) / (total - 1) : 0
                const x = 30 + index * (barWidth + gap)
                const height = Math.max(12, stop.publicness * 0.88)
                const y = 118 - height
                return (
                  <g key={`${stop.id}-case-publicness`}>
                    <rect x={x} y={y} width={barWidth} height={height} />
                    <text x={x + barWidth / 2} y={y - 6} textAnchor="middle">{stop.publicness}</text>
                    <text x={x + barWidth / 2} y="138" textAnchor="middle">{index + 1}</text>
                  </g>
                )
              })}
            </svg>
            <p>
              {caseStops.length} 个空间节点，覆盖 {caseZoneCount} 类功能分区；数值由前场公开性向后署私密性递减。
            </p>
          </section>
        </div>
      </section>
    </div>
  )
}
