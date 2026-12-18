// Peta dua lembar memakai daftar gedung, petak dan pintu yang sama dengan dunia.
{
 const U=pc6,P=PixelClinicGame.prototype;
 const names=['Posyandu','Kampus','SAR','Industri','Pustu','Klinik','Dinkes','Bandara','Karang','Pasar','Olahraga','Pelabuhan','Museum'];
 const label=h=>h.id.startsWith('east63_')?names[+h.id.slice(7)]:({warga:'Bu Ani',toko:'Toko',balai:'Balai',sekolah:'Sekolah'})[h.id]||h.label.replace('Masuk ','');
 P.openTownMap=function(){
   if(this.busy||this.fadeDir||this.decor)return;
   const g=this,v=U.state62(g);
   const origin=CITY_BLD.find(h=>h.to===g.scene.id)||CITY_BY.klinik;
   const here=g.scene.id==='yard'?[g.player.a,g.player.b]:origin.front;
   let east=here[0]>=52;
   return g.openPanel('atlas64','Kota Sentosa',null,(b,p)=>{
     const nav=U.row(b);
     for(const [k,n] of [[false,'Pusat'],[true,'Timur']])U.btn(nav,n,()=>{east=k;p.refresh()},east===k?'active':'');
     U.btn(nav,'Misi',()=>g.screen61('city',{directory:true}),'','flag');
     U.btn(nav,'GPS',()=>g.screen61('phone',{app:1}),'','navigation');
     const scroll=U.el(b,'atlasScroll'),frame=U.el(scroll,'atlasFrame');
     const cv=U.el(frame,'atlasTerrain',null,'canvas'),c=cv.getContext('2d');
     cv.width=480;cv.height=180;c.imageSmoothingEnabled=false;
     const start=east?52:0,n=east?68:52,dx=480/n,dy=180/44;
     const palette=['#89c976','#52647a','#f2d6a2','#e6c79a','#dcc69d','#78b860','#61b380','#fff5cb','#d1d8cb','#f2da99','#be895e','#ffd89b'];
     for(let a=0;a<n;a++)for(let b=0;b<44;b++){
       const t=cityTile(a+start,b),x=a*dx,y=b*dy;
       c.fillStyle=palette[t]||palette[0];c.fillRect(x,y,dx+1,dy+1);
       if((!t||t===6)&&(a*13+b*7)%7===0){c.fillStyle='#4f9e62';c.fillRect(x,y,6,4);c.fillStyle='#cee894';c.fillRect(x,y-2,5,3)}
       if(t===1&&[19,39].includes(b)&&a%2===1){c.fillStyle='#ffe496';c.fillRect(x,y+dy,dx,1)}
     }
     for(let i=0;i<25;i++){
       const x=(i*97+8)%477,y=i%2?93:5;
       c.fillStyle='#5a7546';c.fillRect(x+3,y+7,3,5);
       c.fillStyle='#2a8562';c.fillRect(x,y+3,10,6);
       c.fillStyle='#50ad5e';c.fillRect(x+1,y+1,8,6);
       c.fillStyle='#b7e46a';c.fillRect(x+2,y,5,3)
     }
     for(const h of CITY_BLD.filter(h=>(h.a>=52)===east)){
       const x=(h.a+h.w/2-start)*dx,y=(h.b+h.d)*dy;
       const spr=getItemSprite(h.type,false,'@siang').canvas;
       const ratio=Math.min(74/spr.width,52/spr.height),w=Math.round(ratio*spr.width),height=Math.round(ratio*spr.height);
       c.drawImage(spr,Math.round(x-w/2),Math.round(y-height+3),w,height);
       const btn=U.btn(frame,label(h),()=>{
         v.goal=h.id;g.st.started=true;g.closePanel(true);
         if(g.scene.id!=='yard'){g.routePending62=true;g.goScene('yard',origin.spawn)}
         else g.navigate62();
         g.requestSave(true)
       },'atlasPin');
       btn.style.left=(x/4.8)+'%';btn.style.top=(y/1.8)+'%';btn.title=h.label;
       btn.dataset.dest=h.id;
     }
     if((here[0]>=52)===east){
       const dot=U.el(frame,'atlasHere');dot.title='Posisi saat ini';
       dot.style.left=((here[0]-start)/n*100)+'%';dot.style.top=(here[1]/44*100)+'%';
     }
     U.text(b,'Ketuk gedung untuk berjalan ke pintunya. Titik merah menunjukkan posisi di kota.');
   },{cls:'station64 atlas64'})
 };
 const floor=P.drawFloorOverlay;
 P.drawFloorOverlay=function(c){
   floor.call(this,c);
   if(this.scene.id!=='yard'||!this.st.six||!U.state62(this).goal)return;
   c.save();
   for(const [a,b] of (this.player.path||[]).slice(0,40)){
     const x=Math.round(this.offX+isoX(a+.5,b+.5)),y=Math.round(this.offY+isoY(a+.5,b+.5,0));
     c.fillStyle='#184b54';c.fillRect(x-3,y-2,7,5);c.fillStyle='#ffe977';c.fillRect(x-2,y-1,5,3)
   }
   c.restore()
 };
}
