import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceSectionProfileProps {
  items: PalaceAxisItem[]
}

type ViewMode = 'orbit' | 'front' | 'side'

interface PreparedPalace extends PalaceAxisItem {
  color: string
  height: number
  modelWidth: number
  modelDepth: number
  platformHeight: number
}

interface PalaceObjectRef {
  item: PreparedPalace
  group: THREE.Group
  meshes: THREE.Mesh[]
}

const PROFILE_ORDER = [
  'wumen',
  'taihemen',
  'taihedian',
  'zhonghedian',
  'baohedian',
  'qianqinggong',
]

const PROFILE_COLORS = ['#8B7355', '#B08D4C', '#B03A2E', '#2E5266', '#6B8E6B', '#8B7355']

const PROFILE_IMAGES: Record<string, string> = {
  wumen: '/images/palace/午门.jpg',
  taihemen: '/images/palace/太和门.jpg',
  taihedian: '/images/palace/太和殿匾额.jpg',
  zhonghedian: '/images/palace/中和殿.jpg',
  baohedian: '/images/palace/保和殿.jpg',
  qianqinggong: '/images/palace/乾清宫.jpg',
}

const HEIGHT_PLANES = [0, 19, 38]

function formatMetric(value: number | undefined, unit = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${unit}`
}

function buildRoof(width: number, depth: number, height: number, roofForm: string) {
  if (roofForm.includes('攒尖')) {
    return new THREE.ConeGeometry(Math.max(width, depth) * 0.72, height, 4)
  }

  const geometry = new THREE.BufferGeometry()
  const halfW = width / 2
  const halfD = depth / 2
  const ridgeHalf = roofForm.includes('庑殿') ? width * 0.12 : width * 0.24
  const vertices = new Float32Array([
    -halfW, 0, -halfD,
    halfW, 0, -halfD,
    halfW, 0, halfD,
    -halfW, 0, halfD,
    -ridgeHalf, height, 0,
    ridgeHalf, height, 0,
  ])
  const indices = [
    0, 1, 5, 0, 5, 4,
    3, 5, 2, 3, 4, 5,
    0, 4, 3,
    1, 2, 5,
    0, 3, 2, 0, 2, 1,
  ]
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createLabel(text: string, className: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return new THREE.Sprite()

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.font = className === 'height' ? '600 28px sans-serif' : '500 30px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = className === 'height' ? 'rgba(61, 51, 41, 0.78)' : 'rgba(247, 241, 225, 0.86)'
  context.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(8, 2, 1)
  return sprite
}

export default function PalaceSectionProfile({ items }: PalaceSectionProfileProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const objectsRef = useRef<PalaceObjectRef[]>([])
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const targetCameraRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const activeIdRef = useRef('')
  const hoverIdRef = useRef<string | null>(null)
  const highlightedLevelRef = useRef<number>(19)
  const [activeId, setActiveId] = useState('')
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [highlightedLevel, setHighlightedLevel] = useState(19)
  const [viewMode, setViewMode] = useState<ViewMode>('orbit')

  const prepared = useMemo<PreparedPalace[]>(() => {
    const itemMap = new Map(items.map((item) => [item.id, item]))

    return PROFILE_ORDER.map((id, index) => {
      const item = itemMap.get(id)
      if (!item || !Number.isFinite(item.height_m)) return null

      const height = item.height_m as number
      const depthBayCount = Number((item as PalaceAxisItem & { depth_bay_count?: number }).depth_bay_count ?? 3)
      return {
        ...item,
        color: PROFILE_COLORS[index % PROFILE_COLORS.length],
        height,
        modelWidth: Math.max(4.8, item.bay_count * 0.82),
        modelDepth: Math.max(4.2, depthBayCount * 1.1),
        platformHeight: Math.max(0.8, Math.min(item.platform_height_m ?? height * 0.12, height * 0.36)),
      }
    }).filter((item): item is PreparedPalace => Boolean(item))
  }, [items])

  useEffect(() => {
    const nextActiveId = prepared.find((item) => item.id === 'taihedian')?.id ?? prepared[0]?.id ?? ''
    setActiveId((current) => (prepared.some((item) => item.id === current) ? current : nextActiveId))
  }, [prepared])

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  useEffect(() => {
    hoverIdRef.current = hoverId
  }, [hoverId])

  useEffect(() => {
    highlightedLevelRef.current = highlightedLevel
  }, [highlightedLevel])

  const activeItem = prepared.find((item) => item.id === activeId) ?? prepared[0]
  const highestItem = prepared.slice().sort((a, b) => b.height - a.height)[0]
  const widestItem = prepared.slice().sort((a, b) => b.bay_count - a.bay_count)[0]
  const activeImage = activeItem ? PROFILE_IMAGES[activeItem.id] ?? '/images/palace/紫禁城俯瞰.jpg' : '/images/palace/紫禁城俯瞰.jpg'

  const focusCamera = useCallback((item: PreparedPalace | undefined, mode: ViewMode = 'orbit') => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls || !item) return

    const centerX = objectsRef.current.find((entry) => entry.item.id === item.id)?.group.position.x ?? 0
    const target = new THREE.Vector3(centerX, Math.max(11, item.height * 0.44), 0)
    const distance = mode === 'side' ? 48 : 38
    const position =
      mode === 'side'
        ? new THREE.Vector3(centerX + 0.1, item.height * 0.64 + 10, distance)
        : mode === 'front'
          ? new THREE.Vector3(centerX, item.height * 0.6 + 10, -distance)
          : new THREE.Vector3(centerX + 26, item.height * 0.7 + 14, 32)

    targetCameraRef.current = { position, target }
  }, [])

  useEffect(() => {
    if (!activeItem) return
    focusCamera(activeItem, viewMode)
  }, [activeItem, focusCamera, viewMode])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || prepared.length === 0) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#eee2b7')
    scene.fog = new THREE.Fog('#eee2b7', 42, 86)

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 280)
    camera.position.set(0, 32, 54)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 24
    controls.maxDistance = 98
    controls.maxPolarAngle = Math.PI * 0.48
    controls.target.set(0, 14, 0)
    controlsRef.current = controls

    scene.add(new THREE.HemisphereLight('#fff8e6', '#6b5c45', 2.4))
    const keyLight = new THREE.DirectionalLight('#fff4dc', 3.0)
    keyLight.position.set(-24, 42, 32)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    keyLight.shadow.camera.far = 180
    keyLight.shadow.camera.left = -65
    keyLight.shadow.camera.right = 65
    keyLight.shadow.camera.top = 50
    keyLight.shadow.camera.bottom = -50
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight('#d9ecff', 1.3)
    fillLight.position.set(26, 24, -28)
    scene.add(fillLight)

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 48),
      new THREE.MeshStandardMaterial({ color: '#f7f1e1', roughness: 0.86, metalness: 0.02 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(120, 24, '#b08d4c', '#d8c9a2')
    grid.position.y = 0.02
    scene.add(grid)

    const span = 100
    const planeMeshes = HEIGHT_PLANES.map((level) => {
      const material = new THREE.MeshBasicMaterial({
        color: level === highlightedLevelRef.current ? '#B03A2E' : '#B08D4C',
        transparent: true,
        opacity: level === highlightedLevelRef.current ? 0.18 : 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(span, 22, 16, 4), material)
      plane.rotation.x = -Math.PI / 2
      plane.position.y = level
      plane.name = `height-plane-${level}`
      scene.add(plane)

      const line = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.PlaneGeometry(span, 22, 16, 4)),
        new THREE.LineBasicMaterial({
          color: level === highlightedLevelRef.current ? '#B03A2E' : '#B08D4C',
          transparent: true,
          opacity: level === highlightedLevelRef.current ? 0.42 : 0.18,
        }),
      )
      line.rotation.x = -Math.PI / 2
      line.position.y = level + 0.02
      scene.add(line)

      const label = createLabel(`${level}m`, 'height')
      label.position.set(-span / 2 - 3, level + 0.2, -11)
      scene.add(label)
      return { level, plane, line, label }
    })

    const totalWidth = prepared.reduce((sum, item) => sum + item.modelWidth, 0) + (prepared.length - 1) * 8.2
    let cursor = -totalWidth / 2
    const palaceObjects: PalaceObjectRef[] = []

    prepared.forEach((item) => {
      const group = new THREE.Group()
      const centerX = cursor + item.modelWidth / 2
      cursor += item.modelWidth + 8.2
      group.position.x = centerX
      group.userData.id = item.id

      const baseMaterial = new THREE.MeshStandardMaterial({
        color: '#f3ead5',
        roughness: 0.74,
        metalness: 0.04,
        transparent: true,
      })
      const platformMaterial = new THREE.MeshStandardMaterial({
        color: '#d2bd8c',
        roughness: 0.82,
        transparent: true,
      })
      const roofMaterial = new THREE.MeshStandardMaterial({
        color: item.color,
        roughness: 0.66,
        metalness: 0.02,
        transparent: true,
      })

      const roofHeight = Math.max(2.8, item.height * 0.18)
      const bodyHeight = Math.max(4, item.height - item.platformHeight - roofHeight)
      const platform = new THREE.Mesh(
        new THREE.BoxGeometry(item.modelWidth * 1.28, item.platformHeight, item.modelDepth * 1.24),
        platformMaterial,
      )
      platform.position.y = item.platformHeight / 2

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(item.modelWidth, bodyHeight, item.modelDepth),
        baseMaterial,
      )
      body.position.y = item.platformHeight + bodyHeight / 2

      const columnMaterial = new THREE.MeshStandardMaterial({ color: '#8b5c3e', roughness: 0.7, transparent: true })
      const columnCount = Math.max(4, Math.min(item.bay_count, 11))
      const columnMeshes = Array.from({ length: columnCount }, (_, index) => {
        const column = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, bodyHeight * 0.86, 10), columnMaterial)
        const t = columnCount === 1 ? 0.5 : index / (columnCount - 1)
        column.position.set(-item.modelWidth * 0.42 + t * item.modelWidth * 0.84, item.platformHeight + bodyHeight * 0.43, -item.modelDepth * 0.52)
        return column
      })

      const roof = new THREE.Mesh(
        buildRoof(item.modelWidth * 1.26, item.modelDepth * 1.28, roofHeight, item.roof_form),
        roofMaterial,
      )
      roof.position.y = item.platformHeight + bodyHeight
      if (item.roof_form.includes('攒尖')) {
        roof.rotation.y = Math.PI / 4
        roof.position.y += roofHeight / 2
      }

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(item.modelWidth * 1.3, item.height, item.modelDepth * 1.32)),
        new THREE.LineBasicMaterial({ color: '#fff7df', transparent: true, opacity: 0 }),
      )
      edges.position.y = item.height / 2
      edges.userData.outline = true

      const label = createLabel(item.name_zh, 'building')
      label.position.set(0, -1.2, item.modelDepth * 0.82)

      const meshes = [platform, body, roof, ...columnMeshes]
      meshes.forEach((mesh) => {
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.userData.id = item.id
        group.add(mesh)
      })
      group.add(edges, label)
      scene.add(group)
      palaceObjects.push({ item, group, meshes })
    })

    objectsRef.current = palaceObjects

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
      const meshes = palaceObjects.flatMap((entry) => entry.meshes)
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
      const item = palaceObjects.find((entry) => entry.item.id === id)?.item
      if (!item) return
      setActiveId(item.id)
      setViewMode('front')
      focusCamera(item, 'front')
    }

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    renderer.domElement.addEventListener('click', handleClick)

    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(mount)
    updateSize()
    focusCamera(prepared.find((item) => item.id === activeIdRef.current) ?? prepared[0], 'orbit')

    let frameId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      frameId = window.requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      const targetCamera = targetCameraRef.current
      if (targetCamera) {
        camera.position.lerp(targetCamera.position, 0.065)
        controls.target.lerp(targetCamera.target, 0.08)
      }
      controls.update()

      palaceObjects.forEach((entry) => {
        const isActive = entry.item.id === activeIdRef.current
        const isHovered = entry.item.id === hoverIdRef.current
        const dimmed = activeIdRef.current && !isActive
        const pulse = 0.5 + Math.sin(elapsed * 3.2) * 0.5
        entry.meshes.forEach((mesh) => {
          const material = mesh.material as THREE.MeshStandardMaterial
          material.opacity = dimmed ? 0.28 : 1
          material.emissive = new THREE.Color(isHovered ? '#d2a858' : '#000000')
          material.emissiveIntensity = isHovered ? 0.26 + pulse * 0.22 : 0
        })
        const outline = entry.group.children.find((child) => child.userData.outline) as THREE.LineSegments | undefined
        if (outline) {
          const material = outline.material as THREE.LineBasicMaterial
          material.opacity = isHovered || isActive ? (isHovered ? 0.72 + pulse * 0.18 : 0.28) : 0
        }
        entry.group.scale.y = isHovered ? 1 + pulse * 0.012 : 1
      })

      planeMeshes.forEach(({ level, plane, line }) => {
        const active = level === highlightedLevelRef.current
        const material = plane.material as THREE.MeshBasicMaterial
        const lineMaterial = line.material as THREE.LineBasicMaterial
        material.color.set(active ? '#B03A2E' : '#B08D4C')
        material.opacity = active ? 0.2 + Math.sin(elapsed * 2.2) * 0.025 : 0.075
        lineMaterial.color.set(active ? '#B03A2E' : '#B08D4C')
        lineMaterial.opacity = active ? 0.44 : 0.18
      })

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
      mount.removeChild(renderer.domElement)
      objectsRef.current = []
    }
  }, [focusCamera, prepared])

  const handleLevelClick = (level: number) => {
    setHighlightedLevel(level)
    setViewMode('side')
    focusCamera(activeItem, 'side')
  }

  const handleViewClick = (mode: ViewMode) => {
    setViewMode(mode)
    focusCamera(activeItem, mode)
  }

  if (prepared.length === 0 || !activeItem) {
    return <div className="viz-empty-state">宫殿剖面图所需的高度数据为空。</div>
  }

  return (
    <div className="palace-section-profile palace-section-profile--three">
      <header className="palace-section-profile__intro">
        <span>Interactive Section Model</span>
        <h4>以三维白模重建六座核心宫殿，让礼制高度在同一基准面上显形。</h4>
        <p>建筑高度沿垂直轴生成，开间数驱动横向体量；点击高度面切换侧剖视角，点击建筑聚焦正面并读取参数。</p>
      </header>

      <div className="palace-section-profile__stage palace-section-profile__stage--three">
        <div ref={mountRef} className="palace-section-profile__canvas" aria-label="紫禁城核心宫殿三维剖面白模" />

        <div className="palace-section-profile__hud palace-section-profile__hud--view" aria-label="视角切换">
          {(['orbit', 'front', 'side'] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={viewMode === mode ? 'is-active' : ''}
              onClick={() => handleViewClick(mode)}
            >
              {mode === 'orbit' ? '自由' : mode === 'front' ? '正面' : '侧剖'}
            </button>
          ))}
        </div>

        <div className="palace-section-profile__hud palace-section-profile__hud--levels" aria-label="高度刻度切换">
          {HEIGHT_PLANES.map((level) => (
            <button
              key={level}
              type="button"
              className={highlightedLevel === level ? 'is-active' : ''}
              onClick={() => handleLevelClick(level)}
            >
              {level}m
            </button>
          ))}
        </div>

        <div className="palace-section-profile__overlay">
          <span>{hoverId ? 'Hover Focus' : 'Selected Palace'}</span>
          <strong>{(prepared.find((item) => item.id === hoverId) ?? activeItem).name_zh}</strong>
          <p>{(prepared.find((item) => item.id === hoverId) ?? activeItem).function}</p>
        </div>

        <div className="palace-section-profile__tabs">
          {prepared.map((item) => (
            <button
              key={`${item.id}-tab`}
              type="button"
              className={item.id === activeItem.id ? 'is-active' : ''}
              onClick={() => {
                setActiveId(item.id)
                setViewMode('front')
                focusCamera(item, 'front')
              }}
            >
              <strong>{item.name_zh}</strong>
              <span>{formatMetric(item.height, ' m')} · {item.bay_count} 间</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="palace-section-profile__aside">
        <figure className="palace-section-profile__photo">
          <img src={activeImage} alt={`${activeItem.name_zh}实景`} loading="lazy" decoding="async" />
          <figcaption>
            <span>Active Palace</span>
            <strong>{activeItem.name_zh}</strong>
          </figcaption>
        </figure>

        <div className="palace-section-profile__detail">
          <span>Profile Focus</span>
          <h5>{activeItem.name_zh}</h5>
          <p>{activeItem.note}</p>
          <dl>
            <div><dt>总高</dt><dd>{formatMetric(activeItem.height, ' m')}</dd></div>
            <div><dt>台基高度</dt><dd>{formatMetric(activeItem.platform_height_m, ' m')}</dd></div>
            <div><dt>台基层数</dt><dd>{formatMetric(activeItem.platform_layers, ' 层')}</dd></div>
            <div><dt>开间数</dt><dd>{formatMetric(activeItem.bay_count, ' 间')}</dd></div>
            <div><dt>模型横向</dt><dd>{formatMetric(activeItem.modelWidth, ' u')}</dd></div>
            <div><dt>屋顶形式</dt><dd>{activeItem.roof_form || '待补'}</dd></div>
          </dl>
        </div>

        <div className="palace-section-profile__insights" aria-label="剖面读图指标">
          <article>
            <span>最高点</span>
            <strong>{highestItem.name_zh}</strong>
            <p>{formatMetric(highestItem.height, ' m')}</p>
          </article>
          <article>
            <span>最大开间</span>
            <strong>{widestItem.name_zh}</strong>
            <p>{formatMetric(widestItem.bay_count, ' 间')}</p>
          </article>
        </div>
      </aside>
    </div>
  )
}
