"""Independent source-pixel, geometry and drift gates."""
import sys,json,csv
from pathlib import Path
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
def judge(directory,mutate=False):
 root=Path(__file__).resolve().parents[1]
 truth=Image.open(root/'inputs/cala.png').convert('RGB')
 anchors={(r['view'],r['anchor']):(int(r['x']),int(r['y'])) for r in csv.DictReader((root/'inputs/anchors.csv').open())}
 data=json.loads((directory/'observations.json').read_text('utf8'))
 assert len(data)==6 and len(anchors)==36
 failures=[];count=0;highest=0;drift=0
 for record in data:
  tag=record['name']
  assert len(record['samples'])==6 and len(record['anchors'])==12
  for name,xy in record['anchors'].items():
   expected=anchors[str(record['width']),name]
   delta=max(abs(a-b) for a,b in zip(xy,expected))
   highest=max(highest,delta)
   if delta>2:failures.append((tag,name,delta))
  for i,s in enumerate(record['samples']):
   xy=s['point'];ref='#%02X%02X%02X'%truth.getpixel(tuple(xy))
   if mutate and tag=='1280-1x' and i==2:ref='#00FF00'
   if s['hex']!=ref:failures.append((tag,i,xy,ref,s['hex']))
   count+=1
  delta=max(abs(a-b) for a,b in zip(record['centers'][0],record['centers'][-1]))
  shifted=record['panned']
  assert len(shifted)==3
  for j,factor in enumerate([1,1.5,1]):
   if any(abs(a-b-o*factor)>.01 for a,b,o in zip(shifted[j],record['centers'][j],(47,21))):
    failures.append((tag,'pan position',j))
  delta=max(delta,max(abs(a-b) for a,b in zip(shifted[0],shifted[-1])))
  drift=max(drift,delta)
  if delta>.01:failures.append((tag,'drift',delta))
 print('samples',count,'anchors',12*len(data),'max_axis_css_px',highest,'max_drift_css_px',drift,'failures',len(failures))
 for item in failures:print('FAIL',item)
 return int(bool(failures))
if __name__=='__main__':sys.exit(judge(Path(sys.argv[1]),'--wrong' in sys.argv))
