import os; KERJA=os.environ.get('MEDPRO_KERJA','kerja-radiologi')  # folder unduhan sumber, lihat docs/radiologi/SUMBER-CITRA.md
import gzip,csv,collections,re,json,random
D=KERJA+'/nih/'
bb=list(csv.reader(gzip.open(D+'BBox_List_2017.csv.gz','rt')))
de={r['Image Index']:r for r in csv.DictReader(gzip.open(D+'Data_Entry_2017_v2020.csv.gz','rt'))}
G={r['Image Index']:r for r in csv.DictReader(gzip.open(D+'google2019_nih-chest-xray-labels.csv.gz','rt'))}
im={}
for f,repo in (('zech.txt','jrzech_reproduce-chexnet'),('talo.txt','muhammedtalo_COVID-19'),('cad.txt','rsummers11_CADLab')):
    for l in open(D+f):
        l=l.strip().strip('"'); m=re.search(r'(\d{8}_\d{3})\.(png|jpg)',l)
        if m: im.setdefault(m.group(1)+'.png',(repo,l))
B=collections.defaultdict(list)
for r in bb[1:]: B[r[0]].append((r[1],[float(x) for x in r[2:6]]))
S=set(k for k in im if k in B)|set(k for k in im if k in G)
def lab(k): return de[k]['Finding Labels'].split('|')
random.seed(12)
for f,n in (('Pneumothorax',18),('Hernia',4),('Emphysema',12),('Fibrosis',10),('Mass',14),('Nodule',12),('Cardiomegaly',14),('Effusion',14),('Edema',10),('Atelectasis',8)):
    L=[k for k in im if f in lab(k) and de[k]['View Position']=='PA' or (f in lab(k) and f in('Hernia','Pneumothorax','Edema'))]
    L.sort(key=lambda k:(len(lab(k)),k)); S|=set(L[:n])
json.dump({k:{'repo':im[k][0],'path':im[k][1],'lab':lab(k),'view':de[k]['View Position'],'age':de[k]['Patient Age'],'sex':de[k]['Patient Gender'],'pid':de[k]['Patient ID'],'fu':de[k]['Follow-up #'],'mm':de[k]['OriginalImagePixelSpacing[x'],'W':de[k]['OriginalImage[Width'],'H':de[k]['Height]'],'box':B.get(k,[]),'adj':{c:G[k][c] for c in ('Fracture','Pneumothorax','Airspace opacity','Nodule or mass')} if k in G else None} for k in sorted(S)}, open(KERJA+'/cxr/kandidat.json','w'),indent=0)
print(len(S))
