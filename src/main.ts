import './style.css'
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
const filter = document.querySelector<HTMLButtonElement>('#filter')!
const filters = document.querySelector<HTMLElement>('#filters')!
const hint = document.querySelector('#hint')!
function filterError(error: unknown) {
  console.error(error)
  effect.hidden = true
  filter.ariaPressed = 'false'
  hint.textContent = '필터를 불러오지 못했어요. 다시 눌러 주세요.'
}
const initialize = createFilter(video, effect, filterError)
let loading = false
async function applyFilter() {
  effect.hidden = filter.ariaPressed !== 'true' || !review.hidden
  hint.textContent = effect.hidden ? '기본 카메라' : '양손을 들어 숫자를 움직여 보세요.'
  if (!ready || effect.hidden || loading) return
  loading = shutter.disabled = filter.disabled = true
  hint.textContent = '필터 준비 중…'
  try {
    await initialize()
    hint.textContent = '양손을 들어 숫자를 움직여 보세요.'
  } catch (error) {
    filterError(error)
  } finally {
    loading = filter.disabled = false
    shutter.disabled = !ready || busy || loading
  }
}
filter.onclick = () => {
  filter.ariaPressed = String(filter.ariaPressed !== 'true')
  void applyFilter()
}

let latest: { url: string, filename: string } | undefined
let ready = false
let busy = false

function showCamera() {
  review.hidden = back.hidden = true
  filters.hidden = false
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
  if (review.hidden) showCamera()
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

function capture() {
  // Match the centered object-fit: cover crop and mirrored preview.
  const ratio = screen.clientWidth / screen.clientHeight
  const width = Math.min(video.videoWidth, video.videoHeight * ratio)
  const height = width / ratio
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(video, (video.videoWidth - width) / 2, (video.videoHeight - height) / 2,
    width, height, 0, 0, canvas.width, canvas.height)
  const url = (effect.hidden ? canvas : effect).toDataURL('image/jpeg', .94)
  const filename = 'photo-' + Date.now() + '.jpg'
  latest = { url, filename }
  save.href = url
  save.download = filename
  save.hidden = false
  const button = document.createElement('button')
  const thumb = new Image()
  thumb.src = url
  thumb.alt = '사진 ' + (gallery.childElementCount + 1)
  button.append(thumb)
  button.onclick = () => {
    if (busy || loading || start.disabled) return
    gallery.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false')
    button.ariaPressed = 'true'
    review.src = save.href = url
    save.download = filename
    review.hidden = back.hidden = false
    filters.hidden = effect.hidden = true
    intro.hidden = timer.hidden = shutter.hidden = true
    status.textContent = ready ? '사진 보기 · 카메라 켜짐' : '사진 보기'
    status.classList.toggle('live', ready)
  }
  gallery.prepend(button)
  gallery.scrollLeft = 0
  screen.animate([{ opacity: .15 }, { opacity: 1 }], 240)
}

shutter.onclick = async () => {
  if (!ready || busy) return
  busy = filter.disabled = timer.disabled = shutter.disabled = true
  try {
    if (timer.ariaPressed === 'true') {
      for (let i = 3; i && ready; i--) {
        countdown.value = String(i)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    if (ready && video.videoWidth) capture()
  } finally {
    countdown.value = ''
    busy = filter.disabled = timer.disabled = false
    shutter.disabled = !ready
  }
}
back.onclick = () => {
  showCamera()
  if (latest) {
    save.href = latest.url
    save.download = latest.filename
  }
}
