import { useEffect, useRef, useState } from 'react'
import { GameIntro } from './GameIntro'
import { MiniResult } from './MiniResult'
import { sound } from '../audio'

const DISTANCE = 1200
const PLAYER_X = 350
const PIXELS_PER_METER = 7
const LANE_Y = [478, 565, 652, 739]
const LANE_SCALE = [0.56, 0.68, 0.81, 0.94]
const WIDTH = 1600
const HEIGHT = 900

type ObstacleKind = 'rock' | 'puddle' | 'cone' | 'branch' | 'dog' | 'hay' | 'goose'

interface Obstacle {
  id: number
  distance: number
  lane: number
  kind: ObstacleKind
  size: number
  playerResolved: boolean
  rivalResolved: boolean
}

interface BikeArt {
  background: HTMLImageElement
  player: HTMLImageElement
  rival: HTMLImageElement
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Unable to load bike game art: ${src}`))
    image.src = src
  })
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  x: number,
  y: number,
  wobble: number,
  size: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(wobble) * 0.035)
  ctx.scale(size, size)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fillStyle = 'rgba(48, 37, 27, 0.22)'
  ctx.beginPath()
  ctx.ellipse(0, 5, 28, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  if (kind === 'puddle') {
    ctx.fillStyle = 'rgba(109, 145, 160, 0.88)'
    ctx.strokeStyle = '#566e78'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, 0, 31, 12, -0.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else if (kind === 'cone') {
    ctx.fillStyle = '#d37a43'
    ctx.strokeStyle = '#684b37'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-15, 8)
    ctx.lineTo(-2, -25)
    ctx.lineTo(16, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#f2dfc0'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-8, -3)
    ctx.lineTo(9, -2)
    ctx.stroke()
  } else if (kind === 'branch') {
    ctx.strokeStyle = '#72543b'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(-23, 6)
    ctx.quadraticCurveTo(-3, -3, 23, 4)
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-4, 1)
    ctx.lineTo(-13, -10)
    ctx.moveTo(8, 2)
    ctx.lineTo(17, -8)
    ctx.stroke()
  } else if (kind === 'dog') {
    ctx.fillStyle = '#a87850'
    ctx.strokeStyle = '#694d37'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, -2, 20, 12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(18, -10, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(17, -16)
    ctx.lineTo(13, -24)
    ctx.lineTo(22, -18)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-11, 6)
    ctx.lineTo(-14, 15)
    ctx.moveTo(8, 5)
    ctx.lineTo(10, 15)
    ctx.stroke()
  } else if (kind === 'hay') {
    ctx.fillStyle = '#c9b269'
    ctx.strokeStyle = '#82724b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(-22, -18, 44, 26, 5)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#82724b'
    ctx.beginPath()
    ctx.moveTo(-10, -16)
    ctx.lineTo(-10, 6)
    ctx.moveTo(10, -16)
    ctx.lineTo(10, 6)
    ctx.stroke()
  } else if (kind === 'goose') {
    ctx.fillStyle = '#eee9d5'
    ctx.strokeStyle = '#777869'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(-3, 0, 20, 12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(6, -7)
    ctx.quadraticCurveTo(5, -25, 16, -24)
    ctx.lineTo(20, -15)
    ctx.stroke()
    ctx.fillStyle = '#d48243'
    ctx.beginPath()
    ctx.moveTo(17, -25)
    ctx.lineTo(29, -21)
    ctx.lineTo(18, -18)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#777869'
    ctx.beginPath()
    ctx.moveTo(-8, 10)
    ctx.lineTo(-10, 17)
    ctx.moveTo(3, 10)
    ctx.lineTo(2, 17)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#827c6c'
    ctx.strokeStyle = '#5e584d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-23, 7)
    ctx.quadraticCurveTo(-27, -5, -12, -12)
    ctx.quadraticCurveTo(-3, -25, 7, -14)
    ctx.quadraticCurveTo(23, -11, 22, 3)
    ctx.quadraticCurveTo(12, 11, -23, 7)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function drawRider(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  lane: number,
  laneY: number,
) {
  const width = 250 * LANE_SCALE[lane]
  const height = width * (image.naturalHeight / image.naturalWidth)
  ctx.drawImage(image, x - width / 2, laneY - height, width, height)
}

export function BikeGame({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const startedRef = useRef(false)
  const laneRef = useRef(1)
  const [started, setStarted] = useState(false)
  const [lane, setLane] = useState(1)
  const [progress, setProgress] = useState({ me: 0, hits: 0 })
  const [artReady, setArtReady] = useState(false)
  const [artError, setArtError] = useState(false)
  const [over, setOver] = useState<'win' | 'lose' | null>(null)


  const moveLane = (direction: -1 | 1) => {
    const next = Math.max(0, Math.min(LANE_Y.length - 1, laneRef.current + direction))
    laneRef.current = next
    setLane(next)
  }

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (key !== 'arrowup' && key !== 'arrowdown' && key !== 'w' && key !== 's') return
      event.preventDefault()
      if (!startedRef.current) return
      moveLane(key === 'arrowup' || key === 'w' ? -1 : 1)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const obstacles: Obstacle[] = []
    const kinds: ObstacleKind[] = ['rock', 'puddle', 'cone', 'branch', 'dog', 'hay', 'goose']
    let seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    let obstacleId = 0
    const addObstacle = (distance: number, obstacleLane?: number) => {
      obstacles.push({
        id: obstacleId,
        distance,
        lane: obstacleLane ?? Math.floor(random() * LANE_Y.length),
        kind: kinds[Math.floor(random() * kinds.length)],
        size: 0.82 + random() * 0.36,
        playerResolved: false,
        rivalResolved: false,
      })
      obstacleId += 1
    }
    let nextObstacle = 38 + random() * 16
    while (nextObstacle < DISTANCE - 22) {
      const obstacleLane = Math.floor(random() * LANE_Y.length)
      addObstacle(nextObstacle, obstacleLane)
      if (random() < 0.32 && nextObstacle < DISTANCE - 40) {
        const laneOffset = 1 + Math.floor(random() * (LANE_Y.length - 1))
        addObstacle(nextObstacle + 11 + random() * 13, (obstacleLane + laneOffset) % LANE_Y.length)
      }
      nextObstacle += 34 + random() * 31
    }

    let art: BikeArt | null = null
    let lastFrame = 0
    let lastHud = 0
    let running = true
    let finished = false
    let raf = 0

    const loadArt = async () => {
      try {
        const [background, player, rival] = await Promise.all([
          loadImage('/assets/ch1/bike-reference-road.jpg'),
          loadImage('/assets/ch1/bike-player.png'),
          loadImage('/assets/ch1/bike-rival.png'),
        ])
        if (!running) return
        art = { background, player, rival }
        setArtReady(true)
      } catch (error) {
        console.error('Bike game art failed to load', error)
        if (running) setArtError(true)
      }
    }
    void loadArt()

    const me = { distance: 0, laneY: LANE_Y[1], slowFor: 0, hits: 0 }
    const rival = { distance: 30, lane: 2, laneY: LANE_Y[2] }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(1, Math.round(rect.width * ratio))
      canvas.height = Math.max(1, Math.round(rect.height * ratio))
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const drawScenery = () => {
      if (!art) {
        ctx.fillStyle = '#594a39'
        ctx.fillRect(0, 0, WIDTH, HEIGHT)
        return
      }
      ctx.drawImage(art.background, 0, 0, WIDTH, HEIGHT)

      const dashOffset = -((me.distance * 46) % 118)
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.setLineDash([2, 15])
      ctx.lineDashOffset = dashOffset
      for (let boundary = 0; boundary < LANE_Y.length - 1; boundary += 1) {
        const y = (LANE_Y[boundary] + LANE_Y[boundary + 1]) / 2
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(WIDTH, y)
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.restore()
    }

    const draw = (time: number) => {
      drawScenery()
      if (!art) return

      const lead = Math.max(0, rival.distance - me.distance)
      const rivalX = Math.min(WIDTH - 250, PLAYER_X + 340 + Math.min(250, lead * 1.4))

      for (let index = obstacles.length - 1; index >= 0; index -= 1) {
        const obstacle = obstacles[index]
        const x = PLAYER_X + (obstacle.distance - me.distance) * PIXELS_PER_METER
        if (x < -60) {
          obstacles.splice(index, 1)
          continue
        }
        if (x > WIDTH + 60) continue
        drawObstacle(ctx, obstacle.kind, x, LANE_Y[obstacle.lane], time / 230 + obstacle.id, obstacle.size)
      }

      const finishX = PLAYER_X + (DISTANCE - me.distance) * PIXELS_PER_METER
      if (finishX > 80 && finishX < WIDTH + 60) {
        ctx.strokeStyle = '#53645a'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(finishX, 435)
        ctx.lineTo(finishX, 780)
        ctx.stroke()
        for (let row = 0; row < 7; row += 1) {
          ctx.fillStyle = row % 2 ? '#f2e9d8' : '#566258'
          ctx.fillRect(finishX - 18, 450 + row * 47, 18, 24)
          ctx.fillStyle = row % 2 ? '#566258' : '#f2e9d8'
          ctx.fillRect(finishX, 450 + row * 47, 18, 24)
        }
      }

      drawRider(ctx, art.rival, rivalX, rival.lane, rival.laneY)
      drawRider(ctx, art.player, PLAYER_X, laneRef.current, me.laneY)
    }

    const animate = (now: number) => {
      if (!running) return
      const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0
      lastFrame = now

      if (startedRef.current && !finished) {
        const previousMe = me.distance
        const previousRival = rival.distance
        me.slowFor = Math.max(0, me.slowFor - dt)
        me.distance = Math.min(DISTANCE, me.distance + (me.slowFor > 0 ? 7.5 : 31.5) * dt)
        rival.distance = Math.max(rival.distance + 34.2 * dt, me.distance + 30)

        const rivalThreat = obstacles.some(
          (obstacle) =>
            !obstacle.rivalResolved &&
            obstacle.distance >= rival.distance - 0.5 &&
            obstacle.distance - rival.distance < 7 &&
            obstacle.lane === rival.lane,
        )
        if (rivalThreat) {
          const safeLanes = LANE_Y.map((_, index) => index).filter(
            (candidate) =>
              !obstacles.some(
                (obstacle) =>
                  !obstacle.rivalResolved &&
                  obstacle.distance >= rival.distance - 0.5 &&
                  obstacle.distance - rival.distance < 7 &&
                  obstacle.lane === candidate,
              ),
          )
          const nextLane = safeLanes.sort(
            (a, b) => Math.abs(a - rival.lane) - Math.abs(b - rival.lane),
          )[0]
          if (nextLane !== undefined) rival.lane = nextLane
        }

        for (const obstacle of obstacles) {
          if (!obstacle.playerResolved && obstacle.distance > previousMe && obstacle.distance <= me.distance) {
            obstacle.playerResolved = true
            if (obstacle.lane === laneRef.current) {
              me.hits += 1
              me.slowFor = 0.72
              sound.play('soft')
            }
          }
          if (!obstacle.rivalResolved && obstacle.distance > previousRival && obstacle.distance <= rival.distance) {
            obstacle.rivalResolved = true
          }
        }

        me.laneY += (LANE_Y[laneRef.current] - me.laneY) * Math.min(1, dt * 10)
        rival.laneY += (LANE_Y[rival.lane] - rival.laneY) * Math.min(1, dt * 6)

        if (me.distance >= DISTANCE) {
          finished = true
          setProgress({ me: DISTANCE, hits: me.hits })
          setOver('win')
        } else if (now - lastHud > 100) {
          lastHud = now
          setProgress({ me: Math.floor(me.distance), hits: me.hits })
        }
      }

      draw(now)
      if (!finished) raf = window.requestAnimationFrame(animate)
    }

    raf = window.requestAnimationFrame(animate)
    return () => {
      running = false
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = () => {
    if (!artReady) return
    startedRef.current = true
    setStarted(true)
    sound.play('chime')
  }

  return (
    <div className={`bike2${started ? '' : ' minigame-awaiting-start'}`}>
      <div className="bike2__stage">
        <canvas ref={canvasRef} className="bike2__canvas" aria-label="自行车比赛道" />
      </div>

      <div className="bike2__hud">
        <span className="bike2__who">我</span>
        <div className="bike2__bar" aria-label={`骑行进度 ${progress.me} 米`}>
          <i className="bike2__fill" style={{ width: `${(progress.me / DISTANCE) * 100}%` }} />
          <i className="bike2__dot bike2__dot--me" style={{ left: `${(progress.me / DISTANCE) * 100}%` }} />
        </div>
        <span className="bike2__who bike2__who--rival">小偶在前</span>
      </div>

      <div className="bike2__stats">
        <span>路程 {progress.me} / {DISTANCE} 米</span>
        <span>当前车道 {lane + 1} / {LANE_Y.length}</span>
        <span>碰到障碍 {progress.hits} 次</span>
      </div>

      <p className="bike2__hint">↑ ↓ 换道　·　避开路上的障碍</p>

      <div className="bike2__controls" aria-label="切换赛道">
        <button type="button" onClick={() => moveLane(-1)} disabled={lane === 0} aria-label="向上切换一条车道">
          ↑
        </button>
        <button type="button" onClick={() => moveLane(1)} disabled={lane === LANE_Y.length - 1} aria-label="向下切换一条车道">
          ↓
        </button>
      </div>

      {!started && (
        <GameIntro game="bike" onStart={start} ready={artReady}
          unavailable={artError ? '自行车图片加载失败，请检查游戏资源后重试。' : undefined}
        />
      )}
      {over && (
        <MiniResult game="bike"
          stats={[over === 'win' ? '到达终点' : '比赛结束', `路程 ${progress.me} / ${DISTANCE} 米`, `碰到障碍 ${progress.hits} 次`]}
          onReplay={onRestart} onContinue={onDone}
        />
      )}
    </div>
  )
}
