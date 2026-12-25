{
 const U=pc6,P=PixelClinicGame.prototype;
 // Perawat memakai petak kosong di samping ranjang. Alur pasien tetap milik mesin klinik.
 const run=P.update;
 P.update=function(dt){
   run.call(this,dt);
   if(this.panel||this.fadeDir||this.settings.calm||!['igd','inap','poli'].includes(this.scene.id))return;
   const s=this.staff.find(x=>x.scene===this.scene.id&&x.id.startsWith('perawat'));
   if(!s)return;
   const sc=this.scene;
   if(!s.route65?.length&&(!s.wait65||this.anim>s.wait65)){
     const beds=sc.objects.filter(o=>o.spot&&/^[WIP]/.test(o.spot));
     if(!beds.length)return;
     s.step65=((s.step65??-1)+1)%(beds.length+1);
     const o=beds[s.step65];
     s.home65??=[Math.floor(s.a),Math.floor(s.b)];
     const dest=o?this.adjacentTiles(o):[s.home65];
     const path=findPath(sc.W,sc.H,sc.solid,Math.floor(s.a),Math.floor(s.b),dest,false);
     s.route65=path?.slice(1)||[];s.wait65=this.anim+5
   }
   s.walk65=!!s.route65?.length;
   if(!s.walk65)return;
   const [a,b]=s.route65[0],x=a+.5-s.a,y=b+.5-s.b,len=Math.hypot(x,y);
   if(len<.08){s.route65.shift();if(!s.route65.length)s.wait65=this.anim+3;return}
   s.a+=x*Math.min(dt*1.35/len,1);s.b+=y*Math.min(dt*1.35/len,1);
   s.walkT+=dt;s.dir=Math.abs(x-y)>Math.abs(x+y)*.5?(x>y?'right':'left'):(x+y>0?'down':'up')
 };
 const boot=P.boot61;
 P.boot61=function(){
   boot.call(this);
   this.beds65=U.el(this.root,'beds65');this.beds65.hidden=true;
   this.beds65.onclick=e=>e.stopPropagation()
 };
 const hud=P.updateHUD;
 P.updateHUD=function(force){
   hud.call(this,force);
   const b=this.beds65;if(!b)return;
   const id=this.scene.id;
   b.hidden=!['lobby','igd','poli','inap'].includes(id);
   if(b.hidden)return;
   let rows=[];
   if(id==='inap'){
     for(const w of this.st.ward)rows.push([w.bed,(w.visited?'✓ ':'')+wardBedLabel(w.bed),()=>this.openVisite(w)])
   }else{
     const pts=this.patients.filter(p=>!p.gone&&p.spotScene===id&&['wait','inRoom'].includes(p.state)).sort((a,b)=>a.q-b.q);
     for(const pt of pts)rows.push([pt.spot,(pt.state==='wait'?'No. '+pt.q:pt.spot+' · '+pt.name.replace(/^(Tn|Ny|Nn|An|By|Sdr|Sdri)\. +/i,'').split(' ')[0])+' · '+(id==='igd'?(this.caseOf(pt).triase||'IGD'):pt.state==='wait'?'Panggil':'Periksa'),()=>pt.state==='wait'?this.callToPoli(pt):this.openEMR(pt)])
   }
   const key=id+rows.map(v=>v[0]+v[1]).join('|');
   if(key===b.dataset.state65)return;
   b.dataset.state65=key;b.replaceChildren();
   U.el(b,'',({inap:'Visite',poli:'Poli',lobby:'Antrean',igd:'IGD'})[id]+' · '+rows.length);
   for(const [spot,label,action] of rows)U.btn(b,label,()=>{
     const o=this.scene.objects.find(x=>x.spot===spot);
     if(!o||this.panel||this.fadeDir)return;
     if(this.player.seat)this.standUp();
     this.walkToTiles(this.adjacentTiles(o),()=>{if(b.dataset.state65===key)action();else this.toast('Daftar berubah. Pilih pasien kembali.')})
   },'','stethoscope');
   if(id==='igd'&&this.st.fac.igd)U.btn(b,'Simulasi kedatangan',()=>{
     let count=0;for(let i=0;i<3;i++)if(this.spawnIgd(true))count++;
     this.toast(count?count+' pasien simulasi datang.':this.freeSpots('igd','I').length?'Belum ada kasus sesuai tingkat fasilitas.':'Brankar sedang terisi.');this.requestSave(true)
   },'','ambulance')
 };
}
