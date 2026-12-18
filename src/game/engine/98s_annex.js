// Pintu tambahan tidak mengubah tujuan keluar utama dari bangunan lama.
{
 const U=pc6,P=PixelClinicGame.prototype;
 const rooms={
  1:['Laboratorium anatomi','ANATOMI','#6754aa','skeleton study_desk papan_tulis bookshelf_big lamp_exam meja_siswa meja_siswa study_desk sink skeleton chair_guest','learn'],
  4:['Ruang KIA dan imunisasi','KIA','#ad5077','med_fridge dacin cabinet_med exam_bed sink meja_posyandu chair_guest kids_corner scale_height chair_wait sanitizer','clinic'],
  6:['Ruang rapat dan arsip','RAPAT','#166b69','zones61 flagpole bookshelf_big desk_pc whiteboard dining chair_office dining chair_office water_disp suggestion_box','outbreak'],
  7:['Gerbang keberangkatan dan pemeriksaan','GATE 02','#244982','flight61 kiosk_queue security62 plant info_board bench chair_wait belt62 bags61 wheelchair chair_wait','city'],
  8:['Ruang pengambilan sampel','SAMPEL','#066b84','lab_bench microscope cabinet_med sink biohazard phlebo_chair phlebo_chair lab_bench centrifuge med_fridge sanitizer','proc'],
  11:['Pos karantina pelabuhan','KARANTINA','#ad5325','cabinet_med o2_tank nurse_station ward_bed radio_lobi exam_bed screen_fold desk_pc iv_pole wheelchair sanitizer','codeteam']
 };
 defItem('security62',{name:'Gerbang keberangkatan',w:2,d:1,h:43,buyable:false,draw(p){
   for(const x of [0,1.7]){
     p.box(x,.1,x+.27,.86,0,39,'#375676');
     p.box(x,.1,x+.27,.86,20,22,'#38d2bd');
   }
   p.box(0,.1,2,.86,36,43,'#20446a');
   p.fl(.18,1.82,.86,37,42,'#368f97');
   for(const x of [.35,.7,1.05,1.4])p.fl(x,x+.15,.86,38,41,'#e0fdb4');
 }});
 defItem('belt62',{name:'Pemeriksaan bagasi',w:3,d:1,h:28,buyable:false,draw(p){
   p.box(0,.05,3,.94,0,11,'#36526e');p.box(0,0,3,1,11,13,'#7894a9');
   for(let j=0;j<12;j++)p.top(j/4,.08,j/4+.19,.91,13.3,'#334559');
   p.box(1.5,.05,2.65,.94,13,27,'#c2d3dc');
   p.fl(1.6,2.55,.94,17,25,'#253a4c');p.fl(1.72,2.05,.94,19,23,'#5ac9ab');
   p.box(.32,.18,1.15,.78,14,21,'#de8e42');
   p.box(.62,.31,.84,.57,21,23,'#694d44');
 }});
 U.annex62=rooms;
 defItem('pass62',{name:'Pintu penghubung',w:1,d:1,h:44,buyable:false,draw(p){
   p.box(.05,.1,.96,.38,0,42,'#153349');p.fl(.15,.86,.38,1,39,'#377787');
   p.fl(.21,.8,.38,17,35,'#b3e7eb');p.fl(.25,.4,.38,12,15,'#fddd83');
   p.fl(.08,.94,.38,38,46,'#088e76');p.fl(.2,.78,.38,41,43,'#ffffff');
   p.fl(.32,.46,.38,40,44,'#ffffff');
 }});
 for(const [i,[name,sign,col]] of Object.entries(rooms)){
   const id='annex62_'+i,from='reg61_'+i;
   TOWN_ROOMS[id]=ROOM_STYLE[id]={...TOWN_ROOMS[from],name,sign:[sign,col],wa:col,waL:shade(col,-.16),trim:col,f1:'#e9f0ed',f2:'#dce8e7'};
   SCENE_DEFS[id]={...SCENE_DEFS[from],id,name,exits:[{...SCENE_DEFS[from].exits[0],to:from,spawn:[2.5,5.5,'up'],label:'Kembali · '+U.regions[i][0]}]};
 }
 const oldLayout=U.layout;
 U.layout=(id,st)=>{
   const n=+id.split('_')[1],spec=rooms[n];
   if(id.startsWith('annex62_')){
     const points=[[1,0],[4,0],[6,0],[9,0],[0,2],[1,3],[3,4],[7,3],[10,5],[1,6],[9,7]];
     const objects=spec[3].split(' ').map((type,j)=>{
       const [a,b]=points[j];
       const six=({skeleton:'learn',desk_pc:spec[4],zones61:'outbreak',whiteboard:'outbreak',bookshelf_big:'learn',flight61:'city',security62:'city',belt62:'city',kiosk_queue:'trip',reception_long:'city',nurse_station:'staff',study_desk:'exam',lab_bench:'proc',microscope:'proc',meja_posyandu:'trip',exam_bed:'trip',radio_lobi:'staff',ward_bed:'codeteam',med_fridge:'money',papan_tulis:'quiz',meja_siswa:'quiz'})[type]||'decor';
       return {type,a,b,rot:0,region:n,six};
     });
     objects.push({type:'guide61',a:6,b:2,rot:0,region:n,six:'trip'});
     return objects;
   }
   const list=oldLayout(id,st);
   if(spec&&id.startsWith('reg61_'))list.push({type:'pass62',a:0,b:4,rot:1,region:n,six:'trip',door62:true});
   return list;
 };
 const action=P.objAction;
 P.objAction=function(o){
   if(o?.door62)return {label:rooms[o.region][0],fn:()=>this.goScene('annex62_'+o.region,[5.5,7,'up'])};
   return action.apply(this,arguments);
 };
 const trip=U.trip;
 U.trip=function(g,b,s,R,a){
   const i=a.region??s.loc;
   if(rooms[i]&&g.scene.id==='reg61_'+i)
      U.btn(b,'Masuk · '+rooms[i][0],()=>{g.closePanel(true);g.goScene('annex62_'+i,[5.5,7,'up'])},'active','door-open');
   trip(g,b,s,R,a);
 };
}
