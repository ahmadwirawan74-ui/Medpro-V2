{
 const U=pc6,P=PixelClinicGame.prototype;
 U.workshop65=(g,b,j,R)=>{
    const canvas=U.el(b,'preview65',null,'canvas');canvas.width=168;canvas.height=65;
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    c.fillStyle='#304259';c.fillRect(0,0,168,65);
    for(let i=0;i<11;i++){c.fillStyle='#ecd991';c.fillRect(3+i*16,56,9,1)}
    for(const [i,k] of ['motor','sedan','ambulans'].entries()){
      const sp=getVehicleSprite(k,k==='ambulans'?'#ffffff':j.paint65||'#de4540',false,false,j.helmet65);
      c.drawImage(sp.canvas,12+i*51-sp.ox,30-sp.oy)
    }
    U.head(b,'Helm motor · otomatis dipakai');
    U.choose(b,[['#ffca42','Kuning'],['#ee5155','Merah'],['#e8f8ff','Putih'],['#4cbdfc','Biru']],j.helmet65||'#ffca42',k=>{j.helmet65=k;R()});
    U.head(b,'Cat motor dan mobil');
    U.choose(b,[['#de4540','Merah'],['#139e9b','Toska'],['#386edb','Biru'],['#e0e7ee','Putih']],j.paint65||'#de4540',k=>{j.paint65=k;R()})
 };
 const boot=P.boot61;
 P.boot61=function(){
    boot.call(this);
    const box=this.driveBar65=U.el(this.root,'drive65');box.hidden=true;
    this.speed65=U.el(box,'meter65','');
    const brake=U.btn(box,'Rem',()=>{},'','circle-stop');
    brake.onpointerdown=e=>{e.stopPropagation();brake.setPointerCapture(e.pointerId);this.brake65=true;this.driveSpeed65=0;this.player.path=null;this.player.onArrive=null;U.state62(this).goal=null};
    brake.onpointerup=brake.onlostpointercapture=brake.onpointercancel=()=>this.brake65=false;
    U.btn(box,'Cat',()=>this.screen61('journey',{section:'garage'}),'','paintbrush');
    this.siren65=U.btn(box,'Sirene',()=>{this.silent65=!this.silent65;this.siren65.classList.toggle('active',!this.silent65);if(!this.silent65)this.audio.play('call')},'active','siren');
    let initial=0,z=0;
    const span=e=>Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);
    this.on(this.canvas,'touchstart',e=>{if(e.touches.length===2&&!this.panel){initial=span(e);z=U.j63(this).zoom||0;this.player.path=null}},{passive:true});
    this.on(this.canvas,'touchmove',e=>{
      if(!initial||this.panel||e.touches.length!==2)return;
      e.preventDefault();const j=U.j63(this),next=clamp(z+Math.round((span(e)-initial)/64),-1,1);
      if(j.zoom!==next){j.zoom=next;this.resize(true);this.requestSave()}
    },{passive:false});
    this.on(this.canvas,'touchend',()=>initial=0)
 };
 const tick=P.update;
 P.update=function(dt){
   tick.call(this,dt);
   const k=this.mount63,bar=this.driveBar65;
   if(!bar)return;
   bar.hidden=!k||this.scene.id!=='yard';
   if(bar.hidden||!this.player.moving)this.driveSpeed65=0;
   if(bar.hidden){this.brake65=false;return}
   this.siren65.hidden=k!=='ambulans';
   if(k==='ambulans'&&!this.silent65&&this.player.moving&&!this.settings.muted&&this.audio.ctx&&this.anim>=(this.beep65||0)){
     this.beep65=this.anim+2.2;
     const a=this.audio.ctx,n=a.currentTime,osc=a.createOscillator(),gain=a.createGain();
     osc.frequency.setValueAtTime(540,n);osc.frequency.linearRampToValueAtTime(810,n+.36);osc.frequency.linearRampToValueAtTime(540,n+.75);
     gain.gain.setValueAtTime(0,n);gain.gain.linearRampToValueAtTime(.025*(this.settings.volume??.7),n+.04);gain.gain.linearRampToValueAtTime(0,n+.78);
     osc.connect(gain);gain.connect(a.destination);osc.start(n);osc.stop(n+.8)
   }
   const t=(k==='motor'?'Helm ✓':k==='sedan'?'Mobil':'Ambulans')+' · '+Math.round((this.driveSpeed65||0)*6)+' km/j';
   if(this.speed65.textContent!==t)this.speed65.textContent=t
 };
 const settings=U.settings;
 U.settings=(g,b,s,R)=>{
   const c=U.card(b,'Kontrol dunia','Renggangkan dua jari di atas peta jalan untuk memperbesar.');
   U.choose(c,[[.82,'Kecil'],[1,'Standar'],[1.18,'Besar']],g.settings.scale65||1,k=>{g.settings.scale65=k;g.apply61();R()});
   for(const [key,name] of [['near65','Penanda terdekat'],['minimal65','HUD ringkas']])U.btn(c,name,()=>{g.settings[key]=!g.settings[key];g.apply61();R()},g.settings[key]?'active':'');
   settings(g,b,s,R)
 };
 const apply=P.apply61;
 P.apply61=function(){apply.call(this);this.root.style.setProperty('--scale65',String(this.settings.scale65||1));this.root.classList.toggle('minimal65',!!this.settings.minimal65)};
}
// Otomatis berhenti di garis persimpangan pada rute kendaraan non-darurat.
{
 const P=PixelClinicGame.prototype,follow=P.followPath;
 P.followPath=function(){
   const p=this.player;
   if(this.scene.id==='yard'&&this.mount63&&this.mount63!=='ambulans'&&p.path?.length){
     const [a,b]=p.path[0];
     for(let i=0;i<CITY_X.length;i++){
       const v=CITY_X[i],phase=this.tlState(i);
       if(b>=v.b0&&b<v.b1&&phase.a!=='g'&&((a===v.a0-1&&p.a<v.a0-1)||(a===v.a1&&p.a>=v.a1+1)))return null;
       if(a>=v.a0&&a<v.a1&&phase.b!=='g'&&((b===v.b0-1&&p.b<v.b0-1)||(b===v.b1&&p.b>=v.b1+1)))return null
     }
   }
   return follow.call(this)
 };
}
