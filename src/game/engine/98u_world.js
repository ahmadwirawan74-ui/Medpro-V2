{
 const U=pc6,P=PixelClinicGame.prototype;
 const props={
  flat:['Apartemen','RUMAH','#467fa8','bookshelf_big desk_pc aquarium bed_king lamp_floor sofa coffee_table wardrobe plant kitchen palm_pot'],
  villa:['Vila pesisir','VILA','#198b81','aquarium telescope sofa bed_king monstera rocking_chair coffee_table dining lamp_floor record_player plant'],
  clinic:['Praktik pribadi','PRAKTIK','#3b77b9','cabinet_med lamp_exam reception_long exam_bed sink desk_doctor chair_guest med_shelf sanitizer chair_wait plant']
 };
 U.props63=props;
 for(const [key,[name,txt,color]] of Object.entries(props)){
   const id='home63_'+key;
   TOWN_ROOMS[id]=ROOM_STYLE[id]={...TOWN_ROOMS.rsud,W:11,H:8,ea:5.5,name,sign:[txt,color],wa:color,waL:shade(color,-.2),trim:color,f1:key==='clinic'?'#e9f3f6':'#f4ddbd',f2:key==='clinic'?'#d6e8ed':'#dfc49f'};
   SCENE_DEFS[id]={...SCENE_DEFS.reg61_0,id,name,exits:[{...SCENE_DEFS.reg61_0.exits[0],spawn:CITY_BY.rumah.spawn}]};
 }
 const old=U.layout;
 U.layout=(id,st)=>{
   if(!id.startsWith('home63_'))return old(id,st);
   const pos=[[1,0],[4,0],[6,0],[9,0],[0,2],[1,4],[3,4],[7,4],[10,5],[1,6],[9,7]];
   return props[id.slice(7)][3].split(' ').map((type,i)=>({type,a:pos[i][0],b:pos[i][1],rot:0,property63:true}));
 };
 const action=P.objAction;
 P.objAction=function(o){
   if(!o?.property63)return action.apply(this,arguments);
   const dest={desk_pc:'journey',bookshelf_big:'learn',desk_doctor:'clinic',cabinet_med:'money',reception_long:'clinic',exam_bed:'clinic',med_shelf:'money',telescope:'city',record_player:'journey',aquarium:'journey'}[o.type];
   if(dest)return {label:ITEMS[o.type].name+' · '+U.page[dest][0],fn:()=>this.screen61(dest,o.type==='record_player'?{section:'skill'}:{})};
   if(o.type==='wardrobe')return {label:'Ganti pakaian',fn:()=>this.openWardrobe()};
   if(['lamp_floor','lamp_exam'].includes(o.type))return {label:'Sakelar lampu',fn:()=>{const j=U.j63(this);j.dim=!j.dim;this.requestSave(true)}};
   if(['sofa','bed_king','rocking_chair','dining','kitchen'].includes(o.type))return {label:'Waktu pribadi',fn:()=>this.screen61('phone',{app:4})};
   return null;
 };
 const light=P.light61;
 P.light61=function(c){
  light.call(this,c);
  if(this.scene.id.startsWith('home63_')&&this.st.six?.journey63?.dim){
   c.save();c.fillStyle='#0b1d4770';c.fillRect(0,0,this.vw,this.vh);c.restore();
  }
 };
 const change=P.switchScene;
 P.switchScene=function(id,...args){
  if(id!=='yard')this.mount63='';
  const result=change.call(this,id,...args);
  if(this.park63)this.park63.hidden=!this.mount63;
  return result;
 };
 const boot=P.boot61;
 P.boot61=function(){
   boot.call(this);
   this.park63=U.btn(this.root,'Turun',()=>this.ride63(''),'j63-park','footprints');
   this.park63.hidden=true;
 };
 P.ride63=function(k){
  if(this.fadeDir)return;
  if(this.player.seat)this.standUp();
  this.st.started=true;this.closePanel(true);
  this.reverse65=false;this.flip63=false;this.mount63=k;this.park63.hidden=!k;this.player.path=null;this.player.onArrive=null;
  if(this.scene.id!=='yard')this.goScene('yard',[11.5,19.5,'down']);
  this.toast(k==='motor'?'Helm terpasang · ketuk jalan untuk melaju':k?'Gunakan tombol arah, joystick atau ketuk jalan.':'Berjalan kaki');
  this.requestSave(true);
 };
 const person=P.person61;
 P.person61=function(ctx,ch,look,spr,x,y,isPlayer){
   if(!isPlayer||!this.mount63||this.scene.id!=='yard')return person.apply(this,arguments);
   const kind=this.mount63,flip=!!this.flip63;
   const style=U.j63(this),back=!!this.reverse65;
   const sp=getVehicleSprite(kind,kind==='ambulans'?'#ffffff':style.paint65||'#de4540',flip,back,style.helmet65);
   const len=VEH_KINDS[kind].L;
   const cx=Math.round(x+isoX(flip?-.5:-len/2,flip?-len/2:-.5)),cy=Math.round(y-(len+1)*4);
   ctx.drawImage(sp.canvas,cx-sp.ox,cy-sp.oy);
   ctx.fillStyle='#ffcb56';ctx.fillRect(x-3,y-37,7,2);ctx.fillRect(x-2,y-35,5,2);ctx.fillRect(x,y-33,1,1);
   if(kind==='ambulans'&&!this.silent65&&!this.settings.calm){
     ctx.fillStyle=Math.floor(this.anim*4)%2?'#55caff':'#ff5667';ctx.fillRect(x-3,y-25,6,3)
   }
   if(this.phase==='malam'){
     ctx.fillStyle='#fff2a554';const side=(flip?-1:1)*(back?-1:1);
     ctx.fillRect(x+side*19-6,y+(back?-11:11),12,4);
   }
 };
 const move=P.movePlayer;
 P.movePlayer=function(da,db){
   if(this.mount63&&this.scene.id==='yard'){this.flip63=Math.abs(db)>Math.abs(da);this.reverse65=(this.flip63?db:da)<0}
   move.call(this,da,db);
 };
 const daily=P.update;
 P.update=function(dt){
  daily.call(this,dt);
  if(this.scene.id!=='yard'||!this.mount63||this.panel)return;
  const o=this.player;
  if(!o.path&&o.stuckT&&o.stuckT>.6)this.toast('Pilih jalur lain atau turun dari kendaraan.');
 };
}
