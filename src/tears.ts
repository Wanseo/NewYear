import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

export function drawTears(ctx: CanvasRenderingContext2D, face: NormalizedLandmark[], time: number) {
  const { width, height } = ctx.canvas
  // Corner pairs run left to right in the mirrored camera frame.
  for (const [left, right, lid] of [[33, 133, 145], [362, 263, 374]]) {
    const dx = (face[right].x - face[left].x) * width
    const dy = (face[right].y - face[left].y) * height
    const span = Math.hypot(dx, dy)
    if (span < 6 || dx <= 0) continue
    ctx.save()
    ctx.translate(face[lid].x * width, face[lid].y * height)
    ctx.rotate(Math.atan2(dy, dx))
    ctx.scale(span, span)
    const swell = .035 * Math.sin(time / 450)
    const water = ctx.createLinearGradient(0, -.05, 0, .38)
    water.addColorStop(0, 'rgba(30,42,64,.66)')
    water.addColorStop(.4, 'rgba(151,203,238,.48)')
    water.addColorStop(.77, 'rgba(218,246,255,.75)')
    water.addColorStop(1, 'rgba(125,177,210,.72)')
    ctx.beginPath()
    ctx.moveTo(-.39,-.09)
    ctx.quadraticCurveTo(0,.035,.39,-.09)
    ctx.bezierCurveTo(.49,.17,.31,.36+swell,0,.36+swell)
    ctx.bezierCurveTo(-.31,.36+swell,-.49,.17,-.39,-.09)
    ctx.fillStyle = water
    ctx.fill()
    ctx.lineWidth = .025
    ctx.strokeStyle = 'rgba(55,70,85,.5)'
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.ellipse(-.19,.052,.085,.046,-.28,0,Math.PI*2)
    ctx.ellipse(.19,.065,.043,.04,0,0,Math.PI*2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-.23,.215+swell)
    ctx.quadraticCurveTo(-.06,.33+swell,.19,.235+swell)
    ctx.strokeStyle = '#ffffffce'
    ctx.lineCap = 'round'
    ctx.lineWidth = .036
    ctx.stroke()
    ctx.restore()
  }
}
