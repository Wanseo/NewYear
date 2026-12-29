export function sunset(w: number, h: number) {
  const scene = document.createElement('canvas')
  scene.width = w
  scene.height = h
  const c = scene.getContext('2d')!
  let seed = 127
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const sky = c.createLinearGradient(0,0,0,h)
  for (const [i,color] of ['#746694','#bc8397','#ff9462','#ffb035','#ff9e50','#8c6984','#474568','#2d304d','#202237'].entries())
    sky.addColorStop(i/8,color)
  c.fillStyle = sky
  c.fillRect(0,0,w,h)
  const x = w*.21, y = h*.365
  const glow = c.createRadialGradient(x,y,0,x,y,h*.34)
  ;['#fffdeb','#ffdc42','#ffab00aa','#ff843000'].forEach((v,i)=>glow.addColorStop([0,.15,.43,1][i],v))
  c.fillStyle = glow
  c.fillRect(0,0,w,h)
  function oval(a:number,b:number,r:number,s:number,color:string) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(a,b,r,s,0,0,Math.PI*2)
    c.fill()
  }
  for(const [a,b,size] of [[.04,.16,.17],[.31,.09,.14],[.7,.04,.1],[.95,.18,.22],[.62,.24,.11],[.15,.285,.12]]) {
    for(let i=0;i<42;i++){
      const t = rnd()-.5
      oval((a+t*size)*w,(b+Math.abs(t)*.035+rnd()*.02)*h,rnd()*w*.055,h*rnd()*.014,'#ffb36755')
    }
  }
  c.shadowBlur=h*.028
  c.shadowColor='#fffbbb'
  oval(x,y,h*.036,h*.036,'#fffbea')
  c.shadowBlur=0
  for(let i=0;i<3;i++){
    c.fillStyle=['#aa6869','#765768','#423e56'][i]
    c.beginPath()
    c.moveTo(0,h*.515)
    for(let j=0;j<=w;j++){
      const u=j/w
      c.lineTo(j,h*(.427+i*.029+.024*Math.sin(u*16+i)+.011*Math.sin(u*35-i)+.003*Math.sin(u*91)+rnd()*.003))
    }
    c.lineTo(w,h*.515)
    c.fill()
  }
  for(let i=0;i<2300;i++){
    const t=rnd()
    oval(rnd()*w,h*(.515+t*.49),rnd()*w*.042,h*.0015,rnd()>.5?'#ffc99225':'#39274922')
    if(i<380) oval(x+(rnd()-rnd())*w*(.06+t*.17),h*(.515+t*.46),rnd()*w*.036,h*.002,'rgba(255,215,94,'+(.7*(1-t))+')')
  }
  for(let i=0;i<2500;i++){
    const u=rnd()
    oval(w*u,h*(1.04-.25*Math.pow(2*u-1,2)+rnd()*.19),h*rnd()*.026,h*rnd()*.03,['#262635','#35302d','#504127','#84602f'][Math.floor(rnd()**2*4)])
  }
  // Reduce the landscape to square pixels and a limited sunset palette.
  const pixel = Math.min(w,h)/112
  const small = document.createElement('canvas')
  small.width = Math.round(w/pixel)
  small.height = Math.round(h/pixel)
  const pen = small.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(scene,0,0,small.width,small.height)
  const pixels = pen.getImageData(0,0,small.width,small.height)
  for (let i=0; i<pixels.data.length; i+=4) {
    for (let j=i; j<i+3; j++) pixels.data[j] = Math.round(pixels.data[j]/12)*12
  }
  pen.putImageData(pixels,0,0)
  return small
}
