'use strict'
const $=id=>document.getElementById(id)
const windows=[$('doc'),$('picker'),$('palette')]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const px=n=>n+'px'
function mark(el,key) {
  el.querySelector('svg')?.remove()
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="'+strokes[key]+'"/></svg>')
}
document.querySelectorAll('[data-mark]').forEach(el=>mark(el,el.dataset.mark))
let timer
function note(msg){
  clearTimeout(timer)
  document.querySelector('output').textContent=msg
  timer=setTimeout(()=>document.querySelector('output').textContent='',2200)
}
function hex(rgb){return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()}
const parse=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16))
let rgb=parse(theme.accent),h=0,s=0,v=0
let palette=theme.palette.slice(),past=[],future=[]
let point={x:506,y:134},plane,mode='pick'
function hsv(){
  const [r,g,b]=rgb.map(x=>x/255),min=Math.min(r,g,b),max=Math.max(r,g,b),d=max-min
  v=max;s=max?d/max:0
  if(d)h=(((max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)+6)%6)/6
}
function fromHSV(){
  const f=k=>{const n=(k+6*h)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(n,4-n,1))))}
  return [f(5),f(3),f(1)]
}
function renderValues(){
  $('picker').style.setProperty('--hue','hsl('+h*360+' 100% 50%)')
  $('sv').firstChild.style.cssText='left:'+100*s+'%;top:'+100*(1-v)+'%;background:'+hex(rgb)
  $('hue').firstChild.style.left=h*100+'%'
  $('chip').style.background=$('hex').value=hex(rgb)
  ;['r','g','b'].forEach((k,i)=>$(k).value=rgb[i])
  document.querySelectorAll('#tiles button').forEach(el=>el.classList.toggle('active',el.title===hex(rgb)))
}
function selectColor(val,sample=null,preserve=false){
  rgb=val;point=sample
  if(!preserve)hsv()
  renderValues();guides()
}
function renderTiles(){
  $('tiles').replaceChildren()
  for(const c of palette){
    const tile=document.createElement('button')
    tile.title=c;tile.style.background=c;tile.onclick=()=>selectColor(parse(c))
    $('tiles').append(tile)
  }
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  renderValues()
}
$('add').onclick=()=>{
  if(palette.includes(hex(rgb)))return note('Already in palette')
  past.push(palette);future=[];palette=[hex(rgb),...palette.slice(0,9)]
  renderTiles();note('Color added')
}
function historyStep(a,b){if(a.length){b.push(palette);palette=a.pop();renderTiles()}}
$('undo').onclick=()=>historyStep(past,future)
$('redo').onclick=()=>historyStep(future,past)
$('export').onclick=()=>{
  const a=document.createElement('a')
  a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({space:'sRGB',colors:palette},null,2))
  a.download='summer-coast.json';a.click()
}
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(hex(rgb));note('HEX copied')}
  catch{$('hex').select();note('Select and press Ctrl+C')}
}
for(const input of document.querySelectorAll('input')){
  input.addEventListener('focus',()=>input.select())
  input.onkeydown=e=>{
    if(e.key==='Escape'){renderValues();input.blur()}
    if(e.key==='Enter')input.blur()
  }
  input.onchange=()=>{
    const val=input.value.trim(),next=rgb.slice()
    if(input.id==='hex'&&/^#?[0-9a-f]{6}$/i.test(val))selectColor(parse('#'+val.replace('#','')))
    else if(input.id!=='hex'&&/^\d{1,3}$/.test(val)&&+val<=255){
      next['rgb'.indexOf(input.id)]=+val;selectColor(next)
    }else{renderValues();note('Invalid value · previous color restored')}
  }
}
function setPos(el,x,y){el.style.left=px(x);el.style.top=px(y)}
function keep(el,x,y){
  setPos(el,clamp(x,64,innerWidth-el.offsetWidth),clamp(y,64,innerHeight-36-el.offsetHeight))
}
function avoid(){
  if(!point)return
  const t=$('target').getBoundingClientRect(),x=t.x+22,y=t.y+22,f=$('frame').getBoundingClientRect()
  if(x<f.x||x>=f.right||y<f.top||y>=f.bottom)return
  for(const win of windows.slice(1)){
    const a=win.getBoundingClientRect()
    if(a.right<=x-22||a.x>=x+22||a.bottom<=y-22||a.y>=y+22)continue
    const opts=[[x+23,a.y],[x-23-a.width,a.y],[a.x,y+23],[a.x,y-23-a.height]]
    const distance=([u,w])=>Math.hypot(u-a.x,w-a.y)
    const dest=opts.filter(([u,w])=>u>=64&&w>=64&&u+a.width<=innerWidth&&w+a.height<=innerHeight-36).sort((u,w)=>distance(u)-distance(w))[0]
    if(dest)setPos(win,...dest)
  }
}
function ruler(el,start,max,z,sample,horizontal){
  const nodes=document.createDocumentFragment()
  function tick(pos,size,name){
    const el=document.createElement('i')
    el.className=name
    el.style[horizontal?'left':'top']=px(pos)
    el.style[horizontal?'height':'width']=size
    nodes.append(el)
    return el
  }
  for(let i=0;i<=max;i+=10){
    const a=tick(start+i*z,i%50?'4px':'8px','tick')
    if(i%100===0){const label=document.createElement('span');label.textContent=i;a.append(label)}
  }
  if(sample!=null)tick(start+sample*z,'100%','guide')
  el.replaceChildren(nodes)
}
function guides(){
  const b=plane.bounds()
  $('target').style.display=point?'':'none'
  if(point)setPos($('target'),b.left+point.x*b.scale,b.top+point.y*b.scale)
  $('locX').textContent='X   '+(point?.x??'—')
  $('locY').textContent='Y   '+(point?.y??'—')
  $('state').textContent=point?({pick:'Eyedropper',hand:'Hand',zoom:'Zoom'})[mode]:'Custom'
  ruler($('rx'),b.left,840,b.scale,point?.x,true)
  ruler($('ry'),b.top,540,b.scale,point?.y,false)
  $('percent').textContent=Math.round(b.scale*100)+'%'
  $('thirds').style.cssText='left:'+px(b.left)+';top:'+px(b.top)+';width:'+px(b.w)+';height:'+px(b.h)
  avoid()
}
function fold(win,yes){
  win.classList.toggle('folded',yes)
  const btn=win.querySelector('button')
  mark(btn,yes?'plus':'minus')
  btn.title=(yes?'Expand ':'Collapse ')+win.getAttribute('aria-label')
  keep(win,win.offsetLeft,win.offsetTop);avoid()
}
function front(win){
  const order=windows.filter(w=>w!==win).sort((a,b)=>+a.style.zIndex- +b.style.zIndex)
  order.concat(win).forEach((w,i)=>w.style.zIndex=i+1)
}
function arrange(){
  const W=innerWidth,H=innerHeight
  const gap=W>=1410?32:W>=1340?26:18
  const w=2*Math.floor((W-344-3*gap)/2)-(W<1340?2:0)
  const y=H>=856?96:H>=792?84:78
  const height=608+2*Math.round(Math.min(34,(H-768)*.1875+Math.max(0,H-800)*.0925))
  $('doc').style.width=px(w);$('doc').style.height=px(height)
  setPos($('doc'),64+gap,y)
  for(const [i,win] of windows.slice(1).entries()){
    fold(win,false);setPos(win,W-280-gap,y+i*388)
  }
  windows.forEach((w,i)=>w.style.zIndex=i+1)
  $('bar').style.left=px(64+gap+w/2-90)
  resetView()
}
function resetView(){plane.reset();guides()}
function zoom(n){plane.zoom(n);guides()}
function choose(k){
  mode=k
  for(const id of ['pick','hand','zoom'])$(id).classList.toggle('on',id===mode)
  $('frame').style.cursor=({pick:'crosshair',hand:'grab',zoom:'zoom-in'})[k]
  guides()
}
function snap(el,x,y){
  const w=el.offsetWidth,h=el.offsetHeight
  const u=[64,innerWidth-w],v=[64,innerHeight-36-h]
  for(const other of windows.filter(a=>a!==el)){
    const b=other.getBoundingClientRect()
    if(y<b.bottom&&y+h>b.top)u.push(b.right+12,b.left-w-12)
    if(x<b.right&&x+w>b.left)v.push(b.bottom+12,b.top-h-12)
  }
  function nearest(x,arr){return arr.filter(t=>Math.abs(t-x)<=12).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0]??x}
  keep(el,nearest(x,u),nearest(y,v));avoid()
}
let gesture
function drag(e,move,cancel){
  e.target.setPointerCapture(e.pointerId)
  gesture={id:e.pointerId,move,cancel}
}
function cancelDrag(){
  const g=gesture;gesture=null;g?.cancel()
}
window.onpointercancel=cancelDrag
window.onpointermove=e=>{if(e.pointerId===gesture?.id)gesture.move(e)}
window.onpointerup=e=>{if(e.pointerId===gesture?.id)gesture=null}
function snapshot(){
  const positions=windows.map(w=>[w,w.offsetLeft,w.offsetTop])
  return ()=>positions.forEach(row=>setPos(...row))
}
function wire(){
  for(const w of windows){
    w.onpointerdown=e=>{
      front(w)
      if(e.button||e.target.closest('button')||!e.target.closest('.title'))return
      const dx=e.clientX-w.offsetLeft,dy=e.clientY-w.offsetTop
      drag(e,m=>snap(w,m.clientX-dx,m.clientY-dy),snapshot())
    }
    const button=w.querySelector('.collapse')
    if(button)button.onclick=()=>fold(w,!w.classList.contains('folded'))
  }
  for(const id of ['sv','hue'])$(id).onpointerdown=e=>{
    const rect=$(id).getBoundingClientRect(),old=[rgb,point,h,s,v]
    const change=m=>{
      const u=clamp((m.clientX-rect.x)/rect.width,0,1)
      if(id==='hue')h=u
      else{s=u;v=1-clamp((m.clientY-rect.y)/rect.height,0,1)}
      selectColor(fromHSV(),null,true)
    }
    drag(e,change,()=>{[rgb,point,h,s,v]=old;selectColor(rgb,point,true)})
    change(e)
  }
  $('frame').onpointerdown=e=>{
    if(e.button)return
    if(mode==='zoom')return zoom(e.altKey?-1:1)
    if(mode==='hand'){
      const b=plane.bounds(),restore=snapshot()
      return drag(e,m=>{plane.pan(b.panX+(m.clientX-e.clientX)/b.scale,b.panY+(m.clientY-e.clientY)/b.scale);guides()},()=>{restore();plane.pan(b.panX,b.panY);guides()})
    }
    const sample=plane.locate(e)
    if(sample)selectColor(sample.rgb,{x:sample.x,y:sample.y})
  }
  $('frame').onwheel=e=>{e.preventDefault();if(e.deltaY&&!gesture)zoom(-Math.sign(e.deltaY))}
  for(const k of ['pick','hand','zoom'])$(k).onclick=()=>choose(k)
  $('grid').onclick=()=>{$('thirds').hidden=!$('thirds').hidden;$('grid').classList.toggle('on',!$('thirds').hidden)}
  $('layout').onclick=arrange
  $('reset').onclick=$('fit').onclick=resetView
  $('plus').onclick=()=>zoom(1);$('minus').onclick=()=>zoom(-1)
  const dialog=document.querySelector('dialog')
  $('help').onclick=()=>dialog.showModal()
  $('close').onclick=()=>dialog.close()
  window.onresize=()=>{cancelDrag();arrange()}
  window.onkeydown=e=>{
    if(e.target.tagName==='INPUT'||dialog.open)return
    const k=e.key.toLowerCase()
    if(k==='escape')return cancelDrag()
    if(gesture)return
    const id=e.ctrlKey?({z:'undo',y:'redo'})[k]:({i:'pick',h:'hand',z:'zoom',g:'grid','+':'plus','=':'plus','-':'minus','0':'fit',r:'layout','?':'help'})[k]
    if(id){e.preventDefault();$(id).click()}
  }
}
$('art').decode().then(()=>{
  plane=makePlane($('frame'),$('art'))
  hsv();renderTiles();arrange();wire()
  document.body.dataset.ready='yes'
}).catch(err=>{note('Could not read image · open the Node preview');console.error(err)})
