import csv,json,hashlib,sys
from pathlib import Path
def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
for manifest in ['SHA256SUMS','RESULTS.sha256']:
 for line in Path(manifest).read_text().splitlines():
  h,p=line.split('  ')
  assert digest(p)==h
directory=Path(sys.argv[1] if len(sys.argv)>1 else 'first-run')
fresh=json.loads(Path('frozen/cases.json').read_text())
with open('scores.csv' if directory.name=='first-run' else 'replay.csv','w',newline='') as f:
 w=csv.writer(f)
 w.writerow(['suite','version','id','topic','text','checks','expected','actual','correct','status','reason'])
 for suite,cases in [('v1',json.loads(Path('frozen/v1.json').read_text())),('v2',json.loads(Path('frozen/v2.json').read_text())),('v3',json.loads(Path('frozen/v3.json').read_text())),('v4',json.loads(Path('frozen/v4.json').read_text())),('v5',json.loads(Path('frozen/v5.json').read_text())),('fresh',fresh)]:
  for version in ['before','after']:
   rows=json.loads((directory/(version+'-'+suite+'.json')).read_text())
   assert len(rows)==80 and len(cases)==40
   hits=[];manual=[];wrong=[]
   for j,r in enumerate(rows):
    c=cases[j//2]
    expected=j%2==0
    assert (r['id'],r['topic'],r['checks'],r['text'],r['expected'])==(c['id'],c['topic'],c['checks'],c['before' if expected else 'after'],expected)
    items=r.get('details',{}).get('items',[])
    states=[i['status'] for i in items]
    actual=None if 'error' in r else set(states)=={'matched'}
    hits.append(actual==expected)
    if actual!=expected:wrong.append(r['id']+('+' if expected else '-'))
    manual.append('needs_person' in states)
    w.writerow([suite,version,r['id'],r['topic'],r['text'],' | '.join(r['checks']),expected,actual,hits[-1],','.join(states),' | '.join(i.get('reason','') for i in items)])
   print(suite,version,'accept',sum(hits[::2]),'flag',sum(hits[1::2]),'correct',sum(hits),'pairs',sum(a and b for a,b in zip(hits[::2],hits[1::2])),'manual before/after',sum(manual[::2]),sum(manual[1::2]),wrong)
with open('scores.csv' if directory.name=='first-run' else 'replay.csv') as f:
 rows=list(csv.DictReader(f))
 before={(r['suite'],r['id'],r['expected']):r for r in rows if r['version']=='before'}
 assert len(before)==480 and len(rows)==960
 assert not any(r['actual']=='' for r in rows)
 for r in rows:
  if r['version']=='after' and r['expected']=='False' and r['actual']=='True' and before[r['suite'],r['id'],r['expected']]['actual']=='False':
   print('NEW FALSE APPROVAL',r['suite'],r['id'],r['text'])

for version in ['before','after']:
 rows=json.loads((directory/(version+'-fresh.json')).read_text())
 for kind in ['gap','draft']:
  misses=[]
  for c,r in zip(fresh,rows[1::2]):
   found=r.get('draft',[]) if kind=='draft' else [i['text'] for i in r.get('details',{}).get('items',[]) if i['status']!='matched']
   if c['required'] not in found: misses.append(c['id'])
  print(version,kind,40-len(misses),'of 40, missing',misses)
