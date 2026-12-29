function makePlane(frame, image) {
  const source = document.createElement('canvas')
  const ctx = source.getContext('2d',{willReadFrequently:true})
  source.width = image.naturalWidth
  source.height = image.naturalHeight
  ctx.drawImage(image,0,0)
  let scale=1, panX=0, panY=0
  function bounds(){
    const w=source.width*scale,h=source.height*scale
    return {left:(frame.clientWidth-w)/2+panX*scale,top:(frame.clientHeight-h)/2+panY*scale,w,h,scale,panX,panY}
  }
  function locate(e){
    const rect=frame.getBoundingClientRect(), b=bounds()
    const x=Math.floor((e.clientX-rect.left-b.left)/scale)
    const y=Math.floor((e.clientY-rect.top-b.top)/scale)
    if(x<0||x>=source.width||y<0||y>=source.height)return null
    return {x,y,rgb:[...ctx.getImageData(x,y,1,1).data].slice(0,3)}
  }
  function draw(){
    const b=bounds()
    Object.assign(image.style,{left:b.left+'px',top:b.top+'px',width:b.w+'px',height:b.h+'px'})
  }
  function pan(x,y){
    // Keep the viewport center inside the image, even at minimum zoom.
    panX=Math.max(-419,Math.min(419,x))
    panY=Math.max(-269,Math.min(269,y))
    draw()
  }
  draw()
  return {bounds,locate,pan,zoom(step){scale=Math.min(2.5,Math.max(.5,scale+step*.25));draw()},
    reset(){scale=1;pan(0,0)}}
}
