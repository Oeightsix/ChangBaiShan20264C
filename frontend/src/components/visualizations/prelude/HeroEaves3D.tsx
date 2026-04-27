import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HeroEaves3D() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x0a1310, 0.04)

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 200)
    camera.position.set(8, 4, 14)
    camera.lookAt(0, 1, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0x3a5f4f, 0.4)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf0c878, 1.4)
    keyLight.position.set(-8, 6, 4)
    scene.add(keyLight)
    const rim = new THREE.DirectionalLight(0x7fa893, 0.5)
    rim.position.set(6, 2, -6)
    scene.add(rim)
    const point = new THREE.PointLight(0xe8a85c, 1, 20)
    point.position.set(-4, 3, 3)
    scene.add(point)

    const woodDark = new THREE.MeshStandardMaterial({ color: 0x2a1f12, roughness: 0.85, metalness: 0.15 })
    const woodMid = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.75, metalness: 0.2 })
    const woodGold = new THREE.MeshStandardMaterial({
      color: 0x8b6f47,
      roughness: 0.6,
      metalness: 0.35,
      emissive: 0x2a1808,
      emissiveIntensity: 0.3,
    })

    const eaves = new THREE.Group()
    scene.add(eaves)

    const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 0.5), woodMid)
    mainBeam.position.y = 2
    eaves.add(mainBeam)

    for (let i = -4; i <= 4; i += 4) {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4, 12), woodDark)
      column.position.set(i, 0, 0)
      eaves.add(column)
    }

    const makeDougong = (x: number, y: number, z: number) => {
      const group = new THREE.Group()
      for (let layer = 0; layer < 4; layer += 1) {
        const width = 0.8 - layer * 0.1
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(width, 0.18, 0.6 + layer * 0.15),
          layer === 3 ? woodGold : woodMid,
        )
        block.position.y = layer * 0.2
        if (layer % 2 === 1) block.rotation.y = Math.PI / 2
        group.add(block)

        if (layer >= 1) {
          for (let side = -1; side <= 1; side += 2) {
            const dou = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), woodGold)
            dou.position.set(side * (width / 2 + 0.1), layer * 0.2, 0)
            group.add(dou)
          }
        }
      }
      group.position.set(x, y, z)
      return group
    }

    eaves.add(makeDougong(-4, 2.3, 0))
    eaves.add(makeDougong(0, 2.3, 0))
    eaves.add(makeDougong(4, 2.3, 0))

    for (let i = -10; i <= 10; i += 1) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.5), woodMid)
      rafter.position.set(i * 0.5, 3.4, 0.4)
      rafter.rotation.x = -Math.PI * 0.18
      eaves.add(rafter)
    }

    const makeFlying = (x: number, direction: number) => {
      const group = new THREE.Group()
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.5 * direction, 0.2, 0),
        new THREE.Vector3(1.2 * direction, 0.8, 0),
        new THREE.Vector3(1.6 * direction, 1.5, 0),
      ])

      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.08, 8, false), woodGold)
      group.add(tube)

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), woodGold)
      orb.position.set(1.6 * direction, 1.5, 0)
      group.add(orb)

      group.position.set(x, 3.4, 0.4)
      return group
    }

    eaves.add(makeFlying(-5, -1))
    eaves.add(makeFlying(5, 1))

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.1, 4),
      new THREE.MeshStandardMaterial({ color: 0x1a2820, roughness: 0.95, metalness: 0.5 }),
    )
    roof.position.set(0, 3.7, 0.4)
    roof.rotation.x = -Math.PI * 0.18
    eaves.add(roof)

    const lightShaftMat = new THREE.MeshBasicMaterial({
      color: 0xf0c878,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })

    for (let i = 0; i < 5; i += 1) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2 + i * 0.5, 14, 16, 1, true), lightShaftMat)
      cone.position.set(-6 + i * 0.6, 4, -2)
      cone.rotation.z = Math.PI * 0.2
      cone.rotation.x = Math.PI * 0.1
      scene.add(cone)
    }

    const dustGeo = new THREE.BufferGeometry()
    const dustCount = 400
    const positions = new Float32Array(dustCount * 3)
    for (let i = 0; i < dustCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 24
      positions[i * 3 + 1] = Math.random() * 8 - 1
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const dustMat = new THREE.PointsMaterial({
      color: 0xf0c878,
      size: 0.04,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const dust = new THREE.Points(dustGeo, dustMat)
    scene.add(dust)

    eaves.rotation.y = -0.35
    eaves.position.y = -0.5

    let targetX = 0
    let targetY = 0
    const onMouseMove = (event: MouseEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 0.4
      targetY = (event.clientY / window.innerHeight - 0.5) * 0.2
    }
    window.addEventListener('mousemove', onMouseMove)

    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    let timeline = 0
    const animate = () => {
      timeline += 0.005
      eaves.rotation.y = -0.35 + Math.sin(timeline * 0.5) * 0.04 + targetX * 0.5
      eaves.rotation.x = targetY * 0.3

      const positionArray = dustGeo.attributes.position.array as Float32Array
      for (let i = 0; i < dustCount; i += 1) {
        positionArray[i * 3 + 1] += 0.005 + Math.sin(timeline + i) * 0.001
        if (positionArray[i * 3 + 1] > 7) positionArray[i * 3 + 1] = -1
      }
      dustGeo.attributes.position.needsUpdate = true

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }
    animate()

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMouseMove)
      renderer.dispose()
      woodDark.dispose()
      woodMid.dispose()
      woodGold.dispose()
      lightShaftMat.dispose()
      dustMat.dispose()
      dustGeo.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div id="hero-canvas" className="hero-eaves-3d" ref={containerRef} aria-hidden="true" />
}

