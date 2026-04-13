import { useEffect, useRef } from 'react'
import * as THREE from 'three'

function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const W = () => canvas.clientWidth
    const H = () => canvas.clientHeight

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    const isMobile = window.innerWidth < 768
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x050508)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x050508, 0.085)

    const cam = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 100)
    cam.position.set(0, 2.8, 7)
    cam.lookAt(0, 0.2, 0)

    const segments = isMobile ? 80 : 240
    const tg = new THREE.PlaneGeometry(20, 14, segments, segments)
    tg.rotateX(-Math.PI * 0.5)
    scene.add(
      new THREE.Mesh(
        tg,
        new THREE.MeshStandardMaterial({
          color: 0x7788aa,
          metalness: 0.92,
          roughness: 0.25,
          wireframe: true,
          transparent: true,
          opacity: 0.08,
        })
      )
    )

    scene.add(new THREE.AmbientLight(0x1a2233, 0.3))
    const l1 = new THREE.PointLight(0x3d7ef7, 2, 22)
    l1.position.set(4, 5, 3)
    scene.add(l1)
    const l2 = new THREE.PointLight(0x00d4aa, 1.5, 22)
    l2.position.set(-4, 4, -3)
    scene.add(l2)

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.3, 2),
      new THREE.MeshStandardMaterial({
        color: 0x00d4aa,
        emissive: 0x00d4aa,
        emissiveIntensity: 0.3,
        metalness: 0.7,
        roughness: 0.3,
      })
    )
    core.position.y = 1.2
    scene.add(core)

    const agentPositions: [number, number, number][] = [
      [1.5, 0.6, 0], [-0.95, 0.85, 0.8], [-0.75, 0.5, -1.15], [1.15, 1.65, 0.5],
      [-0.45, 1.85, -0.3], [0.25, 0.35, 1.35], [-0.2, 0.9, -1.5], [1.3, 1.1, -0.7],
    ]
    const nMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x3d7ef7, emissive: 0x3d7ef7, emissiveIntensity: 0.25, metalness: 0.6, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x00d4aa, emissive: 0x00d4aa, emissiveIntensity: 0.2, metalness: 0.6, roughness: 0.3 }),
    ]
    const lM = new THREE.LineBasicMaterial({ color: 0x00d4aa, transparent: true, opacity: 0.1 })
    const agents: THREE.Mesh[] = []
    agentPositions.forEach(([x, y, z], i) => {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.025, 12, 12), nMaterials[i % 2])
      n.position.set(x, y, z)
      n.userData = { ox: x, oy: y, oz: z }
      scene.add(n)
      agents.push(n)
      scene.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(x, y, z)]),
          lM
        )
      )
    })

    const sM = new THREE.LineBasicMaterial({ color: 0x3d7ef7, transparent: true, opacity: 0.04 })
    for (let i = 0; i < agents.length; i++) {
      for (let j = i + 1; j < agents.length; j++) {
        if (Math.random() > 0.5) continue
        scene.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([agents[i].position.clone(), agents[j].position.clone()]),
            sM
          )
        )
      }
    }

    for (let i = 0; i < 3; i++) {
      const rg = new THREE.TorusGeometry(1.8 + i * 0.6, 0.004, 8, 140)
      const rm = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x00d4aa : 0x3d7ef7, transparent: true, opacity: 0.06 - 0.015 * i })
      const ring = new THREE.Mesh(rg, rm)
      ring.position.y = 1.2
      ring.rotation.x = Math.PI * 0.5 + i * 0.12
      ring.rotation.z = i * 0.35
      scene.add(ring)
    }

    function handleResize() {
      renderer.setSize(W(), H())
      cam.aspect = W() / H()
      cam.updateProjectionMatrix()
    }
    window.addEventListener('resize', handleResize)
    handleResize()

    let t = 0
    let animId: number

    function anim() {
      animId = requestAnimationFrame(anim)
      t += 0.005
      const pa = tg.attributes.position.array as Float32Array
      for (let i = 0; i < pa.length; i += 3) {
        pa[i + 1] = Math.sin(pa[i] * 0.22 + t * 1.8) * 0.1 * Math.cos(pa[i + 2] * 0.22 + t * 1.2)
      }
      tg.attributes.position.needsUpdate = true
      core.rotation.y = t * 0.35
      core.rotation.x = Math.sin(t * 0.25) * 0.12
      agents.forEach((a, i) => {
        a.position.y = (a.userData.oy as number) + Math.sin(t * 1.3 + i * 1.1) * 0.1
      })
      scene.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.geometry.type === 'TorusGeometry') {
          child.rotation.z += 0.0008
        }
      })
      renderer.render(scene, cam)
    }

    anim()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
    }
  }, [])

  return (
    <section className="hero" id="top">
      <canvas id="hero-canvas" ref={canvasRef}></canvas>
      <div className="hero-inner">
        <div className="hero-logo rv v"><img src="/images/logo-hero.png" alt="Hellas" /></div>
        <p className="hero-tagline rv v">HELL LESS, BUILD MORE</p>
        <div className="hero-divider rv v"></div>
        <p className="hero-desc rv v">地獄を減らせ、創造を増やせ。</p>
        <p className="hero-sub rv v">開発組織を再定義する AI統治モデル</p>
        <div className="hero-btns rv v">
          <a href="#cta" className="btn-p">まずは話を聞く</a>
          <a href="#features" className="btn-s">3分で概要を見る →</a>
        </div>
        <div className="scroll-ind rv v">↓ scroll</div>
      </div>
    </section>
  )
}

export default Hero
