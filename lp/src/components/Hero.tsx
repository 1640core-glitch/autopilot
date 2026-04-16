import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const waveVert = /* glsl */ `
uniform float uTime;
varying float vElev;

void main() {
  vec4 mp = modelMatrix * vec4(position, 1.0);
  float e =
    sin(mp.x * 0.38 + uTime * 1.1) * 0.20 * cos(mp.z * 0.32 + uTime * 0.85) +
    sin(mp.x * 0.85 + uTime * 0.65) * 0.09 * sin(mp.z * 0.78 + uTime * 1.05) +
    sin((mp.x + mp.z) * 0.28 + uTime * 1.4) * 0.055;
  mp.y += e;
  vElev = e;
  gl_Position = projectionMatrix * viewMatrix * mp;
}
`

const waveFrag = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vElev;

void main() {
  float t = clamp((vElev + 0.35) / 0.70, 0.0, 1.0);
  gl_FragColor = vec4(mix(uColorA, uColorB, t), 0.075);
}
`

const ptVert = /* glsl */ `
uniform float uTime;
attribute float aPhase;
attribute float aSpeed;
attribute float aSize;
varying float vA;

void main() {
  vec3 p = position;
  p.y += sin(uTime * aSpeed + aPhase) * 0.18;
  p.x += cos(uTime * aSpeed * 0.6 + aPhase * 1.4) * 0.06;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * (280.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
  vA = 0.45 + 0.55 * sin(uTime * aSpeed * 0.5 + aPhase);
}
`

const ptFrag = /* glsl */ `
uniform vec3 uCol;
varying float vA;

void main() {
  float d = distance(gl_PointCoord, vec2(0.5));
  if (d > 0.5) discard;
  float alpha = (1.0 - d * 2.0) * vA * 0.85;
  gl_FragColor = vec4(uCol, alpha);
}
`

function makeParticleSystem(
  count: number,
  color: number,
  spread: [number, number, number],
  yBase: number
): { points: THREE.Points; mat: THREE.ShaderMaterial } {
  const geo = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  const speeds = new Float32Array(count)
  const sizes = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread[0]
    positions[i * 3 + 1] = yBase + Math.random() * spread[1]
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread[2]
    phases[i] = Math.random() * Math.PI * 2
    speeds[i] = 0.5 + Math.random() * 1.2
    sizes[i] = 1.5 + Math.random() * 3.5
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  const mat = new THREE.ShaderMaterial({
    vertexShader: ptVert,
    fragmentShader: ptFrag,
    uniforms: {
      uTime: { value: 0 },
      uCol: { value: new THREE.Color(color) },
    },
    transparent: true,
    depthWrite: false,
  })
  return { points: new THREE.Points(geo, mat), mat }
}

function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const W = () => canvas.clientWidth
    const H = () => canvas.clientHeight
    const isMobile = window.innerWidth < 768

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x050508)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x050508, 0.07)

    const cam = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 100)
    cam.position.set(0, 3.2, 8)
    cam.lookAt(0, 0.2, 0)

    const segs = isMobile ? 60 : 180
    const waveMat = new THREE.ShaderMaterial({
      vertexShader: waveVert,
      fragmentShader: waveFrag,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x3d7ef7) },
        uColorB: { value: new THREE.Color(0x00d4aa) },
      },
      transparent: true,
      wireframe: true,
    })
    const waveGeo = new THREE.PlaneGeometry(22, 16, segs, segs)
    waveGeo.rotateX(-Math.PI * 0.5)
    scene.add(new THREE.Mesh(waveGeo, waveMat))

    const ptCount = isMobile ? 60 : 150
    const { points: cyanPts, mat: cyanMat } = makeParticleSystem(ptCount, 0x00d4aa, [6, 2.5, 4], -0.5)
    const { points: bluePts, mat: blueMat } = makeParticleSystem(Math.floor(ptCount * 0.7), 0x3d7ef7, [5, 2.0, 3.5], 0)
    scene.add(cyanPts)
    scene.add(bluePts)

    const glowGeo = new THREE.BufferGeometry()
    glowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1.2, 0]), 3))
    glowGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array([0]), 1))
    glowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(new Float32Array([0.4]), 1))
    glowGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([22]), 1))
    const glowMat = new THREE.ShaderMaterial({
      vertexShader: ptVert,
      fragmentShader: ptFrag,
      uniforms: {
        uTime: { value: 0 },
        uCol: { value: new THREE.Color(0x00d4aa) },
      },
      transparent: true,
      depthWrite: false,
    })
    scene.add(new THREE.Points(glowGeo, glowMat))

    const allMats: THREE.ShaderMaterial[] = [waveMat, cyanMat, blueMat, glowMat]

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
      for (const mat of allMats) {
        mat.uniforms.uTime.value = t
      }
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
        <p className="hero-sub rv v">AIワーカーによる自律開発を、イシュー単位で管理・実行する<br />開発オーケストレーション基盤。</p>
        <div className="hero-btns rv v">
          <a href="/signup" className="btn-p">始める</a>
          <a href="#features" className="btn-s">3分で概要を見る →</a>
        </div>
        <div className="scroll-ind rv v">↓ scroll</div>
      </div>
    </section>
  )
}

export default Hero
