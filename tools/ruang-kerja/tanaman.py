# tiga jenis tanaman x enam tahap; pot sama seperti di ruang.py
import random
def daun(p,az,naik,L,W,mat,leng=.5,lipat=.22):
    """helai daun: pangkal di p, mengarah az (radian), naik = sudut awal, melengkung turun"""
    n=10; m=6; V=[];F=[]; x=0; z=0; th=naik; ds=L/n; P=[]
    for i in range(n+1): P.append((x,z,th)); x+=math.cos(th)*ds; z+=math.sin(th)*ds; th-=leng/n*2.2
    for i,(x,z,t) in enumerate(P):
        u=i/n; w=W*(math.sin(math.pi*min(1,u*.92+.06)**.72)**.9)*.5 if 0<u<1 else (.004 if u else .006)
        for j in range(m+1):
            v=j/m*2-1; y=v*w; dz=abs(v)*w*lipat*2; V.append((p[0]+math.cos(az)*(x-math.sin(t)*dz)-math.sin(az)*y,p[1]+math.sin(az)*(x-math.sin(t)*dz)+math.cos(az)*y,p[2]+z+math.cos(t)*dz))
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; F.append((a,a+1,a+m+2,a+m+1))
    me=bpy.data.meshes.new('d'); me.from_pydata(V,[],F); o=bpy.data.objects.new('d',me); S.collection.objects.link(o); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.006; return pasang(o,mat)
def bunga(p,r,mat,tengah,n=5,az=0,miring=.5):
    for i in range(n): daun(p,az+i*2*math.pi/n,miring,r,r*.8,mat,leng=.35,lipat=.12)
    bola((p[0],p[1],p[2]+r*.12),r*.24,tengah,(1,1,.8))
def tanaman(j,t,p):
    """j: 0 daun lebar, 1 bunga, 2 jeruk; t: 0..5; p: titik permukaan tanah"""
    random.seed(j*10+t+3); h1=bahan('hj1','#2fae5f',.5,cc=.15); h2=bahan('hj2','#57c878',.5,cc=.15); h3=bahan('hj3','#1f8f55',.5,cc=.15); H=[h1,h2,h3]; bt=bahan('batang','#5c9b4b',.6); by=bahan('batangkayu','#8a5a3c',.7)
    X=lambda x,y,z:(p[0]+x,p[1]+y,p[2]+z); pt2=bahan('mahkota',['#fff1f4','#ff86ab','#ffffff'][j],.5); tg2=bahan('sari','#ffc83d',.5)
    if t==0:
        bola(X(0,0,.012),.05,bahan('biji','#c79a62',.6),(1.25,1,.8)); pipa([X(.0,0,.02),X(.012,.004,.06),X(.0,.0,.095)],.0085,h2); daun(X(0,0,.09),.6,.9,.07,.045,h2,.3); return
    if t==1:
        pipa([X(0,0,0),X(.012,0,.1),X(0,.01,.2)],.012,bt); 
        for a,n in ((.4,.55),(3.4,.5)): daun(X(0,.01,.19),a,n,.21,.13,h2,.5)
        daun(X(0,.01,.2),1.9,1.25,.1,.05,h2,.2); return
    if j==0:
        n,hh,L={2:(6,.2,.3),3:(12,.34,.42),4:(14,.42,.46),5:(24,.62,.52)}[t]
        for i in range(n):
            a=i*2.39996+.5; u=i/max(1,n-1); z=hh*(.25+.85*u); r=.05+.07*(1-u); q=X(math.cos(a)*r,math.sin(a)*r,z); pipa([X(0,0,0),X(math.cos(a)*r*.4,math.sin(a)*r*.4,z*.6),q],.0105,bt,res=6); daun(q,a,.35+.95*u,L*(1-.32*u)*(.9+random.random()*.2),L*.62*(1-.25*u),H[i%3],.75-.3*u)
        if t>=4:
            for i in range(4 if t==4 else 7): a=i*1.9+.2; r=.1+.05*(i%3); z=hh+.2+.05*(i%2); pipa([X(0,0,hh*.5),X(math.cos(a)*r,math.sin(a)*r,z)],.009,bt,res=6); bunga(X(math.cos(a)*r,math.sin(a)*r,z),.085,pt2,tg2,5,a,.75)
    elif j==1:
        hh={2:.3,3:.5,4:.56,5:.62}[t]; cb={2:4,3:8,4:9,5:13}[t]
        if t>2: bola(X(0,0,hh*(.78 if t<5 else .92)),{3:.12,4:.14,5:.24}[t],bahan('inti','#1a7d49',.7),(1,1,.72 if t<5 else .8),seg=24)
        for i in range(cb):
            a=i*2.39996; r=.06+.17*((i%4)/3) if t>2 else .07+.03*i; z=hh*(.7+.42*random.random()); q=X(math.cos(a)*r,math.sin(a)*r,z); pipa([X(math.cos(a)*.02,math.sin(a)*.02,0),X(math.cos(a)*r*.45,math.sin(a)*r*.45,z*.6),q],.0095 if t<5 else .013,bt if t<5 else by,res=6)
            for k in range(3 if t<4 else 4): f=.38+.18*k; b=a+(k%2*2-1)*1.1+random.random()*.6; daun(X(math.cos(a)*r*f,math.sin(a)*r*f,z*(.25+f*.72)),b,.35+random.random()*.4,.17,.095,H[(i+k)%3],.5)
            if t>=4 and (t==5 or i%2==0): bunga(q,.085 if t==4 else .092,pt2 if i%3 else bahan('mahkota2','#ff5f8f',.5),tg2,6,a,.55)
        if t==5:
            for i in range(16): a=i*2.39996+1; r=.29*math.sqrt((i+.5)/16); z=hh+.16-.55*r*r*2+random.random()*.05; bunga(X(math.cos(a)*r,math.sin(a)*r,z),.075,pt2 if i%2 else bahan('mahkota2','#ff5f8f',.5),tg2,5,a,.6)
    else:
        hh={2:.24,3:.4,4:.42,5:.5}[t]; R={2:.12,3:.2,4:.22,5:.3}[t]; N={2:22,3:52,4:58,5:104}[t]
        pipa([X(0,0,-.01),X(.02,-.01,hh*.5),X(-.01,.01,hh+.02)],.018 if t<5 else .032,by,res=8)
        for i in range(3 if t>2 else 0): a=i*2.1+.4; pipa([X(0,0,hh*.75),X(math.cos(a)*R*.5,math.sin(a)*R*.5,hh+R*.25)],.012 if t<5 else .018,by,res=6)
        bola(X(0,0,hh+R*.70),R*.80,bahan('inti','#1a7d49',.7),(1,1,.86),seg=28)
        for i in range(N):
            u=(i+.5)/N; ph=math.acos(1-1.72*u); a=i*2.39996; r=R*(.82+.25*random.random()); q=X(r*math.sin(ph)*math.cos(a),r*math.sin(ph)*math.sin(a),hh+R*.72+r*math.cos(ph)*.86); daun(q,a+random.random()*.8-.4,.55*math.cos(ph)+random.random()*.35-.1,.135,.08,H[i%3],.5)
        if t>=4:
            for i in range(9 if t==4 else 7): a=i*2.39996+.7; ph=.5+1.0*((i*37)%10)/10; q=X(R*1.05*math.sin(ph)*math.cos(a),R*1.05*math.sin(ph)*math.sin(a),hh+R*.75+R*math.cos(ph)*.92); bunga(q,.06,pt2,tg2,5,a,.5)
        if t==5:
            for i in range(14): a=i*2.39996+1.9; ph=.65+1.05*((i*29)%10)/10; q=X(R*1.1*math.sin(ph)*math.cos(a),R*1.1*math.sin(ph)*math.sin(a),hh+R*.68+R*math.cos(ph)*.9); bola(q,.052,bahan('jeruk','#ff9a2e',.4,cc=.3)); bola((q[0],q[1],q[2]+.05),.011,by)
