import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import type { CityLayout, DynastySlab } from './buildCityLayout'
import {
  BG_COLOR,
  CAMERA_FOV,
  CAMERA_HEIGHT,
  GOLD_HEX,
  GROUND_COLOR,
  PARTICLE_COUNT,
  SLAB_COLOR,
  SECTION_DEPTH,
} from './constants'

export interface SceneControls {
  play: () => void
  pause: () => void
  reset: () => void
  isPlaying: boolean
  progress: number
  activeDynastyIdx: number
}

function prng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5
    return ((h >>> 0) % 10000) / 10000
  }
}

function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3) }

export function useTemporalScene(
  canvasRef: RefObject<HTMLCanvasElement>,
  layout: CityLayout,
  duration = 60,
): SceneControls {
  const stateRef = useRef({ time: 0, playing: true, activeDynastyIdx: 0, progress: 0 })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || layout.slabs.length === 0) return

    // ── Renderer ──────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight)
    renderer.setClearColor(BG_COLOR)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // ── Scene ─────────────────────────────────────────────────
    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(BG_COLOR, 0.0025)

    // ── Camera ────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      canvas.clientWidth / canvas.clientHeight,
      1,
      2000,
    )

    // ── Lighting ──────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x2a2218, 0.7))

    const dirLight = new THREE.DirectionalLight(0xffeedd, 1.1)
    dirLight.position.set(80, 180, 60)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(1024, 1024)
    dirLight.shadow.camera.left = -500
    dirLight.shadow.camera.right = 500
    dirLight.shadow.camera.top = 200
    dirLight.shadow.camera.bottom = -200
    dirLight.shadow.camera.far = 700
    scene.add(dirLight)

    const rimLight = new THREE.DirectionalLight(GOLD_HEX, 0.35)
    rimLight.position.set(-60, 60, -80)
    scene.add(rimLight)

    const pointLight = new THREE.PointLight(GOLD_HEX, 0.7, 350)
    scene.add(pointLight)

    // ── Ground ────────────────────────────────────────────────
    const groundGeo = new THREE.PlaneGeometry(layout.totalWidth + 200, 400)
    const groundMat = new THREE.MeshStandardMaterial({ color: GROUND_COLOR, roughness: 0.95 })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.5
    ground.receiveShadow = true
    scene.add(ground)

    const grid = new THREE.GridHelper(layout.totalWidth + 200, 80, 0x1e1a14, 0x161210)
    grid.position.y = 0.01
    scene.add(grid)

    // ── Dynasty slabs + buildings ─────────────────────────────
    const buildingMeshes: Array<{
      mesh: THREE.Mesh
      dynastyIdx: number
      delay: number
    }> = []

    layout.slabs.forEach((slab) => {
      const group = new THREE.Group()
      group.position.x = slab.x - layout.totalWidth / 2

      // Ground slab
      const slabGeo = new THREE.BoxGeometry(slab.width, 1.5, SECTION_DEPTH)
      const slabMat = new THREE.MeshStandardMaterial({ color: SLAB_COLOR, roughness: 0.88 })
      const slabMesh = new THREE.Mesh(slabGeo, slabMat)
      slabMesh.position.y = 0.75
      slabMesh.receiveShadow = true
      group.add(slabMesh)

      // Gold edge strip
      const edgeGeo = new THREE.BoxGeometry(slab.width, 0.25, SECTION_DEPTH)
      const edgeMat = new THREE.MeshStandardMaterial({
        color: GOLD_HEX, roughness: 0.4, metalness: 0.6,
        emissive: GOLD_HEX, emissiveIntensity: 0.18,
      })
      const edge = new THREE.Mesh(edgeGeo, edgeMat)
      edge.position.y = 1.65
      group.add(edge)

      scene.add(group)
    })

    // Buildings
    layout.buildings.forEach((b, bi) => {
      const slab = layout.slabs[b.dynastyIdx]
      const geo = new THREE.BoxGeometry(b.width, b.height, b.depth)
      const mat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.65,
        metalness: b.lane === '皇宫' ? 0.2 : 0.05,
        emissive: b.color,
        emissiveIntensity: b.lane === '皇宫' ? 0.1 : 0.03,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(
        slab.x - layout.totalWidth / 2 + b.localX,
        1.5 + b.height / 2,
        b.localZ,
      )
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.scale.y = 0
      scene.add(mesh)
      buildingMeshes.push({ mesh, dynastyIdx: b.dynastyIdx, delay: b.delay })

      // Imperial cone roof
      if (b.isImperial) {
        const roofGeo = new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.75, b.height * 0.22, 4)
        const roofMat = new THREE.MeshStandardMaterial({
          color: GOLD_HEX, roughness: 0.35, metalness: 0.55,
          emissive: GOLD_HEX, emissiveIntensity: 0.12,
        })
        const roof = new THREE.Mesh(roofGeo, roofMat)
        roof.position.set(
          slab.x - layout.totalWidth / 2 + b.localX,
          1.5 + b.height + b.height * 0.11,
          b.localZ,
        )
        roof.rotation.y = Math.PI / 4
        roof.scale.y = 0
        scene.add(roof)
        buildingMeshes.push({ mesh: roof, dynastyIdx: b.dynastyIdx, delay: b.delay + 0.1 })
      }
    })

    // ── Particles ─────────────────────────────────────────────
    const pGeo = new THREE.BufferGeometry()
    const pPos = new Float32Array(PARTICLE_COUNT * 3)
    const pSpeeds: Array<{ vx: number; vy: number; vz: number; phase: number }> = []
    const rand = prng('particles')
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pPos[i * 3] = (rand() - 0.5) * (layout.totalWidth + 100)
      pPos[i * 3 + 1] = rand() * 70 + 5
      pPos[i * 3 + 2] = (rand() - 0.5) * 140
      pSpeeds.push({ vx: (rand() - 0.5) * 0.12, vy: 0, vz: (rand() - 0.5) * 0.08, phase: rand() * Math.PI * 2 })
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({
      color: GOLD_HEX, size: 0.7, transparent: true, opacity: 0.45,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
    scene.add(new THREE.Points(pGeo, pMat))

    // ── Camera path ───────────────────────────────────────────
    const halfW = layout.totalWidth / 2
    function getCamPos(p: number) {
      const startX = -halfW - 50
      const endX = halfW + 50
      const x = startX + p * (endX - startX)
      const angle = Math.PI * 0.28 + p * 0.12 + Math.sin(p * Math.PI * 2) * 0.06
      const dist = 130 + Math.sin(p * Math.PI) * 25
      const z = Math.cos(angle) * dist
      const y = CAMERA_HEIGHT + Math.sin(p * Math.PI) * 25
      return { x, y, z, lookX: x + 18, lookY: 12, lookZ: 0 }
    }

    function getActiveDynasty(lookX: number): number {
      let best = 0, bestDist = Infinity
      layout.slabs.forEach((s, i) => {
        const d = Math.abs(lookX - (s.x - halfW))
        if (d < bestDist) { bestDist = d; best = i }
      })
      return best
    }

    // ── Resize ────────────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    })
    ro.observe(canvas)

    // ── Render loop ───────────────────────────────────────────
    let lastTs: number | null = null
    let rafId: number

    function frame(ts: number) {
      rafId = requestAnimationFrame(frame)
      if (lastTs == null) lastTs = ts
      const dt = Math.min((ts - lastTs) / 1000, 0.05)
      lastTs = ts

      const st = stateRef.current
      if (st.playing) {
        st.time += dt
        if (st.time >= duration) st.time = 0
      }

      const progress = st.time / duration
      st.progress = progress

      const panP = Math.min(1, progress / 0.94)
      const cam = getCamPos(panP)
      camera.position.set(cam.x, cam.y, cam.z)
      camera.lookAt(cam.lookX, cam.lookY, cam.lookZ)
      pointLight.position.set(cam.lookX, 80, 0)

      const activeIdx = getActiveDynasty(cam.lookX)
      st.activeDynastyIdx = activeIdx

      // Building grow
      buildingMeshes.forEach((b) => {
        const slabX = layout.slabs[b.dynastyIdx].x - halfW
        const dx = Math.abs(cam.lookX - slabX)
        const slabW = layout.slabs[b.dynastyIdx].width
        const approach = 1 - Math.min(1, dx / (slabW * 2 + 50))
        const growT = Math.max(0, (approach - 0.08 - b.delay * 0.25) / 0.55)
        b.mesh.scale.y = easeOutCubic(Math.min(1, growT))
      })

      // Particles drift
      const pos = pGeo.attributes.position.array as Float32Array
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const sp = pSpeeds[i]
        pos[i * 3] += sp.vx
        pos[i * 3 + 1] += Math.sin(st.time * 0.4 + sp.phase) * 0.04
        pos[i * 3 + 2] += sp.vz
        if (Math.abs(pos[i * 3]) > halfW + 60) pos[i * 3] *= -0.5
      }
      pGeo.attributes.position.needsUpdate = true

      renderer.render(scene, camera)

      // Trigger React re-render at ~10fps for HUD
      if (Math.floor(ts / 100) !== Math.floor((ts - dt * 1000) / 100)) {
        setTick((n) => n + 1)
      }
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      scene.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m: THREE.Material) => m.dispose())
          else obj.material.dispose()
        }
      })
      pGeo.dispose()
      pMat.dispose()
      groundGeo.dispose()
      groundMat.dispose()
      renderer.dispose()
    }
  }, [canvasRef, layout, duration])

  return {
    play: () => { stateRef.current.playing = true; setTick((n) => n + 1) },
    pause: () => { stateRef.current.playing = false; setTick((n) => n + 1) },
    reset: () => { stateRef.current.time = 0; setTick((n) => n + 1) },
    isPlaying: stateRef.current.playing,
    progress: stateRef.current.progress,
    activeDynastyIdx: stateRef.current.activeDynastyIdx,
  }
}
