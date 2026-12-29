import { drawTears } from './tears'
import { sunset } from './sunset'
import loader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import binary from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'

async function load() {
  const { FaceLandmarker, HandLandmarker, ImageSegmenter, FilesetResolver } = await import('@mediapipe/tasks-vision')
  const root = import.meta.env.BASE_URL + 'models/'
  const files = await FilesetResolver.isSimdSupported()
    ? {wasmLoaderPath: loader, wasmBinaryPath: binary}
    : {wasmLoaderPath: (await import('@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url')).default,
       wasmBinaryPath: (await import('@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url')).default}
  const segment = await ImageSegmenter.createFromOptions(files,{
    baseOptions:{modelAssetPath:root+'selfie.tflite'}, runningMode:'VIDEO', outputConfidenceMasks:true,
  })
  const hands = await HandLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:root+'hands.task'}, runningMode:'VIDEO', numHands:2,
  })
  const face = await FaceLandmarker.createFromOptions(files, {
    baseOptions: {modelAssetPath:root+'face.task'}, runningMode:'VIDEO', numFaces:1,
  })
  return {segment,hands,face}
}

export function createFilter(video: HTMLVideoElement, canvas: HTMLCanvasElement, onError: (error: unknown) => void, getMode: () => string) {
  const ctx = canvas.getContext('2d')!
  const frame = document.createElement('canvas')
  const f = frame.getContext('2d')!
  const mask = document.createElement('canvas')
  const m = mask.getContext('2d')!
  const positions = [{x:.27,y:.74},{x:.84,y:.68}]
  let models: Awaited<ReturnType<typeof load>> | undefined
  let background: HTMLCanvasElement
  let last = -100
  function render(time:number) {
    if (canvas.hidden || document.hidden || !canvas.clientWidth) return
    const ratio = canvas.clientWidth/canvas.clientHeight
    const w = Math.round(Math.min(1280,1080*ratio)), h = Math.round(w/ratio)
    if (!background || canvas.width!==w || canvas.height!==h) {
      canvas.width = frame.width = w
      canvas.height = frame.height = h
      background = sunset(w,h)
    }
    const mode = getMode()
    const scenery = mode === 'all' || mode === 'sunset'
    const numbers = mode === 'all' || mode === 'numbers'
    const tears = mode === 'all' || mode === 'tears'
    ctx.imageSmoothingEnabled = false
    if (scenery) ctx.drawImage(background,0,0,w,h)
    else {
      ctx.fillStyle = '#39363f'
      ctx.fillRect(0,0,w,h)
    }
    ctx.imageSmoothingEnabled = true
    const size=Math.min(h*.235,w*.195)
    ctx.font='900 '+size+'px "Arial Black", Arial, sans-serif'
    const prefixWidth = ctx.measureText('202').width
    const digitWidth = ctx.measureText('6').width
    const left = Math.max(.02*w, .27*w-(prefixWidth+digitWidth)/2)
    const home = {x:(left+prefixWidth+digitWidth/2)/w, y:.74}
    if (!models) Object.assign(positions[0], home)
    const targets = [home, {x:.84,y:.68-.052*Math.sin(time/520)}]
    if (models && video.readyState>=2) {
      const sw = Math.min(video.videoWidth,video.videoHeight*ratio), sh = sw/ratio
      f.setTransform(-1,0,0,1,w,0)
      f.drawImage(video,(video.videoWidth-sw)/2,(video.videoHeight-sh)/2,sw,sh,0,0,w,h)
      f.resetTransform()
      const face = tears && models.face.detectForVideo(frame,time).faceLandmarks[0]
      const points = numbers ? models.hands.detectForVideo(frame,time).landmarks.map(hand=>hand[9]).sort((a,b)=>a.x-b.x) : []
      points.forEach((p,i)=>{
        const side = points.length===2 ? i : Number(p.x>.5)
        targets[side]={x:p.x,y:p.y-.09}
      })
      if (scenery) {
        models.segment.segmentForVideo(frame,time,result=>{
          const data = result.confidenceMasks![0]
          if(mask.width!==data.width || mask.height!==data.height) {
            mask.width=data.width
            mask.height=data.height
          }
          const pixels=m.createImageData(mask.width,mask.height)
          const confidence=data.getAsFloat32Array()
          for(let i=0;i<confidence.length;i++) pixels.data[4*i+3]=(confidence[i]-.22)*460
          m.putImageData(pixels,0,0)
        })
        f.globalCompositeOperation='destination-in'
        f.drawImage(mask,0,0,w,h)
        f.globalCompositeOperation='source-over'
      }
      ctx.drawImage(frame,0,0)
      if (face) drawTears(ctx,face,time)
    }
    if (!numbers) return
    ctx.save()
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle='#fff0dc'
    ctx.shadowColor='#43211c88'
    ctx.shadowBlur=size*.06
    ctx.shadowOffsetY=size*.045
    ctx.fillText('202',left+prefixWidth/2,h*home.y)
    positions.forEach((p,i)=>{
      const label=i?'7':'6'
      const margin=ctx.measureText(label).width/2/w+.02
      p.x+=(Math.max(margin,Math.min(1-margin,targets[i].x))-p.x)*.44
      p.y+=(Math.max(.13,Math.min(.88,targets[i].y))-p.y)*.44
      ctx.fillText(label,w*p.x,h*p.y)
    })
    ctx.restore()
  }
  function loop(time:number) {
    if(time-last>40) {
      last=time
      try { render(time) } catch (error) { onError(error) }
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  return async () => {
    models ??= await load()
    last = Math.max(last + 1, performance.now())
    render(last)
  }
}
