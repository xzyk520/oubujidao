const canvas = document.querySelector('#world')
const ctx = canvas.getContext('2d', { alpha: false })
const count = document.querySelector('#count')
const ending = document.querySelector('#ending')
const continueButton = document.querySelector('#continue')
const hint = document.querySelector('#hint')
const touch = document.querySelector('#touch')
const assets = '../assets/epilogue/'

const CENTER = 530
const FLOOR = 2860
const RISE = 158
const PEAK = 196
const PICTURE_WIDTH = 370
const PICTURE_HEIGHT = 236
const PICTURE_EDGE = PEAK + 26
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value))
const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3
const overlap = (x, a, b) => x >= a && x <= b

const atlas = new Image()
atlas.src = assets + 'character_sheet.png'
const idleSprite = new Image()
idleSprite.src = assets + 'character_idle.png'
const sitSheet = new Image()
sitSheet.src = assets + 'character_sit.png'
const sitFrames = [
  [34, 57, 207, 294, 155, 331], [287, 62, 214, 289, 403, 331], [544, 65, 217, 286, 658, 331],
  [35, 432, 209, 266, 148, 661], [282, 431, 222, 267, 395, 662], [531, 433, 231, 265, 650, 664],
]
// First non-grayscale frame (ms), in watercolor/01..16 source order.
const firstColorMs = [
  2951, 2718, 2627, 2655, 2696, 2720, 2625, 2767,
  2778, 2635, 2644, 2619, 2690, 2604, 2910, 2702,
]
const memories = Array.from({ length: firstColorMs.length }, (_, index) => {
  const side = index % 2 === 0 ? -1 : 1
  const y = FLOOR - (index + 1) * RISE + 18
  const image = new Image()
  const clip = assets + 'watercolor/' + String(index + 1).padStart(2, '0')
  const startTime = (firstColorMs[index] - 40) / 1000
  image.src = clip + '.webp'
  const angle = [-.11, .08, -.055, .13, .06, -.095, .115, -.07][index % 8]
  return { side, x: CENTER + side * (PICTURE_EDGE + PICTURE_WIDTH / 2), y, image, clip, angle,
    startTime, restored: null, preparedVideo: null, video: null, finalImage: null }
})

function makePulse(y, side) {
  // The long outward stroke is the upper face of the visible ECG spike.
  const points = [[0, -52], [-23, -36], [7, -30], [-12, -18], [0, -14],
    [PEAK, 0], [-35, 16], [0, 24], [29, 37], [0, 53]]
    .map(([x, dy]) => ({ x: CENTER + x * side, y: y + dy }))
  return { points, from: points[4], to: points[5] }
}

const pulses = [makePulse(FLOOR, 1), ...memories.map(({ side, y }) => makePulse(y - 18, side))]
const topY = pulses.at(-1).to.y
for (let step = 1; step <= 4; step++) {
  const pulse = makePulse(topY - step * 125, step % 2 ? -1 : 1)
  if (step === 4) {
    pulse.points = pulse.points.slice(5)
    pulse.from = pulse.points[1]
  }
  pulses.push(pulse)
}
const trace = new Path2D()
for (const { points } of pulses.slice().reverse()) {
  for (const { x, y } of points) trace.lineTo(x, y)
}
const makeSurface = (from, to) => ({
  left: Math.min(from.x, to.x),
  right: Math.max(from.x, to.x),
  heightAt: (x) => from.y + (to.y - from.y) * (x - from.x) / (to.x - from.x),
})
const pulseSurfaces = pulses.map(({ from, to }) => makeSurface(from, to))
const smallSurfaces = pulses.flatMap(({ points, from: mainFrom, to: mainTo }) => points.slice(1).flatMap((to, index) => {
  const from = points[index]
  const main = (from === mainFrom && to === mainTo) || (from === mainTo && to === mainFrom)
  return !main && from.x !== to.x ? [makeSurface(from, to)] : []
}))
const pictureSurfaces = memories.map((memory) => {
  const halfWidth = PICTURE_WIDTH / 2 * Math.cos(memory.angle)
  return {
    left: memory.x - halfWidth,
    right: memory.x + halfWidth,
    heightAt: (x) => memory.y - 4 + (x - memory.x) * Math.tan(memory.angle),
    memory,
  }
})
const surfaces = [...pulseSurfaces, ...smallSurfaces, ...pictureSurfaces]
const titlePeak = pulseSurfaces.at(-1)
const logoScale = .29
const runway = {
  left: titlePeak.right,
  right: titlePeak.right + 610,
  heightAt: () => titlePeak.heightAt(titlePeak.right),
}
const island = { x: runway.left + (1908 - 145) * logoScale, y: runway.heightAt() + (327 - 640) * logoScale }
const titlePoint = ([x, y]) => ({ x: runway.left + (x - 145) * logoScale, y: runway.heightAt() + (y - 640) * logoScale })
const titleSpikes = [
  [145, 640], [168, 640], [182, 601], [194, 666], [207, 640], [237, 640],
  [300, 423], [298, 799], [326, 640], [920, 640], [938, 555], [935, 864], [950, 640],
  [1406, 640], [1420, 418], [1424, 723], [1436, 640], [1770, 640], [1780, 526],
  [1791, 640], [1858, 640], [1874, 515], [1889, 696], [1903, 640],
  [1957, 640], [1968, 526], [1980, 640], [2139, 640], [2154, 606], [2165, 669], [2180, 640], [2248, 640],
].map(titlePoint)
const titleWalk = titleSpikes.slice(0, 27)
const logo = new Image()
const lettering = document.createElement('canvas')
logo.onload = () => {
  lettering.width = 2130
  lettering.height = 660
  const art = lettering.getContext('2d')
  art.drawImage(logo, 145, 295, 2130, 660, 0, 0, 2130, 660)
  const pixels = art.getImageData(0, 0, lettering.width, lettering.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const green = pixels.data[i + 1]
    const blue = pixels.data[i + 2]
    pixels.data[i + 3] = blue > green * 1.16 ? clamp((blue - 75) * 1.65, 0, 255) : 0
    pixels.data[i] = 57
    pixels.data[i + 1] = 139
    pixels.data[i + 2] = 244
  }
  art.putImageData(pixels, 0, 0)
}
logo.src = assets + 'finale-logo.jpg'
const spawnX = CENTER + 35
let checkpoint = { x: spawnX, y: pulseSurfaces[0].heightAt(spawnX), surface: pulseSurfaces[0] }

const keys = new Set()
const jumpKeys = ['Space', 'ArrowUp', 'KeyW']
const controls = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', ...jumpKeys])
const player = { ...checkpoint, vx: 0, vy: 0, facing: -1, jumped: false }
const camera = { x: CENTER, y: FLOOR - 155 }
let viewW = 0
let viewH = 0
let scale = 1
let dpr = 1
let jumpQueued = 0
let coyote = 0
let restored = 0
let unlockedAt = null
let sequence = null
let finishTime = null
let zoom = 1
let blackout = 0
let closing = false
let interactUntil = 0

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  scale = Math.max(.1, Math.min(w / 540, h / 392, 1.9))
  viewW = w / scale
  viewH = h / scale
}
addEventListener('resize', resize)
resize()

function press(code) {
  if (sequence || keys.has(code)) return
  if (jumpKeys.includes(code)) jumpQueued = .14
  keys.add(code)
}
addEventListener('keydown', (event) => {
  if (!controls.has(event.code) || finishTime !== null || event.target instanceof HTMLButtonElement) return
  event.preventDefault()
  if (!event.repeat) press(event.code)
})
addEventListener('keyup', (event) => keys.delete(event.code))
function clearInput() {
  keys.clear()
  jumpQueued = 0
  coyote = 0
  player.vx = 0
}
addEventListener('blur', clearInput)
addEventListener('pagehide', clearInput)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInput()
    last = null
  }
})
for (const button of touch.querySelectorAll('button')) {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    press(button.dataset.key)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => keys.delete(button.dataset.key))
  }
}
const held = (...codes) => codes.some((code) => keys.has(code))

function move(dt, now) {
  const direction = Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'))
  if (direction) player.facing = direction
  coyote = player.surface ? .09 : Math.max(0, coyote - dt)
  if (jumpQueued > 0 && coyote > 0) {
    player.vy = -610
    player.surface = null
    player.jumped = true
    coyote = 0
    jumpQueued = 0
  } else if (player.jumped && !held(...jumpKeys)) {
    player.vy = Math.max(player.vy, -330)
  }
  jumpQueued = Math.max(0, jumpQueued - dt)

  const oldY = player.y
  const oldX = player.x
  if (!direction && player.surface) player.vx = 0
  else player.vx += (direction * 360 - player.vx) * Math.min(1, dt * (player.surface ? 26 : 14))
  player.x += player.vx * dt
  if (unlockedAt !== null && player.surface === titlePeak && player.x >= runway.left) {
    player.surface = runway
  }
  if (player.surface && overlap(player.x, player.surface.left, player.surface.right)) {
    player.y = player.surface.heightAt(player.x)
    return
  }
  player.surface = null
  player.vy = Math.min(710, player.vy + 1040 * dt)
  player.y += player.vy * dt
  let landing = null
  let landingTime = Infinity
  if (player.vy >= 0) {
    for (const surface of surfaces) {
      const before = oldY - surface.heightAt(oldX)
      const after = player.y - surface.heightAt(player.x)
      if (before > 0 || after < 0 || before === after) continue
      const time = -before / (after - before)
      const x = oldX + (player.x - oldX) * time
      if (time >= landingTime || !overlap(x, surface.left, surface.right)) continue
      landing = surface
      landingTime = time
    }
  }
  if (landing) {
    player.x = clamp(player.x, landing.left, landing.right)
    player.y = landing.heightAt(player.x)
    player.vy = 0
    player.surface = landing
    if (landing.memory && landing.memory.restored === null) {
      checkpoint = { x: landing.memory.x, y: landing.heightAt(landing.memory.x), surface: landing }
      restore(landing.memory, now)
    }
    player.jumped = false
  }
  const rightBound = unlockedAt === null ? CENTER + 780 : runway.right + 80
  if (player.y > FLOOR + 170 || player.x < CENTER - 780 || player.x > rightBound) {
    Object.assign(player, checkpoint, { vx: 0, vy: 0, jumped: false })
    clearInput()
  }
}

function prepareVideo(memory) {
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.playsInline = true
  video.src = memory.clip + '.mp4'
  // Seek while paused, near the end of the long monochrome hold.
  video.currentTime = memory.startTime
  memory.preparedVideo = video
  return video
}

function preloadNearbyMemories() {
  for (const memory of memories) {
    if (memory.restored !== null) continue
    const distance = Math.abs(memory.y - player.y)
    if (!memory.preparedVideo && distance < 365) prepareVideo(memory)
    else if (memory.preparedVideo && distance > 530) {
      memory.preparedVideo.removeAttribute('src')
      memory.preparedVideo.load()
      memory.preparedVideo = null
    }
  }
}

function restore(memory, now) {
  memory.restored = now
  reveal(memory)
  restored++
  interactUntil = now + .25
  count.textContent = restored + '/16'
  if (restored === memories.length) {
    unlockedAt = now
    surfaces.push(runway)
    hint.textContent = '跳上心跳尖峰，沿着标题向右走 →'
  }
}

function reveal(memory) {
  const video = memory.preparedVideo?.error === null ? memory.preparedVideo : prepareVideo(memory)
  memory.preparedVideo = null
  memory.video = video
  const finish = () => {
    if (memory.video !== video) return
    memory.video = null
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  video.addEventListener('ended', () => {
    const image = new Image()
    memory.finalImage = image
    image.onload = finish
    image.onerror = finish
    image.src = memory.clip + '-end.webp'
  }, { once: true })
  video.addEventListener('error', finish, { once: true })
  void video.play().catch(finish)
}

function updateFinale(now) {
  if (sequence.sitAt !== null) {
    if (now - sequence.sitAt >= 1.2 && finishTime === null) finishTime = now
    return
  }
  const elapsed = now - sequence.start
  let distance = elapsed * 132
  for (let i = 1; i < titleWalk.length; i++) {
    const from = titleWalk[i - 1]
    const to = titleWalk[i]
    const dx = to.x - from.x
    const dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    if (distance <= length) {
      player.x = from.x + dx * distance / length
      player.y = from.y + dy * distance / length
      sequence.pose = Math.abs(dy) > 8 ? 'climb' : 'walk'
      return
    }
    distance -= length
  }
  const wall = titleWalk.at(-1)
  const climb = clamp(distance / 175, 0, 1)
  player.x = wall.x + (island.x - wall.x) * ease(climb)
  player.y = wall.y + (island.y - wall.y) * ease(climb)
  sequence.pose = climb < 1 ? 'climb' : 'sit'
  if (climb === 1 && sequence.sitAt === null) sequence.sitAt = now
}

function update(dt, now) {
  if (!sequence) {
    preloadNearbyMemories()
    const steps = Math.max(1, Math.ceil(dt * 120))
    for (let i = 0; i < steps && player.surface !== runway; i++) move(dt / steps, now)
    if (player.surface === runway) {
      sequence = { start: now, sitAt: null, pose: 'walk' }
      player.facing = 1
      clearInput()
      hint.hidden = true
      touch.style.display = 'none'
    }
  } else {
    updateFinale(now)
    if (finishTime !== null) {
      const elapsed = now - finishTime
      const zoomProgress = clamp(elapsed / 8.5, 0, 1)
      zoom = 1 + 1.05 * (.5 - .5 * Math.cos(Math.PI * zoomProgress))
      blackout = clamp((elapsed - 8.5) / .85, 0, 1)
      if (blackout === 1 && !closing) {
        closing = true
        if (window.parent !== window) window.parent.postMessage({ type: 'epilogue:complete' }, '*')
        else {
          ending.hidden = false
          continueButton.focus()
        }
      }
    }
  }
  const picture = player.surface?.memory
  const focusX = sequence ? player.x : picture ? picture.x : clamp(camera.x, player.x - 82, player.x + 82)
  const focusY = sequence
    ? sequence.sitAt !== null ? player.y - 16 : runway.heightAt() - 35
    : picture ? picture.y + PICTURE_HEIGHT * .32 : clamp(camera.y, player.y - 135, player.y + 15)
  const follow = 1 - Math.exp(-dt * 3.2)
  camera.x += clamp((focusX - camera.x) * follow, -510 * dt, 510 * dt)
  camera.y += clamp((focusY - camera.y) * follow, -480 * dt, 480 * dt)
}

function pool(x, y, rx, ry, color, alpha, angle = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(rx, ry)
  ctx.globalAlpha = alpha
  const gradient = ctx.createRadialGradient(0, 0, .07, 0, 0, 1)
  gradient.addColorStop(0, color)
  gradient.addColorStop(.58, color + '75')
  gradient.addColorStop(1, color + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function drawBackdrop(top, bottom) {
  ctx.fillStyle = '#101216'
  ctx.fillRect(camera.x - viewW, top, viewW * 2, viewH)
  pool(CENTER, camera.y, 640, viewH * .75, '#3c4248', .6)
  for (let i = Math.max(0, Math.floor((top + 500) / 27)); i < (bottom + 500) / 27; i++) {
    for (let j = 0; j < 8; j++) {
      const x = -150 + j * 178 + ((i * 131 + j * 59) % 148)
      const y = i * 27 - 500 + ((i * 17 + j * 13) % 26)
      ctx.fillStyle = 'rgba(235,241,239,' + (.08 + ((i + j) % 6) * .035) + ')'
      ctx.fillRect(x, y, j % 4 === 0 ? 2 : 1, j % 4 === 0 ? 2 : 1)
    }
  }
}

function drawGeometry() {
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#a3ffad'
  ctx.lineWidth = 1.8
  ctx.stroke(trace)
}

function drawFinale() {
  const y = runway.heightAt()
  ctx.save()
  if (lettering.width === 2130) {
    ctx.drawImage(lettering, runway.left, y - (640 - 295) * logoScale, 2130 * logoScale, 660 * logoScale)
  }
  ctx.strokeStyle = '#a3ffad'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(runway.left, y)
  for (const point of titleSpikes) ctx.lineTo(point.x, point.y)
  ctx.stroke()
  ctx.fillStyle = '#a3ffad'
  ctx.beginPath()
  ctx.arc(titleSpikes.at(-1).x, y, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawMemory(memory) {
  const w = PICTURE_WIDTH
  const h = PICTURE_HEIGHT
  const video = memory.video
  const final = memory.finalImage
  const media = video?.readyState >= 2 ? video : final?.naturalWidth ? final : memory.image
  const width = media.videoWidth || media.naturalWidth
  const height = media.videoHeight || media.naturalHeight
  const inset = .125

  ctx.save()
  ctx.translate(memory.x, memory.y - 4)
  ctx.rotate(memory.angle)
  if (width && height) {
    const sourceScale = 1 - 2 * inset
    // Keep the central image opaque and let the watercolor outside it spill over the frame.
    ctx.drawImage(media, width * inset, height * inset, width * sourceScale, height * sourceScale,
      -w / 2, 0, w, h)
    if (media !== memory.image) {
      const fullW = w / sourceScale
      const fullH = h / sourceScale
      ctx.beginPath()
      ctx.rect(-fullW / 2, -fullH * inset, fullW, fullH)
      ctx.rect(-w / 2, 0, w, h)
      ctx.clip('evenodd')
      ctx.globalCompositeOperation = 'screen'
      ctx.drawImage(media, -fullW / 2, -fullH * inset, fullW, fullH)
    }
  }
  ctx.restore()
}

function drawPlayer(now) {
  let frame = 7
  if (sequence?.pose === 'walk') frame = Math.floor(now * 11) % 4
  else if (sequence?.pose === 'climb') frame = 8 + Math.floor(now * 10) % 4
  else if (sequence?.pose === 'sit') frame = 4
  else if (now < interactUntil) frame = 10
  else if (!player.surface) frame = player.vy < 0 ? 5 : 6
  else if (Math.abs(player.vx) > 22) frame = Math.floor(now * 11) % 4
  const bob = frame === 7 ? Math.sin(now * 3) * 1.3 : 0
  ctx.save()
  ctx.translate(player.x, player.y + bob)
  ctx.scale(player.facing * .52, .52)
  if (sequence?.pose === 'sit' && sitSheet.naturalWidth) {
    const index = Math.min(5, Math.floor((now - sequence.sitAt) * 5))
    const [x, y, w, h, anchorX, anchorY] = sitFrames[index]
    const size = .25
    ctx.globalCompositeOperation = 'screen'
    const seat = index >= 3 ? 19 : 0
    const drawX = (x - anchorX) * size
    const drawY = (y - anchorY + seat) * size
    if (index === 5) {
      const hairW = 112
      const hairH = 135
      ctx.drawImage(sitSheet, x + hairW, y, w - hairW, h,
        drawX + hairW * size, drawY, (w - hairW) * size, h * size)
      ctx.drawImage(sitSheet, x, y + hairH, hairW, h - hairH,
        drawX, drawY + hairH * size, hairW * size, (h - hairH) * size)
      for (let column = 0; column < hairW; column += 4) {
        const strip = Math.min(4, hairW - column)
        const tipWeight = (1 - column / hairW) ** 1.4
        const sway = Math.sin(now * 3.1 + column * .043) * tipWeight * 7
        ctx.drawImage(sitSheet, x + column, y, strip, hairH,
          drawX + column * size, drawY + sway, strip * size, hairH * size)
      }
    } else ctx.drawImage(sitSheet, x, y, w, h, drawX, drawY, w * size, h * size)
  } else if (frame === 7 && idleSprite.naturalWidth) {
    // Screen blending drops the black backing while keeping the original glow.
    ctx.translate(0, -bob)
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(idleSprite, 300, 205, 600, 760, -40, -78, 69, 87.4)
  } else if (atlas.naturalWidth) ctx.drawImage(atlas, frame % 4 * 192, Math.floor(frame / 4) * 192, 192, 192, -42, -76, 84, 84)
  else pool(0, -23, 24, 31, '#fff1ca', 1)
  ctx.restore()
}

function draw(now) {
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
  ctx.translate(viewW / 2, viewH / 2)
  ctx.scale(zoom, zoom)
  ctx.translate(-camera.x, -camera.y)
  const top = camera.y - viewH / 2
  const bottom = top + viewH
  drawBackdrop(top, bottom)
  drawGeometry()
  drawFinale()
  for (const memory of memories) {
    if (overlap(memory.y, top - PICTURE_HEIGHT, bottom + 4)) drawMemory(memory)
  }
  drawPlayer(now)
  if (blackout > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = 'rgba(0,0,0,' + blackout + ')'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
}

let last = null
function tick(timestamp) {
  const now = timestamp / 1000
  const dt = last === null ? 0 : Math.min(.035, now - last)
  last = now
  update(dt, now)
  draw(now)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

continueButton.addEventListener('click', () => {
  if (closing && !ending.hidden) location.reload()
})
