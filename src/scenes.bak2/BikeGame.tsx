import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { sound } from '../audio'
import { sfx } from '../sfx'

/* 1.2 自行车比赛（Pony Express）
   用 three.js 搭一个第三人称的乡间公路场景：柏油路面、路肩、行道树、电线杆、远山。
   玩法不变：W/S 换道、按住 D 加速、路上的邮包加分、石头会绊一下、小偶在前头领骑。 */

const DIST = 200
const RIVAL_LABEL = '小偶'
const LANE_X = [-3.2, 0, 3.2]

type ObsKind =
  | 'mail'
  | 'rock'
  | 'tree'
  | 'bin'
  | 'cat'
  | 'cone'
  | 'bush'
  | 'sign'
  | 'puddle'
  | 'dog'
interface Obs {
  id: number
  kind: ObsKind
  lane: number
  z: number
}
let oid = 1

export function BikeGame({ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }) {
  const [me, setMe] = useState(0)
  const [rival, setRival] = useState(0)
  const [band, setBand] = useState(1)
  const [rivalBand, setRivalBand] = useState(1)
  const [mail, setMail] = useState(0)
  const [hit, setHit] = useState(0)
  const [over, setOver] = useState<'win' | 'lose' | null>(null)
  const [started, setStarted] = useState(false)
  const startedRef = useRef(false)

  const hostRef = useRef<HTMLDivElement>(null)

  const meR = useRef(0)
  const rivalR = useRef(0)
  const bandR = useRef(1)
  const rivalBandR = useRef(1)
  const slowR = useRef(0)
  const mailR = useRef(0)
  const doneRef = useRef(false)
  const obsRef = useRef<Obs[]>([])

  /* ---------------- 输入 ---------------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'a' || k === 'arrowleft') {
        e.preventDefault()
        bandR.current = Math.max(0, bandR.current - 1)
        setBand(bandR.current)
      } else if (k === 'd' || k === 'arrowright') {
        e.preventDefault()
        bandR.current = Math.min(2, bandR.current + 1)
        setBand(bandR.current)
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  /* ---------------- 三维场景 ---------------- */
  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#cfe3ef')
    scene.fog = new THREE.Fog('#cfe3ef', 60, 150)

    const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 400)
    camera.position.set(-3.6, 6.0, 12.4)
    camera.lookAt(0.6, 1.9, -11)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'

    // 光
    const hemi = new THREE.HemisphereLight('#eaf4ff', '#6b7a63', 0.95)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight('#fff2d8', 1.25)
    sun.position.set(-18, 26, 12)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -40
    sun.shadow.camera.right = 40
    sun.shadow.camera.top = 40
    sun.shadow.camera.bottom = -40
    scene.add(sun)

    // 地面
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 600),
      new THREE.MeshStandardMaterial({ color: '#7d9668', roughness: 1 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    // 公路
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 600),
      new THREE.MeshStandardMaterial({ color: '#4c5157', roughness: 0.95 }),
    )
    road.rotation.x = -Math.PI / 2
    road.position.y = 0.02
    road.receiveShadow = true
    scene.add(road)

    // 路肩
    for (const sx of [-7.6, 7.6]) {
      const shoulder = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 600),
        new THREE.MeshStandardMaterial({ color: '#8d9a7a', roughness: 1 }),
      )
      shoulder.rotation.x = -Math.PI / 2
      shoulder.position.set(sx, 0.03, 0)
      scene.add(shoulder)
    }

    // 中央虚线（循环复用）
    const dashGeo = new THREE.PlaneGeometry(0.28, 3.2)
    const dashMat = new THREE.MeshStandardMaterial({ color: '#e8e2cf', roughness: 0.8 })
    const dashes: THREE.Mesh[] = []
    for (let i = 0; i < 60; i += 1) {
      const m = new THREE.Mesh(dashGeo, dashMat)
      m.rotation.x = -Math.PI / 2
      m.position.set(0, 0.04, -i * 9)
      scene.add(m)
      dashes.push(m)
    }
    // 两侧边线
    for (const sx of [-6.6, 6.6]) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 600),
        new THREE.MeshStandardMaterial({ color: '#ded8c6', roughness: 0.85 }),
      )
      line.rotation.x = -Math.PI / 2
      line.position.set(sx, 0.04, 0)
      scene.add(line)
    }

    // 行道树 / 电线杆 / 小房子
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.6, 6)
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f38', roughness: 1 })
    const leafGeo = new THREE.ConeGeometry(1.7, 4.2, 8)
    const leafMat = new THREE.MeshStandardMaterial({ color: '#4f7a4a', roughness: 1 })

    const scenery: Array<{ obj: THREE.Object3D; z: number }> = []
    const pushTree = (x: number, z: number, s: number) => {
      const g = new THREE.Group()
      const t = new THREE.Mesh(trunkGeo, trunkMat)
      t.position.y = 1.3
      t.castShadow = true
      const l1 = new THREE.Mesh(leafGeo, leafMat)
      l1.position.y = 4.2
      l1.castShadow = true
      const l2 = new THREE.Mesh(leafGeo, leafMat)
      l2.position.y = 5.6
      l2.scale.setScalar(0.72)
      l2.castShadow = true
      g.add(t, l1, l2)
      g.position.set(x, 0, z)
      g.scale.setScalar(s)
      scene.add(g)
      scenery.push({ obj: g, z })
    }
    for (let i = 0; i < 26; i += 1) {
      pushTree(-11 - Math.random() * 6, -i * 12 - Math.random() * 4, 0.8 + Math.random() * 0.6)
      pushTree(11 + Math.random() * 6, -i * 12 - Math.random() * 4, 0.8 + Math.random() * 0.6)
    }

    const poleGeo = new THREE.CylinderGeometry(0.13, 0.16, 7, 6)
    const poleMat = new THREE.MeshStandardMaterial({ color: '#8a8579', roughness: 1 })
    for (let i = 0; i < 12; i += 1) {
      const p = new THREE.Mesh(poleGeo, poleMat)
      p.position.set(8.6, 3.5, -i * 26 - 6)
      p.castShadow = true
      scene.add(p)
      scenery.push({ obj: p, z: p.position.z })
    }

    const houseGeo = new THREE.BoxGeometry(6, 4, 6)
    const houseMat = new THREE.MeshStandardMaterial({ color: '#d9cbb6', roughness: 1 })
    const roofGeo = new THREE.ConeGeometry(5, 2.6, 4)
    const roofMat = new THREE.MeshStandardMaterial({ color: '#a4634f', roughness: 1 })
    for (let i = 0; i < 6; i += 1) {
      const g = new THREE.Group()
      const b = new THREE.Mesh(houseGeo, houseMat)
      b.position.y = 2
      b.castShadow = true
      const r = new THREE.Mesh(roofGeo, roofMat)
      r.position.y = 5.3
      r.rotation.y = Math.PI / 4
      r.castShadow = true
      g.add(b, r)
      g.position.set(-19 - Math.random() * 4, 0, -i * 46 - 22)
      scene.add(g)
      scenery.push({ obj: g, z: g.position.z })
    }

    // 远山
    const hillMat = new THREE.MeshStandardMaterial({ color: '#9fb4a8', roughness: 1 })
    for (let i = 0; i < 7; i += 1) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(30 + Math.random() * 16, 16 + Math.random() * 10, 5), hillMat)
      h.position.set(-120 + i * 40 + Math.random() * 12, 0, -150 - Math.random() * 40)
      scene.add(h)
    }

    /* ---- 自行车 ---- */
    const makeBike = (bodyColor: string, shirt: string, hair: string) => {
      const g = new THREE.Group()

      const wheelGeo = new THREE.TorusGeometry(0.62, 0.09, 8, 20)
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.8 })
      const w1 = new THREE.Mesh(wheelGeo, wheelMat)
      w1.position.set(0, 0.62, 1.05)
      w1.rotation.y = Math.PI / 2
      w1.castShadow = true
      const w2 = new THREE.Mesh(wheelGeo, wheelMat)
      w2.position.set(0, 0.62, -1.05)
      w2.rotation.y = Math.PI / 2
      w2.castShadow = true

      const frameMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.4, metalness: 0.35 })
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.1, 6), frameMat)
      bar.rotation.x = Math.PI / 2.6
      bar.position.set(0, 0.95, 0)
      const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), frameMat)
      seatPost.position.set(0, 1.35, -0.5)
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), frameMat)
      handle.rotation.z = Math.PI / 2
      handle.position.set(0, 1.5, 0.85)

      // 骑手
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32, 0.62, 4, 8),
        new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.75 }),
      )
      torso.position.set(0, 1.95, -0.15)
      torso.rotation.x = 0.36
      torso.castShadow = true
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.29, 16, 12),
        new THREE.MeshStandardMaterial({ color: '#f0cfb2', roughness: 0.7 }),
      )
      head.position.set(0, 2.52, 0.02)
      head.castShadow = true
      const hairMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({ color: hair, roughness: 0.9 }),
      )
      hairMesh.position.copy(head.position)
      hairMesh.position.y += 0.03

      g.add(w1, w2, bar, seatPost, handle, torso, head, hairMesh)
      g.userData.wheels = [w1, w2]
      g.scale.setScalar(0.78)
      return g
    }

    const player = makeBike('#3d6fa8', '#f0e7d8', '#2f2a25')
    player.position.set(LANE_X[1], 0, -1.4)
    scene.add(player)

    const rivalBike = makeBike('#a8443a', '#8fb7c9', '#241f1b')
    rivalBike.position.set(LANE_X[1], 0, -10)
    scene.add(rivalBike)

    /* ---- 障碍物 ---- */
    const obsObjects = new Map<number, THREE.Object3D>()
    const makeObsObject = (kind: ObsKind) => {
      if (kind === 'mail') {
        // 可拾取的邮包：自发光 + 外层光晕，远远就能看见
        const g = new THREE.Group()
        const mat = new THREE.MeshStandardMaterial({
          color: '#f0b25a',
          roughness: 0.5,
          emissive: new THREE.Color('#ffb43c'),
          emissiveIntensity: 1.15,
        })
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.44), mat)
        bag.position.y = 0.55
        const flap = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 0.1, 0.46),
          new THREE.MeshStandardMaterial({
            color: '#ffe0a8',
            emissive: new THREE.Color('#ffd27a'),
            emissiveIntensity: 1.6,
          }),
        )
        flap.position.y = 0.8
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.62, 16, 12),
          new THREE.MeshBasicMaterial({
            color: '#ffcf7a',
            transparent: true,
            opacity: 0.22,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        )
        halo.position.y = 0.55
        g.add(bag, flap, halo)
        g.userData.glow = halo
        return g
      }
      if (kind === 'cone') {
        const g = new THREE.Group()
        const body = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.85, 12),
          new THREE.MeshStandardMaterial({ color: '#d9663c', roughness: 0.8 }),
        )
        body.position.y = 0.43
        body.castShadow = true
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.28, 0.16, 12),
          new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.8 }),
        )
        band.position.y = 0.46
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.07, 0.62),
          new THREE.MeshStandardMaterial({ color: '#3f3a36', roughness: 1 }),
        )
        base.position.y = 0.035
        g.add(body, band, base)
        return g
      }
      if (kind === 'bush') {
        const g = new THREE.Group()
        const mat = new THREE.MeshStandardMaterial({ color: '#436b3f', roughness: 1 })
        for (const [dx, dy, dz, r] of [
          [0, 0.45, 0, 0.55],
          [0.42, 0.32, 0.12, 0.38],
          [-0.4, 0.3, -0.1, 0.36],
        ]) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat)
          b.position.set(dx, dy, dz)
          b.castShadow = true
          g.add(b)
        }
        return g
      }
      if (kind === 'sign') {
        const g = new THREE.Group()
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8),
          new THREE.MeshStandardMaterial({ color: '#8d8781', roughness: 0.9 }),
        )
        post.position.y = 0.85
        post.castShadow = true
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.66, 0.08),
          new THREE.MeshStandardMaterial({ color: '#e2d9c6', roughness: 0.85 }),
        )
        board.position.y = 1.7
        board.castShadow = true
        g.add(post, board)
        return g
      }
      if (kind === 'puddle') {
        const puddle = new THREE.Mesh(
          new THREE.CircleGeometry(0.85, 18),
          new THREE.MeshStandardMaterial({
            color: '#8fb3c9',
            roughness: 0.15,
            metalness: 0.5,
            transparent: true,
            opacity: 0.75,
          }),
        )
        puddle.rotation.x = -Math.PI / 2
        puddle.position.y = 0.05
        const g = new THREE.Group()
        g.add(puddle)
        return g
      }
      if (kind === 'dog') {
        const g = new THREE.Group()
        const mat = new THREE.MeshStandardMaterial({ color: '#b98b5e', roughness: 0.95 })
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 8), mat)
        body.rotation.z = Math.PI / 2
        body.position.y = 0.4
        body.castShadow = true
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat)
        head.position.set(0.36, 0.5, 0)
        const ear1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), mat)
        ear1.position.set(0.34, 0.65, 0.1)
        const ear2 = ear1.clone()
        ear2.position.z = -0.1
        g.add(body, head, ear1, ear2)
        return g
      }
      if (kind === 'rock') {
        const m = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.5, 0),
          new THREE.MeshStandardMaterial({ color: '#8b8478', roughness: 1 }),
        )
        m.position.y = 0.42
        m.castShadow = true
        const g = new THREE.Group()
        g.add(m)
        return g
      }
      if (kind === 'tree') {
        const g = new THREE.Group()
        const t = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.2, 1.4, 6),
          new THREE.MeshStandardMaterial({ color: '#6b4f38', roughness: 1 }),
        )
        t.position.y = 0.7
        t.castShadow = true
        const l = new THREE.Mesh(
          new THREE.ConeGeometry(0.9, 2.2, 7),
          new THREE.MeshStandardMaterial({ color: '#4f7a4a', roughness: 1 }),
        )
        l.position.y = 2
        l.castShadow = true
        g.add(t, l)
        return g
      }
      if (kind === 'bin') {
        const g = new THREE.Group()
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.34, 0.9, 10),
          new THREE.MeshStandardMaterial({ color: '#5c6b5a', roughness: 0.9 }),
        )
        b.position.y = 0.45
        b.castShadow = true
        g.add(b)
        return g
      }
      // cat
      const g = new THREE.Group()
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.4, 4, 8),
        new THREE.MeshStandardMaterial({ color: '#c99a6b', roughness: 0.9 }),
      )
      body.rotation.z = Math.PI / 2
      body.position.y = 0.34
      body.castShadow = true
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 12, 10),
        new THREE.MeshStandardMaterial({ color: '#d7ab7c', roughness: 0.9 }),
      )
      head.position.set(0.34, 0.44, 0)
      g.add(body, head)
      return g
    }

    /* ---- 尺寸 ---- */
    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)

    /* ---- 主循环 ---- */
    const clock = new THREE.Clock()
    let spawn = 0
    let lastBand = 1
    let lastRivalBand = 1
    let steer = 0
    let done = false
    let lastHud = 0

    const animate = () => {
      if (done) return
      const dt = Math.min(0.05, clock.getDelta())
      if (!startedRef.current) {
        renderer.render(scene, camera)
        requestAnimationFrame(animate)
        return
      }

      if (slowR.current > 0) slowR.current -= dt
      const base = 14
      const speed = slowR.current > 0 ? base * 0.45 : base

      meR.current = Math.min(DIST, meR.current + (speed * dt) / 2.2)
      rivalR.current = Math.min(DIST, rivalR.current + (16.5 * dt) / 2.2)
      // HUD 每秒刷新 10 次就够了，逐帧 setState 会让整个组件不停重渲染，看起来在抖
      if (performance.now() - lastHud > 100) {
        lastHud = performance.now()
        setMe(meR.current)
        setRival(rivalR.current)
      }

      // 小偶会躲障碍
      for (const o of obsRef.current) {
        if (o.z > -64 && o.z < -6 && o.lane === rivalBandR.current) {
          const options = [rivalBandR.current - 1, rivalBandR.current + 1].filter((b) => b >= 0 && b <= 2)
          const safe = options.filter((b) => !obsRef.current.some((q) => q.lane === b && q.z > -70 && q.z < -4))
          const pick = (safe.length ? safe : options)[Math.floor(Math.random() * (safe.length || options.length))]
          if (pick !== undefined && pick !== rivalBandR.current) {
            rivalBandR.current = pick
            setRivalBand(pick)
            // 躲障碍只让他慢一点，不倒扣进度，避免落到玩家身后
          }
        }
      }

      // 生成障碍
      spawn += dt
      if (spawn > 0.8 && meR.current < DIST - 12) {
        spawn = 0
        const kinds: ObsKind[] = [
          'mail',
          'mail',
          'rock',
          'tree',
          'bin',
          'cat',
          'cone',
          'bush',
          'sign',
          'puddle',
          'dog',
        ]
        obsRef.current.push({
          id: oid++,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          lane: Math.floor(Math.random() * 3),
          z: -70,
        })
      }

      // 障碍推进
      const advance = (speed / 100) * 66 * dt * 4
      const keep: Obs[] = []
      for (const o of obsRef.current) {
        o.z += advance
        if (o.z > -2.2 && o.z < 2.2 && o.lane === bandR.current) {
          if (o.kind === 'mail') {
            mailR.current += 1
            setMail(mailR.current)
            sfx.hit('pickup')
          } else {
            slowR.current = 0.9
            setHit((h) => h + 1)
            sound.play('soft')
          }
          const obj = obsObjects.get(o.id)
          if (obj) {
            scene.remove(obj)
            obsObjects.delete(o.id)
          }
          continue
        }
        if (o.z > 6) {
          const obj = obsObjects.get(o.id)
          if (obj) {
            scene.remove(obj)
            obsObjects.delete(o.id)
          }
          continue
        }
        keep.push(o)

        let obj = obsObjects.get(o.id)
        if (!obj) {
          obj = makeObsObject(o.kind)
          obj.position.set(LANE_X[o.lane], 0, o.z)
          scene.add(obj)
          obsObjects.set(o.id, obj)
        }
        obj.position.z = o.z
        obj.position.x = LANE_X[o.lane]
        if (o.kind === 'mail') {
          const halo = obj.userData.glow as THREE.Mesh | undefined
          if (halo) {
            const k = 1 + Math.sin(performance.now() / 260 + o.id) * 0.18
            halo.scale.setScalar(k)
            ;(halo.material as THREE.MeshBasicMaterial).opacity = 0.18 + (k - 0.82) * 0.35
          }
          obj.position.y = 0.12 + Math.sin(performance.now() / 300 + o.id) * 0.08
        }
      }
      obsRef.current = keep

      // 玩家换道：平滑插值
      const targetX = LANE_X[bandR.current]
      player.position.x += (targetX - player.position.x) * Math.min(1, dt * 9)
      const tilt = THREE.MathUtils.clamp((targetX - player.position.x) * -0.16, -0.34, 0.34)
      player.rotation.z += (tilt - player.rotation.z) * Math.min(1, dt * 6)
      player.rotation.y = player.rotation.z * 0.5

      // 车轮转动 + 车身轻微起伏
      const spin = speed * dt * 1.7
      for (const w of player.userData.wheels as THREE.Mesh[]) w.rotation.x += spin

      // 小偶位置：始终领骑在前（不论赛况如何，视觉上不会跑到身后）
      const lead = Math.max(3, rivalR.current - meR.current)
      rivalBike.position.z = -10 - lead * 0.6
      rivalBike.position.x += (LANE_X[rivalBandR.current] - rivalBike.position.x) * Math.min(1, dt * 6)
      for (const w of rivalBike.userData.wheels as THREE.Mesh[]) w.rotation.x += 0.35

      // 路面虚线滚动
      const travel = (meR.current * 9) % 9
      for (let i = 0; i < dashes.length; i += 1) {
        dashes[i].position.z = -i * 9 + travel
        if (dashes[i].position.z > 12) dashes[i].position.z -= 60 * 9
      }
      // 风景滚动：用连续量取模，避免整体一跳一跳
      const scroll = meR.current * 1.4
      const SPAN = 132
      for (const item of scenery) {
        const z = (((item.z + scroll) % SPAN) + SPAN) % SPAN - SPAN
        item.obj.position.z = z
      }

      // 摄像机：跟随并轻微摆动
      const camX = -3.6 + player.position.x * 0.7
      camera.position.x += (camX - camera.position.x) * Math.min(1, dt * 4)
      camera.lookAt(0.6 + player.position.x * 0.5, 1.9, -11)

      // 结束判断
      if (meR.current >= DIST) {
        doneRef.current = true
        setOver('win')
        return
      }
      if (rivalR.current >= DIST) {
        doneRef.current = true
        setOver('lose')
        return
      }

      renderer.render(scene, camera)
      requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)

    // 记录一下，便于调试
    void lastBand
    void lastRivalBand

    return () => {
      done = true
      doneRef.current = true
      window.removeEventListener('resize', resize)
      obsObjects.forEach((o) => scene.remove(o))
      renderer.dispose()
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="bike3">
      <div ref={hostRef} className="bike3__stage" />

      {!started && (
        <div className="ow__intro">
          <div className="ow__card">
            <p className="ow__card-kicker">GAME 1 · PONY EXPRESS</p>
            <h3 className="ow__card-title">自行车比赛</h3>
            <p className="ow__card-lead">
              放学后的那条路，小偶从来不等你。你追不上他，
              但可以把一路掉的邮包都捡起来，别让石头绊住。
            </p>
            <ul className="ow__rules">
              <li>
                <b>① 变道</b> <b>A</b> 往左、<b>D</b> 往右，一共三条道。
              </li>
              <li>
                <b>② 捡邮包</b> 发光的橙色邮包就是你的，躲开别的。
              </li>
              <li>
                <b>③ 躲障碍</b> 石头、树、路锥、水坑、路牌、狗、灌木都会让你慢下来。
              </li>
              <li>
                <b>④ 小偶</b> 他会自己绕开障碍，一路骑在前头。
              </li>
            </ul>
            <p className="ow__card-foot">骑完 200 米 · 撞到障碍会减速 0.9 秒</p>
            <button
              type="button"
              className="btn btn--primary ow__start"
              onClick={() => {
                startedRef.current = true
                setStarted(true)
                sound.play('chime')
              }}
            >
              出发
            </button>
          </div>
        </div>
      )}

      <div className="bike3__hud">
        <span className="bike3__who">我</span>
        <div className="bike3__bar">
          <i className="bike3__fill" style={{ width: `${(me / DIST) * 100}%` }} />
          <i className="bike3__dot bike3__dot--me" style={{ left: `${(me / DIST) * 100}%` }} />
          <i className="bike3__dot bike3__dot--rival" style={{ left: `${(rival / DIST) * 100}%` }} />
        </div>
        <span className="bike3__who bike3__who--rival">{RIVAL_LABEL}</span>
      </div>

      <div className="bike3__stats">
        <span>邮包 {mail}</span>
        <span>被绊 {hit}</span>
      </div>

      <p className="bike3__hint">A / D 变道 · 捡发光的邮包，撞到障碍会慢下来</p>

      {over && (
        <div className="bike3__result">
          <p>{over === 'win' ? '你先到了' : `${RIVAL_LABEL}先到了`}</p>
          <b>邮包 {mail}</b>
          <span className="bike3__tip">
            {over === 'win' ? '这一趟你赢了' : '这一趟就到这儿吧'}
          </span>
          {onRestart && (
            <button type="button" className="btn" onClick={onRestart}>
              再来一次
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={onDone}>
            继续
          </button>
        </div>
      )}
    </div>
  )
}
