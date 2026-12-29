import './style.css'
import { sunset } from './sunset'
import { createFilter } from './filter'

const video = document.querySelector('video')!
const screen = document.querySelector<HTMLElement>('.screen')!
const intro = document.querySelector<HTMLElement>('#intro')!
const message = document.querySelector('#message')!
const start = document.querySelector<HTMLButtonElement>('#start')!
const shutter = document.querySelector<HTMLButtonElement>('#shutter')!
const timer = document.querySelector<HTMLButtonElement>('#timer')!
const countdown = document.querySelector('output')!
const status = document.querySelector('#status')!
const gallery = document.querySelector('aside')!
const review = document.querySelector<HTMLImageElement>('#review')!
const save = document.querySelector<HTMLAnchorElement>('#save')!
const back = document.querySelector<HTMLButtonElement>('#back')!
const effect = document.querySelector<HTMLCanvasElement>('#effect')!
const filters = document.querySelector<HTMLFieldSetElement>('#filters')!
const options = filters.querySelectorAll('button')
const hint = document.querySelector<HTMLElement>('#hint')!
const preview = sunset(200, 128)
filters.querySelectorAll('canvas').forEach(canvas => {
  canvas.width = preview.width
  canvas.height = preview.height
  canvas.getContext('2d')!.drawImage(preview, 0, 0)
})
let mode = 'all'
function choose(value: string) {
  mode = value
  options.forEach(button => { button.ariaPressed = String(button.dataset.mode === mode) })
}
function filterError(error: unknown) {
  if (recording?.state === "recording") recording.stop()
  console.error(error)
  effect.hidden = true
  choose('plain')
  hint.textContent = '필터를 불러오지 못했어요. 다시 눌러 주세요.'
}
const initialize = createFilter(video, effect, filterError, () => mode)
let loading = false
async function applyFilter() {
  effect.hidden = mode === 'plain' || !back.hidden
  const tip = mode === 'tears' ? '얼굴을 카메라에 비춰 보세요.' : mode === 'sunset' ? '픽셀 노을 배경' : '양손을 들어 숫자를 움직여 보세요.'
  hint.textContent = effect.hidden ? '기본 카메라' : tip
  if (!ready || effect.hidden || loading) return
  loading = shutter.disabled = filters.disabled = true
  hint.textContent = '필터 준비 중…'
  try {
    await initialize()
    hint.textContent = tip
  } catch (error) {
    filterError(error)
  } finally {
    loading = filters.disabled = false
    shutter.disabled = !ready || busy || loading
  }
}
options.forEach(button => {
  button.onclick = () => {
    choose(button.dataset.mode!)
    void applyFilter()
  }
})

const playback = document.querySelector<HTMLVideoElement>('#playback')!
const modes = document.querySelector<HTMLElement>('#modes')!
const photo = document.querySelector<HTMLButtonElement>('#photo')!
const movie = document.querySelector<HTMLButtonElement>('#movie')!
const mic = document.querySelector<HTMLButtonElement>('#mic')!
let recording: MediaRecorder | undefined
let movieMode = false
let sequence = 0
const items = new Map<HTMLElement, {url: string, filename: string}>()

let ready = false
let busy = false

function showCamera() {
  playback.pause()
  playback.removeAttribute('src')
  playback.load()
  playback.hidden = review.hidden = back.hidden = true
  review.removeAttribute('src')
  modes.hidden = false
  updateSave()
  filters.hidden = hint.hidden = false
  void applyFilter()
  save.hidden = !gallery.firstChild
  timer.hidden = shutter.hidden = false
  intro.hidden = ready
  shutter.disabled = !ready || busy || loading
  status.textContent = ready ? '카메라 켜짐' : '카메라 대기 중'
  status.classList.toggle('live', ready)
  gallery.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false')
}

function disconnected() {
  ready = false
  message.textContent = '카메라 연결이 끊겼어요. 다시 켜 주세요.'
  if (recording?.state === 'recording') recording.stop()
  if (back.hidden) showCamera()
}

start.onclick = async () => {
  start.disabled = true
  message.textContent = '브라우저에서 카메라 접근을 허용해 주세요.'
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    })
    video.srcObject = stream
    stream.getVideoTracks()[0].onended = disconnected
    await video.play()
    ready = true
    showCamera()
  } catch (error) {
    const stream = video.srcObject as MediaStream | null
    stream?.getTracks().forEach(track => track.stop())
    message.textContent = error instanceof DOMException && error.name === 'NotAllowedError'
      ? '주소창의 사이트 설정에서 카메라를 허용한 후 다시 시도해 주세요.'
      : '카메라 연결 상태와 다른 앱에서 사용 중인지 확인해 주세요.'
  } finally {
    start.disabled = false
  }
}

timer.onclick = () => {
  const enabled = timer.ariaPressed !== 'true'
  timer.ariaPressed = String(enabled)
  timer.querySelector('span')!.textContent = enabled ? '3초' : '끔'
}

function updateSave(target = gallery.firstElementChild) {
  const item = target instanceof HTMLElement && items.get(target)
  save.hidden = !item
  if (item) {
    save.href = item.url
    save.download = item.filename
  } else {
    save.removeAttribute('href')
  }
}

function addItem(url: string, poster: string, extension: string) {
  const clip = extension !== 'jpg'
  const label = (clip ? '동영상 ' : '사진 ') + ++sequence
  const tile = document.createElement('div')
  const open = document.createElement('button')
  const remove = document.createElement('button')
  const image = new Image()
  image.src = poster
  image.alt = label
  open.append(image)
  if (clip) open.className = 'clip'
  remove.className = 'remove'
  remove.textContent = '×'
  remove.ariaLabel = label + ' 삭제'
  tile.append(open, remove)
  items.set(tile, {url, filename: (clip ? 'video-' : 'photo-') + Date.now() + '.' + extension})
  gallery.prepend(tile)
  gallery.scrollLeft = 0
  updateSave()
  open.onclick = () => {
    if (busy || loading || start.disabled) return
    gallery.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false')
    open.ariaPressed = 'true'
    playback.pause()
    playback.hidden = !clip
    review.hidden = clip
    if (clip) {
      playback.src = url
      playback.poster = poster
      void playback.play().catch(() => {})
    } else review.src = url
    back.hidden = false
    modes.hidden = filters.hidden = hint.hidden = effect.hidden = true
    intro.hidden = timer.hidden = shutter.hidden = true
    status.textContent = (clip ? '동영상' : '사진') + ' 보기' + (ready ? ' · 카메라 켜짐' : '')
    updateSave(tile)
  }
  remove.onclick = () => {
    tile.remove()
    items.delete(tile)
    if (open.ariaPressed === 'true') showCamera()
    else if (back.hidden) updateSave()
    if (clip) URL.revokeObjectURL(url)
  }
}

back.onclick = showCamera

function selectMode(isMovie: boolean) {
  movieMode = isMovie
  movie.ariaPressed = String(isMovie)
  photo.ariaPressed = String(!isMovie)
  mic.hidden = !isMovie
  shutter.classList.toggle('movie', isMovie)
  shutter.ariaLabel = isMovie ? '녹화 시작' : '사진 찍기'
}
photo.onclick = () => selectMode(false)
movie.onclick = () => selectMode(true)
mic.onclick = () => {
  mic.ariaPressed = String(mic.ariaPressed !== 'true')
  mic.textContent = mic.ariaPressed === 'true' ? '마이크 켬' : '마이크 끔'
}

function drawCamera(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  if (!effect.hidden) {
    ctx.drawImage(effect, 0, 0, canvas.width, canvas.height)
    return
  }
  const ratio = canvas.width / canvas.height
  const w = Math.min(video.videoWidth, video.videoHeight * ratio)
  const h = w / ratio
  ctx.setTransform(-1, 0, 0, 1, canvas.width, 0)
  ctx.drawImage(video, (video.videoWidth-w)/2, (video.videoHeight-h)/2, w, h, 0, 0, canvas.width, canvas.height)
  ctx.resetTransform()
}

function snapshot() {
  const canvas = document.createElement('canvas')
  const ratio = screen.clientWidth / screen.clientHeight
  const width = Math.min(video.videoWidth, video.videoHeight * ratio, movieMode ? 1280 : Infinity)
  canvas.width = Math.round(width/2)*2
  canvas.height = Math.round(width/ratio/2)*2
  drawCamera(canvas)
  return canvas
}

async function record(audio?: MediaStream) {
  const canvas = snapshot()
  const poster = canvas.toDataURL('image/jpeg', .8)
  const stream = canvas.captureStream(25)
  audio?.getAudioTracks().forEach(track => stream.addTrack(track))
  let frame = 0
  try {
    const mimeType = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t))
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {})
    recording = recorder
    const parts: Blob[] = []
    const started = performance.now()
    function paint() {
      drawCamera(canvas)
      const seconds = Math.floor((performance.now()-started)/1000)
      status.textContent = '● 녹화 중 ' + [Math.floor(seconds/60), seconds%60].map(n => String(n).padStart(2,'0')).join(':')
      frame = requestAnimationFrame(paint)
    }
    await new Promise<void>((resolve, reject) => {
      recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data) }
      recorder.onstop = () => resolve()
      recorder.onerror = reject
      recorder.start()
      shutter.disabled = false
      shutter.ariaLabel = '녹화 중지'
      shutter.classList.add('recording')
      paint()
    })
    if (!parts.length) throw new Error('Empty recording')
    const blob = new Blob(parts, {type: recorder.mimeType || parts[0].type})
    addItem(URL.createObjectURL(blob), poster, blob.type.includes('mp4') ? 'mp4' : 'webm')
  } finally {
    cancelAnimationFrame(frame)
    stream.getTracks().forEach(track => track.stop())
    recording = undefined
    shutter.classList.remove('recording')
    selectMode(true)
    status.textContent = ready ? '카메라 켜짐' : '카메라 대기 중'
  }
}

shutter.onclick = async () => {
  if (recording?.state === 'recording') {
    shutter.disabled = true
    recording.stop()
    return
  }
  if (!ready || busy || loading) return
  busy = filters.disabled = timer.disabled = shutter.disabled = true
  movie.disabled = photo.disabled = mic.disabled = true
  let audio: MediaStream | undefined
  try {
    if (movieMode && (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)) {
      hint.textContent = '이 브라우저에서는 녹화를 지원하지 않아요.'
      return
    }
    if (movieMode && mic.ariaPressed === 'true') {
      try {
        audio = await navigator.mediaDevices.getUserMedia({audio:true})
      } catch {
        hint.textContent = '마이크를 허용하거나 마이크를 끄고 다시 시도해 주세요.'
        return
      }
    }
    if (timer.ariaPressed === 'true') {
      for (let i = 3; i && ready; i--) {
        countdown.value = String(i)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    countdown.value = ''
    if (!ready || !video.videoWidth) return
    if (movieMode) await record(audio)
    else {
      const url = snapshot().toDataURL('image/jpeg', .94)
      addItem(url, url, 'jpg')
      screen.animate([{ opacity: .15 }, { opacity: 1 }], 240)
    }
  } catch (error) {
    console.error(error)
    hint.textContent = '촬영에 실패했어요. 다시 시도해 주세요.'
  } finally {
    audio?.getTracks().forEach(track => track.stop())
    countdown.value = ''
    busy = filters.disabled = timer.disabled = false
    movie.disabled = photo.disabled = mic.disabled = false
    shutter.disabled = !ready || loading
  }
}
