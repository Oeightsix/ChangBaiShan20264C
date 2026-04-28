import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { PalaceAxisItem } from '../../types/data'

interface PalaceSectionProfileProps {
  items: PalaceAxisItem[]
}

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
  'daqingmen',
  'tiananmen',
  'wumen',
  'taihemen',
  'taihedian',
  'zhonghedian',
  'baohedian',
  'qianqinggong',
]

const PROFILE_COLORS = ['#6B8E6B', '#B08D4C', '#8B7355', '#B08D4C', '#B03A2E', '#2E5266', '#6B8E6B', '#8B7355']

function formatMetric(value: number | undefined, unit = '') {
  if (!Number.isFinite(value)) return '待补'
  return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 }).format(value as number)}${unit}`
}

function scaleRange(value: number, min: number, max: number, outMin: number, outMax: number) {
  if (max <= min) return (outMin + outMax) / 2
  return outMin + ((value - min) / (max - min)) * (outMax - outMin)
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  }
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

function addMesh<T extends THREE.Mesh>(
  group: THREE.Group,
  mesh: T,
  itemId: string,
  meshes: THREE.Mesh[],
  castShadow = true,
) {
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  mesh.userData.id = itemId
  group.add(mesh)
  meshes.push(mesh)
  return mesh
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
  itemId: string,
  meshes: THREE.Mesh[],
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...position)
  return addMesh(group, mesh, itemId, meshes)
}

function addColumn(
  group: THREE.Group,
  radius: number,
  height: number,
  position: [number, number, number],
  material: THREE.Material,
  itemId: string,
  meshes: THREE.Mesh[],
) {
  const column = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius, height, 16), material)
  column.position.set(...position)
  return addMesh(group, column, itemId, meshes)
}

function addDougongRow(
  group: THREE.Group,
  item: PreparedPalace,
  width: number,
  y: number,
  z: number,
  material: THREE.Material,
  meshes: THREE.Mesh[],
) {
  const count = Math.max(4, Math.min(item.bay_count + 1, 12))
  Array.from({ length: count }).forEach((_, index) => {
    const t = count === 1 ? 0.5 : index / (count - 1)
    const x = -width * 0.43 + t * width * 0.86
    addBox(group, [0.34, 0.18, 0.28], [x, y, z], material, item.id, meshes)
    addBox(group, [0.5, 0.12, 0.18], [x, y + 0.2, z], material, item.id, meshes)
  })
}

function addRidgeBeasts(
  group: THREE.Group,
  item: PreparedPalace,
  width: number,
  y: number,
  z: number,
  material: THREE.Material,
  meshes: THREE.Mesh[],
  offsetX = 0,
) {
  const count = Math.max(3, Math.min(item.ritual_rank ?? 5, 9))
  Array.from({ length: count }).forEach((_, index) => {
    const x = offsetX - width * 0.28 + index * ((width * 0.56) / Math.max(1, count - 1))
    const beast = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), material)
    beast.position.set(x, y, z)
    beast.rotation.z = Math.PI
    addMesh(group, beast, item.id, meshes)
  })
}

function addRoofSet(
  group: THREE.Group,
  item: PreparedPalace,
  width: number,
  depth: number,
  y: number,
  roofHeight: number,
  material: THREE.Material,
  trimMaterial: THREE.Material,
  meshes: THREE.Mesh[],
  offsetX = 0,
) {
  const isPointed = item.roof_form.includes('攒尖')
  const isDouble = item.roof_form.includes('重檐')
  const lowerHeight = isDouble ? roofHeight * 0.42 : roofHeight
  const upperHeight = isDouble ? roofHeight * 0.62 : roofHeight
  const eaveDepth = isDouble ? 0.34 : 0.28

  if (isDouble) {
    const lower = addMesh(
      group,
      new THREE.Mesh(buildRoof(width * 1.2, depth * 1.22, lowerHeight, item.roof_form), material),
      item.id,
      meshes,
    )
    lower.position.set(offsetX, y, 0)
    addBox(group, [width * 1.28, 0.22, depth * 1.28], [offsetX, y - 0.05, 0], trimMaterial, item.id, meshes)
    addBox(group, [width * 0.48, 0.1, 0.14], [offsetX, y + lowerHeight + 0.03, 0], trimMaterial, item.id, meshes)
  }

  const upper = addMesh(
    group,
    new THREE.Mesh(buildRoof(width * (isDouble ? 0.98 : 1.24), depth * (isDouble ? 1.02 : 1.28), upperHeight, item.roof_form), material),
    item.id,
    meshes,
  )
  upper.position.set(offsetX, isDouble ? y + lowerHeight * 0.74 : y, 0)
  if (isPointed) {
    upper.rotation.y = Math.PI / 4
    upper.position.y += upperHeight / 2
  }

  addBox(group, [width * (isDouble ? 1.04 : 1.3), 0.2, depth * (isDouble ? 1.08 : 1.34)], [offsetX, upper.position.y - 0.05, 0], trimMaterial, item.id, meshes)
  addBox(group, [width * 0.42, 0.12, 0.18], [offsetX, upper.position.y + upperHeight + 0.04, 0], trimMaterial, item.id, meshes)
  addBox(group, [width * 0.08, 0.1, depth * 0.78], [offsetX - width * 0.32, upper.position.y + upperHeight * 0.42, 0], trimMaterial, item.id, meshes)
  addBox(group, [width * 0.08, 0.1, depth * 0.78], [offsetX + width * 0.32, upper.position.y + upperHeight * 0.42, 0], trimMaterial, item.id, meshes)
  addBox(group, [width * 1.28, 0.08, 0.08], [offsetX, y + eaveDepth, -depth * 0.68], trimMaterial, item.id, meshes)
  addBox(group, [width * 1.28, 0.08, 0.08], [offsetX, y + eaveDepth, depth * 0.68], trimMaterial, item.id, meshes)
  ;[-1, 1].forEach((sideX) => {
    ;[-1, 1].forEach((sideZ) => {
      const corner = addBox(
        group,
        [0.38, 0.08, 0.08],
        [offsetX + sideX * width * 0.66, y + eaveDepth + 0.18, sideZ * depth * 0.7],
        trimMaterial,
        item.id,
        meshes,
      )
      corner.rotation.z = sideX * 0.34
    })
  })
  addRidgeBeasts(group, item, width, upper.position.y + upperHeight + 0.24, -depth * 0.08, trimMaterial, meshes, offsetX)
}

export default function PalaceSectionProfile({ items }: PalaceSectionProfileProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const objectsRef = useRef<PalaceObjectRef[]>([])
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const targetCameraRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const activeIdRef = useRef('')
  const hoverIdRef = useRef<string | null>(null)
  const [activeId, setActiveId] = useState('')
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [renderFallback, setRenderFallback] = useState(false)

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
        modelWidth: Math.max(4.4, item.bay_count * 0.66),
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

  const activeItem = prepared.find((item) => item.id === activeId) ?? prepared[0]
  const maxHeight = Math.max(...prepared.map((item) => item.height), 1)
  const maxArea = Math.max(...prepared.map((item) => item.building_area_sqm ?? 0), 1)
  const maxPillars = Math.max(...prepared.map((item) => item.interior_pillars ?? 0), 1)
  const maxPlatform = Math.max(...prepared.map((item) => item.platform_height_m ?? 0), 1)
  const maxRank = Math.max(...prepared.map((item) => item.ritual_rank ?? 0), 1)
  const maxBays = Math.max(...prepared.map((item) => item.bay_count), 1)
  const heightDeltas = prepared.map((item, index) => ({
    item,
    delta: index === 0 ? item.height : item.height - prepared[index - 1].height,
  }))
  const maxDelta = Math.max(...heightDeltas.map((entry) => Math.abs(entry.delta)), 1)
  const radarAxes = [
    { key: 'height', label: '高', value: activeItem ? activeItem.height / maxHeight : 0 },
    { key: 'area', label: '面', value: activeItem ? (activeItem.building_area_sqm ?? 0) / maxArea : 0 },
    { key: 'rank', label: '礼', value: activeItem ? (activeItem.ritual_rank ?? 0) / maxRank : 0 },
    { key: 'bays', label: '间', value: activeItem ? activeItem.bay_count / maxBays : 0 },
    { key: 'pillars', label: '柱', value: activeItem ? (activeItem.interior_pillars ?? 0) / maxPillars : 0 },
    { key: 'platform', label: '台', value: activeItem ? (activeItem.platform_height_m ?? 0) / maxPlatform : 0 },
  ]
  const radarAverage = radarAxes.map((axis) => {
    if (axis.key === 'height') return prepared.reduce((sum, item) => sum + item.height / maxHeight, 0) / prepared.length
    if (axis.key === 'area') return prepared.reduce((sum, item) => sum + (item.building_area_sqm ?? 0) / maxArea, 0) / prepared.length
    if (axis.key === 'rank') return prepared.reduce((sum, item) => sum + (item.ritual_rank ?? 0) / maxRank, 0) / prepared.length
    if (axis.key === 'bays') return prepared.reduce((sum, item) => sum + item.bay_count / maxBays, 0) / prepared.length
    if (axis.key === 'pillars') return prepared.reduce((sum, item) => sum + (item.interior_pillars ?? 0) / maxPillars, 0) / prepared.length
    return prepared.reduce((sum, item) => sum + (item.platform_height_m ?? 0) / maxPlatform, 0) / prepared.length
  })

  const focusCamera = useCallback((item: PreparedPalace | undefined) => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls || !item) return

    const centerX = objectsRef.current.find((entry) => entry.item.id === item.id)?.group.position.x ?? 0
    const target = new THREE.Vector3(centerX, Math.max(10, item.height * 0.34), 0)
    const position = new THREE.Vector3(centerX, 27, -94)

    targetCameraRef.current = { position, target }
  }, [])

  useEffect(() => {
    if (!activeItem) return
    focusCamera(activeItem)
  }, [activeItem, focusCamera])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || prepared.length === 0) return

    const probe = document.createElement('canvas')
    const webglAvailable = Boolean(probe.getContext('webgl2') || probe.getContext('webgl'))
    if (!webglAvailable) {
      setRenderFallback(true)
      return
    }

    setRenderFallback(false)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#eee2b7')
    scene.fog = new THREE.Fog('#eee2b7', 78, 140)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 320)
    camera.position.set(18, 38, 88)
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
    controls.minDistance = 34
    controls.maxDistance = 150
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
      new THREE.PlaneGeometry(170, 68),
      new THREE.MeshStandardMaterial({ color: '#f7f1e1', roughness: 0.86, metalness: 0.02 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(170, 34, '#b08d4c', '#d8c9a2')
    grid.position.y = 0.02
    scene.add(grid)

    const totalWidth = prepared.reduce((sum, item) => sum + item.modelWidth, 0) + (prepared.length - 1) * 5.8
    let cursor = -totalWidth / 2
    const palaceObjects: PalaceObjectRef[] = []

    prepared.forEach((item) => {
      const group = new THREE.Group()
      const centerX = cursor + item.modelWidth / 2
      cursor += item.modelWidth + 5.8
      group.position.x = centerX
      group.userData.id = item.id

      const wallMaterial = new THREE.MeshStandardMaterial({
        color: '#ead8b6',
        roughness: 0.74,
        metalness: 0.04,
        transparent: true,
      })
      const doorMaterial = new THREE.MeshStandardMaterial({ color: '#5c2d22', roughness: 0.72, transparent: true })
      const platformMaterial = new THREE.MeshStandardMaterial({
        color: '#c7b186',
        roughness: 0.82,
        transparent: true,
      })
      const roofMaterial = new THREE.MeshStandardMaterial({
        color: item.color,
        roughness: 0.66,
        metalness: 0.02,
        transparent: true,
      })
      const trimMaterial = new THREE.MeshStandardMaterial({ color: '#d8b356', roughness: 0.5, metalness: 0.06, transparent: true })
      const columnMaterial = new THREE.MeshStandardMaterial({ color: '#8b2f24', roughness: 0.66, transparent: true })
      const bracketMaterial = new THREE.MeshStandardMaterial({ color: '#715237', roughness: 0.7, transparent: true })

      const roofHeight = Math.max(2.8, item.height * 0.18)
      const bodyHeight = Math.max(4, item.height - item.platformHeight - roofHeight)
      const platformLayers = Math.max(1, Math.min(item.platform_layers ?? item.terrace_tiers ?? 1, 3))
      const meshes: THREE.Mesh[] = []

      Array.from({ length: platformLayers }).forEach((_, layer) => {
        const layerHeight = item.platformHeight / platformLayers
        const inset = layer * 0.28
        addBox(
          group,
          [item.modelWidth * 1.5 - inset, layerHeight * 0.92, item.modelDepth * 1.42 - inset],
          [0, layerHeight * (layer + 0.5), 0],
          platformMaterial,
          item.id,
          meshes,
        )
      })

      const stairWidth = Math.min(item.modelWidth * 0.48, 3.2)
      Array.from({ length: 4 }).forEach((_, step) => {
        addBox(
          group,
          [stairWidth + step * 0.28, 0.13, 0.44],
          [0, 0.12 + step * 0.13, -item.modelDepth * 0.82 - step * 0.28],
          platformMaterial,
          item.id,
          meshes,
        )
      })

      const wallHeight = bodyHeight * 0.72
      const wallY = item.platformHeight + wallHeight / 2
      const wallWidth = item.modelWidth * 0.88
      const wallDepth = item.modelDepth * 0.78
      addBox(group, [wallWidth, wallHeight, wallDepth], [0, wallY, 0], wallMaterial, item.id, meshes)

      const doorCount = Math.max(1, Math.min(3, Math.floor(item.bay_count / 3)))
      Array.from({ length: doorCount }).forEach((_, index) => {
        const t = doorCount === 1 ? 0.5 : index / (doorCount - 1)
        const x = -wallWidth * 0.24 + t * wallWidth * 0.48
        addBox(group, [wallWidth * 0.16, wallHeight * 0.58, 0.08], [x, item.platformHeight + wallHeight * 0.32, -wallDepth / 2 - 0.05], doorMaterial, item.id, meshes)
      })

      const columnCount = Math.max(4, Math.min(item.bay_count + 1, 12))
      Array.from({ length: columnCount }).forEach((_, index) => {
        const t = columnCount === 1 ? 0.5 : index / (columnCount - 1)
        const x = -item.modelWidth * 0.48 + t * item.modelWidth * 0.96
        const columnHeight = wallHeight * 0.95
        addColumn(group, 0.11 + (item.pillar_diameter_m ?? 0.7) * 0.035, columnHeight, [x, item.platformHeight + columnHeight / 2, -item.modelDepth * 0.48], columnMaterial, item.id, meshes)
        addColumn(group, 0.09, columnHeight * 0.92, [x, item.platformHeight + columnHeight * 0.46, item.modelDepth * 0.42], columnMaterial, item.id, meshes)
      })

      addBox(group, [item.modelWidth * 1.1, 0.28, item.modelDepth * 0.94], [0, item.platformHeight + wallHeight + 0.18, 0], bracketMaterial, item.id, meshes)
      addDougongRow(group, item, item.modelWidth, item.platformHeight + wallHeight + 0.42, -item.modelDepth * 0.54, bracketMaterial, meshes)
      addDougongRow(group, item, item.modelWidth, item.platformHeight + wallHeight + 0.42, item.modelDepth * 0.5, bracketMaterial, meshes)

      addRoofSet(
        group,
        item,
        item.modelWidth,
        item.modelDepth,
        item.platformHeight + wallHeight + 0.62,
        roofHeight,
        roofMaterial,
        trimMaterial,
        meshes,
      )

      if (item.id === 'wumen') {
        ;[-1, 1].forEach((side) => {
          const wingX = side * item.modelWidth * 0.72
          addBox(group, [item.modelWidth * 0.34, wallHeight * 0.66, item.modelDepth * 0.62], [wingX, item.platformHeight + wallHeight * 0.33, 0], wallMaterial, item.id, meshes)
          addRoofSet(group, item, item.modelWidth * 0.38, item.modelDepth * 0.66, item.platformHeight + wallHeight * 0.7, roofHeight * 0.58, roofMaterial, trimMaterial, meshes, wingX)
        })
      }

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(item.modelWidth * 1.3, item.height, item.modelDepth * 1.32)),
        new THREE.LineBasicMaterial({ color: '#fff7df', transparent: true, opacity: 0 }),
      )
      edges.position.y = item.height / 2
      edges.userData.outline = true

      const label = createLabel(item.name_zh, 'building')
      label.position.set(0, -1.2, item.modelDepth * 0.82)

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
      focusCamera(item)
    }

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    renderer.domElement.addEventListener('click', handleClick)

    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(mount)
    updateSize()
    focusCamera(prepared.find((item) => item.id === activeIdRef.current) ?? prepared[0])

    let frameId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      frameId = window.requestAnimationFrame(animate)
      const elapsed = clock.getElapsedTime()
      const targetCamera = targetCameraRef.current
      if (targetCamera) {
        camera.position.lerp(targetCamera.position, 0.065)
        controls.target.lerp(targetCamera.target, 0.08)
        if (camera.position.distanceTo(targetCamera.position) < 0.12 && controls.target.distanceTo(targetCamera.target) < 0.08) {
          camera.position.copy(targetCamera.position)
          controls.target.copy(targetCamera.target)
          targetCameraRef.current = null
        }
      }
      controls.update()

      palaceObjects.forEach((entry) => {
        const isActive = entry.item.id === activeIdRef.current
        const isHovered = entry.item.id === hoverIdRef.current
        const dimmed = false
        const pulse = 0.5 + Math.sin(elapsed * 3.2) * 0.5
        entry.group.visible = true
        entry.meshes.forEach((mesh) => {
          const material = mesh.material as THREE.MeshStandardMaterial
          material.transparent = dimmed
          material.depthWrite = !dimmed
          material.opacity = dimmed ? 0.08 : 1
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
  }, [focusCamera, prepared])

  if (prepared.length === 0 || !activeItem) {
    return <div className="viz-empty-state">宫殿剖面图所需的高度数据为空。</div>
  }

  const selectItem = (item: PreparedPalace) => {
    setActiveId(item.id)
    focusCamera(item)
  }

  return (
    <div className="palace-section-profile palace-section-profile--three">
      <header className="palace-section-profile__intro">
        <span>Linked 3D Model · Data View</span>
        <h4>以可旋转三维宫殿模型联动当前建筑画像和高度序列，观察台基、屋顶与礼制高度的对应关系。</h4>
        <p>左侧拖动旋转查看构件与台基层次，点击底部序列或右侧图表节点，都会同步聚焦当前建筑并更新剖面数据画像。</p>
      </header>

      <div className="palace-section-profile__body">
        <div className="palace-section-profile__stage palace-section-profile__stage--three">
          <div
            ref={mountRef}
            className={`palace-section-profile__canvas${renderFallback ? ' is-fallback' : ''}`}
            aria-label="紫禁城核心宫殿三维剖面白模"
          >
            {renderFallback ? (
              <div className="palace-section-profile__fallback">
                <span>3D Preview</span>
                <strong>三维模型暂不可用</strong>
                <p>当前环境未能创建 WebGL 画布，已保留宫殿影像与右侧数据联动。</p>
              </div>
            ) : null}
          </div>

          <div className="palace-section-profile__sequence" aria-label="中轴宫殿序列选择">
            {prepared.map((item) => (
              <button
                key={`${item.id}-tab`}
                type="button"
                className={item.id === activeItem.id ? 'is-active' : ''}
                onClick={() => selectItem(item)}
              >
                <i style={{ '--palace-color': item.color } as React.CSSProperties} />
                <strong>{item.name_zh}</strong>
                <span>{formatMetric(item.height, ' m')} · {item.bay_count} 间</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="palace-section-profile__charts palace-section-profile__charts--advanced" aria-label="宫殿高级数据图表">
          <section className="palace-section-profile__chart-card palace-section-profile__chart-card--radar">
            <div className="palace-section-profile__chart-head">
              <span>Multi-axis Radar</span>
              <strong>{activeItem.name_zh} 综合轮廓</strong>
            </div>
            <svg className="palace-section-profile__advanced-chart palace-section-profile__radar" viewBox="0 0 340 132" role="img" aria-label="多轴雷达图：当前建筑综合指标">
              <g transform="translate(92 66)">
                {[22, 42, 62].map((radius) => (
                  <polygon
                    key={radius}
                    points={radarAxes.map((_, index) => {
                      const angle = -Math.PI / 2 + index * ((Math.PI * 2) / radarAxes.length)
                      const point = polarPoint(0, 0, radius, angle)
                      return `${point.x},${point.y}`
                    }).join(' ')}
                  />
                ))}
                {radarAxes.map((axis, index) => {
                  const angle = -Math.PI / 2 + index * ((Math.PI * 2) / radarAxes.length)
                  const lineEnd = polarPoint(0, 0, 66, angle)
                  const label = polarPoint(0, 0, 76, angle)
                  return (
                    <g key={axis.key}>
                      <line x1="0" y1="0" x2={lineEnd.x} y2={lineEnd.y} />
                      <text x={label.x} y={label.y} textAnchor="middle">{axis.label}</text>
                    </g>
                  )
                })}
                <polygon
                  className="palace-section-profile__radar-average"
                  points={radarAverage.map((value, index) => {
                    const angle = -Math.PI / 2 + index * ((Math.PI * 2) / radarAxes.length)
                    const point = polarPoint(0, 0, 12 + value * 50, angle)
                    return `${point.x},${point.y}`
                  }).join(' ')}
                />
                <polygon
                  className="palace-section-profile__radar-active"
                  points={radarAxes.map((axis, index) => {
                    const angle = -Math.PI / 2 + index * ((Math.PI * 2) / radarAxes.length)
                    const point = polarPoint(0, 0, 12 + axis.value * 50, angle)
                    return `${point.x},${point.y}`
                  }).join(' ')}
                />
              </g>
              <g className="palace-section-profile__radar-readout" transform="translate(184 28)">
                <text x="0" y="0">{activeItem.roof_form}</text>
                <text x="0" y="24">高度 {formatMetric(activeItem.height, 'm')}</text>
                <text x="0" y="48">面积 {formatMetric(activeItem.building_area_sqm, 'm²')}</text>
                <text x="0" y="72">柱数 {formatMetric(activeItem.interior_pillars, '根')}</text>
              </g>
            </svg>
          </section>

          <section className="palace-section-profile__chart-card palace-section-profile__chart-card--waterfall">
            <div className="palace-section-profile__chart-head">
              <span>Height Waterfall</span>
              <strong>中轴高度跃迁</strong>
            </div>
            <svg className="palace-section-profile__advanced-chart palace-section-profile__waterfall palace-section-profile__waterfall--height-only" viewBox="0 0 340 360" role="img" aria-label="瀑布图：中轴宫殿高度跃迁">
              <text x="18" y="26">相邻节点高度差 m</text>
              <line x1="24" y1="180" x2="320" y2="180" />
              {[0.25, 0.5, 0.75, 1].map((tick) => (
                <line key={tick} x1="24" y1={180 - tick * 128} x2="320" y2={180 - tick * 128} className="palace-section-profile__waterfall-grid" />
              ))}
              {heightDeltas.map(({ item, delta }, index) => {
                const x = 38 + index * (268 / Math.max(1, heightDeltas.length - 1))
                const barHeight = scaleRange(Math.abs(delta), 0, maxDelta, 18, 128)
                const y = delta >= 0 ? 180 - barHeight : 180
                const deltaLabelY = delta >= 0 ? y - 9 : y + barHeight + 16
                const active = item.id === activeItem.id
                return (
                  <g key={`${item.id}-waterfall`} className={active ? 'is-active palace-section-profile__waterfall-bar' : 'palace-section-profile__waterfall-bar'} onClick={() => selectItem(item)}>
                    <rect x={x - 13} y={y} width="26" height={barHeight} fill={delta >= 0 ? item.color : '#2E5266'} />
                    <text
                      x={x}
                      y={deltaLabelY}
                      textAnchor="middle"
                      className="palace-section-profile__waterfall-value"
                    >
                      {delta >= 0 ? '+' : ''}{delta.toFixed(1)}
                    </text>
                    <text x={x} y="304" textAnchor="middle" className="palace-section-profile__waterfall-index">{index + 1}</text>
                    <text x={x} y="326" textAnchor="middle" className="palace-section-profile__waterfall-name">{item.name_zh}</text>
                    <text x={x} y="346" textAnchor="middle" className="palace-section-profile__waterfall-height">{formatMetric(item.height, 'm')}</text>
                  </g>
                  )
                })}
            </svg>
          </section>
        </aside>
      </div>
    </div>
  )
}
