import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { sound } from '../audio'

/* 4.2 打气球（夜市长枪摊）
   三维场景：夜市棚子、木背板、两排气球、暖色灯泡。
   按住下方靶心拖出短箭头瞄准，松手飞镖出手；10 支镖把 10 个气球打完。 */

const DARTS = 10
const MAXPULL = 62
const COLS = 5
const ROWS = 2
const COLORS = ['#e8574c', '#e8b23c', '#5aa9d6', '#d9649b', '#8cc152']

interface Balloon {
  id: number
  mesh: THREE.Group
  alive: boolean
}

export function BalloonAim({ onDone }: { onDone: (hits: number) => void }) {
  const [hits, setHits] = useState(0)
  const [darts, setDarts] = useState(DARTS)
  const [over, setOver] = useState<null | 'pass' | 'fail'>(null)
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)
  const startedRef = useRef(false)
  const firedRef = useRef(false)
  const hitsRef = useRef(0)
  const dartsRef = useRef(DARTS)
  const doneRef = useRef(false)

  const hostRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<{
    aim: (yaw: number, pitch: number, pull: number) => void
    fire: () => void
  } | null>(null)

  /* 3D 场景 */
  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0b0c14')
    scene.fog = new THREE.Fog('#0b0c14', 14, 30)

    const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 100)
    camera.position.set(0, 1.55, 6.4)
    camera.lookAt(0, 2.1, -4)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    host.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'

    scene.add(new THREE.HemisphereLight('#5b6a8a', '#181420', 0.55))
    const key = new THREE.DirectionalLight('#ffd9a0', 0.9)
    key.position.set(2, 6, 5)
    scene.add(key)

    // 地面
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#1b1620', roughness: 1 }),
    )
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)

    // 摊位背板
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 4.6, 0.3),
      new THREE.MeshStandardMaterial({ color: '#3a2c25', roughness: 0.95 }),
    )
    board.position.set(0, 2.4, -4.4)
    scene.add(board)

    // 木框
    const frameMat = new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.9 })
    for (const [w, h, x, y] of [
      [8.2, 0.28, 0, 4.8],
      [8.2, 0.28, 0, 0.1],
      [0.28, 4.9, -4.0, 2.45],
      [0.28, 4.9, 4.0, 2.45],
    ]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.36), frameMat)
      bar.position.set(x, y, -4.3)
      scene.add(bar)
    }

    // 棚顶
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.16, 4.6),
      new THREE.MeshStandardMaterial({ color: '#8c3f36', roughness: 0.9 }),
    )
    awning.position.set(0, 5.1, -2.6)
    awning.rotation.x = -0.09
    scene.add(awning)

    // 灯泡
    const bulbGeo = new THREE.SphereGeometry(0.11, 12, 10)
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#ffe6b0',
      emissive: new THREE.Color('#ffca6a'),
      emissiveIntensity: 2.2,
    })
    for (let i = 0; i < 7; i += 1) {
      const b = new THREE.Mesh(bulbGeo, bulbMat)
      b.position.set(-3.6 + i * 1.2, 4.55, -3.9)
      scene.add(b)
      if (i % 2 === 0) {
        const light = new THREE.PointLight('#ffc46a', 12, 9, 2)
        light.position.copy(b.position)
        scene.add(light)
      }
    }

    // 气球
    const balloons: Balloon[] = []
    const balloonGeo = new THREE.SphereGeometry(0.34, 20, 16)
    const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4)
    let bid = 0
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const g = new THREE.Group()
        const color = COLORS[(c + r) % COLORS.length]
        const mat = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.35,
          emissive: new THREE.Color(color),
          emissiveIntensity: 0.18,
        })
        const body = new THREE.Mesh(balloonGeo, mat)
        body.scale.set(1, 1.16, 1)
        g.add(body)
        const knot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 8), mat)
        knot.position.y = -0.42
        knot.rotation.x = Math.PI
        g.add(knot)
        const string = new THREE.Mesh(stringGeo, new THREE.MeshStandardMaterial({ color: '#cfc6b6' }))
        string.position.y = -0.75
        g.add(string)

        const jitter = r === 1 ? 0.35 : 0
        g.position.set(-2.7 + c * 1.35 + jitter, 3.05 - r * 1.05, -4.05)
        scene.add(g)
        balloons.push({ id: bid, mesh: g, alive: true })
        bid += 1
      }
    }

    // 手持飞镖：放在一个可旋转的 pivot 里，pivot 的朝向就是出射方向
    const pivot = new THREE.Group()
    pivot.position.set(0, 1.15, 3.0)
    pivot.rotation.order = 'YXZ'
    scene.add(pivot)

    const dartBody = new THREE.Group()
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: '#d9c9a8', roughness: 0.7 }),
    )
    shaft.rotation.x = Math.PI / 2
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.6, roughness: 0.4 }),
    )
    tip.rotation.x = -Math.PI / 2
    tip.position.z = -0.52
    const flight = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.006, 0.18),
      new THREE.MeshStandardMaterial({ color: '#e8574c' }),
    )
    flight.position.z = 0.4
    dartBody.add(shaft, tip, flight)
    pivot.add(dartBody)

    // 瞄准线：pivot 的子物体，永远沿着 -Z，和飞行方向完全一致
    const aimLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 1, 6),
      new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.8 }),
    )
    aimLine.rotation.x = Math.PI / 2
    aimLine.position.z = -0.5
    aimLine.visible = false
    pivot.add(aimLine)

    // 瞄准点：箭头末端的小光点
    const aimDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffe2a0' }),
    )
    aimDot.visible = false
    pivot.add(aimDot)

    // 出手后的飞镖池
    const flying: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; t: number }> = []
    const dartGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.7, 6)
    const dartMat = new THREE.MeshStandardMaterial({
      color: '#ffe2a0',
      emissive: new THREE.Color('#ffd27a'),
      emissiveIntensity: 1.4,
    })

    let yaw = 0
    let pitch = 0

    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)

    const raycaster = new THREE.Raycaster()

    const pickTarget = (dir: THREE.Vector3, from?: THREE.Vector3): Balloon | null => {
      raycaster.set(from || pivot.position.clone(), dir)
      let best: { b: Balloon; d: number } | null = null
      for (const b of balloons) {
        if (!b.alive) continue
        const center = b.mesh.position.clone()
        const dist = raycaster.ray.distanceToPoint(center)
        if (dist < 0.40) {
          const along = center.clone().sub(raycaster.ray.origin).dot(dir)
          if (along > 0 && (!best || along < best.d)) best = { b, d: along }
        }
      }
      return best ? best.b : null
    }

    const tryHit = (mesh: THREE.Mesh, dir: THREE.Vector3): Balloon | null => {
      raycaster.set(mesh.position.clone(), dir)
      let best: { b: Balloon; d: number } | null = null
      for (const b of balloons) {
        if (!b.alive) continue
        const center = b.mesh.position.clone()
        const dist = raycaster.ray.distanceToPoint(center)
        if (dist < 0.42) {
          const along = center.clone().sub(mesh.position).dot(dir)
          if (along > 0 && (!best || along < best.d)) best = { b, d: along }
        }
      }
      return best ? best.b : null
    }

    apiRef.current = {
      aim: (y, p, pull) => {
        yaw = y
        pitch = p
        pivot.rotation.y = yaw
        pivot.rotation.x = pitch
        const len = 0.7 + (pull / MAXPULL) * 1.1
        aimLine.scale.y = len
        aimLine.position.z = -0.5 - len / 2
        aimLine.visible = pull > 4
        aimDot.visible = pull > 4
        aimDot.position.z = -0.5 - len
        // 准心 = 射线打在气球背板上的那个点，这样"亮点在哪就打到哪"
        const fwd = new THREE.Vector3(0, 0, -1).applyEuler(pivot.rotation)
        const planeZ = -4.05
        const t = Math.abs(fwd.z) < 1e-4 ? 1 : (planeZ - pivot.position.z) / fwd.z
        const dist = Math.max(0.4, t)
        aimDot.position.set(0, 0, -dist)
        const hitPoint = pivot.position.clone().addScaledVector(fwd, dist)

        for (const b of balloons) {
          if (!b.alive) continue
          const m = (b.mesh.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial
          const d = Math.hypot(b.mesh.position.x - hitPoint.x, b.mesh.position.y - hitPoint.y)
          m.emissiveIntensity = pull > 4 && d < 0.40 ? 1.0 : 0.18
        }
      },
      fire: () => {
        if (!startedRef.current || dartsRef.current <= 0) return
        dartsRef.current -= 1
        setDarts(dartsRef.current)

        // 出射方向 = 箭头当前朝向
        const dir = new THREE.Vector3(0, 0, -1).applyEuler(pivot.rotation).normalize()

        const m = new THREE.Mesh(dartGeo, dartMat)
        m.position.copy(pivot.position)
        m.quaternion.copy(pivot.quaternion)
        m.rotateX(Math.PI / 2)
        scene.add(m)
        flying.push({ mesh: m, dir, t: 0 })
        aimLine.visible = false

        // 命中判定在飞行中做，这里先记录方向
      },
    }

    const clock = new THREE.Clock()
    let localDone = false

    const animate = () => {
      if (localDone) return
      const dt = Math.min(0.05, clock.getDelta())
      const now = performance.now()

      // 气球轻微浮动
      for (let i = 0; i < balloons.length; i += 1) {
        const b = balloons[i]
        if (!b.alive) continue
        b.mesh.position.y = (i < COLS ? 3.05 : 2.0) + Math.sin(now / 900 + i) * 0.06
        b.mesh.rotation.z = Math.sin(now / 1200 + i) * 0.04
      }

      // 飞行的飞镖
      for (let i = flying.length - 1; i >= 0; i -= 1) {
        const f = flying[i]
        f.t += dt
        f.mesh.position.addScaledVector(f.dir, dt * 16)
        if (f.t > 0.05 && !f.mesh.userData.checked) {
          f.mesh.userData.checked = true
          const hit = tryHit(f.mesh, f.dir)
          if (hit) {
            hit.alive = false
            hit.mesh.visible = false
            hitsRef.current += 1
            setHits(hitsRef.current)
            sound.play('chime')
            if (hitsRef.current >= COLS * ROWS) {
              window.setTimeout(() => {
                setOver('pass')
              }, 400)
            }
          } else {
            sound.play('soft')
          }
        }
        if (f.t > 1.4 || f.mesh.position.z < -5.2) {
          scene.remove(f.mesh)
          flying.splice(i, 1)
        }
      }

      if (dartsRef.current <= 0 && flying.length === 0 && !doneRef.current) {
        const alive = balloons.filter((b) => b.alive).length
        if (alive > 0) {
          doneRef.current = true
          if (hitsRef.current >= COLS * ROWS) {
            setOver('pass')
          } else {
            setOver('fail')
          }
        }
      }

      renderer.render(scene, camera)
      requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)

    return () => {
      localDone = true
      window.removeEventListener('resize', resize)
      renderer.dispose()
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement)
      apiRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  /* 指针瞄准 */
  const pointer = useRef({ down: false, x: 0, y: 0 })
  const dragStart = useRef({ x: 0, y: 0 })

  const handleDown = (e: React.PointerEvent) => {
    if (!startedRef.current || over) return
    pointer.current = { down: true, x: e.clientX, y: e.clientY }
    dragStart.current = { x: e.clientX, y: e.clientY }
  }
  const handleMove = (e: React.PointerEvent) => {
    if (!pointer.current.down || !apiRef.current) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    const len = Math.min(MAXPULL, Math.hypot(dx, dy))
    if (len < 1) return
    const strength = len / MAXPULL
    const nx = dx / len
    const ny = dy / len
    // 往上拖抬高、往右拖右转
    const yaw = -nx * strength * 0.42
    const pitch = -ny * strength * 0.42
    apiRef.current.aim(yaw, pitch, len)
  }
  const handleUp = () => {
    if (!pointer.current.down) return
    pointer.current.down = false
    apiRef.current?.fire()
    apiRef.current?.aim(0, 0, 0)
  }

  return (
    <div className="sg3" onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp} onPointerLeave={handleUp}>
      <div ref={hostRef} className="sg3__stage" />

      <div className="sg3__hud">
        <span>打中 {hits} / {COLS * ROWS}</span>
        <span>飞镖 {darts}</span>
        <span className="sg3__tip">按住拖动 → 飞镖跟着转向 → 对准后松手</span>
      </div>

      {!started && (
        <div className="ow__intro">
          <div className="ow__card">
            <p className="ow__card-kicker">GAME 1 · SHOOTING GALLERY</p>
            <h3 className="ow__card-title">夜市长枪摊 · 打气球</h3>
            <p className="ow__card-lead">
              同事B非要那只最大的玩偶。摊主递过来十支镖，说打中十个就归你——
              小吉掂了掂手里的镖，觉得这事好像没那么容易。
            </p>
            <ul className="ow__rules">
              <li>
                <b>① 瞄准</b> 按住鼠标拖动，手里的飞镖会跟着抬起/转动，箭头末端那个亮点就是落点。
              </li>
              <li>
                <b>② 对准</b> 被瞄到的气球会亮起来，说明这一下能打中。
              </li>
              <li>
                <b>③ 发射</b> 松手，飞镖就沿着箭头当前的方向飞出去。
              </li>
              <li>
                <b>④ 镖数</b> 两排共十个气球，飞镖只有十支，等于一次都不能偏。
              </li>
            </ul>
            <p className="ow__card-foot">打完十个气球或镖用完就收摊</p>
            <button
              type="button"
              className="btn btn--primary ow__start"
              onClick={() => {
                startedRef.current = true
                setStarted(true)
                sound.play('chime')
              }}
            >
              开始打气球
            </button>
          </div>
        </div>
      )}

      {over === 'pass' && (
        <div className="sg3__result">
          <p>过了</p>
          <b>打中 {hits} 个</b>
          <button type="button" className="btn btn--primary" onClick={() => onDone(hits)}>
            继续
          </button>
        </div>
      )}

      {over === 'fail' && (
        <div className="sg3__result">
          <p>十发里必须打满十个才算过</p>
          <b>这一局只打中 {hits} 个</b>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              hitsRef.current = 0
              dartsRef.current = DARTS
              doneRef.current = false
              firedRef.current = false
              setHits(0)
              setDarts(DARTS)
              setOver(null)
              setRound((r) => r + 1)
            }}
          >
            再打一局
          </button>
        </div>
      )}
    </div>
  )
}