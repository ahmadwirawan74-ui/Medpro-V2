import sys, time; TANPA_GORDEN=True
import os; SINI=os.path.dirname(os.path.abspath(__file__))
for _f in ('ruang.py','cahaya.py','tanaman.py'): exec(open(os.path.join(SINI,_f)).read())
W=int(sys.argv[1]); SP=int(sys.argv[2]); K=sys.argv[3]; mau=sys.argv[4].split(',') if len(sys.argv)>4 else ['dasar','lampu','gorden','tanam','hias','id','masker']
os.makedirs(K,exist_ok=True); t0=time.time(); siapkan(W,SP); H=S.render.resolution_y
def render(n): S.render.filepath=f'{K}/{n}.png'; bpy.ops.render.render(write_still=True); print(f'jadi {n} {time.time()-t0:.0f}s',flush=True)
SEMUA=lambda: [o for o in bpy.data.objects if o.type in('MESH','CURVE')]
if 'dasar' in mau:
    for l in ('siang','pagi','sore','mendung','malam'): cahaya(l); render('dasar-'+l)
if 'lampu' in mau: cahaya('lampu'); render('lampu')
META={'w':W,'h':H,'skala':W/cam.ortho_scale,'sinEL':math.sin(EL),'cosEL':math.cos(EL)}
P=lambda q: [round(proyeksi(q)[0]*W,1),round(proyeksi(q)[1]*H,1)]
def batas(kiri,atas,kanan,bawah):
    S.render.use_border=True; S.render.use_crop_to_border=True; a=max(0,math.floor(kiri)); b=max(0,math.floor(atas)); c=min(W,math.ceil(kanan)); d=min(H,math.ceil(bawah)); S.render.border_min_x=a/W; S.render.border_max_x=c/W; S.render.border_min_y=1-d/H; S.render.border_max_y=1-b/H; return [a,b,c-a,d-b]
def lepasBatas(): S.render.use_border=False; S.render.use_crop_to_border=False
a,b,c,d=JD
if 'gorden' in mau:
    cahaya('siang'); LAMA=SEMUA(); META['gorden']={}
    for n,s in (('ka',1),('ki',-1)):
        gorden(s); N=[o for o in SEMUA() if o not in LAMA]
        for o in LAMA: o.is_holdout=True
        y0=a+.36 if s>0 else b-.36; ys=(y0+.08,y0-s*.62); q=[P((x,y,z)) for x in(.1,.32) for y in ys for z in(d+.3,c-.5)]; META['gorden'][n]=batas(min(v[0] for v in q)-6,min(v[1] for v in q)-6,max(v[0] for v in q)+6,max(v[1] for v in q)+6); render('gorden-'+n); lepasBatas()
        for o in LAMA: o.is_holdout=False
        for o in N: bpy.data.objects.remove(o)
if 'tanam' in mau:
    cahaya('siang'); POT=[o.name for o in OBJ['tanaman']]; S.render.resolution_percentage=150; LAMA=SEMUA()
    for o in LAMA: o.hide_render=o.name not in POT
    k=P((.52,-1.08,ZL+.55)); u=META['skala']; META['tanam']=batas(k[0]-.62*u,k[1]-1.0*u,k[0]+.62*u,k[1]+.62*u)
    for j in range(3):
        for t in range(6):
            tanaman(j,t,(.52,-1.08,ZL+.268)); N=[o for o in SEMUA() if o not in LAMA]; render(f'tanam-{j}{t}')
            for o in N: bpy.data.objects.remove(o)
    for o in LAMA: o.hide_render=False
    lepasBatas(); S.render.resolution_percentage=100
def trofi(p):
    g=bahan('emas','#ffc93a',.25,.35,cc=.4); kotak((p[0],p[1],p[2]+.05),(.24,.24,.1),bahan('dasartrofi','#3a4a72',.45),.02); bubut([(0,.1),(.075,.1),(.06,.13),(.03,.16),(.03,.23),(.06,.26),(.125,.34),(.15,.46),(.155,.56),(.14,.56),(.13,.46),(.05,.33),(0,.32)],p,g)
    for s in(-1,1): cincin((p[0],p[1]+s*.17,p[2]+.45),.065,.016,g,rot=(0,math.pi/2,0))
    kotak((p[0]+.122,p[1],p[2]+.05),(.01,.13,.045),g,.004,1)
def ambulans(p):
    q=lambda x,y,z:(p[0]+x,p[1]+y,p[2]+z); kotak(q(0,.09,.2),(.26,.42,.26),pt,.04,4); kotak(q(0,-.21,.155),(.25,.2,.17),pt,.04,4); kotak(q(.128,.07,.17),(.012,.44,.05),ts,.004,1); kotak(q(.13,-.215,.19),(.012,.11,.07),bahan('kaca','#5fb3f5',.2),.01,2); kotak(q(0,-.306,.19),(.19,.012,.07),bahan('kaca','#5fb3f5',.2),.01,2); kotak(q(0,-.03,.345),(.16,.06,.04),br,.012,2)
    for u in((.012,.03,.1),(.012,.1,.03)): kotak(q(.133,.17,.25),u,ts,.004,1)
    for y in(-.2,.19):
        for s in(-1,1): silinder(q(s*.115,y,.07),.07,.05,tn,.012,rot=(0,math.pi/2,0)); silinder(q(s*.142,y,.07),.032,.01,lg,.003,rot=(0,math.pi/2,0))
def roket(p):
    bubut([(0,.12),(.07,.12),(.1,.18),(.125,.34),(.11,.5),(.06,.64),(0,.72)],p,pt); bubut([(.107,.52),(.062,.64),(0,.725)],p,mr); bola((p[0]+.105,p[1],p[2]+.4),.045,bahan('kaca','#5fb3f5',.2),(.5,1,1)); cincin((p[0]+.112,p[1],p[2]+.4),.05,.012,br,rot=(0,math.pi/2,0)); silinder((p[0],p[1],p[2]+.09),.06,.07,lg,.01)
    for i in range(4): a=i*math.pi/2+.4; kotak((p[0]+math.cos(a)*.13,p[1]+math.sin(a)*.13,p[2]+.13),(.14,.025,.2),mr,.012,2,rot=(0,.35,a))
HIAS={'trofi':trofi,'ambulans':ambulans,'roket':roket,'kaktus':lambda p: kay('cactus_small_B',p,20,1.05)}
if 'hias' in mau:
    cahaya('siang'); LAMA=SEMUA(); 
    for o in LAMA: o.hide_render=True
    p=(.29,-3.75,2.418); k=P((p[0],p[1],p[2]+.33)); u=META['skala']; META['hias']=batas(k[0]-.42*u,k[1]-.46*u,k[0]+.42*u,k[1]+.44*u)
    S.render.resolution_percentage=100
    for n,f in HIAS.items():
        f(p); N=[o for o in SEMUA() if o not in LAMA]; render('hias-'+n)
        for o in N: bpy.data.objects.remove(o)
    for o in LAMA: o.hide_render=False
    lepasBatas()
def pancar(n,w):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*w,1); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
def timpa(f):
    for o in SEMUA():
        if o.type=='CURVE' or o.type=='MESH':
            m=f(o); 
            if len(o.material_slots)==0: o.data.materials.append(m)
            for s in o.material_slots: s.link='OBJECT'; s.material=m
if 'id' in mau or 'masker' in mau:
    hapusCahaya(); dunia('#000000',0); S.cycles.use_denoising=False; S.cycles.use_adaptive_sampling=False; S.view_settings.view_transform='Raw'
    NAMA={o.name:(o.get('id') or '',[s.material.name if s.material else '' for s in o.material_slots]) for o in SEMUA()}
    if 'masker' in mau:
        S.cycles.samples=24; HT=pancar('ht',(0,0,0)); PT=pancar('pt',(1,1,1)); S.render.film_transparent=False
        for n,f in (('dinding',lambda i,m: any(x.startswith('dinding') for x in m)),('meja',lambda i,m: i=='meja'),('laptop',lambda i,m: i=='laptop' and any(x.startswith('laptop') or x.startswith('pad') for x in m)),('karpet',lambda i,m: i=='karpet'),('kursi',lambda i,m: i=='kursi')): timpa(lambda o: PT if f(*NAMA.get(o.name,('',[]))) else HT); render('masker-'+n)
        S.render.film_transparent=True
    if 'id' in mau:
        ym=(a+b)/2; bpy.ops.mesh.primitive_cube_add(size=1,location=(-.1,ym,(c+d)/2)); o=C.object; o.scale=(.02,abs(b-a),d-c); o['id']='jendela'; NAMA[o.name]=('jendela',[])
        S.cycles.samples=1; S.render.filter_size=.01; S.cycles.pixel_filter_type='BOX'; S.cycles.filter_width=.01; I=sorted(k for k in OBJ if k!='gorden'); META['id']={}; MT={}
        for i,k in enumerate(I): r,g=(i%6)*48+15,(i//6)*48+15; META['id'][k]=[r,g]; MT[k]=pancar('id'+k,(r/255,g/255,0))
        KS=pancar('kosong',(0,0,1)); timpa(lambda o: MT.get(NAMA.get(o.name,('',))[0],KS)); render('id')
META['titik']={'layar':[P(q) for q in LAYAR],'papan':[P(q) for q in PAPAN],'kalender':[P(q) for q in KAL],'monitor':[P(q) for q in MON],'jam':[P(q) for q in JAM],'jendela':[P(q) for q in((-.16,a,d),(-.16,b,d),(-.16,b,c),(-.16,a,c))],'botol':[P((3.5,-.42,ZM+.03)),P((3.5,-.42,ZM+.52))],'rBotol':.142,'kopi':P((3.12,-1.08,ZM+.235)),'rKopi':.13,'bohlam':P(BOHLAM),'pot':P((.52,-1.08,ZL+.28)),'rakAtas':P((.29,-3.75,2.42)),'ponsel':P((1.72,-1.16,ZM+.05)),'lantai':[P(q) for q in((0,0,0),(X0,0,0),(X0,-Y0,0),(0,-Y0,0))]}
json.dump(META,open(f'{K}/meta.json','w'),indent=1); print('meta ditulis',flush=True)
