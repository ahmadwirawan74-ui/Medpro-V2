import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
import json,random,hashlib
K=json.load(open(KERJA+'/cxr/kandidat.json')); f=lambda s:('00000000'+s)[-12:]+'.png'
# kelompok, bukti: kotak | adjudikasi | laporan | teknis | diskusi
G={'kotak':'1369_000 8365_000 9745_000 13125_000 2578_000 8386_000 13911_000 15649_000 10277_000 4296_000 5869_001 3391_001 5353_000 5567_000 7728_013 10610_003 11136_002 11583_000 10828_023 1933_000 10447_018 22178_000 8727_009 2711_000 12141_013 26911_000',
'adjudikasi':'1543_001 1620_005 1820_003 1957_002 2645_002 3158_001 13122_000 18145_000 1699_002',
'laporan':'20556_000 11283_000 17936_000 12167_000 15044_000 4387_000 10834_000 27327_000 20218_000 12708_000 211_000 377_000 9316_000 3015_000 16550_000 11688_000 7290_000 4840_000 12415_000 4094_000 6072_000 15915_000 284_000 7352_000 353_000 2536_000 8755_000 1555_000 23048_000 2437_033',
'teknis':'17556_005 19395_010 10597_000 17999_000 17625_000 7705_000 20440_000','diskusi':'468_002'}
L=[]
for g,s in G.items():
    for k in s.split():
        n=f(k); v=K[n]; L.append({'src':n,'bukti':g,'view':v['view'],'usia':int(v['age']),'jk':v['sex'],'label':v['lab'],'kotak':[[t,*[round(q) for q in b]] for t,b in v['box']],'adj':v['adj'],'mm':float(v['mm'] or 0),'W':int(v['W']),'repo':v['repo'],'path':v['path']})
random.seed(2026); random.shuffle(L)
for i,x in enumerate(L): x['id']=f'x{i+1:02d}'; x['sha256']=hashlib.sha256(open(KERJA+'/cxr/'+x['src'],'rb').read()).hexdigest()
json.dump(L,open(KERJA+'/paket/cxr.json','w'),indent=0,ensure_ascii=False); print(len(L))
from PIL import Image; import io
for q in (62,72,80):
    t=0
    for x in L[:20]:
        a=Image.open(KERJA+'/cxr/'+x['src']).convert('L'); b=io.BytesIO(); a.save(b,'WEBP',quality=q,method=6); t+=b.tell()
    print(q,t//20//1000,'kB rata-rata',a.size)
for x in L: print(x['id'],x['src'][3:12],x['bukti'][:4],x['view'],x['usia'],x['jk'],'|'.join(l[:9] for l in x['label']),';'.join(b[0][:6] for b in x['kotak']))
