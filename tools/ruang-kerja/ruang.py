# Ruang kerja dokter (isometrik) untuk widget "My Medical Workspace". Perabot dasar: KayKit Furniture Bits (CC0, Kay Lousberg). Benda medis dimodelkan untuk MedPro.
import bpy, math, sys, json, os, random
from mathutils import Vector, Matrix, Euler
import os
A=os.path.join(os.environ['KAYKIT'],'addons/kaykit_furniture_bits/Assets/gltf/')
X0,Y0,TG=5.7,4.7,3.35      # lebar, dalam, tinggi dinding
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=bpy.context
OBJ={}   # id benda -> daftar objek
KINI=[None]
def daftar(o):
    if KINI[0]: OBJ.setdefault(KINI[0],[]).append(o); o['id']=KINI[0]
    return o
class benda:
    def __init__(s,i): s.i=i
    def __enter__(s): s.l=KINI[0]; KINI[0]=s.i
    def __exit__(s,*a): KINI[0]=s.l
M={}
def hx(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def bahan(n,h,r=.55,m=0,e=0,sp=.4,al=1,tr=0,cc=0):
    k=(n,h,r,m,e,al,tr)
    if k in M: return M[k]
    t=bpy.data.materials.new(n); t.use_nodes=True; b=t.node_tree.nodes['Principled BSDF']; c=hx(h)
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m; b.inputs['Specular IOR Level'].default_value=sp
    if cc: b.inputs['Coat Weight'].default_value=cc; b.inputs['Coat Roughness'].default_value=.12
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    if al<1: b.inputs['Alpha'].default_value=al
    if tr: b.inputs['Transmission Weight'].default_value=tr; b.inputs['IOR'].default_value=1.2
    M[k]=t; return t
def pasang(o,mat,halus=True):
    o.data.materials.clear(); o.data.materials.append(mat)
    if halus:
        for p in o.data.polygons: p.use_smooth=True
    return daftar(o)
def kotak(p,u,mat,b=.04,seg=3,rot=(0,0,0),halus=True):
    """kotak bersudut tumpul; p = pusat, u = ukuran"""
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot); o=C.object; o.scale=u; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b:
        m=o.modifiers.new('b','BEVEL'); m.width=min(b,min(u)*.49); m.segments=seg; m.limit_method='NONE'; w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=False
    return pasang(o,mat,halus)
def silinder(p,r,h,mat,b=.02,v=40,rot=(0,0,0),r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=p,rotation=rot,vertices=v)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=h,location=p,rotation=rot,vertices=v)
    o=C.object
    if b: m=o.modifiers.new('b','BEVEL'); m.width=b; m.segments=3; m.angle_limit=.7; o.modifiers.new('n','WEIGHTED_NORMAL')
    return pasang(o,mat)
def bola(p,r,mat,s=(1,1,1),rot=(0,0,0),seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,rotation=rot,segments=seg,ring_count=seg//2); o=C.object; o.scale=s; return pasang(o,mat)
def cincin(p,R,r,mat,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=p,rotation=rot,major_segments=48,minor_segments=14); return pasang(C.object,mat)
def pipa(T,r,mat,tutup=False,res=10):
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.resolution_u=res; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(T)-1); s.use_cyclic_u=tutup
    for q,t in zip(s.bezier_points,T): q.co=t; q.handle_left_type=q.handle_right_type='AUTO'
    o=bpy.data.objects.new('p',c); S.collection.objects.link(o); c.materials.append(mat); return daftar(o)
def bubut(P,p,mat,v=48,rot=(0,0,0)):
    """benda putar dari profil (r,z)"""
    V=[];F=[]
    for i in range(v):
        a=2*math.pi*i/v
        for r,z in P: V.append((r*math.cos(a),r*math.sin(a),z))
    n=len(P)
    for i in range(v):
        for j in range(n-1): a=i*n+j; b=((i+1)%v)*n+j; F.append((a,b,b+1,a+1))
    m=bpy.data.meshes.new('b'); m.from_pydata(V,[],F); m.validate(); o=bpy.data.objects.new('b',m); S.collection.objects.link(o); o.location=p; o.rotation_euler=rot; return pasang(o,mat)
def kay(n,p,rz=0,s=(1,1,1)):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=A+n+'.gltf'); N=[o for o in bpy.data.objects if o not in a]; R=[]
    if not isinstance(s,tuple): s=(s,s,s)
    T=Matrix.Translation(p)@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Diagonal((*s,1))
    for o in N:
        if o.type=='MESH': w=o.matrix_world.copy(); o.parent=None; o.matrix_world=T@w; R.append(daftar(o))
    for o in N:
        if o.type!='MESH': bpy.data.objects.remove(o)
    return R
# ---------- palet
KAYU='#a9654c'; KAYU2='#8d4f3a'; PUTIH='#f7f9fd'; BIRU='#2f74e8'; BIRU2='#7fb4ff'; LANGIT='#5bb9f2'; TOSKA='#12a594'; KUNING='#ffc23d'; JINGGA='#ff8a3d'; MERAH='#ef5350'; TINTA='#22314f'; LOGAM='#c9d3e2'
dW=bahan('dinding','#dbe7fd',.9,sp=.1); dW2=bahan('dinding2','#cfdffb',.9,sp=.1); dP=bahan('panel','#f4f8ff',.7,sp=.2); lt=bahan('lantai','#d9a877',.55); kr=bahan('kayu',KAYU,.6); kr2=bahan('kayu2',KAYU2,.6); pt=bahan('putih',PUTIH,.45); br=bahan('biru',BIRU,.4); br2=bahan('biru2',BIRU2,.5); ts=bahan('toska',TOSKA,.45); kn=bahan('kuning',KUNING,.5); jg=bahan('jingga',JINGGA,.5); mr=bahan('merah',MERAH,.45); tn=bahan('tinta',TINTA,.4); lg=bahan('logam',LOGAM,.28,1); ab=bahan('abu','#b9c6da',.5)
# ---------- ruangan
def ruangan():
    kotak((X0/2,-Y0/2,-.16),(X0+.02,Y0+.02,.32),bahan('alas','#f1c79b',.7),.07)
    # papan lantai
    n=9; w=Y0/n; random.seed(4)
    for i in range(n):
        x=0; k=0; off=random.random()*1.3
        while x<X0-1e-3:
            L=min(X0-x,(1.5+random.random()*.8) if k else .6+off); c=['#e2b382','#dca874','#e7bb8d','#d8a26e'][random.randrange(4)]
            kotak((x+L/2,-(i+.5)*w,.012),(L-.012,w-.012,.03),bahan('papan'+c,c,.5),.008,1); x+=L; k+=1
    # dinding kiri dengan lubang jendela
    t=.2; x=-t/2
    JY0,JY1,JZ0,JZ1=-.95,-2.75,1.5,2.95
    def d(y0,y1,z0,z1): kotak((x,(y0+y1)/2,(z0+z1)/2),(t,abs(y1-y0),z1-z0),dW,0)
    d(.2,JY0,-.32,TG); d(JY1,-Y0,-.32,TG); d(JY0,JY1,-.32,JZ0); d(JY0,JY1,JZ1,TG)
    kotak((X0/2,t/2,TG/2-.16),(X0,t,TG+.32),dW2,0)
    kotak((-t/2,(.2-Y0)/2,TG+.03),(t+.06,Y0+.26,.07),pt,.02); kotak((X0/2-.0,t/2,TG+.03),(X0+.06,t+.06,.07),pt,.02)
    kotak((-t/2,-Y0-.0,TG/2-.13),(t+.05,.06,TG+.36),pt,.02); kotak((X0,t/2,TG/2-.13),(.06,t+.05,TG+.36),pt,.02)
    # panel bawah dan lis
    for z,h,dx in ((.62,1.16,.02),): kotak((dx/2,-Y0/2,z),(dx,Y0-.02,h),dP,0); kotak((X0/2,-dx/2,z),(X0-.02,dx,h),dP,0)
    kotak((.035,-Y0/2,1.22),(.07,Y0-.02,.06),pt,.015); kotak((X0/2,-.035,1.22),(X0-.02,.07,.06),pt,.015); kotak((.035,-Y0/2,.09),(.07,Y0-.02,.16),pt,.015); kotak((X0/2,-.035,.09),(X0-.02,.07,.16),pt,.015)
    for i in range(1,8): kotak((.03,-i*Y0/8,.65),(.03,.03,1.0),pt,.008)
    for i in range(1,10): kotak((i*X0/10,-.03,.65),(.03,.03,1.0),pt,.008)
    return JY0,JY1,JZ0,JZ1
JD=ruangan()
def jendela():
    a,b,c,d=JD; ym=(a+b)/2; zm=(c+d)/2; L=abs(b-a); H=d-c
    with benda('jendela'):
        for y in (a,b): kotak((-.06,y,zm),(.2,.1,H+.2),pt,.025)
        for z in (c,d): kotak((-.06,ym,z),(.2,L+.2,.1),pt,.025)
        kotak((-.08,ym,zm),(.07,.05,H),pt,.012); kotak((-.08,ym,zm+.12),(.07,L,.05),pt,.012)
        kotak((.09,ym,c-.05),(.26,L+.36,.07),pt,.025)
        silinder((.2,ym,d+.23),.026,L+.95,kr,.004,rot=(math.pi/2,0,0)); 
        for y in (a+.47,b-.47): bola((.2,y,d+.23),.055,kr)
def gorden(sisi):
    a,b,c,d=JD
    with benda('gorden'):
        y0=a+.36 if sisi>0 else b-.36; w=.52; n=60; m=26; V=[];F=[]
        for i in range(n+1):
            u=i/n
            for j in range(m+1):
                v=j/m; z=d+.2-v*(d-c+.62); sem=.62+.38*abs(v-.62)/.62 if v<.62 else .62+.3*(v-.62)/.38
                y=y0-sisi*u*w*(sem if True else 1); x=.2+math.sin(u*math.pi*7)*.045*(.7+.6*v)
                V.append((x,y,z))
        for i in range(n):
            for j in range(m): p=i*(m+1)+j; F.append((p,p+m+1,p+m+2,p+1))
        me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); o=bpy.data.objects.new('g',me); S.collection.objects.link(o); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.015; pasang(o,bahan('kain','#8dbbff',.85,sp=.1))
        zi=d+.2-.62*(d-c+.62); kotak((.2,y0-sisi*.62*w*.5,zi),(.16,.62*w+.05,.07),kn,.03)
jendela()
def meja():
    with benda('meja'): kay('table_medium_long',(2.45,-.78,0),0,(1.1,.66,.98))
def kursi():
    with benda('kursi'): kay('chair_C',(2.35,-2.02,.03),168,1.05)
meja(); kursi()
ZM=.985
def laptop():
    p=(2.2,-.72)
    with benda('laptop'):
        kotak((p[0],p[1]-.05,ZM+.03),(1.0,.68,.045),bahan('laptop','#d5dcea',.35,.6),.02); kotak((p[0],p[1]-.0,ZM+.054),(.86,.3,.012),tn,.006)
        for r in range(4):
            for k in range(11): kotak((p[0]-.375+k*.075,p[1]+.1-r*.068,ZM+.063),(.058,.05,.012),bahan('tuts','#3b4a6b',.5),.006,1)
        kotak((p[0],p[1]-.245,ZM+.056),(.26,.15,.006),bahan('pad','#bcc6d8',.35,.4),.003,1)
        a=math.radians(17); ty=p[1]+.29; h=.66; c=(p[0],ty+math.sin(a)*h/2,ZM+.05+math.cos(a)*h/2); kotak(c,(1.0,.035,h),bahan('laptop','#d5dcea',.35,.6),.02,rot=(-a,0,0))
        n=Vector((0,-math.cos(a),math.sin(a))); q=Vector(c)+n*.0185; global LAYAR
        R=Matrix.Rotation(-a,3,'X'); lay=lambda x,z: tuple(q+R@Vector((x,0,z))); LAYAR=[lay(-.46,.29),lay(.46,.29),lay(.46,-.29),lay(-.46,-.29)]
        o=kotak(q,(.92,.004,.58),bahan('layar','#16233f',.25,sp=.5),.012,2,rot=(-a,0,0)); o.name='LAYAR'
        cincin(tuple(Vector(c)-n*.02),.05,.0,lg) if False else None
def lampu():
    b=(1.05,-.34,ZM)
    with benda('lampu'):
        m=bahan('lampu',KUNING,.35,cc=.4); silinder((b[0],b[1],ZM+.03),.17,.06,m,.02); s1=(b[0],b[1],ZM+.06); e=(b[0]-.12,b[1]+.02,ZM+.48); k=(b[0]+.26,b[1]-.12,ZM+.8)
        pipa([s1,e],.022,lg); bola(e,.045,m); pipa([e,k],.022,lg); bola(k,.045,m)
        d=Vector((.5,-.28,-1)).normalized(); q=Vector(k)+d*.12; r=d.to_track_quat('-Z','Y').to_euler(); 
        bubut([(.05,.12),(.075,.1),(.11,.02),(.21,-.13),(.215,-.135),(.2,-.13),(.1,.015),(.06,.09)],q,m,rot=r); bola(tuple(q+d*.03),.062,bahan('bohlam','#fff3cf',.3,e=0)).name='BOHLAM'
        global BOHLAM; BOHLAM=tuple(q+d*.05); BOHLAM_D=d
        return d
def cangkir():
    p=(3.12,-1.08,ZM)
    with benda('kopi'):
        silinder((p[0],p[1],ZM+.012),.2,.024,pt,.01); m=bahan('cangkir',BIRU,.3,cc=.5); bubut([(0,.02),(.1,.02),(.135,.05),(.15,.16),(.152,.26),(.146,.262),(.136,.25),(.132,.1),(.1,.05),(0,.045)],p,m); silinder((p[0],p[1],ZM+.225),.137,.006,bahan('kopi','#5b3420',.25),0); cincin((p[0]+.17,p[1]-.0,ZM+.15),.062,.02,m,rot=(math.pi/2,0,0))
def botol():
    p=(3.5,-.42,ZM); 
    with benda('air'):
        m=bahan('botol','#cfe9ff',.12,tr=.0,al=.38,sp=.8); bubut([(0,.0),(.13,.0),(.15,.03),(.15,.5),(.13,.58),(.075,.64),(.075,.7),(0,.7)],p,m); silinder((p[0],p[1],ZM+.75),.085,.12,br,.02); cincin((p[0],p[1],ZM+.84),.05,.014,br,rot=(math.pi/2,0,0))
        for i in range(4): kotak((p[0]+.093,p[1]-.12,ZM+.14+i*.1),(.05,.012,.012),pt,0,rot=(0,0,math.radians(38)))
def kalender():
    p=(2.98,-.36,ZM)
    with benda('kalender'):
        a=math.radians(20)
        for s in (1,-1): kotak((p[0],p[1]-s*.085,ZM+.23),(.5,.02,.47),pt if s>0 else ab,.012,2,rot=(-s*a,0,0))
        n=Vector((0,-math.cos(a),math.sin(a))); q=Vector((p[0],p[1]-.085,ZM+.23))+n*.0115; R=Matrix.Rotation(-a,3,'X'); f=lambda x,z: tuple(q+R@Vector((x,0,z)))
        kotak(tuple(q+R@Vector((0,0,.175))),(.5,.006,.115),mr,.01,2,rot=(-a,0,0)); global KAL; KAL=[f(-.25,.115),f(.25,.115),f(.25,-.235),f(-.25,-.235)]
        for i in range(6): cincin((p[0]-.2+i*.08,p[1],ZM+.455),.022,.006,lg,rot=(0,math.pi/2,0))
def ponsel():
    with benda('ponsel'):
        r=(0,0,math.radians(14)); kotak((1.72,-1.16,ZM+.022),(.24,.46,.035),tn,.03,4,rot=r); kotak((1.72,-1.16,ZM+.041),(.21,.42,.004),bahan('layarhp','#2c57c9',.25,e=.25),.02,3,rot=r)
        R=Matrix.Rotation(r[2],3,'Z')
        for i in range(3):
            for j in range(4):
                v=R@Vector((-.065+i*.065,.13-j*.075,0)); kotak((1.72+v.x,-1.16+v.y,ZM+.045),(.042,.042,.006),[kn,ts,jg,pt,mr,br2][(i*2+j*3)%6],.012,2,rot=r)
def buku():
    with benda('buku'):
        r=math.radians(-16); c=(1.18,-1.02)
        for i,(m,w,d,h) in enumerate(((ts,.56,.42,.1),(jg,.5,.38,.085))):
            z=ZM+[.05,.143][i]; a=r+[0,.35][i]; kotak((c[0],c[1],z),(w,d,h),m,.018,rot=(0,0,a)); R=Matrix.Rotation(a,3,'Z'); v=R@Vector((.02,-.008,0)); kotak((c[0]+v.x,c[1]+v.y,z),(w-.02,d-.0,h-.035),bahan('kertas','#fff8ea',.8),.004,1,rot=(0,0,a))
        kotak((c[0],c[1],ZM+.19),(.2,.06,.006),pt,.004,1,rot=(0,0,r+.35)); kotak((c[0],c[1],ZM+.19),(.06,.2,.006),pt,.004,1,rot=(0,0,r+.35))
def mapp():
    with benda('pasien'):
        r=math.radians(9)
        for i,m in enumerate((bahan('map1','#ffb74d',.6),bahan('map2','#4f8df5',.6))):
            a=r+[.12,-.05][i]; z=ZM+.018+i*.035; kotak((3.78,-.98,z),(.44,.58,.03),m,.012,2,rot=(0,0,a)); 
        kotak((3.78,-.98,ZM+.073),(.36,.48,.006),pt,.006,1,rot=(0,0,r-.05)); kotak((3.80,-.75,ZM+.085),(.16,.05,.025),lg,.01,2,rot=(0,0,r-.05))
        for i in range(4): kotak((3.765+i*.014,-.86-i*.075,ZM+.078),(.24-.05*(i%2),.016,.003),ab,0,1,rot=(0,0,r-.05))
def papan():
    with benda('papan'):
        kay('pictureframe_large_B',(2.45,0,2.36),0,(1.02,1,1.02)); global PAPAN; PAPAN=[(2.45-.9,-.115,2.36+.49),(2.45+.9,-.115,2.36+.49),(2.45+.9,-.115,2.36-.49),(2.45-.9,-.115,2.36-.49)]
        kotak((2.45,-.17,1.76),(1.0,.1,.035),kr,.012); 
        for i,m in enumerate((br,mr,ts)): silinder((2.2+i*.2,-.17,1.795),.018,.15,m,.006,rot=(0,math.pi/2,0))
def pigura():
    with benda('capaian'):
        kay('pictureframe_medium',(4.18,0,2.44)); kay('pictureframe_small_A',(4.9,0,2.66)); kay('pictureframe_small_B',(4.92,0,2.08),0,.95)
        # isi: pita, bintang, sertifikat
        for q in (-1,1): kotak((4.18+q*.075,-.178,2.33),(.09,.012,.26),br,.004,1,rot=(0,math.radians(q*-16),0))
        silinder((4.18,-.185,2.53),.155,.022,kn,.008,rot=(math.pi/2,0,0),v=10); silinder((4.18,-.2,2.53),.105,.02,jg,.006,rot=(math.pi/2,0,0)); silinder((4.18,-.213,2.53),.05,.012,kn,.004,rot=(math.pi/2,0,0),v=5)
        for q in (-1,1): bola((4.9+q*.042,-.18,2.7),.056,mr,(1,.3,1))
        kotak((4.9,-.18,2.645),(.088,.03,.088),mr,.012,2,rot=(0,math.pi/4,0))
        for i in range(3): kotak((4.92,-.175,2.14-i*.055),(.36-.1*(i==2),.012,.022),[br,ab,ab][i],0,1)
def monitor():
    c=(4.98,-.6)
    with benda('lemari2'): kay('cabinet_small',(c[0],c[1],0),0,(.95,.95,.92))
    with benda('monitor'):
        z=.92; m=bahan('mon','#eef3fb',.4); kotak((c[0],c[1],z+.04),(.42,.34,.07),m,.02); kotak((c[0],c[1]+.05,z+.13),(.12,.12,.16),ab,.02); a=math.radians(10); q=Vector((c[0],c[1],z+.55)); kotak(q,(.86,.17,.68),m,.05,4,rot=(-a,0,0)); n=Vector((0,-math.cos(a),math.sin(a))); R=Matrix.Rotation(-a,3,'X'); p=q+n*.087; f=lambda x,zz: tuple(p+R@Vector((x,0,zz)))
        kotak(tuple(p+R@Vector((0,0,.035))),(.74,.008,.48),bahan('layarmon','#0e1b33',.25,sp=.5),.02,3,rot=(-a,0,0)); global MON; MON=[f(-.35,.255),f(.35,.255),f(.35,-.185),f(-.35,-.185)]
        for i,mm in enumerate((ts,kn,mr)): 
            v=p+R@Vector((-.28+i*.1,0,-.27)); silinder(tuple(v),.026,.02,mm,.006,rot=(math.pi/2-a,0,0))
def lemari():
    with benda('lemari'): kay('cabinet_medium',(.55,-1.85,0),90,(1.05,.95,1))
ZL=1.0
def obat():
    with benda('obat'):
        c=(.5,-2.6); kotak((c[0],c[1],ZL+.16),(.42,.56,.3),pt,.045,4,rot=(0,0,math.radians(-6))); kotak((c[0],c[1],ZL+.325),(.45,.59,.07),ts,.03,3,rot=(0,0,math.radians(-6))); cincin((c[0],c[1],ZL+.37),.075,.018,ab,rot=(0,math.pi/2,0))
        for u in ((.012,.06,.2),(.012,.2,.06)): kotak((c[0]+.212,c[1]-.02,ZL+.15),u,ts,.008,1,rot=(0,0,math.radians(-6)))
        silinder((c[0]+.32,c[1]+.3,ZL+.1),.075,.18,jg,.015); silinder((c[0]+.32,c[1]+.3,ZL+.215),.082,.06,pt,.012); kotak((c[0]+.392,c[1]+.3,ZL+.1),(.012,.09,.09),pt,.004,1)
def anatomi():
    """torso peraga: dada terbuka dengan paru, jantung, hati, lambung, usus"""
    c=(.52,-1.84)
    with benda('anatomi'):
        silinder((c[0],c[1],ZL+.03),.22,.06,tn,.02); silinder((c[0],c[1],ZL+.1),.035,.1,lg,.005)
        k=bahan('gading','#f6ecd9',.45,cc=.25); d=bahan('rongga','#d9756a',.65); z=ZL+.42
        def T(x,y,zz): return (c[0]+x,c[1]+y,z+zz)
        bola(T(-.02,0,.03),.3,k,(.60,.80,1.0)); bola(T(-.02,0,.21),.27,k,(.56,1.10,.44)); bola(T(-.0,0,-.21),.23,k,(.64,.90,.48)); silinder(T(-.015,0,.36),.075,.17,k,.03); bola(T(-.005,0,.535),.12,k,(.94,.84,1.16)); bola(T(.062,0,.495),.075,k,(.8,.8,.9))
        for q in (-1,1): bola(T(-.02,q*.285,.2),.085,k,(.95,.95,.95))
        bola(T(.07,0,.02),.212,d,(.62,.84,1.18))
        pr=bahan('paru','#ff9fb0',.4,cc=.3)
        for q in (-1,1): bola(T(.168,q*.09,.125),.09,pr,(.55,.86,1.3))
        bola(T(.21,-.022,.085),.06,mr,(.8,1,1.15)); bola(T(.178,.052,-.05),.1,bahan('hati','#a4503a',.4,cc=.3),(.5,1.12,.56)); bola(T(.186,-.085,-.06),.068,bahan('lambung','#ffbf4f',.4,cc=.3),(.55,1,.82))
        for i in range(3): cincin(T(.168,0,-.135-i*.036),.072-i*.009,.025,bahan('usus','#ffb199',.45),rot=(0,math.pi/2,0))
def pot():
    with benda('tanaman'):
        p=(.52,-1.08,ZL); bubut([(0,0),(.13,0),(.15,.02),(.19,.24),(.215,.24),(.22,.3),(.2,.305),(.185,.29),(.175,.26),(0,.26)],p,bahan('pot',JINGGA,.55)); silinder((p[0],p[1],ZL+.262),.176,.02,bahan('tanah','#5a3a2a',.95),0)
def jam():
    with benda('jam'):
        p=(.5,.0,2.82); r=(math.pi/2,0,0); silinder((p[0],p[1]-.045,p[2]),.34,.09,br,.03,rot=r,v=64); silinder((p[0],p[1]-.093,p[2]),.285,.012,pt,0,rot=r,v=64)
        for i in range(12):
            a=i*math.pi/6; kotak((p[0]+math.sin(a)*.235,p[1]-.103,p[2]+math.cos(a)*.235),(.018 if i%3 else .026,.008,.045 if i%3 else .075),tn if i%3==0 else ab,0,1,rot=(0,a,0))
        global JAM; JAM=[(p[0],p[1]-.112,p[2]),(p[0]+.285,p[1]-.112,p[2]),(p[0],p[1]-.112,p[2]+.285)]
def rak():
    with benda('rak'):
        w=1.36; h=2.35; d=.52; c=(.29,-3.88); 
        for s in (-1,1): kotak((c[0],c[1]+s*w/2,h/2),(d,.08,h),kr,.022)
        for z in (.12,.72,1.3,1.86,h-.02): kotak((c[0],c[1],z),(d-.01,w,.07),kr,.02)
        kotak((.05,c[1],h/2),(.04,w-.04,h-.06),kr2,.0); kotak((c[0]+.0,c[1],h+.03),(d+.07,w+.14,.07),kr,.025)
        random.seed(11); W=['#2f74e8','#ef5350','#ffc23d','#12a594','#7c5cf0','#ff8a3d','#5bb9f2','#e85d9e']
        for lv,(z,y1) in enumerate(((.155,.6),(.755,.56),(1.335,.34),(1.895,.58))):
            y=-.6
            while y<y1:
                t=.07+random.random()*.055; hh=.33+random.random()*.12; m=W[random.randrange(8)]; miring=.0 if random.random()<.9 else .18
                kotak((c[0]+.0,c[1]+y+t/2,z+hh/2),(.33+random.random()*.05,t-.008,hh),bahan('bk'+m,m,.55),.012,2,rot=(miring,0,0)); kotak((c[0]+.186,c[1]+y+t/2,z+hh*.72),(.012,t-.03,.05),pt,.003,1); y+=t+.004+miring*.25
        bola((c[0]+.03,c[1]+.5,1.335+.17),.13,bahan('globe','#4aa8ea',.4)); cincin((c[0]+.03,c[1]+.5,1.335+.17),.155,.012,kn,rot=(math.pi/2,.4,0)); silinder((c[0]+.03,c[1]+.5,1.335+.02),.08,.03,kr2,.01)
def stetoskop():
    with benda('stetoskop'):
        x=1.05; y=-.07; z=2.66; silinder((x,-.05,z+.05),.03,.1,lg,.01,rot=(math.pi/2,0,0)); bola((x,-.11,z+.05),.045,kn); t=bahan('selang','#1fb7a6',.4,cc=.3)
        pipa([(x-.13,y,z-.22),(x-.15,y-.02,z-.02),(x-.05,y-.05,z+.08),(x+.05,y-.05,z+.08),(x+.15,y-.02,z-.02),(x+.13,y,z-.22)],.017,lg); 
        for s in (-1,1): bola((x+s*.125,y,z-.24),.03,tn,(.9,.9,1.2))
        pipa([(x-.01,y-.055,z+.09),(x-.24,y-.03,z-.15),(x-.2,y-.02,z-.62),(x+.02,y-.02,z-.82),(x+.2,y-.02,z-.62),(x+.15,y-.03,z-.42)],.027,t,res=20); silinder((x+.13,y-.04,z-.37),.1,.05,lg,.012,rot=(math.pi/2,0,0)); silinder((x+.13,y-.068,z-.37),.075,.012,pt,.004,rot=(math.pi/2,0,0))
def dumbel():
    with benda('dumbel'):
        for i,(p,a) in enumerate((((4.62,-2.62),24),((4.98,-3.0),-8))):
            R=Matrix.Rotation(math.radians(a),3,'Z'); r=(0,math.pi/2,math.radians(a)); m=[bahan('db1','#3a6fe0',.45),bahan('db2','#ff9a3d',.45)][i]; silinder((p[0],p[1],.2),.035,.36,lg,.005,rot=r)
            for s in (-1,1):
                v=R@Vector((s*.2,0,0)); silinder((p[0]+v.x,p[1]+v.y,.2),.165,.16,m,.04,v=6,rot=r); v=R@Vector((s*.29,0,0)); silinder((p[0]+v.x,p[1]+v.y,.2),.06,.03,tn,.008,rot=r)
def tas():
    with benda('tas'):
        c=(3.35,-3.55); a=math.radians(-18); R=Matrix.Rotation(a,3,'Z'); m=bahan('kulittas','#8a4b32',.5,cc=.15); g=lambda x,y,z:(c[0]+(R@Vector((x,y,0))).x,c[1]+(R@Vector((x,y,0))).y,z)
        kotak(g(0,0,.34),(.92,.46,.58),m,.12,5,rot=(0,0,a)); kotak(g(0,0,.6),(.86,.3,.12),bahan('kulittas2','#73391f',.5),.05,3,rot=(0,0,a)); kotak(g(0,-.235,.34),(.96,.03,.05),bahan('kulittas2','#73391f',.5),.012,2,rot=(0,0,a))
        pipa([g(-.17,0,.63),g(-.15,0,.8),g(0,0,.86),g(.15,0,.8),g(.17,0,.63)],.028,bahan('kulittas2','#73391f',.5)); 
        for u in ((.055,.016,.19),(.19,.016,.055)): kotak(g(0,-.262,.33),u,pt,.01,2,rot=(0,0,a))
        for s in (-1,1): kotak(g(s*.27,-.245,.55),(.08,.03,.1),kn,.012,2,rot=(0,0,a))
def karpet():
    with benda('karpet'): kay('rug_oval_A',(2.75,-2.75,.012),0,(1.16,1.08,.6))
if not globals().get('TANPA_GORDEN'): gorden(1); gorden(-1)
D_LAMPU=lampu(); laptop(); cangkir(); botol(); kalender(); ponsel(); buku(); mapp(); papan(); pigura(); monitor(); lemari(); obat(); anatomi(); pot(); jam(); rak(); stetoskop(); dumbel(); tas(); karpet()
# ---------- kamera
EL=math.radians(31); AZ=math.radians(45); d=20; tg=Vector((X0/2-.0,-Y0/2,1.66)); arah=Vector((math.cos(EL)*math.cos(AZ),-math.cos(EL)*math.sin(AZ),math.sin(EL)))
cam=bpy.data.cameras.new('k'); ko=bpy.data.objects.new('k',cam); S.collection.objects.link(ko); ko.location=tg+arah*d; ko.rotation_euler=(-arah).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; S.camera=ko
def proyeksi(p):
    C.view_layer.update(); v=ko.matrix_world.inverted()@Vector(p); r=S.render.resolution_x/S.render.resolution_y; w=cam.ortho_scale; hh=w/r; return (.5+v.x/w,.5-v.y/hh)
