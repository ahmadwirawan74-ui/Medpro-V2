// Pos jaga. Semua penanda memakai koordinat yang sama dengan objek dan kamera.
{
 const U=pc6,P=PixelClinicGame.prototype;
 TOWN_ROOMS.duty64=ROOM_STYLE.duty64={...TOWN_ROOMS.reg61_0,name:'Ruang jaga',sign:['JAGA','#175967']};
 SCENE_DEFS.duty64={...SCENE_DEFS.reg61_0,id:'duty64',name:'Ruang jaga',wallH:66,exits:[{...SCENE_DEFS.reg61_0.exits[0]}]};
 const fixtures=[
 ['plant',0,1],['whiteboard',2,0,'hari','Sif','calendar-days'],['desk_pc',5,1,'handover','Pasien','stethoscope'],
 ['bookshelf_big',9,0,'skill','Latihan','book-open'],['palm_pot',8,7],
 ['ward_bed',0,3,'ward','Bangsal','bed'],['sofa',1,6,'life','Istirahat','coffee'],
 ['radio_lobi',10,2,'garage','Garasi','car'],['health_board',6,7,'map','Peta','map'],
 ['study_desk',3,0,'stats','Statistik','chart-column'],['trophy_case',10,6,'museum','Koleksi','trophy'],
 ['desk_doctor',0,2,'trip','Tugas','briefcase-medical'],['plant',4,7]];
 TOWN_ROOMS.garage64=ROOM_STYLE.garage64={...TOWN_ROOMS.duty64,name:'Garasi Sentosa',trim:'#384f69',f1:'#a7b6c2',f2:'#a0adbf',grout:'#768ba4'};
 SCENE_DEFS.garage64={...SCENE_DEFS.duty64,id:'garage64',name:'Garasi Sentosa',exits:[{...SCENE_DEFS.duty64.exits[0]}]};
 for(const [kind,name,col] of [['ambulans','Ambulans','#ffffff'],['sedan','Mobil','#318fec'],['motor','Motor','#ff8033']])
   defItem('bay64_'+kind,{name,w:Math.ceil(VEH_KINDS[kind].L),d:1,h:32,pad:6,cat:'kota',buyable:false,draw(p){drawVehicle(p,kind,col)}});
 const garage=[['bay64_ambulans',1,1,'ambulans','Ambulans','ambulance'],['bay64_sedan',1,4,'sedan','Mobil','car'],['bay64_motor',1,6,'motor','Motor','bike'],['desk_pc',8,1,'tools','Bengkel','settings'],['plant',10,1],['health_board',10,4,'route','Peta','map']];
 U.room64=id=>(id==='garage64'?garage:fixtures).map(([type,a,b,key,label])=>({type,a,b,rot:0,key64:key,label64:label}));
 U.walls64=(p,id,def,phase)=>{
   const {W,H,wallH:z}=def, museum=id==='museum63',cozy=museum||id==='duty64'||id.startsWith('home63');
   const trim=museum?'#864739':id==='reg61_7'?'#274c92':id==='reg61_6'?'#177553':cozy?'#156566':ROOM_STYLE[id].trim;
   for(const left of [true,false]){
     const n=left?W:H,f=(a,b,lo,hi,col)=>p[left?'fl':'fr'](a,b,0,lo,hi,left?col:shade(col,-.12));
     f(0,n,0,z,cozy?'#ffe9c3':'#eff8f8');
     f(0,n,0,17,trim);
     for(let x=0;x<n;x+=.5)f(x,x+.07,1,16,shade(trim,-.18));
     f(0,n,0,3,'#264254');f(0,n,15,18,cozy?'#bb7148':'#5397a7');f(0,n,18,19,'#ffe8ad');
     f(0,n,z-5,z,trim);f(0,n,z-6,z-5,'#f5b560');
     for(const a of [0,n-.35]){f(a,a+.35,0,z,cozy?'#975335':'#6d97ac');f(a,a+.08,0,z,'#f9cc89')}
     for(const [a,b] of left?[[.65,3.65],[7.35,10.35]]:[[.65,3.4],[4.55,7.35]]){
       drawWindow(p,left?'R':'L',a,b,24,z-10,phase,'#374f66');
       f(a-.14,b+.14,21,24,cozy?'#bf7544':'#6095a1');f(a-.14,b+.14,23,24,'#fff5d9');
       for(const x of [a,b-.24]){f(x,x+.24,25,z-9,trim);f(x,x+.06,25,z-9,shade(trim,.25))}
       f(a,b,z-12,z-9,shade(trim,.12));
     }
     if(!left) {f(3.65,4.27,33,45,'#b47a43');f(3.71,4.21,34,44,'#fff2b9');f(3.8,4.1,36,42,'#fffef0')}
   }
   const title=({reg61_7:'BANDARA',reg61_6:'DINKES',museum63:'MUSEUM',duty64:'POS JAGA',garage64:'GARASI'})[id]||ROOM_STYLE[id].sign?.[0]||'MEDPRO';
   const w=(pixelTextWidth(title)+6)/16;
   p.fl(3.9,7.1,0,23,z-9,trim);p.fl(4,7,0,24,25,'#edbf6b');
   p.wallText(title,5.5-w/2+3/16,0,z-13,'L','#fff9dc');
   p.fl(5.35,5.65,0,27,37,'#ffdf80');p.fl(5.15,5.85,0,30,34,'#ffdf80');
   capWalls(p,W,H,z,'#ffe1ab','#80533f')
 };
 const backdrop=P.drawBackdrop;
 P.drawBackdrop=function(c){
   if(!this.scene.def.indoor)return backdrop.call(this,c);
   const w=this.vw,h=this.vh;
   const grad=c.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,this.phase==='malam'?'#101a33':'#233858');grad.addColorStop(1,'#112237');c.fillStyle=grad;c.fillRect(0,0,w,h);
   c.fillStyle='#a4c6ea18';
   for(let y=0;y<h;y+=10)for(let x=y%20;x<w;x+=20)c.fillRect(x,y,1,1);
   this._hz=0
 };
 const act=P.objAction;
 P.objAction=function(o){
   if(!o?.key64)return act.apply(this,arguments);
   if(o.key64==='garage')return {label:'Ke garasi',fn:()=>this.goScene('garage64',[6.5,4,'down'])};
   if(o.type.startsWith('bay64_'))return {label:'Naik '+o.label64,fn:()=>this.ride63(o.key64)};
   if(o.key64==='tools')return {label:'Bengkel & kamera',fn:()=>this.screen61('journey',{section:'garage'})};
   if(o.key64==='route')return {label:'Peta',fn:()=>this.openTownMap()};
   return {label:o.label64,fn:()=>o.key64==='map'?this.openTownMap():this.screen61('journey',{section:o.key64})}
 };
 const boot=P.boot61;
 P.boot61=function(){
   boot.call(this);
   const bar=U.el(this.root,'dock64');
   U.btn(bar,'Jaga',()=>this.screen61('journey'),'','book-open');
   U.btn(bar,'Peta',()=>this.openTownMap(),'','map');
   this.tags64=U.el(this.root,'tags64');
   this.tags64.hidden=true;
   for(const [type,a,b,key,label,icon] of [...fixtures,...garage]){
     if(!key)continue;
     const tag=U.btn(this.tags64,label,()=>{
       if(this.panel||this.fadeDir||this.busy)return;
       const o=this.scene.objects.find(o=>o.key64===key);
       if(!o)return;
       if(this.player.seat)this.standUp();
       this.walkToTiles(this.adjacentTiles(o),()=>{this.faceToward(o.a+.5,o.b+.5);this.objAction(o).fn()})
     },'tag64',icon);
     tag.dataset.key=key;tag.setAttribute('aria-label',label)
   }
 };
 const over=P.drawOverlays;
 P.drawOverlays=function(c){
   over.call(this,c);
   if(!this.tags64)return;
   const hide=!['duty64','garage64'].includes(this.scene.id)||!!this.panel||!!this.fadeDir;
   this.tags64.hidden=hide;if(hide)return;
   for(const tag of this.tags64.children){
     const o=this.scene.objects.find(q=>q.key64===tag.dataset.key);
     if(!o){tag.hidden=true;continue;}
     const a=o.a+o.w/2,b=o.b+o.d/2;
     const x=(this.offX+isoX(a,b))/this.vw*100,y=(this.offY+isoY(a,b,ITEMS[o.type].h-4))/this.vh*100;
     if(this.cssW<=540){
       const list=this.scene.id==='garage64'?garage:fixtures;
       const num=list.filter(v=>v[3]).findIndex(v=>v[3]===tag.dataset.key);
       tag.style.left=(9+(num%5)*(num<5?16.5:20))+'%';tag.style.top=(num<5?34:85)+'%';tag.hidden=false;
       continue
     }
     tag.style.left=x+'%';tag.style.top=y+'%';
     tag.hidden=(this.settings.near65&&Math.hypot(this.player.a-a,this.player.b-b)>3.5)||x<2||x>98||y<7||y>92
   }
 };
 const screen=P.screen61;
 P.screen61=function(id='city',a={}){
   if(id==='city'&&a.idx==null&&!a.directory)return this.openTownMap();
   if(id==='city'||id==='trip')return this.openPanel('mission64',id==='city'?'Penugasan wilayah':'Misi wilayah',null,(b,p)=>{
     U[id](this,b,U.start(this),()=>{this.requestSave(true);p.refresh()},a)
   },{cls:'station64 mission64',onClose:()=>this.requestSave(true)});
   if(id!=='journey')return screen.call(this,id,a);
   if(!a.section){
     if(this.busy||this.fadeDir)return;
     this.closePanel(true);
     if(this.scene.id!=='duty64'){if(this.player.seat)this.standUp();this.goScene('duty64',[5.5,4,'down'])}
     else this.toast('Ketuk penanda untuk berjalan ke perabot.');
     return;
   }
   const name=a.section==='garage'?'Bengkel':fixtures.find(f=>f[3]===a.section)?.[4]||'Jaga';
   return this.openPanel('station64',name,null,(b,p)=>{
     const R=()=>{this.requestSave(true);p.refresh()};
     U.journey(this,b,U.start(this),R,a);
     U.btn(b,'Ruang jaga',()=>this.screen61('journey'),'back64','door-open')
   },{cls:'station64',onClose:()=>this.requestSave(true)})
 };
}
