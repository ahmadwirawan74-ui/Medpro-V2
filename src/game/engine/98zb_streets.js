{
 const U=pc6,P=PixelClinicGame.prototype;
 // Pintu staf di tepi ruangan. Jalur ini tidak mengambil petak antrean pasien.
 U.links65=[];
 function connect(id,x,to,tx,label){
   const r=SCENE_DEFS[id],dest=SCENE_DEFS[to];
   const ex={a0:x-.63,a1:x+.63,b0:r.H-.27,b1:r.H+1,pa:x,pb:r.H-.45,door:[Math.floor(x),r.H-1],to,spawn:[tx,dest.H-1.45,'up'],label,link65:true};
   U.links65.push({id,ex});r.exits.push(ex)
 }
 connect('lobby',9.5,'duty64',2.5,'Ruang jaga');connect('duty64',2.5,'lobby',9.5,'Lobi');
 connect('duty64',9.5,'garage64',3.5,'Garasi');connect('garage64',3.5,'duty64',9.5,'Ruang jaga');
 const over=P.drawOverlays;
 P.drawOverlays=function(c){
   over.call(this,c);
   if(this.panel||this.decor)return;
   const p=this.player;
   for(const ex of this.scene.def.exits){
     if(!ex.link65)continue;
     const x=Math.round(this.offX+isoX(ex.pa,ex.pb+.4)),y=Math.round(this.offY+isoY(ex.pa,ex.pb+.4,0));
     const open=this.settings.calm?6:clamp(Math.round(11-Math.hypot(p.a-ex.pa,p.b-ex.pb)*4),0,8);
     const q=new Painter(c,this.offX,this.offY,false);
     q.top(ex.pa-.62,ex.pb-.29,ex.pa+.62,ex.pb+.45,0,'#196e76');
     for(const side of [-1,1]){
       const a=ex.pa+(side<0?-.6-open/16:open/16);
       q.fl(a,a+.6,ex.pb+.45,0,6,'#3d8495');q.fl(a,a+.6,ex.pb+.45,5,6,'#ffe091');
     }
     const sign=pixelTextSprite(ex.label.toUpperCase(),'#ffecac');
     const a=x-Math.floor(sign.width/2);c.fillStyle='#112d44';c.fillRect(a-3,y+7,sign.width+6,sign.height+4);c.drawImage(sign,a,y+9)
   }
 };
 const light=P.light61;
 P.light61=function(c){
   light.call(this,c);
   if(this.settings.eco61||this.settings.gfx61===0)return;
   const g=this.scene,p=this.player,t=this.st.time/1440;
   const paint=new Painter(c,this.offX,this.offY,false);
   if(g.def.indoor&&this.phase!=='malam'&&g.def.town){
     for(const a of [.9,7.6])for(let k=0;k<3;k++){
       const x=a+k*.68;
       paint.top(x,.1,x+.59,1.8+Math.abs(t-.5)*4,0,'#fff4aa30');
       paint.top(x,2,x+.59,2.55,0,'#fffacd1e')
     }
   }
   if(g.id!=='yard')return;
   c.save();
   const sx=Math.round(this.offX+isoX(p.a,p.b)),sy=Math.round(this.offY+isoY(p.a,p.b));
   if(this.mount63){
     const dir=(this.flip63?-1:1)*(this.reverse65?-1:1),down=this.reverse65?-1:1;
     c.fillStyle='#14203955';c.beginPath();c.ellipse(sx,sy, this.mount63==='motor'?18:24,7,dir*down*.43,0,Math.PI*2);c.fill();
     if(this.phase==='malam'||this.phase==='sore'){
       c.fillStyle='#fff1a549';c.beginPath();c.moveTo(sx+dir*14,sy+down*5);c.lineTo(sx+dir*43,sy+down*34);c.lineTo(sx+dir*57,sy+down*15);c.fill()
     }
   }
   for(const o of g.objects){
     if(!o.def.building&&!/tree|streetlamp/.test(o.type))continue;
     const X=this.offX+isoX(o.a+o.w/2,o.b+o.d/2),Y=this.offY+isoY(o.a+o.w/2,o.b+o.d/2,0);
     if(X<-160||X>this.vw+160||Y<-80||Y>this.vh+110)continue;
     if(this.phase!=='malam'){
       const d=Math.round((t-.5)*o.def.h*.85);
       c.fillStyle='#12334333';c.beginPath();c.ellipse(X+d,Y+5,Math.max(5,(o.w+o.d)*7+Math.abs(d)/2),Math.max(3,(o.w+o.d)*4),0,0,Math.PI*2);c.fill()
     }else if(o.type==='streetlamp'&&this.wx?.wet>.1){
       c.fillStyle='#fff1a776';
       for(let j=0;j<6;j++)c.fillRect(Math.round(X)-3+j%3,Math.round(Y)+j*2,7-j,1)
     }
   }
   c.restore()
 };
 const obj=P.drawObj;
 P.drawObj=function(c,o,s,x,y){
   const p=this.player,px=this.offX+isoX(p.a,p.b),py=this.offY+isoY(p.a,p.b,0);
   const tall=o.def.h>28&&o.a+o.b+o.w+o.d>p.a+p.b;
   const behind=tall&&py-10>y-s.oy+3&&py-10<y-s.oy+s.h-4&&px>x-s.ox&&px<x-s.ox+s.w&&py-10>y-s.oy&&py-10<y-s.oy+s.h;
   const enter=o.def.building&&this.fadeDir===1&&this.pending?.to&&this.scene.def.exits.some(e=>e.to===this.pending.to&&Math.abs(e.pa-o.a-o.w/2)<2&&Math.abs(e.pb-o.b-o.d)<1);
   c.save();
   if(behind&&(o.a+o.b+o.w+o.d>p.a+p.b+.25)){
     if(!s.opacity65)s.opacity65=s.canvas.getContext('2d').getImageData(0,0,s.w,s.h).data;
     const index=(Math.floor(py-10-y+s.oy)*s.w+Math.floor(px-x+s.ox))*4;
     if(s.opacity65[index+3]>32)c.globalAlpha=.36
   }
   if(enter){
     const cut=Math.round(y-s.oy+s.h*.48);
     c.save();c.beginPath();c.rect(0,0,this.vw,Math.max(0,cut));c.clip();c.globalAlpha=Math.max(0,1-this.fade*3);obj.call(this,c,o,s,x,y);c.restore();
     c.beginPath();c.rect(0,cut,this.vw,this.vh);c.clip()
   }
   obj.call(this,c,o,s,x,y);
   if(!this.settings.calm&&!this.settings.eco61&&['desk_pc','tv_queue','monitor_cart','control_desk'].includes(o.type)){
     const a=Math.round(x+isoX(o.w*.65,o.d*.5)),b=Math.round(y+isoY(o.w*.65,o.d*.5,o.def.h-5));
     c.fillStyle=Math.floor(this.anim*2)%2?'#70f5c8':'#267d84';c.fillRect(a,b,2,1)
   }
   c.restore()
 };
 // Panggilan lapangan disimpan di catatan hari yang sama sampai kasus diterima IGD.
 U.evacuate65=(g,q,i)=>{
   const out=q.drive65!=='angkut',h=out?CITY_BY['east63_'+i]:CITY_BY.klinik;
   if(!h||g.fadeDir)return;
   const v=U.state62(g);
   q.drive65=out?'jemput':'angkut';v.goal=h.id;
   g.ride63('ambulans');
   if(g.scene.id==='yard')g.navigate62();else g.routePending62=true;
   g.requestSave(true)
 };
 const nav=P.navigate62;
 P.navigate62=function(){
   const {q,event}=U.event62(this),v=U.state62(this);
   const collect=q.status==='jalan'&&q.drive65==='jemput'&&v.goal==='east63_'+event[0];
   const admit=q.status==='jalan'&&q.drive65==='angkut'&&v.goal==='klinik';
   if(!this.mount63||this.mount63!=='ambulans'||(!collect&&!admit))return nav.call(this);
   const goal=CITY_BY[v.goal];
   if(!this.walkToTiles([goal.front],()=>{
     v.goal=null;
     if(collect){
       this.openPanel('pickup65',event[1],null,b=>{
         U.text(b,'Tim lapangan siap menyerahkan pasien simulasi di '+U.regions[event[0]][0]+'.');
         U.btn(b,'Antar ke IGD',()=>{q.drive65='angkut';U.evacuate65(this,q,event[0])},'active','ambulance')
       },{cls:'station64'})
     }else{
       q.drive65='igd';this.goScene('igd',[9.5,2.5,'down']);this.requestSave(true)
     }
   }))v.goal=null
 };
 const boot=P.boot61;
 P.boot61=function(){
   boot.call(this);
   this.urgent65=U.btn(this.root,'',()=>this.screen61('phone',{app:0}),'urgent65','siren');
   this.urgent65.hidden=true;
 };
 const hud=P.updateHUD;
 P.updateHUD=function(force){
   hud.call(this,force);
   if(!this.urgent65||!this.scene)return;
   const q=U.event62(this).q;
   this.urgent65.hidden=!(q.status==='jalan'&&q.drive65);
   const label=q.drive65==='igd'?'Terima pasien IGD':q.drive65==='angkut'?'Antar ke IGD':'Penjemputan';
   if(this.urgent65.textContent!==label)this.urgent65.textContent=label
 };
}
