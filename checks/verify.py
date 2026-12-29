"""Run from the task root. A new evidence directory is required."""
import sys,csv,json,io,platform,datetime,hashlib,subprocess as sp
from importlib.metadata import version
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8",line_buffering=True)
assert __debug__
out=Path(sys.argv[1]);out.mkdir()
root=Path.cwd()
exe=sys.argv[2] if len(sys.argv)>2 else None
errors=[];records=[];measure=[];metrics=[]
now=lambda:datetime.datetime.now().astimezone().isoformat()
print(now(),platform.system(),platform.version(),'Python',platform.python_version(),'Pillow',version('Pillow'),'Playwright',version('playwright'))
print('checks/verify.py',hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
print('node',sp.check_output(['node','-v'],text=True).strip())
for file in sorted(Path('reference').glob('*')):
 print(hashlib.sha256(file.read_bytes()).hexdigest(),file.as_posix())
expected={(int(r['view']),r['anchor']):[int(r['x']),int(r['y'])] for r in csv.DictReader(open('inputs/anchors.csv'))}
palette=json.loads(Path('inputs/tokens.json').read_bytes())['palette']
truth=Image.open('inputs/cala.png').convert('RGB')
def box(sel):
 a=p.locator(sel).bounding_box()
 assert a,sel
 return a['x'],a['y'],a['width'],a['height']
def xy(sel,u=0,v=0):
 x,y,w,h=box(sel);return [x+u*w,y+v*h]
def close(a,b,t=.01):assert max(abs(x-y) for x,y in zip(a,b))<=t,(a,b)
def drag(x,y,u,v,cancel=False):
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(u,v,steps=4)
 if cancel:p.keyboard.press('Escape')
 p.mouse.up()
def color():return p.input_value('#hex')
def tiles():return p.locator('#tiles button').evaluate_all('a=>a.map(b=>b.title)')
def enter(sel,value):
 p.fill(sel,value);p.press(sel,'Enter')
def no_cover():
 x,y=xy('#target',.5,.5)
 for sel in ['#picker','#palette']:
  a,b,w,h=box(sel)
  assert x+22<=a or x-22>=a+w or y+22<=b or y-22>=b+h,(x,y,sel,a,b,w,h)
def shot(name):
 return p.screenshot(path=out/(name+'.png'),timeout=30000)
def test_actions():
 key=p.keyboard.press;click=p.mouse.click
 pos=xy('#picker')
 drag(pos[0]+90,pos[1]+20,575,200)
 no_cover()
 assert xy('#picker')!=pos
 assert p.evaluate("document.elementFromPoint(...['left','top'].map(k=>document.querySelector('#picker').getBoundingClientRect()[k]+10)).closest('section').id")=='picker'
 shot('avoid')
 key('r')
 drag(1080,490,615,200)
 no_cover();assert xy('#palette')!=[982,472]
 key('r')
 drag(1072,104,1086,90);close(xy('#picker'),[1000,64])
 key('r')
 drag(1072,104,1068,130);close(xy('#picker'),[974,110])
 drag(1064,130,850,130,True);close(xy('#picker'),[974,110])
 key('r')
 drag(200,100,185,85);close(xy('#doc'),[64,64])
 assert box('#doc')[2:]==(880,620)
 key('r');drag(1072,104,835,190);assert p.evaluate("document.elementFromPoint(800,250).closest('section').id")=='picker'
 click(300,110);assert p.evaluate("document.elementFromPoint(800,250).closest('section').id")=='doc'
 key('r')
 for sel in ['#picker','#palette']:
  before=box(sel)
  p.click(sel+' .collapse');assert box(sel)[3]==44
  p.click(sel+' .collapse');assert box(sel)==before
 print('F1 PASS avoid both, front, desk snap, neighbor snap, cancel, restore, collapse')
 key('h');drag(501,402,548,423)
 close(xy('#art'),[159,177])
 close([xy('#rx i:first-child')[0],xy('#ry i:first-child')[1]],[159,177])
 key('+');key('+');key('-');key('-');close(xy('#art'),[159,177])
 drag(501,402,612,412,True);close(xy('#art'),[159,177])
 key('0');key('i');before=color();click(106,200);assert color()==before
 key('z');click(430,420);assert box('#art')[2]==1050
 p.keyboard.down('Alt');click(430,420);p.keyboard.up('Alt');assert box('#art')[2]==840
 for _ in range(8):key('+')
 assert box('#art')[2]==2100
 for _ in range(10):key('-')
 assert box('#art')[2]==420
 key('0');key('i');p.mouse.move(430,420);p.mouse.wheel(0,-120);p.wait_for_function("document.getElementById('percent').textContent==='125%'");key('0');key('g');assert p.is_visible('#thirds');key('g');assert not p.is_visible('#thirds')
 key('?');assert p.is_visible('dialog');key('Escape');p.wait_for_selector('dialog',state='hidden')
 click(951.4,695.4);assert color()=='#%02X%02X%02X'%truth.getpixel((839,539))
 click(112.4,156.4);assert color()=='#%02X%02X%02X'%truth.getpixel((0,0))
 print('F2 PASS pan, ruler, empty margin, tools, limits, grid, help')
 enter('#hex','1279ab');assert color()=='#1279AB' and not p.is_visible('#target')
 enter('#g','256');assert color()=='#1279AB' and p.input_value('#g')=='121'
 enter('#hex','123!');assert color()=='#1279AB'
 enter('#b','12');assert color()=='#12790C'
 click(1122,304);click(1122,214);assert color()=='#408080',color()
 click(1146,304);assert color()=='#405980',color()
 p.click('#tiles button:nth-child(2)');assert color()==palette[1]
 p.click('#add');assert tiles()==palette and 'Already' in p.inner_text('output')
 enter('#hex','113355');p.click('#add');new=['#113355']+palette[:9];assert tiles()==new
 key('Control+z');assert tiles()==palette
 key('Control+y');assert tiles()==new
 key('r');assert tiles()==new
 key('Control+z');enter('#hex','0B2345');p.click('#add')
 assert p.is_disabled('#redo')
 with p.expect_download() as saved:p.click('#export')
 saved.value.save_as(out/'summer-coast.json')
 actual=json.loads((out/'summer-coast.json').read_bytes())
 assert actual==dict(space='sRGB',colors=['#0B2345']+palette[:9])
 p.click('#copy');p.wait_for_function("document.querySelector('output').textContent.includes('Ctrl+C') || document.querySelector('output').textContent==='HEX copied'")
 print('F3 PASS HSV, RGB, HEX, invalid, history, duplicate, export, copy:',p.inner_text('output'))
 key('Escape');click(502.5,370.5);assert color()=='#FFC797' and p.is_visible('#target')
def run(W,H,D):
 global p
 tag=f'{W}-{D}x'
 p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=D,accept_downloads=True)
 p.set_default_timeout(8000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 def local(route):
  u=route.request.url
  if u.startswith(url) or u.startswith('file:'):route.continue_()
  else:errors.append(u);route.abort()
 p.route('**/*',local)
 p.goto((root/f'inputs/{W}.svg').as_uri(),timeout=30000)
 p.wait_for_function('document.querySelector("image")!=null')
 p.evaluate("async()=>{const img=new Image();img.src=document.querySelector('image').getAttribute('href');await img.decode()}")
 master=Image.open(io.BytesIO(p.screenshot())).convert('RGB')
 p.goto(url,timeout=30000);p.wait_for_selector('body[data-ready]')
 p.context.set_offline(True)
 assert p.evaluate('devicePixelRatio')==D and p.evaluate('!navigator.onLine')
 screenshot=Image.open(io.BytesIO(shot(tag))).convert('RGB')
 assert master.size==screenshot.size==(W*D,H*D)
 diff=ImageChops.difference(master,screenshot)
 hist=diff.histogram()
 mae=sum((i%256)*count for i,count in enumerate(hist))/(W*H*D*D*3)
 peak=ImageChops.lighter(ImageChops.lighter(diff.getchannel(0),diff.getchannel(1)),diff.getchannel(2))
 percent=sum(peak.histogram()[17:])*100/(W*H*D*D)
 diff.point(lambda x:min(255,4*x)).save(out/(tag+'-diff.png'),compress_level=2)
 Image.blend(master,screenshot,.5).save(out/(tag+'-overlay.png'),compress_level=2)
 metrics.append([tag,round(mae,5),round(percent,5)])
 assert percent<3 and mae<3,(mae,percent)
 del diff,peak,master,screenshot
 import gc;gc.collect()
 anchors=dict(rail=xy('aside',1),window=xy('#doc'),windowBR=xy('#doc',1,1),viewport=xy('#frame'),origin=xy('#art'),artBR=xy('#art',1,1),sample=xy('#target',.5,.5),inspector=xy('#picker'),spectrum=xy('#sv'),palette=xy('#palette'),zoom=xy('#bar',.5,.5),footer=xy('footer'))
 for k,val in anchors.items():
  target=expected[W,k]
  measure.append([tag,k,*target,*val,val[0]-target[0],val[1]-target[1]])
  close(val,target,2)
 centers=[];samples=[]
 for scale,btn in [(1,None),(1.5,'#plus'),(1,'#minus')]:
  if btn:
   for _ in range(2):p.click(btn)
  center=[expected[W,'origin'][0]+420,expected[W,'origin'][1]+270]
  centers.append(xy('#art',.5,.5));close(centers[-1],center)
  assert box('#art')[2:]==(840*scale,540*scale)
  close([xy('#rx i:nth-child(11)')[0],xy('#ry i:nth-child(11)')[1]],[a+100*scale for a in xy('#art')])
  close([xy('#rx i:first-child')[0],xy('#ry i:first-child')[1]],xy('#art'))
  for x,y in [(390,214),(506,134)]:
   u=center[0]+(x-420)*scale;v=center[1]+(y-270)*scale
   p.mouse.click(u+.4,v+.4)
   value=color();rgb=[int(p.input_value('#'+k)) for k in 'rgb']
   assert rgb==list(truth.getpixel((x,y))) and value=='#%02X%02X%02X'%tuple(rgb)
   assert [int(p.inner_text(sel).split()[-1]) for sel in ['#locX','#locY']]==[x,y]
   close(xy('#target',.5,.5),[u,v]);no_cover()
   close([xy('#rx .guide')[0],xy('#ry .guide')[1]],[u,v])
   samples.append(dict(point=[x,y],screen=[u+.4,v+.4],zoom=scale,hex=value,rgb=rgb))
   if scale==1.5 and x==390:shot(tag+'-150')
 p.keyboard.press('h')
 drag(501,402,548,423)
 shifted=[xy('#art',.5,.5)]
 close(shifted[0],[center[0]+47,center[1]+21])
 for button,z in [('#plus',1.5),('#minus',1)]:
  p.click(button);p.click(button)
  assert box('#art')[2:]==(840*z,540*z)
  shifted.append(xy('#art',.5,.5))
  close(shifted[-1],[center[0]+47*z,center[1]+21*z])
 close(shifted[0],shifted[-1])
 p.keyboard.press('0');p.keyboard.press('i');close(xy('#art',.5,.5),center)
 print(tag,'panned centers 100/150/100',shifted)
 records.append(dict(name=tag,width=W,anchors=anchors,centers=centers,panned=shifted,samples=samples))
 print(tag,'offline',len(samples),'samples','center',centers,'MAE / >16%',metrics[-1][1:])
 if W==1280 and D==1:test_actions()
 assert not errors,errors
 p.close()
def table(name,header,data):
 with (out/name).open('x',newline='') as f:csv.writer(f).writerows([header,*data])
with sync_playwright() as pw:
 server=sp.Popen(['node','serve.mjs'],cwd='reference',stdout=sp.PIPE,stdin=sp.PIPE,text=True)
 try:
  url=server.stdout.readline().strip();assert url.startswith('http://127.0.0.1:')
  print('reference > node serve.mjs | bound to loopback')
  b=pw.chromium.launch(executable_path=exe,headless=True,args=['--disable-gpu','--renderer-process-limit=1','--num-raster-threads=1','--disable-background-networking'])
  print('Chromium',b.version)
  for W,H in [(1280,800),(1366,768),(1440,900)]:
   for D in (1,2):run(W,H,D)
  b.close()
 finally:
  server.stdin.write('close\n');server.stdin.close()
  print('server exit',server.wait(timeout=10));assert server.returncode==0
table('anchors.csv','view,key,designX,designY,pageX,pageY,dx,dy'.split(','),measure)
table('pixels.csv',['view','meanAbsoluteChannelError','pctMaxDeltaAbove16'],metrics)
(out/'observations.json').write_text(json.dumps(records,indent=2),encoding='utf8')
for args,expected_code in [([],0),(['--wrong'],1)]:
 cmd=['python','-B','checks/judge.py',str(out)]+args
 print(' '.join(cmd))
 code=sp.run(cmd,timeout=30).returncode
 print('judge exit',code);assert code==expected_code
print(now(),'page/console errors',len(errors),'PASS')
